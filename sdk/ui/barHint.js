/**
 * The help box of the Ribbon's buttons: the pointer resting HINT_DELAY ms on a button shows, next to
 * the pointer, a small box with the button's name, its `tip` (what it does) and its keyboard shortcut.
 * Moving the pointer more than HINT_STILL px, a click, the wheel, a key, the context menu, a scroll,
 * the focus going away or leaving the bar take it away; touch never shows it. Internal: not exported
 * from the SDK, it may change with the bars.
 *
 *   const hint = barHint(bar.el, { find: e => button | null, describe: button => content | null });
 *   hint.hide(); hint.destroy();
 *
 * The box goes in the window the bar is in (its `.window`, else the page), so the bar's edges do
 * not cut it; it keeps the size of the bar's contents under the interface scale.
 */
import { h } from '../core/dom.js';

export const HINT_DELAY = 1000, HINT_STILL = 4, HINT_GAP = 14;

const HIDE_ON = ['pointerdown', 'wheel', 'keydown', 'contextmenu', 'dragstart', 'blur', 'scroll'];
const zoomOf = el => (typeof el?.currentCSSZoom === 'number' && el.currentCSSZoom > 0 ? el.currentCSSZoom : 1);

/**
 * host: the bar's element (its pointer events count). find: the pointer event → the button under the
 * pointer, or null. describe: that button → what the box shows (a Node or a text), or null for nothing.
 */
export function barHint(host, { find, describe }) {
  let hint = null;   // { el, timer, x, y, key }

  const hide = () => {
    if (!hint) return;
    clearTimeout(hint.timer);
    hint.el?.remove();
    hint = null;
  };

  const show = at => {
    if (hint !== at || !at.key.isConnected) return;
    const content = describe(at.key);
    if (!content) return;
    const layer = host.closest('.window') ?? document.body;
    const r = layer.getBoundingClientRect();
    const k = layer.offsetWidth ? r.width / layer.offsetWidth : 1;   // the layer's own scale (desk zoom)
    const z = zoomOf(host) / zoomOf(layer);                           // the bar's scale inside it (interface scale)
    const el = h('div', { class: 'mbar-hint', role: 'tooltip' }, content);
    el.style.zoom = String(z);
    layer.append(el);
    const er = el.getBoundingClientRect();
    const w = er.width / k, ht = er.height / k;
    const W = layer.clientWidth || innerWidth, H = layer.clientHeight || innerHeight;
    const px = (at.x - r.left) / k, py = (at.y - r.top) / k, gap = HINT_GAP * z;
    // below and to the right of the pointer; moved only as much as it must to stay inside
    const x = Math.max(4, Math.min(px + gap, W - 4 - w));
    let y = py + gap;
    if (y + ht > H - 4) y = py - gap - ht >= 4 ? py - gap - ht : Math.max(4, H - 4 - ht);
    // left and top of a zoomed element are in its own pixels
    el.style.left = `${Math.round(x / z)}px`;
    el.style.top = `${Math.round(y / z)}px`;
    at.el = el;
  };

  const move = e => {
    if (e.pointerType === 'touch') return;
    if (hint && Math.hypot(e.clientX - hint.x, e.clientY - hint.y) <= HINT_STILL) return;
    hide();
    const key = e.buttons ? null : find(e);
    if (!key) return;
    const at = { el: null, x: e.clientX, y: e.clientY, key, timer: 0 };
    at.timer = setTimeout(() => show(at), HINT_DELAY);
    hint = at;
  };

  host.addEventListener('pointermove', move);
  host.addEventListener('pointerleave', hide);
  for (const type of HIDE_ON) host.addEventListener(type, hide, { capture: true, passive: true });
  return {
    hide,
    destroy() {
      hide();
      host.removeEventListener('pointermove', move);
      host.removeEventListener('pointerleave', hide);
      for (const type of HIDE_ON) host.removeEventListener(type, hide, { capture: true });
    },
  };
}
