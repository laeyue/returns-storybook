import { Blob } from './Blob.js';

export class About {
  constructor(onClose, reducedMotion) {
    this.element = document.querySelector('#about');
    this.close = document.querySelector('#about-close');
    this.what = document.querySelector('#about-what');
    this.credits = document.querySelector('#about-credits');
    this.note = document.querySelector('#about-note');
    this.colophon = document.querySelector('#about-colophon');
    this.blobs = [new Blob(this.what, 0, reducedMotion), new Blob(this.credits, 2.1, reducedMotion)];
    this.what.addEventListener('click', () => this.select(false));
    this.credits.addEventListener('click', () => this.select(true));
    this.close.addEventListener('click', onClose);
    this.element.addEventListener('cancel', (event) => {
      event.preventDefault();
      onClose();
    });
    this.element.addEventListener('click', (event) => {
      if (event.target === this.element) onClose();
    });
  }

  show() {
    this.select(false);
    this.element.showModal();
    this.close.focus();
  }

  hide() { this.element.close(); }

  select(credits) {
    this.note.hidden = credits;
    this.colophon.hidden = !credits;
    this.what.setAttribute('aria-pressed', String(!credits));
    this.credits.setAttribute('aria-pressed', String(credits));
  }

  update(dt) {
    if (this.element.open) this.blobs.forEach((blob) => blob.update(dt));
  }
}
