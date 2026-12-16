import { GooButton } from './GooButton.js';
import { splitText } from './splitting.js';

export class Intro {
  constructor(onOpen, reducedMotion) {
    this.element = document.querySelector('#intro');
    this.cta = new GooButton(document.querySelector('#intro-open'), 'Open', 'Begin', onOpen, reducedMotion);
    splitText(this.element);
    const dust = document.querySelector('#intro-dust');
    for (let i = 0; i < 28; i++) {
      const sprite = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      sprite.setAttribute('viewBox', '0 0 12 12');
      sprite.innerHTML = i % 5 === 0
        ? '<path d="M6 0v12M0 6h12M2 2l8 8M10 2l-8 8" fill="none" stroke="currentColor" stroke-width=".7"/>'
        : '<circle cx="6" cy="6" r="2.2" fill="currentColor"/>';
      sprite.style.left = `${(i * 37 + 7) % 100}%`;
      sprite.style.top = `${(i * 53 + 19) % 100}%`;
      sprite.style.setProperty('--size', `${4 + i % 8}px`);
      sprite.style.setProperty('--drift', `${i % 2 ? 40 : -40}px`);
      sprite.style.animationDelay = `-${i * 0.69}s`;
      dust.append(sprite);
    }
  }

  show() {
    this.element.hidden = false;
    this.cta.setVisible(true);
    this.cta.button.focus({ preventScroll: true });
  }

  hide() {
    this.element.hidden = true;
    this.cta.setVisible(false);
  }
}
