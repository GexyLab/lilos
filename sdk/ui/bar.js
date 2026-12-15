/**
 * What the three bars share (MenuBar, Toolbar, Ribbon): texts, labels with access keys, items and
 * their buttons, menus under a button, arrows along a line, the double Ctrl and the labels of the
 * keys it shows. Internal: not exported
 * from the SDK, it may change with the bars.
 */
import { h } from '../core/dom.js';
import { shortcuts } from '../core/shortcuts.js';
import { locale } from '../core/locale.js';
import { icon } from './icons.js';
import { openMenu } from './ContextMenu.js';

export const { t } = locale.define('lilos:sdk.menuBar', {
  en: { strings: {
    bar: 'Menu bar',
    toolbar: 'Toolbar',
    quick: 'Quick access',
    autoHide: 'Auto-hide',
    titles: 'Panel titles',
    reset: 'As the app sets it',
    pin: 'Keep the bar open',
    unpin: 'Auto-hide the bar',
    menus: 'Other menus',
    more: 'More',
    moreCommands: 'More commands',
    keepOpen: 'Keep open',
    options: '{name}: options',
  } },
});

const LETTER = /[\p{L}\p{N}]/u;
/** Colours an item's icon can have (`tone`): --tone-<name> in tokens.css. */
export const TONES = new Set(['blue', 'green', 'orange', 'red', 'purple', 'teal', 'yellow']);
const SPARE_KEYS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

export const textOf = v => (typeof v === 'function' ? v() : v);
export const listOf = v => {
  const list = typeof v === 'function' ? v() : v;
  return Array.isArray(list) ? list : [];
};
export const isItem = v => !!v && typeof v === 'object';
export const rtl = () => document.documentElement.dir === 'rtl';
export const visible = el => !el.hidden && el.getClientRects().length > 0;

/** '&File' → { text: 'File', key: 'F', at: 0 }; '&&' is a plain '&'. */
export function parseLabel(raw) {
  const s = String(textOf(raw) ?? '');
  let text = '', key = null, at = -1;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '&' && i + 1 < s.length) {
      if (s[i + 1] === '&') { text += '&'; i++; continue; }
      if (key === null && LETTER.test(s[i + 1])) { key = s[i + 1].toLocaleUpperCase(); at = text.length; }
      continue;
    }
    text += s[i];
  }
  return { text, key, at };
}

/** One access key per entry: the chosen one if free, else the first free letter of the text, else a spare one. */
export function assignKeys(entries, used = new Set()) {
  const out = entries.map(() => null);
  entries.forEach((e, i) => {
    if (e.key && !used.has(e.key)) { used.add(e.key); out[i] = e.key; }
  });
  entries.forEach((e, i) => {
    if (out[i]) return;
    for (const ch of e.text) {
      const k = ch.toLocaleUpperCase();
      if (LETTER.test(ch) && k.length === 1 && !used.has(k)) { used.add(k); out[i] = k; return; }
    }
    for (const k of SPARE_KEYS) if (!used.has(k)) { used.add(k); out[i] = k; return; }
  });
  return out;
}

/** The label, with its access key in a span (underlined while the keys show). */
export function labelEl({ text, key, at }) {
  let i = at;
  if (i < 0 && key) i = [...text].findIndex(ch => ch.toLocaleUpperCase() === key);
  if (i < 0) return h('span', { class: 'mbar-label' }, text);
  const chars = [...text];
  return h('span', { class: 'mbar-label' }, chars.slice(0, i).join(''), h('span', { class: 'mbar-ak' }, chars[i]), chars.slice(i + 1).join(''));
}

// ---------- Items ----------

export const runnable = item => typeof item.action === 'function' || !!item.command;

export function disabled(item) {
  if (item.disabled === true) return true;
  if (typeof item.enabled === 'function' && !item.enabled()) return true;
  if (typeof item.action !== 'function' && item.command && !shortcuts.active(item.command)) return true;
  return !runnable(item) && item.items === undefined;
}

export const checked = item => (typeof item.checked === 'function' ? !!item.checked() : !!item.checked);

/**
 * The keys of an item: `shortcut` (keys the app handles itself, fixed) first, then the keys of its
 * `command` and of its `keys` command in the registry (the user can change them). [{ text, fixed }],
 * no repeats.
 */
export function keysOf(item) {
  const out = [];
  const add = (text, fixed) => { if (text && !out.some(k => k.text === text)) out.push({ text, fixed }); };
  const shortcut = textOf(item.shortcut);
  if (shortcut) add(String(shortcut).split(/,\s*/).map(p => (COMBO.test(p) ? shortcuts.format(p) : p)).join(', '), true);
  for (const id of [item.command, item.keys]) {
    if (id) for (const combo of shortcuts.get(id)) add(shortcuts.format(combo), false);
  }
  return out;
}

/** A canonical combo written by hand in `shortcut` ('Ctrl+Z'): shown as the registry shows its keys ('Ctrl Z'). */
const COMBO = /^(Ctrl\+)?(Alt\+)?(Shift\+)?[^\s+]+$/;

/** The keys of an item as one text, for tips and menus ('Ctrl V, Ctrl Shift V'), or ''. */
export const shortcutOf = item => keysOf(item).map(k => k.text).join(', ');

/** Runs the item's action, or its command; nothing when it is disabled. */
export function runItem(item) {
  if (disabled(item)) return;
  if (typeof item.action === 'function') item.action();
  else if (item.command) shortcuts.run(item.command);
}

/** Items as openMenu() entries: no doubled separators, split buttons as submenus. run(item) runs one. */
export function toMenu(items, run) {
  const out = [];
  for (const item of items) {
    if (item === '-') {
      if (out.length && out[out.length - 1] !== '-') out.push('-');
    } else if (isItem(item)) out.push(menuEntry(item, run));
  }
  while (out[out.length - 1] === '-') out.pop();
  return out;
}

function menuEntry(item, run) {
  const { text } = parseLabel(item.label);
  const off = disabled(item);
  const sub = item.items !== undefined;
  if (sub && !runnable(item)) return { label: text, icon: item.icon, disabled: off, items: toMenu(listOf(item.items), run) };
  const entry = {
    label: text, danger: item.danger, swatch: item.swatch, disabled: off,
    icon: 'checked' in item ? (checked(item) ? 'check' : undefined) : item.icon,
    shortcut: shortcutOf(item) || undefined,
    action: () => run(item),
  };
  return sub ? { label: text, icon: item.icon, disabled: off, items: [entry, '-', ...toMenu(listOf(item.items), run)] } : entry;
}

/** The item with this id, in lists of items and their submenus. */
export function findItem(lists, id) {
  const walk = list => {
    for (const item of list) {
      if (!isItem(item)) continue;
      if (item.id != null && String(item.id) === id) return item;
      const found = Array.isArray(item.items) ? walk(item.items) : null;
      if (found) return found;
    }
    return null;
  };
  for (const list of lists) {
    const found = walk(list);
    if (found) return found;
  }
  return null;
}

/**
 * A button for an item: kind 'icon', 'small' or 'large'; split buttons come in a wrapper.
 * bar: { itemOf (WeakMap button → item), run(item), popup(anchor, entries) }.
 */
export function itemButton(item, kind, key, bar) {
  // bar.hint: the bar shows its own help box (barHint), so no browser tooltip; the tip stays for screen readers.
  const { text } = parseLabel(item.label);
  const off = disabled(item);
  const toggle = 'checked' in item;
  const canRun = runnable(item);
  const hasMenu = item.items !== undefined;
  const split = hasMenu && canRun;
  const sc = shortcutOf(item);
  const tip = [textOf(item.tip) || text, sc && `(${sc})`].filter(Boolean).join(' ');
  const labelInMain = kind !== 'icon' && !(split && kind === 'large');
  const menu = () => toMenu(listOf(item.items), x => bar.run(x));
  const main = h('button', {
    type: 'button', class: `mbar-btn mbar-${kind}${item.danger ? ' mbar-danger' : ''}`, disabled: off, tabindex: '-1',
    'data-tone': TONES.has(item.tone) ? item.tone : null,
    title: !bar.hint && (kind === 'icon' || sc || item.tip) ? tip : null,
    'aria-description': bar.hint && item.tip ? textOf(item.tip) : null,
    'aria-label': labelInMain ? null : text,
    'aria-pressed': toggle ? String(checked(item)) : null,
    'aria-haspopup': hasMenu && !canRun ? 'menu' : null,
    dataset: { mbarKey: key },
  },
    item.icon ? icon(item.icon) : h('span', { class: 'ico mbar-noico' }),
    labelInMain && h('span', { class: 'mbar-label' }, text),
    hasMenu && !canRun && h('span', { class: 'mbar-caret', 'aria-hidden': 'true' }, '▾'),
  );
  main.addEventListener('click', () => (hasMenu && !canRun ? bar.popup(main, menu()) : bar.run(item)));
  bar.itemOf.set(main, item);
  if (!split) return main;
  const arrow = h('button', {
    type: 'button', class: `mbar-btn mbar-arrow mbar-${kind}-arrow`, disabled: off, tabindex: '-1', 'aria-haspopup': 'menu',
    'aria-label': t('options', { name: text }), title: bar.hint ? null : t('options', { name: text }), dataset: { mbarKey: `${key}/menu` },
  }, kind === 'large' && h('span', { class: 'mbar-label' }, text), h('span', { class: 'mbar-caret', 'aria-hidden': 'true' }, '▾'));
  arrow.addEventListener('click', () => bar.popup(arrow, menu()));
  const wrap = h('span', { class: `mbar-split mbar-split-${kind}` }, main, arrow);
  bar.itemOf.set(wrap, item);
  return wrap;
}

// ---------- Menus and keyboard ----------

/** What had the focus before the bar: where it goes back after a command from a menu. */
export function focusBefore(bar) {
  const a = document.activeElement;
  return a && a !== document.body && !bar.contains(a) && !a.closest('.menu') ? a : null;
}

/** A menu under a button of the bar; after a command, the focus goes back to `back`. */
export function popupUnder(anchor, items, { focusFirst = anchor.matches(':focus-visible'), back = null } = {}) {
  if (!items.length) return;
  const r = anchor.getBoundingClientRect();
  anchor.setAttribute('aria-expanded', 'true');
  openMenu(rtl() ? r.right : r.left, r.bottom + 2, items, {
    anchor, focusFirst,
    onClose: reason => {
      anchor.setAttribute('aria-expanded', 'false');
      if (reason === 'escape' && anchor.isConnected) anchor.focus();
      else if (reason === 'action' && back?.isConnected) back.focus();
    },
  });
}

/** Arrows, Home and End along a line of buttons; true when the key was one of them. */
export function lineKey(e, list) {
  const [prev, next] = rtl() ? ['ArrowRight', 'ArrowLeft'] : ['ArrowLeft', 'ArrowRight'];
  const items = list.filter(b => visible(b) && !b.disabled);
  const i = items.indexOf(document.activeElement);
  let to = null;
  if (e.key === next) to = items[(i + 1) % items.length];
  else if (e.key === prev) to = items[(i - 1 + items.length) % items.length];
  else if (e.key === 'Home') to = items[0];
  else if (e.key === 'End') to = items[items.length - 1];
  if (!to) return false;
  e.preventDefault();
  for (const b of list) b.tabIndex = -1;
  to.tabIndex = 0;
  to.focus();
  return true;
}

/** The second Ctrl must come this soon after the first is released (ms). */
export const DOUBLE_CTRL_MS = 500;
/** A second Ctrl released sooner than this is a tap (ms): the access keys stay; held longer, a look. */
const TAP_MS = 300;

/**
 * The double Ctrl (Cmd on a Mac), pressed alone twice while the focus is in the bar's scope:
 *   held down the second time   peek(true), then peek(false) when it is released, when another key
 *                               is pressed (the combination then works as usual) or on a click
 *   released at once            toggle(): the access keys show, or go away
 * Other keys in the scope go to key(e); a pointer anywhere to pointer(e). Returns the remover.
 * Alt and F10 do not reach the bars (lilOS ≥ 1.70.0).
 */
export function watchCtrl(el, scope, { toggle = null, peek = () => {}, key = () => {}, pointer = () => {} }) {
  let first = false;      // a lone Ctrl is down
  let lastTap = 0;        // when a lone Ctrl was released
  let second = 0;         // when the second press began
  let peeking = false;
  const isCtrl = e => e.key === 'Control' || e.key === 'Meta';
  const inScope = () => {
    const s = scope ?? el.closest('.window') ?? document.body;
    const a = document.activeElement;
    if (a && a !== document.body) return s.contains(a);
    return !s.classList.contains('window') || !s.classList.contains('inactive');
  };
  const ready = () => el.isConnected && visible(el) && !document.querySelector('body > .menu') && inScope();
  const stopPeek = () => {
    if (!peeking) return;
    peeking = false;
    peek(false);
  };
  const reset = () => {
    first = false;
    lastTap = 0;
    second = 0;
    stopPeek();
  };
  const down = e => {
    if (!el.isConnected) return;
    if (isCtrl(e)) {
      if (e.repeat) return;
      if (e.altKey || e.shiftKey) return reset();
      const now = performance.now();
      if (lastTap && now - lastTap <= DOUBLE_CTRL_MS && ready()) {
        lastTap = 0;
        first = false;
        second = now;
        peeking = true;
        peek(true);
      } else {
        first = true;
        second = 0;
      }
      return;
    }
    // Another key: the gesture is over, and the combination goes on as usual (Ctrl, Ctrl+S saves)
    first = false;
    lastTap = 0;
    if (second) {
      second = 0;
      stopPeek();
    }
    if (ready()) key(e);
  };
  const up = e => {
    if (!isCtrl(e)) return;
    const now = performance.now();
    if (second) {
      const held = now - second;
      second = 0;
      stopPeek();
      if (held < TAP_MS && toggle && ready()) {
        e.preventDefault();
        toggle();
      }
      return;
    }
    if (first) {
      first = false;
      lastTap = now;
    }
  };
  const ptr = e => {
    reset();
    pointer(e);
  };
  addEventListener('keydown', down, true);
  addEventListener('keyup', up, true);
  addEventListener('pointerdown', ptr, true);
  addEventListener('blur', reset);
  return () => {
    stopPeek();
    removeEventListener('keydown', down, true);
    removeEventListener('keyup', up, true);
    removeEventListener('pointerdown', ptr, true);
    removeEventListener('blur', reset);
  };
}

/**
 * Labels with the keys of the buttons, over a bar (the double Ctrl). Positions are in the bar's own
 * pixels: the window's contents may be scaled (interface scale, desk zoom).
 *   place  'after'  after the name of a small button (or after the icon, when there is no name)
 *          'under'  under a large button, centred, below where its access key shows
 *          'below'  under the element, centred; labels that would touch go one line lower
 *          'before' before the element, in the middle of its height (the quick access, before the pin)
 *          'mark'   a small mark on the top corner at the end of a tab
 * The buttons with keys get the class mbar-has-sc while the labels show (the others fade).
 */
export class KeyLabels {
  #host;
  #els = [];
  #marked = [];
  #rows = [];     // 'below': the ends taken on each line, in the bar's pixels
  #markRows = [];  // 'mark': the places taken on each line, in the page's pixels

  constructor(host) {
    this.#host = host;
  }

  get shown() { return this.#els.length > 0; }

  add(el, keys, place) {
    if (!keys.length) return;
    const hr = this.#host.getBoundingClientRect(), k = (hr.width / this.#host.offsetWidth) || 1;
    const r = el.getBoundingClientRect();
    if (!r.width) return;
    const end = rtl();
    const label = h('span', { class: `mbar-sc mbar-sc-${place}`, 'aria-hidden': 'true' },
      keys.map(x => h('span', { class: x.fixed ? 'mbar-sc-key fixed' : 'mbar-sc-key' }, x.text)));
    let x, y;
    if (place === 'after' || place === 'under' || place === 'below') this.mark(el);
    if (place === 'after') {
      const name = el.querySelector('.mbar-label') ?? el.querySelector('.ico') ?? el;
      const nr = name.getBoundingClientRect();
      x = end ? hr.right - nr.left + 4 * k : nr.right - hr.left + 4 * k;
      y = r.top - hr.top + r.height / 2;
    } else if (place === 'under') {
      x = end ? hr.right - (r.left + r.width / 2) : r.left - hr.left + r.width / 2;
      y = r.bottom - hr.top + 9 * k;
    } else if (place === 'before') {
      x = end ? hr.right - r.right - 8 * k : r.left - hr.left - 8 * k;
      y = r.top - hr.top + r.height / 2;
    } else if (place === 'mark') {
      x = end ? hr.right - r.left - 4 * k : r.right - hr.left - 4 * k;
      y = r.top - hr.top;
    } else {
      x = end ? hr.right - (r.left + r.width / 2) : r.left - hr.left + r.width / 2;
      y = r.bottom - hr.top + 2 * k;
    }
    label.style[end ? 'right' : 'left'] = `${x / k}px`;
    label.style.top = `${y / k}px`;
    this.#host.append(label);
    this.#els.push(label);
    if (place === 'below') this.#stagger(label, x / k, y / k);
    if (place === 'mark') this.#fitMark(label);
  }

  /**
   * Tab marks are wider than most tabs and grow towards the tab before: one that would cover a mark
   * already there goes one line higher (over the row above the tabs, only while the keys show).
   */
  #fitMark(label) {
    const top = parseFloat(label.style.top);
    const lift = label.offsetHeight + 2;
    let row = 0;
    const covers = () => {
      const a = label.getBoundingClientRect();
      return (this.#markRows[row] ?? []).some(b => a.left < b.right + 2 && a.right > b.left - 2);
    };
    while (covers() && row < 4) {
      row++;
      label.style.top = `${top - row * lift}px`;
    }
    (this.#markRows[row] ??= []).push(label.getBoundingClientRect());
  }

  /** A button with keys (shown elsewhere, as in the quick access line): it does not fade. */
  mark(el) {
    el.classList.add('mbar-has-sc');
    this.#marked.push(el);
  }

  /** Labels under a row of icons: one that would touch the label before it goes one line lower. */
  #stagger(label, x, y) {
    const half = label.offsetWidth / 2;
    let row = 0;
    while (this.#rows[row] != null && this.#rows[row] > x - half - 2) row++;
    this.#rows[row] = x + half;
    if (row) label.style.top = `${y + row * (label.offsetHeight + 2)}px`;
  }

  clear() {
    for (const el of this.#els) el.remove();
    for (const el of this.#marked) el.classList.remove('mbar-has-sc');
    this.#els = [];
    this.#marked = [];
    this.#rows = [];
    this.#markRows = [];
  }
}

/**
 * The keys of the items of a tab, for its mark: at most three, then '+n'. Fixed keys (Ctrl Z of an
 * editor) are left out: they are the same on every sheet, and the mark is for the keys to look for.
 */
export function tabKeys(items) {
  const all = [];
  const walk = list => {
    for (const item of list) {
      if (!isItem(item)) continue;
      for (const k of keysOf(item)) if (!k.fixed && !all.some(x => x.text === k.text)) all.push(k);
    }
  };
  walk(items);
  if (all.length <= 3) return all;
  return [...all.slice(0, 3), { text: `+${all.length - 3}`, fixed: true }];
}

/** A mouse click on a button does not take the focus from the content (Cut, Copy… act on its selection). */
export function keepFocusOnClick(el) {
  el.addEventListener('mousedown', e => { if (e.target instanceof Element && e.target.closest('button')) e.preventDefault(); });
}
