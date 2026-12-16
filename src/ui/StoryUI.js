import { renderTrades } from './Ending.js';

const narrative = (text) => ({ kind: 'line', speaker: 'narrative', text });

function element(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export class StoryUI {
  constructor(director, hotspot) {
    this.director = director;
    this.store = director.store;
    this.hotspot = hotspot;
    this.root = document.querySelector('#story');
    this.deck = document.querySelector('#story-deck');
    this.interactive = document.querySelector('#story-interactive');
    this.prompt = document.querySelector('#story-advance');
    this.drawer = document.querySelector('#return-slip-drawer');
    this.slipButton = document.querySelector('#btn-slip');
    this.slipTrades = document.querySelector('#slip-trades');
    this.slipTranscript = document.querySelector('#slip-transcript');
    this.prompt.addEventListener('click', () => this.advance());
    document.querySelector('#slip-close').addEventListener('click', () => this.setDrawer(false));
    this.root.addEventListener('click', (event) => {
      if (!event.target.closest('button, a, #return-slip-drawer')) this.advance();
    });
    this.queue = [];
    this.anchor = null;
    this.breath = null;
    this.stampTimer = null;
    this.mode = 'idle';
  }

  mount(shot) {
    this.shot = shot;
    this.queue = [...shot.steps];
    this.breath = null;
    this.deck.replaceChildren();
    this.stampTimer = null;
    this.setDrawer(false, false);
    this.refreshSlip();
    this.next();
  }

  clearInteractive() {
    this.interactive.replaceChildren();
    this.anchor = null;
    this.hotspot.hide();
    this.root.classList.remove('has-interactive');
  }

  setPrompt(label) {
    this.prompt.hidden = !label;
    this.prompt.textContent = label ?? '';
  }

  advance() {
    if (!this.director.canRead() || !this.drawer.hidden) return;
    if (this.breath) {
      this.finishBreath();
      return;
    }
    if (this.mode === 'end') {
      if (this.shot.id === 8) this.director.showEnding();
      else this.director.goToShot(this.shot.id + 1);
      return;
    }
    if (this.mode === 'read') this.next();
  }

  next() {
    const restoreFocus = this.root.contains(document.activeElement);
    this.clearInteractive();
    this.setPrompt(null);
    const step = this.queue.shift();
    this.mode = 'action';
    if (!step) {
      this.mode = 'end';
      this.setPrompt(this.shot.id === 8 ? 'View return receipt' : 'Next scene →');
    } else {
      if (step.kind !== 'line') this.root.classList.add('has-interactive');
      this.applyDetails(step);
      switch (step.kind) {
        case 'line': this.line(step); break;
        case 'adCard': this.ad(step); break;
        case 'choice': this.choice(step); break;
        case 'exchange': this.exchange(step); break;
        case 'cameraInteract': this.camera(step); break;
      }
    }
    if (restoreFocus) this.focusCurrent();
  }

  focusCurrent() {
    const control = this.prompt.hidden ? this.interactive.querySelector('button') : this.prompt;
    control?.focus({ preventScroll: true });
  }

  applyDetails(step) {
    if (step.clock) this.director.setClock(step.clock);
    if (step.effect === 'slipFocus') this.director.webgl.setMemoryFocusMode('slip');
    if (step.effect === 'settleBlurry') this.director.webgl.setMemoryFocusMode('blurry');
  }

  addLine(step, animateBreath = false) {
    const { speaker, text, isMemory, effect } = step;
    const card = element('div', `story-line speaker-${speaker}`);
    if (isMemory) card.classList.add('memory-line');
    if (effect === 'slipFocus') card.classList.add('memory-slip');
    if (speaker === 'man' || speaker === 'you') {
      card.append(element('span', 'speaker-label', speaker === 'man' ? 'On the line' : 'You'));
    }
    const copy = element('p', 'line-copy');
    card.append(copy);
    const wait = step.waitMs ?? (speaker === 'man' ? 420 : 0);
    if (animateBreath && wait > 0 && !this.store.reducedMotion) {
      const dots = element('span', 'breath');
      dots.setAttribute('aria-hidden', 'true');
      for (let i = 0; i < 3; i++) dots.append(element('i', 'breath-dot'));
      copy.append(dots);
      this.breath = { remaining: wait / 1000, copy, step };
    } else {
      copy.textContent = text;
      this.record(step);
    }
    if (this.deck.childElementCount === 3) this.deck.firstElementChild.remove();
    this.deck.append(card);
  }

  record({ speaker, text }) {
    const entry = { shotIndex: this.shot.id, speaker, text };
    this.store.transcript.push(entry);
    if (!this.drawer.hidden) this.appendTranscript(entry);
  }

  finishBreath() {
    const { copy, step } = this.breath;
    this.breath = null;
    copy.textContent = step.text;
    this.record(step);
    this.showReadPrompt();
  }

  showReadPrompt() {
    this.mode = this.queue.length ? 'read' : 'end';
    this.setPrompt(this.queue.length ? 'Continue' : (this.shot.id === 8 ? 'View return receipt' : 'Next scene →'));
  }

  line(step) {
    this.mode = 'read';
    this.addLine(step, true);
    if (this.breath) this.setPrompt('Continue');
    else this.showReadPrompt();
  }

  ad(step) {
    const card = element('article', 'interactive-card ad-card');
    card.append(element('h2', '', step.headline));
    for (const copy of step.lines) card.append(element('p', '', copy));
    card.append(element('p', 'ad-number', step.phoneNumber));
    this.interactive.append(card);
    this.showReadPrompt();
  }

  actionButton(label, handler) {
    const button = element('button', 'action-button', label);
    button.type = 'button';
    button.addEventListener('click', () => {
      if (this.mode === 'action' && this.director.canRead() && this.drawer.hidden) handler();
    });
    return button;
  }

  setAnchor(step, action, label, handler) {
    const anchor = step.anchor ?? this.shot.anchor;
    if (!anchor || (anchor.action && anchor.action !== action)) return;
    this.anchor = anchor.id ?? anchor;
    this.hotspot.show(label, () => {
      if (this.mode === 'action' && this.director.canRead() && this.drawer.hidden) handler();
    }, this.anchor);
  }

  choice(step) {
    const tray = element('div', 'choice-tray');
    for (const option of step.options) {
      const choose = () => {
        this.director.performChoice(option.effect);
        if (!option.spokenText) {
          if (option.effect === 'ring' && !this.queue.length) {
            this.director.goToShot(this.shot.id + 1);
          } else {
            this.next();
          }
          return;
        }
        this.clearInteractive();
        this.addLine({ speaker: 'you', text: option.spokenText });
        this.showReadPrompt();
        this.focusCurrent();
      };
      tray.append(this.actionButton(option.label, choose));
      this.setAnchor(step, option.effect, option.label, choose);
    }
    this.interactive.append(tray);
  }

  exchange(step) {
    const card = element('article', 'interactive-card exchange-card');
    const offers = element('div', 'offers');
    const stamp = element('div', 'stamp', '');
    stamp.setAttribute('role', 'status');
    card.append(element('p', 'card-caption', 'Available exchanges'),
      element('h2', '', step.askedTitle), element('p', 'exchange-request', step.askedSummary), offers, stamp);
    this.interactive.append(card);

    const resolve = (option) => {
      this.mode = 'stamp';
      stamp.className = `stamp ${option.status}`;
      stamp.textContent = option.status.toUpperCase();
      const denied = option.status === 'denied';
      if (denied) this.director.denyTrade();
      else this.director.approveTrade(step, option);

      if (denied && !step.advanceOnDenied) {
        card.classList.remove('shake');
        void card.offsetWidth;
        card.classList.add('shake');
        this.mode = 'action';
        return;
      }
      offers.querySelectorAll('button').forEach((button) => { button.disabled = true; });
      this.queue.unshift(...(denied ? option.afterDeniedLines ?? [] : option.afterApprovedLines ?? []));
      this.stampTimer = this.store.reducedMotion ? 0 : 0.42;
      if (this.stampTimer === 0) this.finishStamp();
    };

    for (const option of step.options) {
      offers.append(this.actionButton(option.label, () => {
        if (!option.requiresConfirm) {
          resolve(option);
          return;
        }
        this.director.armFinal();
        const warning = element('p', 'confirm-warning', option.confirmPrompt ?? 'FINAL EXCHANGE · THIS CANNOT BE UNDONE.');
        const confirm = this.actionButton('Confirm final exchange', () => resolve(option));
        offers.replaceChildren(warning, confirm);
        confirm.focus();
      }));
    }
  }

  finishStamp() {
    this.stampTimer = null;
    this.showReadPrompt();
    if (this.drawer.hidden) this.focusCurrent();
  }

  camera(step) {
    const attempt = step.attempt ?? 0;
    const label = step.prompts[attempt];
    const press = () => {
      this.director.pressCamera(attempt + 1);
      const responses = step.responses[attempt].map((response) => typeof response === 'string' ? narrative(response) : response);
      if (attempt + 1 < step.prompts.length) responses.push({ ...step, attempt: attempt + 1 });
      this.queue.unshift(...responses);
      this.next();
    };
    const tray = element('div', 'choice-tray');
    tray.append(this.actionButton(label, press));
    this.interactive.append(tray);
    this.setAnchor(step, 'cameraClick', label, press);
  }

  appendTranscript({ shotIndex, speaker, text }) {
    const line = element('p', `transcript-${speaker}`, text);
    if (speaker === 'man' || speaker === 'you') {
      line.prepend(element('strong', 'transcript-speaker', speaker === 'man' ? 'On the line · ' : 'You · '));
    }
    if (Number(this.slipTranscript.lastElementChild?.dataset.shot) !== shotIndex) {
      const section = element('section', 'transcript-scene');
      section.dataset.shot = shotIndex;
      section.append(element('h4', '', this.director.shots[shotIndex].title));
      this.slipTranscript.append(section);
    }
    this.slipTranscript.lastElementChild.append(line);
  }

  refreshSlip() {
    this.slipButton.textContent = `RETURN SLIP · ${this.store.tradedCount}/5`;
    if (this.drawer.hidden) return;
    renderTrades(this.slipTrades, this.store.exchanges);
    this.slipTrades.hidden = !this.store.exchanges.length;
    this.slipTranscript.replaceChildren();
    for (const entry of this.store.transcript) this.appendTranscript(entry);
  }

  setDrawer(open, focus = true) {
    this.drawer.hidden = !open;
    this.slipButton.setAttribute('aria-expanded', String(open));
    if (open) {
      this.refreshSlip();
      this.drawer.scrollTop = 0;
      document.querySelector('#slip-close').focus();
    } else if (focus) {
      this.slipButton.focus();
    }
  }

  update(dt) {
    if (this.breath && (this.breath.remaining -= dt) <= 0) this.finishBreath();
    if (this.stampTimer !== null && (this.stampTimer -= dt) <= 0) this.finishStamp();
  }
}
