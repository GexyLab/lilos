import { h } from '../core/dom.js';
import { Emitter } from '../core/events.js';
import { icon } from './icons.js';
import { t, listOf, isItem, parseLabel, runItem, toMenu, itemButton, focusBefore, popupUnder, lineKey, keepFocusOnClick, watchCtrl, keysOf, KeyLabels } from './bar.js';

/**
 * Toolbar for app windows: a row of icon buttons (the name shows on hover). With more than one tab
 * on show, the tabs appear above the row and each has its own buttons; with one, only the row.
 * It is always open: it does not fold away. The buttons that do not fit go in ⋯.
 * For drop-down menus use MenuBar; for a ribbon with panels, Ribbon.
 *
 *   const bar = new Toolbar({ items: [...] });                         // one row
 *   const bar = new Toolbar({ tabs: [{ id: 'home', label: 'Home', items: [...] }, ...] });
 *   win.body.prepend(bar.el);
 *
 * Options:
 *   items  the buttons of a toolbar without tabs (same as one tab)
 *   tabs   [{ id, label, items, context? }]; context: true is a contextual tab, hidden until
 *          context(id, true)
 *   scope  element whose focus lets the double Ctrl reach the bar (default: its window)
 *
 * Items:
 *   { id?, label, icon, action?, command?, keys?, shortcut?, tip?, disabled?, enabled?(), checked?, danger?, tone?, items? }
 *   '-'      separator
 *   command  a shortcuts command id: its keys show in the tip, it runs when there is no action,
 *            and the button is disabled while the command is not active
 *   keys     a shortcuts command id whose keys only show (tip, double Ctrl), as in Ribbon
 *   checked  boolean or function: the button is a toggle (pressed)
 *   tone     colour of the icon on the bar: blue, green, orange, red, purple, teal, yellow
 *   items    array or function. With action or command: a split button (the arrow opens them);
 *            without: a button that opens a menu.
 *   enabled, checked and items as functions are read each time the button is drawn; refresh() redraws.
 *
 * Keyboard: the tabs and the row are one stop of Tab each; arrows move inside, ↓ or Enter on a tab
 * goes to its buttons, ↑ or Esc back to the tab. Ctrl pressed twice and held shows the keys of the
 * buttons under them until it is released. Events: 'tab' { id }
 */
export class Toolbar extends Emitter {
  #tabs = [];
  #shown = new Set();         // contextual tabs on show
  #selected = null;
  #lastPlain = null;          // last selected tab that is not contextual
  #els = {};
  #itemOf = new WeakMap();    // button → item
  #width = -1;
  #frame = 0;
  #ro;
  #labels;
  #unwatch;

  constructor({ items, tabs, scope = null } = {}) {
    super();
    this.el = h('div', { class: 'mbar mbar-toolbar' });
    keepFocusOnClick(this.el);
    this.#labels = new KeyLabels(this.el);
    this.#unwatch = watchCtrl(this.el, scope, { peek: on => this.#peek(on) });
    this.#setTabs(tabs ?? [{ id: 'main', items }]);
    this.#ro = new ResizeObserver(() => this.#scheduleFit());
    this.#ro.observe(this.el);
    this.#render();
  }

  get selected() { return this.#selected; }

  /** Replace the tabs (same shape as the option). */
  setTabs(tabs) {
    this.#setTabs(tabs);
    this.#render();
  }

  /** Replace the buttons of a toolbar without tabs. */
  setItems(items) {
    this.setTabs([{ id: 'main', items }]);
  }

  /** Show or hide a contextual tab; shown, it becomes the selected tab. */
  context(id, show = true) {
    const tab = this.#tabs.find(x => x.id === String(id));
    if (!tab?.context || show === this.#shown.has(tab.id)) return;
    if (show) {
      this.#shown.add(tab.id);
      this.#selected = tab.id;
    } else {
      this.#shown.delete(tab.id);
      if (this.#selected === tab.id) this.#selected = this.#lastPlain;
    }
    this.#render();
    this.emit('tab', { id: this.#selected });
  }

  /** Select a tab: its buttons show. */
  select(id) {
    const tab = this.#visibleTabs().find(x => x.id === String(id));
    if (!tab) return;
    const changed = this.#selected !== tab.id;
    this.#selected = tab.id;
    if (!tab.context) this.#lastPlain = tab.id;
    this.#updateTabs();
    this.#renderRow();
    if (changed) this.emit('tab', { id: tab.id });
  }

  /** Redraw the buttons: enabled, checked and items are read again. */
  refresh() {
    this.#renderRow();
  }

  destroy() {
    this.#unwatch();
    this.#ro.disconnect();
    cancelAnimationFrame(this.#frame);
    this.el.remove();
  }

  // ---------- Tabs ----------

  #setTabs(tabs) {
    this.#tabs = (Array.isArray(tabs) ? tabs : []).filter(x => isItem(x) && x.id != null).map(x => ({ ...x, id: String(x.id) }));
    for (const id of [...this.#shown]) if (!this.#tabs.some(x => x.id === id && x.context)) this.#shown.delete(id);
    const plain = this.#tabs.filter(x => !x.context);
    if (!plain.some(x => x.id === this.#lastPlain)) this.#lastPlain = plain[0]?.id ?? null;
    if (!this.#visibleTabs().some(x => x.id === this.#selected)) this.#selected = this.#lastPlain;
  }

  #visibleTabs() {
    return this.#tabs.filter(x => !x.context || this.#shown.has(x.id));
  }

  // ---------- Rendering ----------

  #render() {
    const tabs = this.#visibleTabs();
    const tabbed = tabs.length > 1;
    this.el.classList.toggle('mbar-tabbed', tabbed);
    let head = null, tabButtons = [];
    if (tabbed) {
      tabButtons = tabs.map(tab => {
        const b = h('button', {
          type: 'button', role: 'tab', class: ['mbar-tab', tab.context && 'mbar-ctx'].filter(Boolean).join(' '),
          tabindex: '-1', dataset: { tab: tab.id },
        }, h('span', { class: 'mbar-label' }, parseLabel(tab.label).text));
        b.addEventListener('click', () => this.select(tab.id));
        b.addEventListener('keydown', e => this.#tabKey(e, tab));
        return b;
      });
      head = h('div', { class: 'mbar-head' }, h('div', { class: 'mbar-tabs', role: 'tablist', 'aria-label': t('toolbar') }, tabButtons));
    }
    const body = h('div', { class: 'mbar-body' });
    const strip = h('div', { class: 'mbar-strip', role: 'toolbar' });
    strip.addEventListener('keydown', e => this.#rowKey(e));
    body.append(strip);
    this.#els = { tabButtons, strip };
    this.el.replaceChildren(...[head, body].filter(Boolean));
    this.#updateTabs();
    this.#renderRow();
  }

  #updateTabs() {
    const buttons = this.#els.tabButtons ?? [];
    for (const b of buttons) {
      const on = b.dataset.tab === this.#selected;
      b.classList.toggle('on', on);
      b.setAttribute('aria-selected', String(on));
      b.tabIndex = on ? 0 : -1;
    }
  }

  #renderRow() {
    const strip = this.#els.strip;
    if (!strip) return;
    const tab = this.#tabs.find(x => x.id === this.#selected);
    const active = document.activeElement;
    const focusKey = strip.contains(active) ? active.dataset.mbarKey : null;
    const label = tab && parseLabel(tab.label).text;
    strip.setAttribute('aria-label', label || t('toolbar'));
    strip.replaceChildren();
    const bar = { itemOf: this.#itemOf, run: item => this.#run(item), popup: (anchor, entries) => this.#popup(anchor, entries) };
    listOf(tab?.items).forEach((item, i) => {
      if (item === '-') strip.append(h('span', { class: 'mbar-gsep', role: 'separator' }));
      else if (isItem(item)) strip.append(itemButton(item, 'icon', `${tab.id}/${i}`, bar));
    });
    const over = h('button', {
      type: 'button', class: 'mbar-btn mbar-icon mbar-overflow', hidden: true, tabindex: '-1', 'aria-haspopup': 'menu',
      title: t('more'), 'aria-label': t('more'), dataset: { mbarKey: `${tab?.id}/overflow` },
    }, icon('more'));
    over.addEventListener('click', () => this.#popup(over, this.#overflowItems(over)));
    strip.append(over);
    this.#width = -1;
    this.#fit();
    const first = this.#buttons()[0];
    if (first) first.tabIndex = 0;   // the row is one stop of Tab; arrows move inside it
    if (focusKey) strip.querySelector(`[data-mbar-key="${CSS.escape(focusKey)}"]`)?.focus();
  }

  #scheduleFit() {
    if (this.#frame) return;
    this.#frame = requestAnimationFrame(() => {
      this.#frame = 0;
      if (this.el.clientWidth !== this.#width) this.#fit();
    });
  }

  #fit() {
    const strip = this.#els.strip;
    if (!this.el.isConnected || !strip?.clientWidth) return;
    this.#width = this.el.clientWidth;
    const over = strip.querySelector('.mbar-overflow');
    const parts = [...strip.children].filter(c => c !== over);
    for (const p of parts) p.hidden = false;
    over.hidden = true;
    if (strip.scrollWidth <= strip.clientWidth + 1) return;
    over.hidden = false;
    for (let i = parts.length - 1; i >= 0 && strip.scrollWidth > strip.clientWidth + 1; i--) parts[i].hidden = true;
    const last = parts.filter(p => !p.hidden).pop();
    if (last?.classList.contains('mbar-gsep')) last.hidden = true;
  }

  #overflowItems(over) {
    const items = [];
    for (const part of this.#els.strip.children) {
      if (part === over || !part.hidden) continue;
      if (part.classList.contains('mbar-gsep')) items.push('-');
      else {
        const item = this.#itemOf.get(part);
        if (item) items.push(item);
      }
    }
    return toMenu(items, x => this.#run(x));
  }

  // ---------- Commands ----------

  #run(item) {
    try {
      runItem(item);
    } finally {
      queueMicrotask(() => { if (this.el.isConnected) this.refresh(); });
    }
  }

  #popup(anchor, entries) {
    popupUnder(anchor, entries, { back: focusBefore(this.el) });
  }

  // ---------- Keyboard ----------

  /** Double Ctrl held: the keys of the buttons on show, under them, until it is released. */
  #peek(on) {
    this.#labels.clear();
    this.el.classList.toggle('mbar-peek', on);
    if (!on) return;
    for (const b of this.#buttons()) {
      if (b.classList.contains('mbar-arrow') || b.classList.contains('mbar-overflow')) continue;
      const item = this.#itemOf.get(b);
      if (item) this.#labels.add(b, keysOf(item), 'below');
    }
  }

  #buttons() {
    const strip = this.#els.strip;
    return strip ? [...strip.querySelectorAll('button.mbar-btn')].filter(b => !b.hidden && !b.disabled && !b.closest('[hidden]')) : [];
  }

  #tabKey(e, tab) {
    if (lineKey(e, this.#els.tabButtons)) {
      const to = this.#els.tabButtons.find(b => b === document.activeElement);
      if (to) this.select(to.dataset.tab);
      return;
    }
    if (e.key !== 'ArrowDown' && e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    this.select(tab.id);
    this.#buttons()[0]?.focus();
  }

  #rowKey(e) {
    if (lineKey(e, this.#buttons())) return;
    if ((e.key === 'Escape' || e.key === 'ArrowUp') && this.#els.tabButtons.length) {
      e.preventDefault();
      this.#els.tabButtons.find(b => b.dataset.tab === this.#selected)?.focus();
    } else if (e.key === 'ArrowDown' && e.target.getAttribute?.('aria-haspopup')) {
      e.preventDefault();
      e.target.click();
    }
  }
}
