const FMAJ7 = [53, 60, 64, 69];
const CMAJ7 = [48, 59, 64, 67];
const AM7 = [45, 55, 60, 64, 69];
const DORM = [FMAJ7, CMAJ7];
const CALL = [[50, 57, 60, 64, 65], AM7, FMAJ7];
const MEMORY = [[46, 57, 62, 65], AM7, [43, 55, 59, 64]];
const PROGRESSIONS = {
  dorm: DORM,
  ad: DORM,
  call: CALL,
  exchange1: CALL,
  exchange2: CALL,
  exchange3: MEMORY,
  exchange4: MEMORY,
  exchange5: [[60, 67]],
};
const WOOD_VARIANTS = [0.95, 1.04, 0.99, 1.08];
const hz = (note) => 440 * 2 ** ((note - 69) / 12);

function makeNoise(context, seconds, brown = false) {
  const buffer = context.createBuffer(1, Math.ceil(seconds * context.sampleRate), context.sampleRate);
  const samples = buffer.getChannelData(0);
  let previous = 0;
  for (let i = 0; i < samples.length; i++) {
    const white = Math.random() * 2 - 1;
    previous = (previous + white * 0.045) / 1.045;
    // Taper the room tone at the loop seam to prevent a discontinuity.
    const taper = Math.min(1, i / 1200, (samples.length - 1 - i) / 1200);
    samples[i] = brown ? previous * 4 * taper : white;
  }
  return buffer;
}

export function createAudioManager(store) {
  const page = globalThis.window;
  let focused = page?.document.hasFocus() ?? true;
  let context, master, ambience, ui, foley, chords, airGain, noise, ringGain;
  let disposed = false;
  let ready = false;
  let motif = 'dorm';
  let tradedCount = 0;
  let lightsOut = false;
  let nextChord = 0;
  let chordIndex = 0;
  let hoverIndex = 0;
  let tapIndex = 0;

  function quietly(action) {
    if (disposed) return;
    try {
      return action();
    } catch {
      // Autoplay restrictions and suspended or interrupted contexts can change mid-event.
    }
  }

  function gain(value, destination) {
    const node = context.createGain();
    node.gain.value = value;
    node.connect(destination);
    return node;
  }

  function filter(type, frequency, destination, q = 0.7) {
    const node = context.createBiquadFilter();
    node.type = type;
    node.frequency.value = frequency;
    node.Q.value = q;
    node.connect(destination);
    return node;
  }

  function fade(node, value, seconds) {
    const now = context.currentTime;
    const param = node.gain;
    if (seconds && typeof param.cancelAndHoldAtTime === 'function') {
      param.cancelAndHoldAtTime(now);
    } else {
      const previous = param.value;
      param.cancelScheduledValues(now);
      param.setValueAtTime(previous, now);
    }
    if (seconds) param.linearRampToValueAtTime(value, now + seconds);
    else param.setValueAtTime(value, now);
  }

  function masterLevel() {
    if (!ready) return;
    const audible = focused && store.audioEnabled;
    fade(master, Number(audible), audible ? 2 : focused ? 0.35 : 0);
  }

  function moodLevels() {
    const still = lightsOut || motif === 'ending';
    fade(chords, still ? 0 : 0.82 - tradedCount * 0.065, still ? 2.3 : 1.5);
    fade(airGain, still ? 0 : 0.016 - tradedCount * 0.0009, still ? 2.8 : 1.6);
  }

  function initialize(AudioContext) {
    context = new AudioContext();
    master = gain(0, context.destination);
    ambience = gain(1, master);
    ui = gain(0.75, master);
    foley = gain(0.9, master);
    const warmth = filter('lowpass', 1680, ambience);
    chords = gain(0, warmth);
    // Two short, diffuse reflections leave the dry chord centered.
    for (const [delaySeconds, pan] of [[0.113, -0.68], [0.179, 0.68]]) {
      const reflection = gain(0.15, warmth);
      const echo = context.createDelay();
      echo.delayTime.value = delaySeconds;
      if (typeof context.createStereoPanner === 'function') {
        const panner = context.createStereoPanner();
        panner.pan.value = pan;
        echo.connect(panner).connect(reflection);
      } else {
        echo.connect(reflection);
      }
      chords.connect(echo);
    }
    airGain = gain(0, ambience);
    const air = context.createBufferSource();
    air.buffer = makeNoise(context, 4, true);
    air.loop = true;
    air.connect(filter('lowpass', 220, airGain));
    air.start();
    noise = makeNoise(context, 0.65);
    ready = true;
    nextChord = context.currentTime;
  }

  function unlock() {
    quietly(() => {
      const AudioContext = page?.AudioContext ?? page?.webkitAudioContext;
      if (!AudioContext) return;
      if (!ready) {
        try {
          initialize(AudioContext);
        } catch (error) {
          context?.close().catch(() => {});
          context = undefined;
          throw error;
        }
        moodLevels();
        masterLevel();
      }
      if (context.state !== 'running') context.resume().catch(() => {});
    });
  }

  function setEnabled(value) {
    const enabled = Boolean(value);
    if (store.audioEnabled === enabled) return;
    store.audioEnabled = enabled;
    if (enabled) unlock();
    quietly(masterLevel);
  }

  function setShotMood(nextMotif, count = 0, dark = false) {
    const changed = nextMotif !== motif;
    if (!changed && count === tradedCount && Boolean(dark) === lightsOut) return;
    motif = nextMotif;
    tradedCount = Math.max(0, Math.min(5, count));
    lightsOut = Boolean(dark);
    quietly(() => {
      if (!ready) return;
      if (changed) {
        chordIndex = tradedCount;
        nextChord = Math.min(nextChord, context.currentTime + 1.1);
      }
      moodLevels();
    });
  }

  function envelope(destination, start, peak, attack, hold, release) {
    const node = gain(0, destination);
    node.gain.setValueAtTime(0, start);
    node.gain.linearRampToValueAtTime(peak, start + attack);
    const tail = start + attack + hold;
    node.gain.setValueAtTime(peak, tail);
    node.gain.setTargetAtTime(0, tail, release / 5);
    node.gain.setValueAtTime(0, tail + release);
    return node;
  }

  function tone(destination, start, pitch, level, attack, hold, release, type = 'sine', endPitch = pitch) {
    const voice = context.createOscillator();
    const shape = envelope(destination, start, level, attack, hold, release);
    const end = start + attack + hold + release;
    voice.type = type;
    voice.frequency.setValueAtTime(pitch, start);
    if (endPitch !== pitch) voice.frequency.exponentialRampToValueAtTime(endPitch, end);
    voice.connect(shape);
    voice.onended = () => shape.disconnect();
    voice.start(start);
    voice.stop(end);
    return voice;
  }

  function brush(destination, start, level, cutoff, duration, attack = 0.003, lowCut = 0) {
    const source = context.createBufferSource();
    const shape = envelope(destination, start, level, attack, 0, duration - attack);
    const soft = filter('lowpass', cutoff, shape);
    const input = lowCut ? filter('highpass', lowCut, soft) : soft;
    source.buffer = noise;
    source.connect(input);
    source.onended = () => {
      if (input !== soft) input.disconnect();
      soft.disconnect();
      shape.disconnect();
    };
    source.start(start, Math.random() * (noise.duration - duration), duration);
  }

  function play(effect) {
    quietly(() => {
      if (ready && context.state === 'running' && focused && store.audioEnabled) effect(context.currentTime);
    });
  }

  function stamp(now, approved) {
    brush(foley, now, 0.24, approved ? 890 : 530, 0.12);
    tone(foley, now, approved ? 138 : 114, 0.12, 0.005, 0, 0.15, 'sine', 58);
    brush(foley, now + 0.025, 0.085, 325, 0.11);
  }

  function stopRing() {
    if (ringGain) fade(ringGain, 0, 0.085);
  }

  function onBlur() {
    focused = false;
    quietly(masterLevel);
  }

  function onFocus() {
    focused = true;
    quietly(masterLevel);
  }

  page?.addEventListener('blur', onBlur);
  page?.addEventListener('focus', onFocus);

  return {
    unlock,
    setEnabled,
    toggle() {
      setEnabled(!store.audioEnabled);
      return store.audioEnabled;
    },
    isEnabled: () => Boolean(store.audioEnabled),
    setShotMood,
    playHover() {
      play((now) => {
        const variation = WOOD_VARIANTS[hoverIndex++ % WOOD_VARIANTS.length];
        brush(ui, now, 0.065, 1430 * variation, 0.038);
        tone(ui, now, 460 * variation, 0.022, 0.003, 0, 0.041, 'sine', 330);
      });
    },
    playTap() {
      play((now) => {
        const variation = WOOD_VARIANTS[tapIndex++ % WOOD_VARIANTS.length];
        brush(ui, now, 0.135, 1820 * variation, 0.072);
        tone(ui, now, 305 * variation, 0.058, 0.004, 0, 0.074, 'sine', 181);
      });
    },
    playFlip() {
      play((now) => {
        brush(foley, now, 0.29, 1260, 0.26, 0.085, 165);
        brush(foley, now + 0.105, 0.105, 790, 0.26, 0.043, 82);
      });
    },
    playRing() {
      play((now) => {
        stopRing();
        ringGain = gain(1, foley);
        const bus = ringGain;
        const lowpass = filter('lowpass', 2800, bus);
        const band = filter('highpass', 320, lowpass);
        const mattress = filter('lowpass', 205, bus);
        let lastVoice;
        for (const offset of [0.035, 1.84]) {
          tone(band, now + offset, 440, 0.049, 0.065, 0.72, 0.24);
          tone(band, now + offset, 480, 0.041, 0.065, 0.72, 0.24);
          lastVoice = tone(mattress, now + offset, 118, 0.018, 0.045, 0.88, 0.135, 'triangle');
        }
        lastVoice.addEventListener('ended', () => {
          mattress.disconnect();
          band.disconnect();
          lowpass.disconnect();
          bus.disconnect();
          if (ringGain === bus) ringGain = undefined;
        }, { once: true });
      });
    },
    playHangup() {
      quietly(() => { if (ready) stopRing(); });
      play((now) => {
        tone(foley, now, 620, 0.035, 0.012, 0.025, 0.14);
        tone(foley, now + 0.102, 425, 0.031, 0.014, 0.018, 0.17);
      });
    },
    playDenied() { play((now) => stamp(now, false)); },
    playApproved(isFinal) {
      play((now) => {
        stamp(now, true);
        const notes = isFinal ? [53, 60, 64] : [65, 69, 76];
        notes.forEach((note, index) => {
          const onset = now + 0.047 + index * 0.04;
          const level = (isFinal ? 0.024 : 0.055) / (1 + index * 0.45);
          tone(foley, onset, hz(note), level, 0.048, 0.028, 1.12);
          tone(foley, onset, hz(note) * 2.01, level * 0.19, 0.022, 0.008, 0.42);
        });
      });
    },
    playCameraClick(attempt) {
      play((now) => {
        brush(foley, now, 0.32, 3470, 0.012, 0.0011, 470);
        if (attempt === 1) {
          for (const offset of [0.024, 0.043, 0.066]) {
            brush(foley, now + offset, 0.077, 1680, 0.011, 0.0018, 400);
          }
          tone(foley, now + 0.024, 394, 0.015, 0.009, 0.026, 0.045, 'triangle', 281);
        }
      });
    },
    playLampOff() {
      play((now) => {
        brush(foley, now, 0.31, 2890, 0.018, 0.001, 350);
        tone(foley, now, 620, 0.055, 0.0015, 0, 0.0165, 'sine', 298);
      });
      setShotMood(motif, tradedCount, true);
    },
    restart() {
      quietly(() => { if (ready) stopRing(); });
      setShotMood('dorm', 0, false);
      chordIndex = 0;
    },
    update(dt) {
      quietly(() => {
        if (!ready || context.state !== 'running' || !focused || !store.audioEnabled || lightsOut) return;
        const progression = PROGRESSIONS[motif];
        const now = context.currentTime;
        if (!progression || now < nextChord) return;
        const notes = progression[chordIndex++ % progression.length];
        const level = motif === 'exchange5' ? 0.039 : 0.046;
        notes.forEach((note, index) => {
          const pitch = hz(note);
          const start = now + 0.025 + index * 0.038;
          tone(chords, start, pitch, level, 0.8, 2.3, 3.8);
          tone(chords, start, pitch * 1.0026, level * 0.22, 0.9, 2.2, 3.8, 'triangle');
        });
        nextChord = now + (motif === 'exchange5' ? 7.8 : 6.4 + (chordIndex % 3) * 0.45);
      });
    },
    dispose() {
      quietly(() => {
        page?.removeEventListener('blur', onBlur);
        page?.removeEventListener('focus', onFocus);
        if (ready) fade(master, 0, 0);
        context?.close().catch(() => {});
      });
      disposed = true;
    },
  };
}
