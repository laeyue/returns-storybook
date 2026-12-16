import { gsap } from 'gsap';
import { store, STATUS } from './core/state.js';
import { SHOTS } from './data/storyData.js';
import { createWebGLApp } from './gl/WebGLApp.js';
import { createAudioManager } from './audio/AudioManager.js';
import { Cursor } from './ui/Cursor.js';
import { Hotspot } from './ui/Hotspot.js';
import { Preloader } from './ui/Preloader.js';
import { Intro } from './ui/Intro.js';
import { StoryUI } from './ui/StoryUI.js';
import { Ending } from './ui/Ending.js';
import { About } from './ui/About.js';

const find = (selector) => document.querySelector(selector);

class StoryDirector {
  constructor() {
    this.store = store;
    this.shots = SHOTS;
    this.isTransitioning = false;
    this.canvas = find('#app');
    this.webgl = createWebGLApp(this.canvas, store);
    this.audio = createAudioManager(store);
    this.cursor = new Cursor(find('#custom-cursor'), store.reducedMotion);
    this.hotspot = new Hotspot(find('#story-hotspot'), this.cursor, store.reducedMotion);
    this.story = new StoryUI(this, this.hotspot);
    this.intro = new Intro(() => this.open(), store.reducedMotion);
    this.ending = new Ending(store, () => this.restart(), () => this.openAbout());
    this.about = new About(() => this.closeAbout(), store.reducedMotion);
    this.preloader = new Preloader(() => {
      store.status = STATUS.INTRO;
      this.intro.show();
    });
    this.chrome = [find('.chrome-top'), find('.chrome-bottom')];
    this.clock = find('#hud-clock');
    this.call = find('#hud-call');
    this.audioButton = find('#btn-audio');
    this.qualityButton = find('#btn-quality');
    this.dots = SHOTS.map((shot) => {
      const dot = document.createElement('span');
      dot.title = shot.title;
      find('#progress-dots').append(dot);
      return dot;
    });
    if (!this.webgl.isAvailable()) {
      document.body.classList.add('without-webgl');
      this.qualityButton.hidden = true;
    }
    this.bind();
    this.resize();
    this.updateControls();
    this.preloader.ready = true;
    this.previousFrame = null;
    requestAnimationFrame(this.frame);
  }

  bind() {
    window.addEventListener('resize', () => this.resize());
    window.addEventListener('pointermove', (event) => this.movePointer(event), { passive: true });
    document.documentElement.addEventListener('pointerleave', () => this.clearPointer());
    window.addEventListener('blur', () => this.clearPointer());
    document.addEventListener('pointerover', (event) => {
      const button = event.target.closest('button');
      if (button && !button.disabled && !button.contains(event.relatedTarget)) this.audio.playHover();
    });
    this.audioButton.addEventListener('click', () => {
      if (!this.canRead()) return;
      void this.audio.unlock();
      this.audio.toggle();
      this.updateControls();
    });
    this.qualityButton.addEventListener('click', () => {
      if (!this.canRead()) return;
      this.webgl.setQuality(store.quality === 'high' ? 'low' : 'high');
      this.audio.playTap();
      this.updateControls();
    });
    this.story.slipButton.addEventListener('click', () => {
      if (!this.canRead()) return;
      this.audio.playTap();
      this.story.setDrawer(this.story.drawer.hidden);
    });
    find('#btn-about').addEventListener('click', () => this.openAbout());
    document.addEventListener('keydown', (event) => {
      if (event.repeat && ['Enter', 'Space', 'ArrowRight'].includes(event.code)) {
        event.preventDefault();
        return;
      }
      if (!this.canRead()) return;
      if (event.key === 'Escape' && !this.story.drawer.hidden) {
        event.preventDefault();
        this.story.setDrawer(false);
        return;
      }
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || !this.story.drawer.hidden) return;
      if (!['Enter', 'Space', 'ArrowRight'].includes(event.code)) return;
      if (event.code !== 'ArrowRight' && event.target.closest?.('button, a, input, textarea, select')) return;
      event.preventDefault();
      this.story.advance();
    });
  }

  canRead() { return store.status === STATUS.STORY && !this.isTransitioning; }

  resize() {
    this.webgl.resize(this.canvas.clientWidth, this.canvas.clientHeight);
  }

  movePointer(event) {
    const mouse = event.pointerType === 'mouse';
    if (!mouse) this.clearPointer();
    if (!mouse || store.status === STATUS.ABOUT) return;
    const dt = this.pointer ? Math.max((event.timeStamp - this.pointer.time) / 1000, 0.008) : Infinity;
    const speed = this.pointer ? Math.hypot(event.clientX - this.pointer.x, event.clientY - this.pointer.y) / dt : 0;
    this.pointer = { x: event.clientX, y: event.clientY, time: event.timeStamp };
    this.cursor.move(event.clientX, event.clientY);
    if (!store.reducedMotion) {
      this.webgl.setPointer(event.clientX / store.rawWidth * 2 - 1, 1 - event.clientY / store.rawHeight * 2, speed);
    }
  }

  clearPointer() {
    this.pointer = null;
    this.cursor.visible = false;
    this.cursor.leave();
    this.webgl.setPointer(null, null);
  }

  updateControls() {
    const enabled = this.audio.isEnabled();
    this.audioButton.textContent = enabled ? 'AUDIO ON' : 'AUDIO OFF';
    this.audioButton.setAttribute('aria-pressed', String(enabled));
    this.qualityButton.textContent = `3D ${store.quality.toUpperCase()}`;
    this.qualityButton.setAttribute('aria-pressed', String(store.quality === 'high'));
    this.call.hidden = !(store.callActive || store.callEnded);
    this.call.textContent = store.callActive ? 'ON THE LINE' : 'CALL ENDED';
    this.call.classList.toggle('call-active', store.callActive);
  }

  setClock(clock) {
    this.clock.textContent = clock;
    this.clock.parentElement.firstChild.textContent = clock.endsWith('AM') ? 'DEC 25 · ' : 'DEC 24 · ';
  }

  mountShot(index, immediate) {
    const shot = SHOTS[index];
    store.shotIndex = index;
    this.setClock(shot.clock);
    this.dots.forEach((dot, i) => {
      dot.classList.toggle('visited', i <= index);
      if (i === index) dot.setAttribute('aria-current', 'step');
      else dot.removeAttribute('aria-current');
    });
    find('#progress-dots').setAttribute('aria-label', `Scene ${index + 1} of ${SHOTS.length} · ${shot.title}`);
    document.body.style.setProperty('--scene-color', shot.grade.bgColorHex);
    this.webgl.setShot(shot, immediate);
    this.audio.setShotMood(shot.motif, store.tradedCount, store.lightsOut);
    this.story.mount(shot);
    store.onShotBegin.dispatch(shot);
  }

  showStory(visible) {
    this.story.root.hidden = !visible;
    this.chrome.forEach((element) => { element.hidden = !visible; });
  }

  setTransition(active) {
    this.isTransitioning = active;
    document.body.classList.toggle('in-transition', active);
    this.story.root.inert = active;
    this.chrome.forEach((element) => { element.inert = active; });
  }

  duration(seconds) { return store.reducedMotion ? 0 : seconds; }

  open() {
    if (store.status !== STATUS.INTRO || this.isTransitioning) return;
    void this.audio.unlock();
    this.audio.playTap();
    this.enterStory(this.intro.element, () => this.intro.hide());
  }

  enterStory(cover, hideCover) {
    this.setTransition(true);
    cover.inert = true;
    this.mountShot(0, true);
    store.status = STATUS.STORY;
    store.transitionOpacity = 1;
    this.showStory(true);
    gsap.timeline({
      onComplete: () => {
        this.setTransition(false);
        store.onShotReady.dispatch(SHOTS[0]);
        this.story.focusCurrent();
      },
    })
      .to(cover, { opacity: 0, duration: this.duration(0.64), ease: 'power2.inOut', onComplete: () => {
        hideCover();
        cover.inert = false;
        cover.style.opacity = '';
      } }, 0)
      .to(store, { introRatio: 1, duration: this.duration(1.9), ease: 'power2.inOut' }, 0);
  }

  goToShot(index) {
    if (!this.canRead() || index !== store.shotIndex + 1 || !SHOTS[index]) return;
    this.setTransition(true);
    this.hotspot.hide();
    this.audio.playFlip();
    gsap.timeline({
      onComplete: () => {
        this.setTransition(false);
        store.onShotReady.dispatch(SHOTS[index]);
        this.story.focusCurrent();
      },
    })
      .to(store, { transitionOpacity: 0, borderSize: 44, duration: this.duration(0.65), ease: 'power2.in' })
      .call(() => this.mountShot(index, false))
      .to(store, { transitionOpacity: 1, borderSize: 15, duration: this.duration(0.75), ease: 'power2.out' });
  }

  performChoice(effect) {
    this.audio.playTap();
    switch (effect) {
      case 'ring':
        store.callActive = true;
        store.callEnded = false;
        this.audio.playRing();
        this.webgl.onRing();
        store.onRing.dispatch();
        break;
      case 'endCall':
        store.callActive = false;
        store.callEnded = true;
        this.audio.playHangup();
        this.webgl.onEndCall();
        store.onEndCall.dispatch();
        break;
      case 'lightsOff':
        store.lightsOut = true;
        document.body.classList.add('lights-out');
        this.audio.playLampOff();
        this.audio.setShotMood(SHOTS[store.shotIndex].motif, store.tradedCount, true);
        this.webgl.onLightsOff();
        store.onLightsOff.dispatch();
        break;
    }
    this.updateControls();
  }

  denyTrade() {
    this.audio.playDenied();
    this.webgl.onTradeDenied();
    store.onTradeDenied.dispatch();
  }

  armFinal() {
    this.audio.playTap();
    this.webgl.onArmFinal();
    store.onArmFinal.dispatch();
  }

  approveTrade(step, option) {
    const isFinal = step.exchangeNum === 5;
    store.exchanges.push({ id: step.exchangeNum, asked: step.askedSummary, given: option.label });
    store.tradedCount = store.exchanges.length;
    this.audio.playApproved(isFinal);
    this.audio.setShotMood(SHOTS[store.shotIndex].motif, store.tradedCount, store.lightsOut);
    this.webgl.onTradeApproved(store.tradedCount, isFinal);
    store.onTradeApproved.dispatch(store.tradedCount, isFinal);
    this.story.refreshSlip();
  }

  pressCamera(attempt) {
    this.audio.playCameraClick(attempt);
    this.webgl.onCameraClick(attempt);
    store.onCameraClick.dispatch(attempt);
  }

  showEnding() {
    if (!this.canRead()) return;
    this.setTransition(true);
    this.audio.playFlip();
    gsap.to(store, { introRatio: 0, duration: this.duration(1.2), ease: 'power2.inOut', onComplete: () => {
      this.showStory(false);
      store.status = STATUS.ENDING;
      this.ending.show();
      this.webgl.setSuspended(true);
      this.setTransition(false);
    } });
  }

  restart() {
    if (store.status !== STATUS.ENDING || this.isTransitioning) return;
    void this.audio.unlock();
    store.exchanges.length = 0;
    store.transcript.length = 0;
    Object.assign(store, { tradedCount: 0, callActive: false, callEnded: false, lightsOut: false,
      shotIndex: 0, introRatio: 0, transitionOpacity: 0, borderSize: 15 });
    document.body.classList.remove('lights-out');
    this.webgl.restart(SHOTS[0]);
    this.webgl.setSuspended(false);
    this.audio.restart();
    this.audio.playTap();
    this.updateControls();
    store.onRestart.dispatch();
    this.enterStory(this.ending.element, () => this.ending.hide());
  }

  openAbout() {
    if (!this.canRead() && store.status !== STATUS.ENDING) return;
    if (this.isTransitioning) return;
    this.beforeAbout = store.status;
    this.audio.playTap();
    this.clearPointer();
    store.status = STATUS.ABOUT;
    this.webgl.setSuspended(true);
    this.about.show();
  }

  closeAbout() {
    if (store.status !== STATUS.ABOUT) return;
    this.about.hide();
    store.status = this.beforeAbout;
    this.webgl.setSuspended(store.status === STATUS.ENDING);
  }

  frame = (now) => {
    const dt = this.previousFrame === null ? 0 : Math.max(0, Math.min((now - this.previousFrame) / 1000, 0.05));
    this.previousFrame = now;
    this.webgl.update(dt);
    this.audio.update(dt);
    this.cursor.update(dt);
    this.preloader.update(dt);
    if (this.canRead() && this.story.drawer.hidden && this.story.anchor) {
      const { x, y, visible } = this.webgl.getProjectedAnchor(this.story.anchor);
      this.hotspot.setPosition(x, y, visible);
    } else {
      this.hotspot.setPosition(0, 0, false);
    }
    this.hotspot.update(dt);
    if (this.canRead()) this.story.update(dt);
    this.about.update(dt);
    requestAnimationFrame(this.frame);
  };
}

new StoryDirector();
