import { GooButton } from './GooButton.js';

export function renderTrades(list, exchanges) {
  list.replaceChildren();
  for (const { id, asked, given } of exchanges) {
    const item = document.createElement('li');
    item.value = id;
    for (const [label, value] of [['Requested', asked], ['Given', given]]) {
      const row = document.createElement('p');
      const key = document.createElement('strong');
      key.textContent = label;
      row.append(key, value);
      item.append(row);
    }
    list.append(item);
  }
}

export class Ending {
  constructor(store, onRestart, onAbout) {
    this.store = store;
    this.element = document.querySelector('#ending');
    this.list = document.querySelector('#receipt-trades');
    this.toast = document.querySelector('#receipt-toast');
    this.cta = new GooButton(document.querySelector('#ending-restart'), 'Read again', 'Reopen', onRestart, store.reducedMotion);
    document.querySelector('#ending-about').addEventListener('click', onAbout);
    document.querySelector('#copy-receipt').addEventListener('click', () => this.copy());
  }

  show() {
    renderTrades(this.list, this.store.exchanges);
    this.toast.textContent = '';
    this.element.hidden = false;
    this.element.scrollTop = 0;
    const title = document.querySelector('#ending-title');
    title.tabIndex = -1;
    title.focus({ preventScroll: true });
    this.cta.setVisible(true);
  }

  hide() {
    this.element.hidden = true;
    this.cta.setVisible(false);
  }

  async copy() {
    const trades = this.store.exchanges.map(({ id, asked, given }) => `${id}. Requested: ${asked}\nGiven: ${given}`);
    const text = ['RETURNS — RETURN RECEIPT', 'DEC 25 · 12:00 AM', ...trades].join('\n\n');
    try {
      await navigator.clipboard.writeText(text);
      this.toast.textContent = 'Receipt copied.';
    } catch {
      const field = document.createElement('textarea');
      field.value = text;
      field.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none';
      this.element.append(field);
      field.select();
      let copied = false;
      try { copied = document.execCommand('copy'); } catch { /* Clipboard unavailable. */ }
      field.remove();
      this.toast.textContent = copied ? 'Receipt copied.' : 'Clipboard unavailable.';
      document.querySelector('#copy-receipt').focus();
    }
  }
}
