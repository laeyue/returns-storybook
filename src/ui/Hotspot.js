import { damp } from '../core/math.js';

export class Hotspot {
  constructor(element, cursor, reducedMotion) {
    this.element = element;
    this.cursor = cursor;
    this.reducedMotion = reducedMotion;
    this.disc = element.querySelector('.hotspot-disc');
    this.ring = element.querySelector('svg');
    this.caption = element.querySelector('.hotspot-caption');
    this.active = false;
    this.visible = false;
    this.x = this.y = this.offsetX = this.offsetY = 0;
    element.addEventListener('pointerenter', () => cursor.enter());
    element.addEventListener('pointerleave', () => cursor.leave());
    element.addEventListener('click', () => this.action?.());
  }

  setPosition(x, y, visible) {
    this.visible = Boolean(this.active && visible && Number.isFinite(x) && Number.isFinite(y));
    this.element.hidden = !this.visible;
    if (!this.visible) {
      this.cursor.leave();
      return;
    }
    this.x = x;
    this.y = y;
    this.element.style.translate = `${x}px ${y}px`;
    this.element.style.setProperty('--hotspot-x', `${x}px`);
  }

  show(label, action, anchor) {
    this.active = true;
    this.caption.textContent = label;
    this.element.dataset.anchor = anchor;
    this.action = action;
  }

  hide() {
    this.active = false;
    this.action = null;
    this.setPosition(0, 0, false);
  }

  update(dt) {
    if (!this.visible) return;
    const dx = this.cursor.targetX - this.x;
    const dy = this.cursor.targetY - this.y;
    const attracted = this.cursor.enabled && this.cursor.visible && !this.reducedMotion && Math.hypot(dx, dy) < 74;
    this.offsetX = damp(this.offsetX, attracted ? dx : 0, 12, dt);
    this.offsetY = damp(this.offsetY, attracted ? dy : 0, 12, dt);
    this.disc.style.translate = `${this.offsetX * 0.1}px ${this.offsetY * 0.1}px`;
    this.ring.style.translate = `${this.offsetX * 0.21}px ${this.offsetY * 0.21}px`;
  }
}
