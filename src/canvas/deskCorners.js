import { h } from '@lilos/sdk';

const CORNERS = ['top-right', 'top-left'];

/**
 * Elements that system apps fix in a corner of the desk (since lilOS 1.57.0): they do not follow
 * pan and zoom, they stay above the wallpaper and the desk's background and below the items and the
 * windows (the layer is the first thing in the desk after the wallpaper). Several in the same
 * corner stack downwards in the order they come. A pointer pressed on one of them is theirs: the
 * desk does not start a selection or a pan from it.
 *
 *   deskCorners.add(element, { corner: 'top-right' | 'top-left', id }) → { remove() }
 *
 * mountDeskCorners(canvas) puts the layer in the desk (system.js); what comes before waits for it.
 */
const layers = Object.fromEntries(CORNERS.map(c => [c, h('div', { class: `desk-corner desk-corner-${c}` })]));
const items = new Map();   // id → element

for (const layer of Object.values(layers)) {
  layer.addEventListener('pointerdown', e => { if (e.target !== layer) e.stopPropagation(); });
  layer.addEventListener('contextmenu', e => { if (e.target !== layer) e.stopPropagation(); });
  layer.addEventListener('dblclick', e => { if (e.target !== layer) e.stopPropagation(); });
}

export function mountDeskCorners(canvas) {
  const wallpaper = canvas.el.querySelector(':scope > .canvas-wallpaper');
  const nodes = Object.values(layers);
  if (wallpaper) wallpaper.after(...nodes);
  else canvas.el.prepend(...nodes);
}

export const deskCorners = {
  add(element, { corner = 'top-right', id } = {}) {
    if (!(element instanceof Element)) throw new TypeError('deskCorners.add: serve un elemento');
    if (!CORNERS.includes(corner)) throw new RangeError(`deskCorners.add: angolo sconosciuto ${corner}`);
    const key = typeof id === 'string' && id ? id : `corner-${items.size + 1}-${Date.now()}`;
    items.get(key)?.remove();
    items.set(key, element);
    layers[corner].append(element);
    return {
      remove() {
        if (items.get(key) !== element) return;
        items.delete(key);
        element.remove();
      },
    };
  },
};
