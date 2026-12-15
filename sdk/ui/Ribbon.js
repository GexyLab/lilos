import { h } from '../core/dom.js';
import { Emitter } from '../core/events.js';
import { storage } from '../core/storage.js';
import { icon } from './icons.js';
import { barHint } from './barHint.js';
import { openMenu, closeMenu } from './ContextMenu.js';
import {
  t, listOf, isItem, rtl, visible, parseLabel, assignKeys, runItem, runnable, disabled, toMenu, findItem, itemButton,
  focusBefore, popupUnder, lineKey, watchCtrl, keepFocusOnClick, keysOf, tabKeys, KeyLabels, textOf, shortcutOf,
} from './bar.js';

/**
 * Ribbon for app windows: tabs, and below them panels of large and small buttons with icon and
 * name. Fixed (the panels always show) or auto-hide (only the tabs: a click opens the panels over
 * the content, and they close after a command). The app gives the starting state; the user changes
 * it with the pin, a double click on a tab or a right click on the bar, saved per bar id under
 * 'lilos:ribbon'. For drop-down menus use MenuBar; for a row of icon buttons, Toolbar.
 *
 *   const bar = new Ribbon({ id: 'editor', tabs: [...] });
 *   win.body.prepend(bar.el);
 *
 * Options:
 *   id         stable id, key of the user's choices (required)
 *   collapsed  auto-hide at start (default false)
 *   titles     panel titles (default true)
 *   quick      quick access: ids of items, shown before the tabs
 *   scope      element whose focus lets the double Ctrl reach the bar (default: its window)
 *   itemMenu   item => entries: what a right click on a button adds on top of the bar's options
 *              menu (as in openMenu; null or [] adds nothing), e.g. «Keyboard shortcut…»
 *   tabs       [{ id, label, menu?, items?, groups?, context? }]
 *                menu: true     a drop-down menu (File), with `items`
 *                groups         [{ label, icon?, items: [...], more?: [...] }]: the panels
 *                context: true  a contextual tab, hidden until context(id, true)
 *
 * Items:
 *   { id?, label, icon?, action?, command?, keys?, shortcut?, tip?, disabled?, enabled?(), checked?, danger?, tone?, size?, items? }
 *   '-'      separator
 *   label    '&File' makes F the access key ('&&' is a plain '&'); otherwise the first free letter
 *   command  a shortcuts command id: its keys show next to the item, it runs when there is no
 *            action, and the item is disabled while the command is not active
 *   keys     a shortcuts command id whose keys only show (tip, menus, double Ctrl): the command is
 *            the item's own keyboard shortcut, which usually calls run(id); the item does not run it
 *   shortcut keys the app handles itself, shown as fixed
 *   tip      what the item does, when the name is not enough: shown in the help box
 *   checked  boolean or function: the item is a toggle (pressed, or ✓ in menus)
 *   tone     colour of the icon on the bar: blue, green, orange, red, purple, teal, yellow
 *   size     'large': icon above the name (small when room is short)
 *   items    array or function. With action or command: a split button (the arrow opens them);
 *            without: a button that opens a menu.
 *   enabled, checked and items as functions are read each time the item is shown; refresh() redraws.
 *
 * Help box: the pointer resting 1 s on a button shows its name, tip and keys next to the pointer
 * (barHint.js), instead of the browser's tooltip.
 * Keyboard: Ctrl pressed twice and held shows the keys of the buttons (and the access keys of the
 * tabs) until it is released; pressed twice and released at once, the access keys stay: a letter
 * opens a tab and shows the letters of its commands. ← → move between tabs, ↓ enters, Esc goes back.
 * The context-menu key or Shift+F10 on the bar: the options menu. run(id) runs a button as a click.
 * Events: 'change' { collapsed, titles, quick }, 'tab' { id }
 */
const STORAGE_KEY = 'ribbon';
const STACK = 3;          // small buttons per column in a panel

export class Ribbon extends Emitter {
  #o;
  #state;
  #saved = false;
  #tabs = [];
  #shown = new Set();         // contextual tabs on show
  #selected = null;
  #lastPlain = null;          // last selected tab that is not contextual
  #els = {};
  #itemOf = new WeakMap();    // button → item
  #bar;                       // what itemButton needs
  #openTab = null;            // File menu open now
  #menuToken = null;
  #menuBack = null;           // focus before the menus of the bar opened
  #float = false;             // auto-hide panels open over the content
  #slide = null;              // { gi, el, btn } panel stretched down
  #slidePinned = false;
  #watching = false;
  #keys = null;               // { level: 'top' | 'tab' } while the access keys show
  #keysReturn = null;
  #tips = [];
  #labels;                    // the keys of the buttons (double Ctrl)
  #peekFloat = false;         // the panels opened for the double Ctrl, with the bar auto-hidden
  #width = -1;
  #frame = 0;
  #ro;
  #unwatch;
  #hint;                      // the help box of the buttons

  constructor({ id, collapsed = false, titles = true, quick = [], scope = null, itemMenu = null, tabs = [] } = {}) {
    super();
    if (!id) throw new Error('Ribbon: id is required');
    this.#o = {
      id: String(id), quick: Array.isArray(quick) ? quick.map(String) : [],
      itemMenu: typeof itemMenu === 'function' ? itemMenu : null,
      defaults: { collapsed: !!collapsed, titles: titles !== false, quick: true },
    };
    this.#state = this.#load();
    this.#bar = { itemOf: this.#itemOf, run: item => this.#run(item), popup: (anchor, entries) => this.#popup(anchor, entries), hint: true };
    this.el = h('div', { class: 'mbar mbar-ribbon' });
    this.#labels = new KeyLabels(this.el);
    this.el.addEventListener('contextmenu', e => this.#settingsMenu(e));
    this.el.addEventListener('focusout', e => this.#focusOut(e));
    keepFocusOnClick(this.el);
    this.#hint = barHint(this.el, {
      find: e => (e.target instanceof Element ? e.target.closest('button.mbar-btn') : null),
      describe: b => this.#hintOf(b),
    });
    this.#setTabs(tabs);
    this.#unwatch = watchCtrl(this.el, scope, {
      toggle: () => (this.#keys ? this.#exitKeys(true) : this.#enterKeys()),
      peek: on => this.#peek(on),
      key: e => this.#onKey(e),
      pointer: e => { if (this.#keys && !(e.target instanceof Element && this.el.contains(e.target))) this.#exitKeys(false); },
    });
    this.#ro = new ResizeObserver(() => this.#scheduleFit());
    this.#ro.observe(this.el);
    this.#render();
  }

  // ---------- Public ----------

  get collapsed() { return this.#state.collapsed; }
  get selected() { return this.#selected; }

  setCollapsed(value) {
    if (!!value === this.#state.collapsed) return;
    this.#state.collapsed = !!value;
    this.#changed();
  }

  setTitles(value) {
    if (!!value === this.#state.titles) return;
    this.#state.titles = !!value;
    this.#changed();
  }

  setQuick(value) {
    if (!!value === this.#state.quick) return;
    this.#state.quick = !!value;
    this.#changed();
  }

  /** Back to the app's options, forgetting the user's choices. */
  reset() {
    const all = this.#all();
    delete all[this.#o.id];
    storage.set(STORAGE_KEY, all);
    this.#saved = false;
    this.#state = { ...this.#o.defaults };
    this.#closeAll();
    this.#render();
    this.emit('change', { ...this.#state });
  }

  /** Replace the tabs (same shape as the option). */
  setTabs(tabs) {
    this.#setTabs(tabs);
    this.#closeAll();
    this.#render();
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
    this.#closeAll();
    this.#render();
    this.emit('tab', { id: this.#selected });
  }

  /** Select a tab (not a menu): its panels show. */
  select(id) {
    const tab = this.#visibleTabs().find(x => x.id === String(id) && !x.menu);
    if (!tab) return;
    const changed = this.#selected !== tab.id;
    this.#selected = tab.id;
    if (!tab.context) this.#lastPlain = tab.id;
    this.#closeSlide();
    this.#updateTabs();
    this.#renderBody();
    if (changed) this.emit('tab', { id: tab.id });
  }

  /**
   * Run a button (by its item id) as a click would: nothing when it is disabled; a button that only
   * opens a menu opens it, under the button if it shows. Works on every tab, and with the bar
   * auto-hidden: for keyboard shortcuts of the buttons. Returns true when it did something.
   */
  run(id) {
    const item = this.#findItem(String(id));
    if (!item || disabled(item)) return false;
    if (runnable(item)) {
      this.#run(item);
      return true;
    }
    const entries = this.#menu(listOf(item.items));
    if (!entries.length) return false;
    const anchor = this.#buttonOf(item) ?? this.#els.tabButtons?.find(b => b.dataset.tab === this.#selected) ?? this.el;
    this.#popup(anchor, entries, true);
    return true;
  }

  /** True when a button with this item id is on the bar (on any tab) and enabled: run(id) would act. */
  can(id) {
    const item = this.#findItem(String(id));
    return !!item && !disabled(item) && (runnable(item) || item.items !== undefined);
  }

  /** Redraw the buttons, quick access included: enabled, checked and items are read again. */
  refresh() {
    this.#renderQuick();
    this.#renderBody();
  }

  destroy() {
    this.#hint.destroy();
    this.#closeAll();
    this.#ro.disconnect();
    cancelAnimationFrame(this.#frame);
    this.#unwatch();
    this.el.remove();
  }

  // ---------- State ----------

  #all() {
    const all = storage.get(STORAGE_KEY, {});
    return all && typeof all === 'object' && !Array.isArray(all) ? all : {};
  }

  /** The user's saved choices; the app's for what is missing or wrong. */
  #load() {
    const d = this.#o.defaults;
    const s = this.#all()[this.#o.id];
    this.#saved = !!s && typeof s === 'object' && !Array.isArray(s);
    if (!this.#saved) return { ...d };
    const bool = (v, fallback) => (typeof v === 'boolean' ? v : fallback);
    return { collapsed: bool(s.collapsed, d.collapsed), titles: bool(s.titles, d.titles), quick: bool(s.quick, d.quick) };
  }

  #changed() {
    const all = this.#all();
    all[this.#o.id] = { ...this.#state };
    storage.set(STORAGE_KEY, all);
    this.#saved = true;
    this.#closeAll();
    this.#render();
    this.emit('change', { ...this.#state });
  }

  #setTabs(tabs) {
    this.#tabs = (Array.isArray(tabs) ? tabs : []).filter(x => isItem(x) && x.id != null).map(x => ({ ...x, id: String(x.id) }));
    for (const id of [...this.#shown]) if (!this.#tabs.some(x => x.id === id && x.context)) this.#shown.delete(id);
    const plain = this.#tabs.filter(x => !x.menu && !x.context);
    if (!plain.some(x => x.id === this.#lastPlain)) this.#lastPlain = plain[0]?.id ?? null;
    if (!this.#visibleTabs().some(x => x.id === this.#selected && !x.menu)) this.#selected = this.#lastPlain;
  }

  #visibleTabs() {
    return this.#tabs.filter(x => !x.context || this.#shown.has(x.id));
  }

  // ---------- Items ----------

  #run(item) {
    try {
      runItem(item);
    } finally {
      this.#afterCommand();
    }
  }

  #afterCommand() {
    const inBar = this.el.contains(document.activeElement);
    if (this.#float) this.#closeFloat(false);
    if (this.#slide && !this.#slidePinned) this.#closeSlide();
    // From the access keys, focus goes back where it was (the content), as after a shortcut
    const viaKeys = !!this.#keys;
    const back = this.#keysReturn;
    this.#exitKeys(false);
    if (inBar && (viaKeys || !this.el.contains(document.activeElement)) && back?.isConnected && back !== document.body) back.focus();
    queueMicrotask(() => { if (this.el.isConnected) this.refresh(); });
  }

  #menu(items) {
    return toMenu(items, item => this.#run(item));
  }

  /** The button of an item on show now, if any. */
  #buttonOf(item) {
    for (const b of this.el.querySelectorAll('button.mbar-btn')) if (this.#itemOf.get(b) === item && visible(b)) return b;
    return null;
  }

  #findItem(id) {
    const lists = this.#tabs.flatMap(tab => (tab.menu
      ? [listOf(tab.items)]
      : listOf(tab.groups).filter(isItem).flatMap(g => [listOf(g.items), listOf(g.more)])));
    return findItem(lists, id);
  }

  // ---------- Rendering ----------

  #render() {
    const st = this.#state;
    this.el.className = ['mbar', 'mbar-ribbon', st.collapsed && 'mbar-collapsed', !st.titles && 'mbar-notitles', this.#keys && 'mbar-keys'].filter(Boolean).join(' ');
    this.#clearTips();
    this.#width = -1;
    const tabs = this.#visibleTabs();
    const quick = this.#quickEl();
    const tabButtons = tabs.map(tab => {
      const b = h('button', {
        type: 'button', role: tab.menu ? 'button' : 'tab',
        class: ['mbar-tab', tab.menu && 'mbar-filetab', tab.context && 'mbar-ctx'].filter(Boolean).join(' '),
        'aria-haspopup': tab.menu ? 'menu' : null, 'aria-expanded': tab.menu ? 'false' : null, tabindex: '-1', dataset: { tab: tab.id },
      }, h('span', { class: 'mbar-label' }, parseLabel(tab.label).text));
      b.addEventListener('click', () => this.#tabClick(tab, b));
      b.addEventListener('dblclick', () => { if (!tab.menu) this.setCollapsed(!this.#state.collapsed); });
      b.addEventListener('keydown', e => this.#tabKey(e, tab, b));
      return b;
    });
    const tablist = h('div', { class: 'mbar-tabs', role: 'tablist', 'aria-label': t('bar') }, tabButtons);
    const pinLabel = st.collapsed ? t('pin') : t('unpin');
    const pin = h('button', {
      type: 'button', class: 'mbar-pin', 'aria-pressed': String(!st.collapsed), title: pinLabel, 'aria-label': pinLabel,
      onclick: () => this.setCollapsed(!this.#state.collapsed),
    }, icon('pin'));
    const head = h('div', { class: 'mbar-head' }, quick, tablist, h('span', { class: 'mbar-sp' }), pin);
    const body = h('div', { class: 'mbar-body', role: 'toolbar' });
    body.addEventListener('keydown', e => this.#bodyKey(e));
    this.#els = { head, tablist, tabButtons, body, quick };
    this.el.replaceChildren(head, body);
    this.#updateTabs();
    this.#renderBody(false);
    this.#fit();
  }

  /** The quick access buttons, or null when there are none or the user hid them. */
  #quickEl() {
    const items = this.#state.quick ? this.#o.quick.map(id => this.#findItem(id)).filter(Boolean) : [];
    if (!items.length) return null;
    const quick = h('div', { class: 'mbar-quick', role: 'toolbar', 'aria-label': t('quick') },
      items.map((item, i) => itemButton(item, 'icon', `quick/${i}`, this.#bar)));
    quick.addEventListener('keydown', e => lineKey(e, [...quick.querySelectorAll('button.mbar-btn')]));
    const first = quick.querySelector('button.mbar-btn');
    if (first) first.tabIndex = 0;
    return quick;
  }

  /** Quick access again (refresh): the focus stays on the same button. */
  #renderQuick() {
    const { head, quick: old } = this.#els ?? {};
    if (!head) return;
    const buttons = el => [...(el?.querySelectorAll('button.mbar-btn') ?? [])];
    const at = buttons(old).indexOf(document.activeElement);
    const quick = this.#quickEl();
    if (old) old.replaceWith(...(quick ? [quick] : []));
    else if (quick) head.prepend(quick);
    this.#els.quick = quick;
    if (at >= 0) {
      const list = buttons(quick);
      const target = list[at] ?? list[0];
      if (target) { list.forEach(b => { b.tabIndex = -1; }); target.tabIndex = 0; target.focus(); }
    }
  }

  #updateTabs() {
    const buttons = this.#els.tabButtons ?? [];
    for (const b of buttons) {
      const on = b.dataset.tab === this.#selected;
      if (b.getAttribute('role') === 'tab') {
        b.classList.toggle('on', on);
        b.setAttribute('aria-selected', String(on));
      }
      b.tabIndex = on ? 0 : -1;
    }
    if (!buttons.some(b => b.tabIndex === 0) && buttons[0]) buttons[0].tabIndex = 0;
  }

  #renderBody(fit = true) {
    const body = this.#els.body;
    if (!body) return;
    const tab = this.#tabs.find(x => x.id === this.#selected);
    const active = document.activeElement;
    const focusKey = body.contains(active) ? active.dataset.mbarKey : null;
    const keepSlide = this.#slide && this.#slidePinned ? this.#slide.gi : null;
    this.#slide = null;
    const floating = this.#state.collapsed && this.#float;
    body.hidden = this.#state.collapsed && !this.#float;
    body.classList.toggle('mbar-float', floating);
    this.el.classList.toggle('mbar-floating', floating);
    body.setAttribute('aria-label', tab ? parseLabel(tab.label).text : t('bar'));
    const strip = h('div', { class: 'mbar-strip' });
    body.replaceChildren(strip);
    this.#els.strip = strip;
    if (tab) this.#fill(strip, tab, null);
    if (fit) this.#fit();
    const first = this.#bodyButtons()[0];
    if (first) first.tabIndex = 0;   // the panels are one stop of Tab; arrows move inside them
    if (focusKey) body.querySelector(`[data-mbar-key="${CSS.escape(focusKey)}"]`)?.focus();
    if (keepSlide != null) {
      const btn = strip.querySelector(`[data-group="${keepSlide}"] .mbar-pmore`);
      if (btn) {
        btn.click();
        this.#slidePinned = true;
        this.#slide?.el.querySelector('.mbar-slide-pin')?.setAttribute('aria-pressed', 'true');
      } else this.#slidePinned = false;
    }
    this.#watchOutside();
  }

  #fill(strip, tab, levels) {
    strip.replaceChildren();
    listOf(tab.groups).filter(isItem).forEach((g, gi) => strip.append(this.#panel(tab, g, gi, levels?.[gi] ?? 0)));
  }

  /** A panel. level 0: as described; 1: large buttons become small; 2: one button that opens a menu. */
  #panel(tab, g, gi, level) {
    const items = listOf(g.items).filter(i => i === '-' || isItem(i));
    const more = listOf(g.more).filter(i => i === '-' || isItem(i));
    const label = parseLabel(g.label).text;
    const panel = h('div', { class: 'mbar-panel', role: 'group', 'aria-label': label, dataset: { group: gi } });
    if (level >= 2) {
      const first = items.find(i => isItem(i) && i.icon);
      const b = h('button', {
        type: 'button', class: 'mbar-btn mbar-pbtn', tabindex: '-1', 'aria-haspopup': 'menu', dataset: { mbarKey: `${tab.id}/${gi}` },
      }, icon(g.icon ?? first?.icon ?? 'list'), h('span', { class: 'mbar-label' }, label), h('span', { class: 'mbar-caret', 'aria-hidden': 'true' }, '▾'));
      b.addEventListener('click', () => this.#popup(b, this.#menu([...items, '-', ...more])));
      this.#itemOf.set(b, { label: g.label });
      panel.append(h('div', { class: 'mbar-pcontent' }, b));
      if (this.#state.titles) panel.append(h('div', { class: 'mbar-ptitle', 'aria-hidden': 'true' }));
      return panel;
    }
    const content = h('div', { class: 'mbar-pcontent' });
    this.#stacks(content, items, level, `${tab.id}/${gi}`);
    panel.append(content);
    let moreBtn = null;
    if (more.length) {
      const name = label ? `${label}: ${t('moreCommands')}` : t('moreCommands');
      moreBtn = h('button', {
        type: 'button', class: 'mbar-btn mbar-pmore', tabindex: '-1', 'aria-expanded': 'false',
        'aria-label': name, dataset: { mbarKey: `${tab.id}/${gi}/more` },
      }, h('span', { 'aria-hidden': 'true' }, '▾'));
      moreBtn.addEventListener('click', () => this.#toggleSlide(panel, gi, more, label, moreBtn, `${tab.id}/${gi}/m`));
      this.#itemOf.set(moreBtn, { label: t('moreCommands') });
    }
    if (this.#state.titles) panel.append(h('div', { class: 'mbar-ptitle' }, h('span', { class: 'mbar-label' }, label), moreBtn));
    else if (moreBtn) content.append(moreBtn);
    return panel;
  }

  /** Large buttons on their own, small ones in columns of three. */
  #stacks(into, items, level, keyBase) {
    let stack = null;
    items.forEach((item, ii) => {
      const key = `${keyBase}/${ii}`;
      if (item === '-') {
        stack = null;
        into.append(h('span', { class: 'mbar-vsep', role: 'separator' }));
      } else if (item.size === 'large' && level === 0) {
        stack = null;
        into.append(itemButton(item, 'large', key, this.#bar));
      } else {
        if (!stack || stack.childElementCount >= STACK) {
          stack = h('div', { class: 'mbar-stack' });
          into.append(stack);
        }
        stack.append(itemButton(item, 'small', key, this.#bar));
      }
    });
  }

  // ---------- Fitting the width ----------

  #scheduleFit() {
    if (this.#frame) return;
    this.#frame = requestAnimationFrame(() => {
      this.#frame = 0;
      if (this.el.clientWidth !== this.#width) this.#fit();
    });
  }

  /** Panels shrink from the end: large buttons become small, then a panel becomes one button. */
  #fit() {
    if (!this.el.isConnected) return;
    this.#width = this.el.clientWidth;
    const { body, strip } = this.#els;
    if (!body || body.hidden || !strip?.clientWidth) return;
    const tab = this.#tabs.find(x => x.id === this.#selected);
    if (!tab) return;
    const groups = listOf(tab.groups).filter(isItem);
    const levels = groups.map(() => 0);
    this.#fill(strip, tab, levels);
    const fits = () => strip.scrollWidth <= strip.clientWidth + 1;
    if (fits()) return;
    const redo = gi => strip.querySelector(`:scope > [data-group="${gi}"]`)?.replaceWith(this.#panel(tab, groups[gi], gi, levels[gi]));
    const hasLarge = gi => listOf(groups[gi].items).some(i => isItem(i) && i.size === 'large');
    for (let gi = groups.length - 1; gi >= 0 && !fits(); gi--) if (hasLarge(gi)) { levels[gi] = 1; redo(gi); }
    for (let gi = groups.length - 1; gi >= 0 && !fits(); gi--) { levels[gi] = 2; redo(gi); }
  }

  // ---------- Menus and panels ----------

  /** Where focus goes back after a command from a menu: what had it before the bar. */
  #returnTarget() {
    return this.#keysReturn ?? focusBefore(this.el);
  }

  #popup(anchor, items, focusFirst = !!this.#keys || anchor.matches(':focus-visible')) {
    const back = this.#returnTarget();
    this.#exitKeys(false);
    popupUnder(anchor, items, { focusFirst, back });
  }

  /** The File menu of a `menu: true` tab. */
  #openMenuFor(tab, b, focusFirst = false) {
    const items = this.#menu(listOf(tab.items));
    if (!this.#menuToken) this.#menuBack = this.#returnTarget();   // kept while ← → move along the tabs
    this.#exitKeys(false);
    this.#markOpen(b);
    const token = {};
    this.#menuToken = token;
    this.#openTab = tab.id;
    const r = b.getBoundingClientRect();
    openMenu(rtl() ? r.right : r.left, r.bottom + 1, items, {
      anchor: b, focusFirst,
      onEdge: dir => this.#edge(b, dir),
      onClose: reason => {
        if (this.#menuToken !== token) return;
        this.#menuToken = null;
        this.#openTab = null;
        this.#markOpen(null);
        if (reason === 'escape' && b.isConnected) b.focus();
        else if (reason === 'action' && this.#menuBack?.isConnected) this.#menuBack.focus();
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

  /** ← / → out of the open File menu: the next tab. */
  #edge(from, dir) {
    const list = this.#els.tabButtons;
    const i = list.indexOf(from);
    if (i < 0 || list.length < 2) return;
    const to = list[(i + (dir === 'next' ? 1 : -1) + list.length) % list.length];
    const tab = this.#tabs.find(x => x.id === to.dataset.tab);
    if (!tab) return;
    if (tab.menu) return this.#openMenuFor(tab, to, true);
    closeMenu();
    this.select(tab.id);
    if (this.#state.collapsed) this.#openFloat();
    this.#updateTabs();
    to.focus();
  }

  #tabClick(tab, b) {
    if (tab.menu) {
      if (this.#openTab === tab.id) closeMenu();
      else this.#openMenuFor(tab, b, b.matches(':focus-visible'));
      return;
    }
    if (this.#state.collapsed) {
      if (this.#float && this.#selected === tab.id) return this.#closeFloat(false);
      this.select(tab.id);
      this.#openFloat();
    } else this.select(tab.id);
  }

  #openFloat() {
    if (this.#float || !this.#state.collapsed) return;
    this.#float = true;
    this.#renderBody();
  }

  #closeFloat(focusTab) {
    if (!this.#float) return;
    this.#float = false;
    this.#closeSlide();
    const { body } = this.#els;
    if (body) {
      body.hidden = true;
      body.classList.remove('mbar-float');
    }
    this.el.classList.remove('mbar-floating');
    this.#watchOutside();
    if (focusTab) this.#els.tabButtons?.find(b => b.dataset.tab === this.#selected)?.focus();
  }

  #toggleSlide(panel, gi, items, label, btn, keyBase) {
    if (this.#slide?.gi === gi) return this.#closeSlide();
    this.#closeSlide();
    const body = this.#els.body;
    const content = h('div', { class: 'mbar-slide-content' });
    this.#stacks(content, items, 0, keyBase);
    const pin = h('button', {
      type: 'button', class: 'mbar-btn mbar-slide-pin', 'aria-pressed': 'false', tabindex: '-1', title: t('keepOpen'), 'aria-label': t('keepOpen'),
    }, icon('pin'));
    pin.addEventListener('click', () => {
      this.#slidePinned = !this.#slidePinned;
      pin.setAttribute('aria-pressed', String(this.#slidePinned));
    });
    const el = h('div', { class: 'mbar-slide', role: 'group', 'aria-label': label || t('moreCommands') }, content, pin);
    body.append(el);
    // Screen distances over the scale of the window's contents (interface scale, desk zoom)
    const br = body.getBoundingClientRect(), pr = panel.getBoundingClientRect(), k = (br.width / body.offsetWidth) || 1;
    el.style.insetInlineStart = `${(rtl() ? br.right - pr.right : pr.left - br.left) / k}px`;
    el.style.minWidth = `${pr.width / k}px`;
    btn.setAttribute('aria-expanded', 'true');
    this.#slide = { gi, el, btn };
    this.#slidePinned = false;
    this.#watchOutside();
    if (btn.matches(':focus-visible')) el.querySelector('button.mbar-btn:not(:disabled)')?.focus();
  }

  #closeSlide() {
    if (!this.#slide) return;
    this.#slide.el.remove();
    this.#slide.btn.setAttribute('aria-expanded', 'false');
    this.#slide = null;
    this.#slidePinned = false;
    this.#watchOutside();
  }

  #closeAll() {
    if (this.#menuToken) closeMenu();
    this.#closeSlide();
    this.#float = false;
    this.#exitKeys(false);
    this.#watchOutside();
  }

  #onOutside = e => {
    const target = e.target instanceof Element ? e.target : null;
    if (target?.closest('.menu')) return;
    if (this.#slide && !this.#slidePinned && !this.#slide.el.contains(target) && !this.#slide.btn.contains(target)) this.#closeSlide();
    if (this.#float && !this.el.contains(target)) this.#closeFloat(false);
  };

  #watchOutside() {
    const need = !!(this.#float || this.#slide);
    if (need === this.#watching) return;
    this.#watching = need;
    if (need) addEventListener('pointerdown', this.#onOutside, true);
    else removeEventListener('pointerdown', this.#onOutside, true);
  }

  #focusOut(e) {
    const to = e.relatedTarget instanceof Element ? e.relatedTarget : null;
    if (!to || this.el.contains(to) || to.closest('.menu')) return;
    this.#exitKeys(false);
    if (this.#float) this.#closeFloat(false);
  }

  // ---------- Keyboard ----------

  #tabKey(e, tab, b) {
    if (lineKey(e, this.#els.tabButtons)) return;
    if (e.key === 'Escape') {
      if (this.#float) this.#closeFloat(true);
      else this.#exitKeys(true);
      return;
    }
    if (e.key !== 'ArrowDown' && e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    if (tab.menu) return this.#openMenuFor(tab, b, true);
    this.select(tab.id);
    if (this.#state.collapsed) this.#openFloat();
    if (e.key === 'ArrowDown') this.#bodyButtons()[0]?.focus();
  }

  #bodyButtons(scope = this.#els.strip) {
    return scope ? [...scope.querySelectorAll('button.mbar-btn')].filter(b => visible(b) && !b.disabled) : [];
  }

  #bodyKey(e) {
    const inSlide = this.#slide?.el.contains(e.target);
    const list = this.#bodyButtons(inSlide ? this.#slide.el : this.#els.strip);
    if (lineKey(e, list)) return;
    if (e.key === 'Escape' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (inSlide) {
        const btn = this.#slide.btn;
        this.#closeSlide();
        return btn.focus();
      }
      if (e.key === 'Escape' && this.#float) return this.#closeFloat(true);
      this.#els.tabButtons?.find(b => b.dataset.tab === this.#selected)?.focus();
    } else if (e.key === 'ArrowDown' && e.target.getAttribute?.('aria-haspopup')) {
      e.preventDefault();
      e.target.click();
    }
  }

  /** Keys in the scope (not the double Ctrl). */
  #onKey(e) {
    if (this.#keys) this.#keyTip(e);
    else if (e.key === 'Escape' && this.#slide && !this.#slidePinned && !this.#slide.el.contains(e.target)) this.#closeSlide();
    else if (e.key === 'Escape' && this.#float && !this.el.contains(e.target)) this.#closeFloat(false);
  }

  /** Double Ctrl held: the keys of the buttons, and the access keys of the tabs, until it is released. */
  #peek(on) {
    if (on) {
      if (this.#keys) return;   // the access keys show the keys already
      if (this.#state.collapsed && !this.#float) {
        this.#peekFloat = true;
        this.#openFloat();
      }
      this.el.classList.add('mbar-peek');
      this.#drawTips('top');
      this.#drawKeys();
      return;
    }
    if (!this.el.classList.contains('mbar-peek')) return;
    this.el.classList.remove('mbar-peek');
    this.#clearTips();
    if (this.#peekFloat) {
      this.#peekFloat = false;
      this.#closeFloat(false);
    }
  }

  #enterKeys() {
    this.#peek(false);
    this.#keysReturn = this.el.contains(document.activeElement) ? null : document.activeElement;
    this.#keys = { level: 'top' };
    this.el.classList.add('mbar-keys');
    this.#showTips();
    (this.#els.tabButtons.find(b => b.tabIndex === 0) ?? this.#els.tabButtons[0])?.focus();
  }

  #exitKeys(restore) {
    if (!this.#keys) return;
    this.#keys = null;
    this.el.classList.remove('mbar-keys');
    this.#clearTips();
    const back = this.#keysReturn;
    this.#keysReturn = null;
    if (restore && this.el.contains(document.activeElement)) {
      if (back?.isConnected && back !== document.body) back.focus();
      else document.activeElement.blur();
    }
  }

  #clearTips() {
    for (const tip of this.#tips) tip.tip.remove();
    this.#tips = [];
    this.#labels.clear();
  }

  /** The access keys of the level, with the keys of the buttons. */
  #showTips() {
    this.#drawTips(this.#keys.level);
    this.#drawKeys();
  }

  /**
   * The keys of the buttons on show: after the name of a small button, under a large one; the quick
   * access in one line on the row of the tabs, before the pin; on the other tabs, a mark with the
   * keys of their buttons.
   */
  #drawKeys() {
    const quick = [...(this.#els.quick?.querySelectorAll('button.mbar-btn') ?? [])]
      .map(b => ({ b, item: this.#itemOf.get(b) })).filter(x => x.item)
      .map(x => ({ ...x, keys: keysOf(x.item) })).filter(x => x.keys.length);
    if (quick.length) {
      quick.forEach(x => this.#labels.mark(x.b));
      const line = quick.map(({ item, keys }) => ({ text: `${parseLabel(item.label).text} ${keys.map(k => k.text).join(', ')}`, fixed: keys.every(k => k.fixed) }));
      this.#labels.add(this.el.querySelector('.mbar-pin') ?? this.#els.quick, line, 'before');
    }
    for (const b of this.#bodyButtons(this.#els.body)) {
      if (b.classList.contains('mbar-arrow') || b.classList.contains('mbar-slide-pin') || b.classList.contains('mbar-pmore')) continue;
      const item = this.#itemOf.get(b);
      if (item) this.#labels.add(b, keysOf(item), b.classList.contains('mbar-large') ? 'under' : 'after');
    }
    for (const b of this.#els.tabButtons ?? []) {
      if (b.dataset.tab === this.#selected) continue;
      const tab = this.#tabs.find(x => x.id === b.dataset.tab);
      if (!tab) continue;
      const items = tab.menu ? listOf(tab.items) : listOf(tab.groups).filter(isItem).flatMap(g => [...listOf(g.items), ...listOf(g.more)]);
      this.#labels.add(b, tabKeys(items), 'mark');
    }
  }

  #drawTips(level) {
    for (const tip of this.#tips) tip.tip.remove();
    this.#tips = [];
    this.#labels.clear();
    const entries = [];
    if (level === 'top') {
      [...(this.#els.quick?.querySelectorAll('button.mbar-btn') ?? [])].slice(0, 9)
        .forEach((b, i) => entries.push({ el: b, text: '', key: String(i + 1) }));
      for (const b of this.#els.tabButtons) {
        const tab = this.#tabs.find(x => x.id === b.dataset.tab);
        entries.push({ el: b, ...parseLabel(tab?.label) });
      }
    } else {
      for (const b of this.#bodyButtons(this.#els.body)) {
        if (b.classList.contains('mbar-arrow') || b.classList.contains('mbar-slide-pin')) continue;
        const item = this.#itemOf.get(b);
        const label = item ? parseLabel(item.label) : { text: b.getAttribute('aria-label') ?? b.textContent, key: null };
        entries.push({ el: b, ...label });
      }
    }
    const keys = assignKeys(entries);
    const er = this.el.getBoundingClientRect(), k = (er.width / this.el.offsetWidth) || 1;
    entries.forEach((en, i) => {
      // Small buttons: under the icon, so the name stays readable
      const glyph = en.el.classList.contains('mbar-small') ? en.el.querySelector('.ico') : null;
      const r = (glyph ?? en.el).getBoundingClientRect();
      if (!keys[i] || !r.width) return;
      const tip = h('span', { class: 'mbar-kt', 'aria-hidden': 'true' }, keys[i]);
      tip.style.left = `${(r.left - er.left + r.width / 2) / k}px`;
      tip.style.top = `${(r.bottom - er.top) / k}px`;
      this.el.append(tip);
      this.#tips.push({ key: keys[i], el: en.el, tip });
    });
  }

  #keyTip(e) {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      if (this.#keys.level === 'tab') {
        this.#keys.level = 'top';
        this.#closeFloat(false);
        this.#els.tabButtons.find(b => b.dataset.tab === this.#selected)?.focus();
        this.#showTips();
      } else this.#exitKeys(true);
      return;
    }
    const k = e.key.length === 1 ? e.key.toLocaleUpperCase() : null;
    const hit = k && this.#tips.find(x => x.key === k);
    if (!hit) {
      if (e.key.length === 1) e.preventDefault();
      else this.#exitKeys(false);
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    const el = hit.el;
    if (this.#keys.level === 'top' && el.dataset.tab) {
      const tab = this.#tabs.find(x => x.id === el.dataset.tab);
      if (!tab) return;
      if (tab.menu) {
        el.focus();
        return this.#openMenuFor(tab, el, true);
      }
      this.select(tab.id);
      if (this.#state.collapsed) this.#openFloat();
      el.focus();
      this.#keys.level = 'tab';
      return this.#showTips();
    }
    el.focus();
    if (el.classList.contains('mbar-pmore')) {
      this.#exitKeys(false);
      el.click();
      return this.#slide?.el.querySelector('button.mbar-btn:not(:disabled)')?.focus();
    }
    el.click();
  }

  /**
   * What the help box of a button shows: its name, its `tip` and its keys. Nothing for a button whose
   * name is on it and that has no tip and no keys: the box would only repeat it.
   */
  #hintOf(b) {
    const item = this.#itemOf.get(b) ?? this.#itemOf.get(b.closest('.mbar-split'));
    if (!item) return null;
    const name = parseLabel(item.label).text;
    const tip = String(textOf(item.tip) ?? '').trim();
    const keys = shortcutOf(item);
    const named = [...b.querySelectorAll('.mbar-label')].some(visible);
    if (!tip && !keys && named) return null;
    if (!name && !tip) return null;
    return [
      name && h('div', { class: 'mbar-hint-t' }, name),
      tip && tip !== name && h('div', { class: 'mbar-hint-d' }, tip),
      keys && h('div', { class: 'mbar-hint-k' }, keys),
    ].filter(Boolean);
  }

  #settingsMenu(e) {
    e.preventDefault();
    const st = this.#state;
    const mark = on => (on ? 'check' : undefined);
    const target = e.target instanceof Element ? e.target : null;
    const button = target?.closest('button.mbar-btn');
    const item = button && (this.#itemOf.get(button) ?? this.#itemOf.get(button.closest('.mbar-split')));
    const own = item && this.#o.itemMenu ? listOf(this.#o.itemMenu(item)) : [];
    const items = [
      ...own, ...(own.length ? ['-'] : []),
      { label: t('autoHide'), icon: mark(st.collapsed), action: () => this.setCollapsed(!st.collapsed) },
      { label: t('titles'), icon: mark(st.titles), action: () => this.setTitles(!st.titles) },
    ];
    if (this.#o.quick.length) items.push({ label: t('quick'), icon: mark(st.quick), action: () => this.setQuick(!st.quick) });
    if (this.#saved) items.push('-', { label: t('reset'), action: () => this.reset() });
    let { clientX: x, clientY: y } = e;
    if (!x && !y) {
      const r = (this.el.contains(document.activeElement) ? document.activeElement : this.el).getBoundingClientRect();
      x = rtl() ? r.right : r.left;
      y = r.bottom;
    }
    this.#exitKeys(false);
    openMenu(x, y, items, { focusFirst: !e.clientX && !e.clientY });
  }
}
