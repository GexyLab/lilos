import { h } from '../core/dom.js';
import { icon } from './icons.js';

let current = null;

export function closeMenu() {
  current?.close('replaced');
}

/**
 * Pop-up menu at a screen point. Only one is open at a time (with its submenus).
 *   items: { label, icon?, swatch?, shortcut?, danger?, disabled?, action }   swatch: '#rrggbb', a color dot before the label
 *        | { label, icon?, disabled?, items: [...] }   submenu, opened on hover, click or →
 *        | '-'                                         separator
 *   placement: 'below' opens from the point downwards, 'above' puts the menu's bottom edge on the point
 *
 * Keyboard: ↑ ↓ move, → or Enter opens a submenu, ← or Esc closes it (Esc on the first level closes all).
 * Right to left (<html dir="rtl">): x is where the menu's right edge goes, submenus open on the left
 * and ← / → swap.
 *
 * Options for menus opened from a bar (MenuBar, Ribbon):
 *   focusFirst       focus the first enabled item at once (the menu was opened from the keyboard)
 *   anchor           element that opened the menu: pressing on it does not close the menu (its own click does)
 *   onEdge(dir)      ← or → on the first level where no submenu takes it: 'prev' or 'next' in reading order
 *   onClose(reason)  after the menu closed: 'escape', 'action', 'outside' or 'replaced' (another menu opened)
 */
export function openMenu(x, y, items, { placement = 'below', focusFirst = false, anchor = null, onEdge = null, onClose = null } = {}) {
  const rtl = document.documentElement.dir === 'rtl';
  const [back, forward] = rtl ? ['ArrowRight', 'ArrowLeft'] : ['ArrowLeft', 'ArrowRight'];
  closeMenu();
  const levels = [];   // open panels, first = root

  function panel(list, depth) {
    const buttons = [];
    const el = h('div', { class: 'menu', role: 'menu', dataset: { depth } }, list.map(item => {
      if (item === '-') return h('div', { class: 'menu-sep', role: 'separator' });
      const sub = Array.isArray(item.items);
      const button = h('button', {
        class: ['menu-item', item.danger && 'danger', sub && 'has-sub'].filter(Boolean).join(' '),
        role: 'menuitem', type: 'button', disabled: item.disabled || (sub && !item.items.length),
        'aria-haspopup': sub ? 'menu' : null, 'aria-expanded': sub ? 'false' : null,
        onclick: () => {
          if (sub) return openSub(button, item, depth, true);
          close('action');
          item.action?.();
        },
        onpointerenter: () => {
          if (sub) openSub(button, item, depth, false);
          else closeFrom(depth + 1);
        },
      },
        item.icon ? icon(item.icon) : h('span', { class: 'ico' }),
        // Only a plain hex color reaches the style
        /^#[0-9a-f]{6}$/i.test(item.swatch ?? '') && h('span', { class: 'menu-swatch', style: `background:${item.swatch}`, 'aria-hidden': 'true' }),
        h('span', { class: 'menu-label' }, item.label),
        item.shortcut && !sub && h('kbd', {}, item.shortcut),
        sub && h('span', { class: 'menu-arrow', 'aria-hidden': 'true' }, '›'),
      );
      buttons.push(button);
      return button;
    }));
    document.body.append(el);
    const level = { el, buttons, owner: null };
    levels[depth] = level;
    return level;
  }

  function place(el, px, py, opts = {}) {
    const r = el.getBoundingClientRect();
    let left = rtl ? px - r.width : px, top = opts.above ? py - r.height : py;
    if (opts.besideOf) {
      // Submenu: after the parent item in the reading direction, or on the other side if there is no room
      const p = opts.besideOf;
      const after = p.right + r.width + 4 <= innerWidth ? p.right - 2 : null;
      const before = p.left - r.width + 2 >= 4 ? p.left - r.width + 2 : null;
      left = (rtl ? before ?? after : after ?? before) ?? Math.max(4, p.left - r.width + 2);
      top = p.top - 5;
    }
    // Screen pixels; the menu's own zoom (interface scale) multiplies left and top, so divide by it
    const z = el.currentCSSZoom || 1;
    el.style.left = Math.max(4, Math.min(left, innerWidth - r.width - 4)) / z + 'px';
    el.style.top = Math.max(4, Math.min(top, innerHeight - r.height - 4)) / z + 'px';
  }

  function closeFrom(depth) {
    while (levels.length > depth) {
      const level = levels.pop();
      level.el.remove();
      if (level.owner) level.owner.setAttribute('aria-expanded', 'false');
    }
  }

  function openSub(button, item, depth, focusFirst) {
    if (levels[depth + 1]?.owner === button) {
      if (focusFirst) levels[depth + 1].buttons.find(b => !b.disabled)?.focus();
      return;
    }
    closeFrom(depth + 1);
    const level = panel(item.items, depth + 1);
    level.owner = button;
    button.setAttribute('aria-expanded', 'true');
    const parent = levels[depth].el.getBoundingClientRect();
    place(level.el, 0, 0, { besideOf: { top: button.getBoundingClientRect().top, left: parent.left, right: parent.right } });
    if (focusFirst) level.buttons.find(b => !b.disabled)?.focus();
  }

  const root = panel(items, 0);
  place(root.el, x, y, { above: placement === 'above' });
  if (focusFirst) root.buttons.find(b => !b.disabled)?.focus();

  const onPointerDown = e => {
    if (levels.some(l => l.el.contains(e.target)) || anchor?.contains(e.target)) return;
    close('outside');
  };
  const onKey = e => {
    // While a menu is open it owns the keyboard
    e.stopPropagation();
    const depth = levels.findIndex(l => l.el.contains(document.activeElement));
    const level = levels[depth] ?? levels[levels.length - 1];
    const d = depth === -1 ? levels.length - 1 : depth;
    if (e.key === back && d === 0 && onEdge) {
      e.preventDefault();
      return onEdge('prev');
    }
    if (e.key === 'Escape' || (e.key === back && d > 0)) {
      e.preventDefault();
      if (d === 0) return close('escape');
      const owner = levels[d].owner;
      closeFrom(d);
      owner?.focus();
      return;
    }
    if (e.key === forward || (e.key === 'Enter' && document.activeElement?.classList.contains('has-sub'))) {
      const b = document.activeElement;
      if (b?.classList.contains('has-sub') && level.buttons.includes(b)) {
        e.preventDefault();
        b.click();
      } else if (e.key === forward && d === 0 && onEdge) {
        e.preventDefault();
        onEdge('next');
      }
      return;
    }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const enabled = level.buttons.filter(b => !b.disabled);
    const i = enabled.indexOf(document.activeElement);
    const next = e.key === 'ArrowDown' ? i + 1 : (i < 0 ? enabled.length : i) - 1;
    enabled[(next + enabled.length) % enabled.length]?.focus();
  };

  let closed = false;
  function close(reason = 'outside') {
    if (closed) return;
    closed = true;
    closeFrom(0);
    removeEventListener('pointerdown', onPointerDown, true);
    removeEventListener('keydown', onKey, true);
    removeEventListener('wheel', closeOutside, true);
    removeEventListener('resize', closeOutside);
    removeEventListener('blur', closeOutside);
    if (current === api) current = null;
    onClose?.(reason);
  }
  const closeOutside = () => close('outside');

  addEventListener('pointerdown', onPointerDown, true);
  addEventListener('keydown', onKey, true);
  addEventListener('wheel', closeOutside, { capture: true, passive: true });
  addEventListener('resize', closeOutside);
  addEventListener('blur', closeOutside);

  const api = { el: root.el, close: (reason = 'outside') => close(reason) };
  current = api;
  return api;
}
