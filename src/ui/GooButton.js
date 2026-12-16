import { gsap } from 'gsap';

export class GooButton {
  constructor(container, label, hoverLabel, action, reducedMotion) {
    this.button = document.createElement('button');
    this.button.className = 'goo-button';
    this.button.setAttribute('aria-label', label);
    this.button.innerHTML = `
      <svg viewBox="0 0 226 112" width="226" height="112" aria-hidden="true">
        <g fill="#dd984b" filter="url(#goo)">
          <ellipse cx="113" cy="72" rx="58" ry="19"/>
          <circle class="droplet" cx="52" cy="71" r="10"/><circle class="droplet" cx="78" cy="80" r="12"/>
          <circle class="droplet" cx="113" cy="84" r="12"/><circle class="droplet" cx="148" cy="80" r="12"/>
          <circle class="droplet" cx="174" cy="71" r="10"/>
        </g>
        <path d="M66 52C76 28 150 26 160 51l-2 13c-1 5-5 6-9 4l-16-7c-4-2-5-4-3-8l2-5c-11-4-26-4-38 0l3 6c1 3 0 6-4 8l-16 7c-5 2-9 0-10-5Z" fill="#31221d" stroke="#fbd998"/>
        <path d="M74 49c15-16 63-20 77-3M72 61l15-7m52 0 14 7" fill="none" stroke="#a97652" stroke-linecap="round"/>
        <path class="hero-spark" d="M113 20v12m-6-6h12" stroke="#e6ab68" stroke-width="1.5" stroke-linecap="round"/>
      </svg>
      <span class="goo-label" aria-hidden="true"><span><span></span><span></span></span></span>`;
    const labels = this.button.querySelector('.goo-label > span').children;
    labels[0].textContent = label;
    labels[1].textContent = hoverLabel;
    container.append(this.button);
    this.button.addEventListener('click', action);
    this.setVisible = () => {};
    if (reducedMotion) return;
    const droplets = this.button.querySelectorAll('.droplet');
    const pool = gsap.to(droplets, {
      y: (index) => (index % 2 ? 7 : -8), x: (index) => (index - 2) * 3,
      duration: 1.5, ease: 'sine.inOut', stagger: 0.16, repeat: -1, yoyo: true, paused: true,
    });
    this.setVisible = (visible) => pool.paused(!visible);
    this.button.addEventListener('pointerenter', () => gsap.fromTo(
      this.button.querySelector('.hero-spark'), { y: 7, opacity: 0 },
      { y: -8, opacity: 1, duration: 0.68, ease: 'bounce.out', overwrite: true },
    ));
  }
}
