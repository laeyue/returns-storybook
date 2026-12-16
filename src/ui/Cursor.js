import { damp } from '../core/math.js';

export class Cursor {
  constructor(element, reducedMotion) {
    this.element = element;
    this.enabled = !reducedMotion && matchMedia('(hover: hover) and (pointer: fine)').matches;
    this.x = this.y = this.targetX = this.targetY = this.angle = this.targetAngle = this.opacity = 0;
    this.scale = 1;
    this.visible = false;
    this.focused = false;
  }

  move(x, y) {
    if (!this.visible) {
      this.x = this.targetX = x;
      this.y = this.targetY = y;
    }
    const dx = x - this.targetX;
    const dy = y - this.targetY;
    if (dx || dy) {
      const angle = Math.atan2(dy, dx);
      this.targetAngle = this.angle + Math.atan2(Math.sin(angle - this.angle), Math.cos(angle - this.angle));
    }
    this.targetX = x;
    this.targetY = y;
    this.visible = true;
  }

  enter() { this.focused = true; }
  leave() { this.focused = false; }

  update(dt) {
    if (!this.enabled) return;
    this.x = damp(this.x, this.targetX, 24, dt);
    this.y = damp(this.y, this.targetY, 24, dt);
    this.angle = damp(this.angle, this.targetAngle, 20, dt);
    this.opacity = damp(this.opacity, this.visible ? (this.focused ? 0.35 : 0.9) : 0, 18, dt);
    this.scale = damp(this.scale, this.focused ? 4 : 1, 16, dt);
    const squeeze = Math.min(0.95, Math.hypot(this.targetX - this.x, this.targetY - this.y) / 65);
    this.element.style.opacity = this.opacity;
    this.element.style.transform = `translate3d(${this.x}px,${this.y}px,0) translate(-50%,-50%) rotate(${this.angle}rad) scale(${this.scale * (1 + squeeze)},${this.scale * (1 - 0.25 * squeeze)})`;
  }
}
