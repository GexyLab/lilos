import { h } from '@lilos/sdk';

/**
 * The buttons that system apps put in the notification area of the taskbar (since lilOS 1.57.0),
 * between the network transfers and the notifications' bell, in the order they come. The app makes
 * the element (usually a button with class 'tb-bg') and keeps it up to date; lilOS only places it.
 * One per id: adding again with the same id takes the place of the old one.
 *
 *   tray.add(element, { id }) → { remove() }
 *
 * `slot` is the container the taskbar mounts (Taskbar.js).
 */
export const slot = h('div', { class: 'tb-app-tray' });
const items = new Map();   // id → element

export const tray = {
  add(element, { id } = {}) {
    if (!(element instanceof Element)) throw new TypeError('tray.add: serve un elemento');
    const key = typeof id === 'string' && id ? id : `item-${items.size + 1}-${Date.now()}`;
    items.get(key)?.remove();
    items.set(key, element);
    element.dataset.trayId = key;
    slot.append(element);
    return {
      remove() {
        if (items.get(key) !== element) return;
        items.delete(key);
        element.remove();
      },
    };
  },
};
