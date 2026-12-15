import { h } from '../core/dom.js';
import { icon } from './icons.js';
import { openMenu, closeMenu } from './ContextMenu.js';
import { t, listOf, isItem, rtl, parseLabel, assignKeys, labelEl, runItem, toMenu, focusBefore, lineKey, watchCtrl, keepFocusOnClick } from './bar.js';

/**
 * Classic menu bar for app windows: a row of menus (File, Edit…) that open drop-down menus.
 * It is always as tall as one row: it does not fold away. The menus that do not fit go in ≡.
 * For tabs of icon buttons use Toolbar; for a ribbon with panels, Ribbon.
 *
 *   const bar = new MenuBar({ menus: [{ label: '&File', items: [...] }, ...] });
 *   win.body.prepend(bar.el);
 *
 * Options:
 *   menus  [{ label, items }]: items as in openMenu, plus `command`, `checked`, `enabled()`, and
 *          `items` as a submenu (with `action` or `command`: the item itself first, then its items)
 *   scope  element whose focus lets the double Ctrl reach the bar (default: its window)
 *
 * Items:
 *   { label, icon?, action?, command?, shortcut?, disabled?, enabled?(), checked?, danger?, items? }
 *   '-'      separator
 *   label    '&File' makes F the access key ('&&' is a plain '&'); otherwise the first free letter
 *   command  a shortcuts command id: its keys show next to the item, it runs when there is no
 *            action, and the item is disabled while the command is not active
 *   items    of a menu and of an item: array, or function read each time the menu opens
 *
 * Keyboard: Ctrl pressed twice and held underlines the access keys until it is released; pressed
 * twice and released at once, they stay and a letter opens its menu; ← → move between menus (also
 * from an open menu), ↓ or Enter open, Esc goes back.
 */
export class MenuBar {
  #menus = [];
  #els = {};
  #scope;
  #open = null;             // index of the open menu, or 'more'
  #token = null;
  #back = null;             // focus before the menus of the bar opened
  #keys = false;            // access keys showing
  #keysReturn = null;
  #width = -1;
  #frame = 0;
  #ro;
  #unwatch;

  constructor({ menus = [], scope = null } = {}) {
    this.#scope = scope;
    this.el = h('div', { class: 'mbar mbar-classic' });
    this.el.addEventListener('focusout', e => {
      const to = e.relatedTarget instanceof Element ? e.relatedTarget : null;
      if (to && !this.el.contains(to) && !to.closest('.menu')) this.#exitKeys(false);
    });
    keepFocusOnClick(this.el);
    this.#unwatch = watchCtrl(this.el, scope, {
      toggle: () => (this.#keys ? this.#exitKeys(true) : this.#enterKeys()),
      peek: on => this.el.classList.toggle('mbar-peek', on),
      key: e => { if (this.#keys) this.#letter(e); },
      pointer: e => { if (this.#keys && !(e.target instanceof Element && this.el.contains(e.target))) this.#exitKeys(false); },
    });
    this.#ro = new ResizeObserver(() => this.#scheduleFit());
    this.#ro.observe(this.el);
    this.setMenus(menus);
  }

  /** Replace the menus (same shape as the option). */
  setMenus(menus) {
    this.#menus = (Array.isArray(menus) ? menus : []).filter(isItem);
    if (this.#token) closeMenu();
    this.#exitKeys(false);
    this.#render();
  }

  destroy() {
    if (this.#token) closeMenu();
    this.#exitKeys(false);
    this.#ro.disconnect();
    cancelAnimationFrame(this.#frame);
    this.#unwatch();
    this.el.remove();
  }

  // ---------- Rendering ----------

  #render() {
    const labels = this.#menus.map(m => parseLabel(m.label));
    const keys = assignKeys(labels);
    const buttons = this.#menus.map((m, i) => {
      const b = h('button', {
        type: 'button', class: 'mbar-menu', role: 'menuitem', 'aria-haspopup': 'menu', 'aria-expanded': 'false',
        tabindex: i === 0 ? '0' : '-1', dataset: { menu: i, key: keys[i] ?? '' },
      }, labelEl({ ...labels[i], key: keys[i] }));
      b.addEventListener('click', () => (this.#open === i ? closeMenu() : this.#openMenu(i, b, b.matches(':focus-visible'))));
      b.addEventListener('pointerenter', () => { if (this.#open !== null && this.#open !== i) this.#openMenu(i, b); });
      b.addEventListener('keydown', e => this.#rowKey(e, b));
      return b;
    });
    const more = h('button', {
      type: 'button', class: 'mbar-menu mbar-more', hidden: true, tabindex: '-1', role: 'menuitem',
      'aria-haspopup': 'menu', 'aria-expanded': 'false', title: t('menus'), 'aria-label': t('menus'),
    }, icon('menu'));
    more.addEventListener('click', () => (this.#open === 'more' ? closeMenu() : this.#openMenu('more', more, more.matches(':focus-visible'))));
    more.addEventListener('keydown', e => this.#rowKey(e, more));
    const row = h('div', { class: 'mbar-row', role: 'menubar', 'aria-label': t('bar') }, buttons, more);
    this.#els = { row, buttons, more };
    this.el.replaceChildren(row);
    this.#width = -1;
    this.#fit();
  }

  #scheduleFit() {
    if (this.#frame) return;
    this.#frame = requestAnimationFrame(() => {
      this.#frame = 0;
      if (this.el.clientWidth !== this.#width) this.#fit();
    });
  }

  #fit() {
    const { row, buttons, more } = this.#els;
    if (!this.el.isConnected || !row?.clientWidth) return;
    this.#width = this.el.clientWidth;
    for (const b of buttons) b.hidden = false;
    more.hidden = true;
    if (row.scrollWidth > row.clientWidth + 1) {
      more.hidden = false;
      for (let i = buttons.length - 1; i >= 0 && row.scrollWidth > row.clientWidth + 1; i--) buttons[i].hidden = true;
    }
    const all = [...buttons, more];
    const shown = all.filter(b => !b.hidden);
    if (!shown.some(b => b.tabIndex === 0)) {
      for (const b of all) b.tabIndex = -1;
      if (shown[0]) shown[0].tabIndex = 0;
    }
  }

  // ---------- Menus ----------

  #entries(which) {
    const run = runItem;   // the menu gives the focus back (onClose 'action') before the item runs
    if (which !== 'more') return toMenu(listOf(this.#menus[which]?.items), run);
    return this.#els.buttons.filter(b => b.hidden).map(b => {
      const m = this.#menus[Number(b.dataset.menu)];
      return { label: parseLabel(m.label).text, items: toMenu(listOf(m.items), run) };
    });
  }

  #openMenu(which, b, focusFirst = false) {
    const items = this.#entries(which);
    if (!this.#token) this.#back = this.#keysReturn ?? focusBefore(this.el);   // kept while ← → move along the bar
    this.#keys = false;
    this.el.classList.remove('mbar-keys');
    this.#keysReturn = null;
    this.#markOpen(b);
    const token = {};
    this.#token = token;
    this.#open = which;
    const r = b.getBoundingClientRect();
    openMenu(rtl() ? r.right : r.left, r.bottom + 1, items, {
      anchor: b, focusFirst,
      onEdge: dir => this.#edge(b, dir),
      onClose: reason => {
        if (this.#token !== token) return;
        this.#token = null;
        this.#open = null;
        this.#markOpen(null);
        if (reason === 'escape' && b.isConnected) b.focus();
        else if (reason === 'action' && this.#back?.isConnected) this.#back.focus();
      },
    });
  }

  #markOpen(b) {
    for (const x of this.el.querySelectorAll('.mbar-open')) {
      x.classList.remove('mbar-open');
      x.setAttribute('aria-expanded', 'false');
    }
    if (b) {
      b.classList.add('mbar-open');
      b.setAttribute('aria-expanded', 'true');
    }
  }

  /** ← / → out of an open menu: the next menu of the bar. */
  #edge(from, dir) {
    const list = [...this.#els.buttons, this.#els.more].filter(b => !b.hidden);
    const i = list.indexOf(from);
    if (i < 0 || list.length < 2) return;
    const to = list[(i + (dir === 'next' ? 1 : -1) + list.length) % list.length];
    to.focus();
    this.#openMenu(to === this.#els.more ? 'more' : Number(to.dataset.menu), to, true);
  }

  // ---------- Keyboard ----------

  #rowKey(e, b) {
    if (lineKey(e, [...this.#els.buttons, this.#els.more])) return;
    if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      this.#openMenu(b === this.#els.more ? 'more' : Number(b.dataset.menu), b, true);
    } else if (e.key === 'Escape') this.#exitKeys(true);
  }

  #enterKeys() {
    this.#keysReturn = this.el.contains(document.activeElement) ? null : document.activeElement;
    this.#keys = true;
    this.el.classList.add('mbar-keys');
    const { buttons, more } = this.#els;
    ([...buttons, more].find(b => b.tabIndex === 0 && !b.hidden) ?? buttons.find(b => !b.hidden))?.focus();
  }

  #exitKeys(restore) {
    if (!this.#keys) return;
    this.#keys = false;
    this.el.classList.remove('mbar-keys');
    const back = this.#keysReturn;
    this.#keysReturn = null;
    if (restore && this.el.contains(document.activeElement)) {
      if (back?.isConnected && back !== document.body) back.focus();
      else document.activeElement.blur();
    }
  }

  #letter(e) {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      this.#exitKeys(true);
      return;
    }
    const k = e.key.length === 1 ? e.key.toLocaleUpperCase() : null;
    const b = k && this.#els.buttons.find(x => !x.hidden && x.dataset.key === k);
    if (!b) return;
    e.preventDefault();
    e.stopPropagation();
    b.focus();
    this.#openMenu(Number(b.dataset.menu), b, true);
  }
}
