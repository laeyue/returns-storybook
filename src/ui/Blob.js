const NS = 'http://www.w3.org/2000/svg';

export class Blob {
  constructor(button, phase = 0, reducedMotion = false) {
    this.button = button;
    this.phase = phase;
    this.reducedMotion = reducedMotion;
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 108 60');
    svg.setAttribute('aria-hidden', 'true');
    this.path = document.createElementNS(NS, 'path');
    svg.append(this.path);
    button.prepend(svg);
    this.update(0);
  }

  update(dt) {
    if (!this.reducedMotion) this.phase += dt * (this.button.matches(':hover') ? 1.7 : 0.75);
    const points = Array.from({ length: 6 }, (_, i) => {
      const angle = i * Math.PI / 3;
      const radius = 1 + 0.10 * Math.sin(this.phase + i * 2.3) + 0.05 * Math.cos(this.phase * 1.7 - i);
      return [54 + Math.cos(angle) * 48 * radius, 30 + Math.sin(angle) * 27 * radius];
    });
    const midpoint = (a, b) => a.map((value, i) => ((value + b[i]) / 2).toFixed(2)).join(' ');
    let path = `M ${midpoint(points[5], points[0])}`;
    for (let i = 0; i < 6; i++) path += ` Q ${points[i].join(' ')} ${midpoint(points[i], points[(i + 1) % 6])}`;
    this.path.setAttribute('d', path + ' Z');
  }
}
