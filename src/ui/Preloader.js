import { damp } from '../core/math.js';

export class Preloader {
  constructor(onComplete) {
    this.element = document.querySelector('#preloader');
    this.percent = document.querySelector('#preloader-percent');
    this.bar = document.querySelector('#preloader-bar');
    this.onComplete = onComplete;
    this.elapsed = 0;
    this.progress = 0;
    this.done = false;
    this.ready = false;
  }

  update(dt) {
    if (this.done) return;
    this.elapsed += dt;
    const target = this.ready ? 1 : 0.85;
    this.progress = Math.min(this.progress + dt * 1.65, damp(this.progress, target, 7, dt));
    this.draw(Math.floor(this.progress * 100));
    if (!this.ready || this.elapsed < 0.9 || this.progress < 0.993) return;
    this.done = true;
    this.draw(100);
    this.element.classList.add('preloader-done');
    this.onComplete();
    setTimeout(() => { this.element.hidden = true; }, 380);
  }

  draw(percent) {
    this.percent.textContent = `${percent}%`;
    this.bar.style.transform = `scaleY(${percent / 100})`;
  }
}
