/**
 * @template {unknown[]} Args
 * @returns {{
 *   add: (fn: (...args: Args) => void) => () => void,
 *   once: (fn: (...args: Args) => void) => () => void,
 *   remove: (fn: (...args: Args) => void) => void,
 *   dispatch: (...args: Args) => void
 * }}
 */
export function createSignal() {
  /** @type {Map<(...args: Args) => void, { once: boolean }>} */
  const listeners = new Map();

  /** @param {(...args: Args) => void} fn @param {boolean} once */
  function subscribe(fn, once) {
    const entry = listeners.get(fn) ?? { once };
    listeners.set(fn, entry);
    return () => {
      if (listeners.get(fn) === entry) listeners.delete(fn);
    };
  }

  return {
    add: (fn) => subscribe(fn, false),
    once: (fn) => subscribe(fn, true),
    remove: (fn) => { listeners.delete(fn); },
    dispatch: (...args) => {
      for (const [fn, entry] of [...listeners]) {
        if (listeners.get(fn) !== entry) continue;
        if (entry.once) listeners.delete(fn);
        fn(...args);
      }
    },
  };
}
