export function splitText(root = document) {
  const selector = '[data-split="word"], [data-split="letter"]';
  const elements = root.matches?.(selector) ? [root] : root.querySelectorAll(selector);
  for (const element of elements) {
    if (element.dataset.splitReady) continue;
    element.dataset.splitReady = 'true';
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    let index = 0;
    for (const node of nodes) {
      const fragment = document.createDocumentFragment();
      for (const word of node.data.match(/\s+|\S+/gu) ?? []) {
        if (/^\s/u.test(word)) {
          fragment.append(word);
          continue;
        }
        const group = document.createElement('span');
        group.className = 'split-word';
        for (const value of element.dataset.split === 'letter' ? Array.from(word) : [word]) {
          const part = document.createElement('span');
          part.className = 'split-part';
          part.style.setProperty('--index', index++);
          part.textContent = value;
          group.append(part);
        }
        fragment.append(group);
      }
      node.replaceWith(fragment);
    }
  }
}
