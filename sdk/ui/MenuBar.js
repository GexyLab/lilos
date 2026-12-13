import { h } from '../core/dom.js';
import { Emitter } from '../core/events.js';
import { storage } from '../core/storage.js';
import { shortcuts } from '../core/shortcuts.js';
import { locale } from '../core/locale.js';
import { icon } from './icons.js';
import { openMenu, closeMenu } from './ContextMenu.js';

const { t } = locale.define('lilos:sdk.menuBar', {
  en: { strings: {
    bar: 'Menu bar',
    quick: 'Quick access',
    style: 'Bar style',
    'style.classic': 'Classic',
    'style.icons': 'Icons',
    'style.ribbon': 'Ribbon',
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

/**
 * Menu bar for app windows, in three styles drawn from one description of the commands:
 *   classic  a row of menus (File, Edit…) that open drop-down menus
 *   icons    tabs, and below them a row of icon buttons (the name shows on hover)
 *   ribbon   tabs, and below them panels of large and small buttons with icon and name
 * Icons and ribbon are fixed (the panel always shows) or auto-hide (only the tabs: a click opens the
 * panel over the content, and it closes after a command). The app gives the starting style; the user
 * changes it with a right click on the bar, saved per bar id under 'lilos:menubar'.
 *
 *   const bar = new MenuBar({ id: 'editor', style: 'ribbon', tabs: [...] });
 *   win.body.prepend(bar.el);
 *
 * Options:
 *   id         stable id, key of the user's choices (required)
 *   style      'classic' | 'icons' | 'ribbon' (default 'classic')
 *   styles     styles the user can pick (default all three)
 *   collapsed  auto-hide at start (icons and ribbon; default false)
 *   titles     panel titles in the ribbon (default true)
 *   quick      quick access: ids of items, shown before the tabs (icons and ribbon)
 *   scope      element whose focus lets Alt and F10 reach the bar (default: its window)
 *   tabs       [{ id, label, menu?, items?, groups?, context? }]
 *                menu: true     always a drop-down menu (File), with `items`
 *                groups         [{ label, icon?, items: [...], more?: [...] }]: the panels
 *                context: true  a contextual tab, hidden until context(id, true)
 *
 * Items:
 *   { id?, label, icon?, action?, command?, shortcut?, tip?, disabled?, enabled?(), checked?, danger?, size?, items? }
 *   '-'      separator
 *   label    '&File' makes F the access key ('&&' is a plain '&'); otherwise the first free letter
 *   command  a shortcuts command id: its keys show next to the item, it runs when there is no
 *            action, and the item is disabled while the command is not active
 *   checked  boolean or function: the item is a toggle (pressed, or ✓ in menus)
 *   size     'large': icon above the name in the ribbon (small elsewhere and when room is short)
 *   items    array or function. With action or command: a split button (the arrow opens them);
 *            without: a button that opens a menu.
 *   enabled, checked and items as functions are read each time the item is shown; refresh() redraws.
 *
 * Keyboard: Alt (pressed and released) or F10 shows the access keys; ← → move between menus and
 * tabs, ↓ enters, Esc goes back. The context-menu key or Shift+F10 on the bar: the style menu.
 * Events: 'change' { style, collapsed, titles, quick }, 'tab' { id }
 */
const STYLES = ['classic', 'icons', 'ribbon'];
const STORAGE_KEY = 'menubar';
const STACK = 3;          // small buttons per column in a ribbon panel
const LETTER = /[\p{L}\p{N}]/u;
const SPARE_KEYS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

const textOf = v => (typeof v === 'function' ? v() : v);
const listOf = v => {
  const list = typeof v === 'function' ? v() : v;
  return Array.isArray(list) ? list : [];
};
const isItem = v => !!v && typeof v === 'object';
const rtl = () => document.documentElement.dir === 'rtl';
const visible = el => !el.hidden && el.getClientRects().length > 0;

/** '&File' → { text: 'File', key: 'F', at: 0 }; '&&' is a plain '&'. */
function parseLabel(raw) {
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
function assignKeys(entries, used = new Set()) {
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
function labelEl({ text, key, at }) {
  let i = at;
  if (i < 0 && key) i = [...text].findIndex(ch => ch.toLocaleUpperCase() === key);
  if (i < 0) return h('span', { class: 'mbar-label' }, text);
  const chars = [...text];
  return h('span', { class: 'mbar-label' }, chars.slice(0, i).join(''), h('span', { class: 'mbar-ak' }, chars[i]), chars.slice(i + 1).join(''));
}

export class MenuBar extends Emitter {
  #o;
  #state;
  #saved = false;
  #tabs = [];
  #shown = new Set();         // contextual tabs on show
  #selected = null;
  #lastPlain = null;          // last selected tab that is not contextual
  #els = {};
  #itemOf = new WeakMap();    // button → item
  #openTab = null;            // classic menu, or File menu, open now
  #menuToken = null;
  #menuBack = null;           // focus before the menus of the bar opened
  #float = false;             // auto-hide panel open over the content
  #slide = null;              // { gi, el, btn } panel stretched down
  #slidePinned = false;
  #watching = false;
  #keys = null;               // { level: 'top' | 'tab' } while the access keys show
  #keysReturn = null;
  #tips = [];
  #altAlone = false;
  #width = -1;
  #frame = 0;
  #ro;

  constructor({ id, style = 'classic', styles = STYLES, collapsed = false, titles = true, quick = [], scope = null, tabs = [] } = {}) {
    super();
    if (!id) throw new Error('MenuBar: id is required');
    const allowed = (Array.isArray(styles) ? styles : STYLES).filter(s => STYLES.includes(s));
    const pick = allowed.length ? allowed : ['classic'];
    this.#o = {
      id: String(id), styles: pick, scope, quick: Array.isArray(quick) ? quick.map(String) : [],
      defaults: { style: pick.includes(style) ? style : pick[0], collapsed: !!collapsed, titles: titles !== false, quick: true },
    };
    this.#state = this.#load();
    this.el = h('div', { class: 'mbar' });
    this.el.addEventListener('contextmenu', e => this.#settingsMenu(e));
    this.el.addEventListener('focusout', e => this.#focusOut(e));
    // A mouse click on a button does not take the focus from the content (Cut, Copy… act on its selection)
    this.el.addEventListener('mousedown', e => { if (e.target instanceof Element && e.target.closest('button')) e.preventDefault(); });
    this.#setTabs(tabs);
    addEventListener('keydown', this.#onKeyDown, true);
    addEventListener('keyup', this.#onKeyUp, true);
    addEventListener('pointerdown', this.#onAnyPointer, true);
    addEventListener('blur', this.#onBlur);
    this.#ro = new ResizeObserver(() => this.#scheduleFit());
    this.#ro.observe(this.el);
    this.#render();
  }

  // ---------- Public ----------

  get style() { return this.#state.style; }
  get collapsed() { return this.#state.collapsed; }
  get selected() { return this.#selected; }

  setStyle(style) {
    if (!this.#o.styles.includes(style) || style === this.#state.style) return;
    this.#state.style = style;
    this.#changed();
  }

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

  /** Back to the app's style and options, forgetting the user's choices. */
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

  /** Select a tab (icons and ribbon): its panel shows. */
  select(id) {
    const tab = this.#visibleTabs().find(x => x.id === String(id) && !x.menu);
    if (!tab) return;
    const changed = this.#selected !== tab.id;
    this.#selected = tab.id;
    if (!tab.context) this.#lastPlain = tab.id;
    this.#closeSlide();
    if (this.#state.style !== 'classic') {
      this.#updateTabs();
      this.#renderBody();
    }
    if (changed) this.emit('tab', { id: tab.id });
  }

  /** Redraw the buttons: enabled, checked and items are read again. */
  refresh() {
    if (this.#state.style !== 'classic') this.#renderBody();
  }

  destroy() {
    this.#closeAll();
    this.#ro.disconnect();
    cancelAnimationFrame(this.#frame);
    removeEventListener('keydown', this.#onKeyDown, true);
    removeEventListener('keyup', this.#onKeyUp, true);
    removeEventListener('pointerdown', this.#onAnyPointer, true);
    removeEventListener('blur', this.#onBlur);
    this.el.remove();
  }

  // ---------- State ----------

  #all() {
    const all = storage.get(STORAGE_KEY, {});
    return all && typeof all === 'object' && !Array.isArray(all) ? all : {};
  }

  /** The user's saved choices, checked against what this bar allows; the app's for the rest. */
  #load() {
    const d = this.#o.defaults;
    const s = this.#all()[this.#o.id];
    this.#saved = !!s && typeof s === 'object' && !Array.isArray(s);
    if (!this.#saved) return { ...d };
    const bool = (v, fallback) => (typeof v === 'boolean' ? v : fallback);
    return {
      style: this.#o.styles.includes(s.style) ? s.style : d.style,
      collapsed: bool(s.collapsed, d.collapsed),
      titles: bool(s.titles, d.titles),
      quick: bool(s.quick, d.quick),
    };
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

  #runnable(item) {
    return typeof item.action === 'function' || !!item.command;
  }

  #disabled(item) {
    if (item.disabled === true) return true;
    if (typeof item.enabled === 'function' && !item.enabled()) return true;
    if (typeof item.action !== 'function' && item.command && !shortcuts.active(item.command)) return true;
    return !this.#runnable(item) && item.items === undefined;
  }

  #checked(item) {
    return typeof item.checked === 'function' ? !!item.checked() : !!item.checked;
  }

  #shortcut(item) {
    return item.shortcut ?? (item.command ? shortcuts.label(item.command) : '');
  }

  #run(item) {
    if (this.#disabled(item)) return;
    try {
      if (typeof item.action === 'function') item.action();
      else if (item.command) shortcuts.run(item.command);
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

  /** Items as openMenu() entries: groups apart by separators, split buttons as submenus. */
  #toMenu(items) {
    const out = [];
    for (const item of items) {
      if (item === '-') {
        if (out.length && out[out.length - 1] !== '-') out.push('-');
      } else if (isItem(item)) out.push(this.#menuEntry(item));
    }
    while (out[out.length - 1] === '-') out.pop();
    return out;
  }

  #menuEntry(item) {
    const { text } = parseLabel(item.label);
    const disabled = this.#disabled(item);
    const sub = item.items !== undefined;
    if (sub && !this.#runnable(item)) return { label: text, icon: item.icon, disabled, items: this.#toMenu(listOf(item.items)) };
    const entry = {
      label: text, danger: item.danger, swatch: item.swatch, disabled,
      icon: 'checked' in item ? (this.#checked(item) ? 'check' : undefined) : item.icon,
      shortcut: this.#shortcut(item) || undefined,
      action: () => this.#run(item),
    };
    return sub ? { label: text, icon: item.icon, disabled, items: [entry, '-', ...this.#toMenu(listOf(item.items))] } : entry;
  }

  #groupsMenu(groups) {
    const out = [];
    for (const g of groups) {
      if (!isItem(g)) continue;
      const part = this.#toMenu([...listOf(g.items), '-', ...listOf(g.more)]);
      if (!part.length) continue;
      if (out.length) out.push('-');
      out.push(...part);
    }
    return out;
  }

  #tabMenu(tab) {
    return tab.menu ? this.#toMenu(listOf(tab.items)) : this.#groupsMenu(listOf(tab.groups));
  }

  #findItem(id) {
    const walk = list => {
      for (const item of list) {
        if (!isItem(item)) continue;
        if (item.id != null && String(item.id) === id) return item;
        const found = Array.isArray(item.items) ? walk(item.items) : null;
        if (found) return found;
      }
      return null;
    };
    for (const tab of this.#tabs) {
      const lists = tab.menu ? [listOf(tab.items)] : listOf(tab.groups).filter(isItem).flatMap(g => [listOf(g.items), listOf(g.more)]);
      for (const list of lists) {
        const found = walk(list);
        if (found) return found;
      }
    }
    return null;
  }

  // ---------- Rendering ----------

  #render() {
    const s = this.#state;
    this.el.className = ['mbar', `mbar-${s.style}`, s.style !== 'classic' && s.collapsed && 'mbar-collapsed',
      s.style === 'ribbon' && !s.titles && 'mbar-notitles', this.#keys && 'mbar-keys'].filter(Boolean).join(' ');
    this.#clearTips();
    this.#width = -1;
    if (s.style === 'classic') this.#renderClassic();
    else this.#renderTabbed();
    this.#fit();
  }

  #renderClassic() {
    const tabs = this.#visibleTabs();
    const labels = tabs.map(tab => parseLabel(tab.label));
    const keys = assignKeys(labels);
    const buttons = tabs.map((tab, i) => {
      const b = h('button', {
        type: 'button', class: 'mbar-menu', role: 'menuitem', 'aria-haspopup': 'menu', 'aria-expanded': 'false',
        tabindex: i === 0 ? '0' : '-1', dataset: { tab: tab.id, key: keys[i] ?? '' },
      }, labelEl({ ...labels[i], key: keys[i] }));
      b.addEventListener('click', () => this.#toggleMenu(tab, b));
      b.addEventListener('pointerenter', () => { if (this.#openTab && this.#openTab !== tab.id) this.#openMenuFor(tab, b); });
      b.addEventListener('keydown', e => this.#rowKey(e, b));
      return b;
    });
    const more = h('button', {
      type: 'button', class: 'mbar-menu mbar-more', hidden: true, tabindex: '-1', role: 'menuitem',
      'aria-haspopup': 'menu', 'aria-expanded': 'false', title: t('menus'), 'aria-label': t('menus'),
    }, icon('menu'));
    more.addEventListener('click', () => this.#toggleOverflow(more));
    more.addEventListener('keydown', e => this.#rowKey(e, more));
    const row = h('div', { class: 'mbar-row', role: 'menubar', 'aria-label': t('bar') }, buttons, more);
    this.#els = { row, buttons, more };
    this.el.replaceChildren(row);
  }

  #renderTabbed() {
    const st = this.#state;
    const tabs = this.#visibleTabs();
    const quickItems = st.quick ? this.#o.quick.map(id => this.#findItem(id)).filter(Boolean) : [];
    const quick = quickItems.length
      ? h('div', { class: 'mbar-quick', role: 'toolbar', 'aria-label': t('quick') }, quickItems.map((item, i) => this.#button(item, 'icon', `quick/${i}`)))
      : null;
    quick?.addEventListener('keydown', e => this.#lineKey(e, [...quick.querySelectorAll('button.mbar-btn')]));
    const firstQuick = quick?.querySelector('button.mbar-btn');
    if (firstQuick) firstQuick.tabIndex = 0;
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
    if (first) first.tabIndex = 0;   // the panel is one stop of Tab; arrows move inside it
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
    const groups = listOf(tab.groups).filter(isItem);
    if (this.#state.style === 'ribbon') {
      groups.forEach((g, gi) => strip.append(this.#panel(tab, g, gi, levels?.[gi] ?? 0)));
      return;
    }
    groups.forEach((g, gi) => {
      if (gi) strip.append(h('span', { class: 'mbar-gsep', role: 'separator' }));
      listOf(g.items).forEach((item, ii) => {
        if (item === '-') strip.append(h('span', { class: 'mbar-gsep', role: 'separator' }));
        else if (isItem(item)) strip.append(this.#button(item, 'icon', `${tab.id}/${gi}/${ii}`));
      });
      const more = listOf(g.more);
      if (more.length) {
        const label = parseLabel(g.label).text;
        const pseudo = { label: label || t('moreCommands'), icon: 'more', items: g.more };
        const b = h('button', {
          type: 'button', class: 'mbar-btn mbar-icon mbar-gmore', tabindex: '-1', 'aria-haspopup': 'menu',
          title: t('moreCommands'), 'aria-label': label ? `${label}: ${t('moreCommands')}` : t('moreCommands'), dataset: { mbarKey: `${tab.id}/${gi}/more` },
        }, h('span', { class: 'mbar-caret', 'aria-hidden': 'true' }, '▾'));
        b.addEventListener('click', () => this.#popup(b, this.#toMenu(more)));
        this.#itemOf.set(b, pseudo);
        strip.append(b);
      }
    });
    const over = h('button', {
      type: 'button', class: 'mbar-btn mbar-icon mbar-overflow', hidden: true, tabindex: '-1', 'aria-haspopup': 'menu',
      title: t('more'), 'aria-label': t('more'), dataset: { mbarKey: `${tab.id}/overflow` },
    }, icon('more'));
    over.addEventListener('click', () => this.#popup(over, this.#overflowItems(strip, over)));
    strip.append(over);
  }

  /** A button for an item: kind 'icon', 'small' or 'large'; split buttons come in a wrapper. */
  #button(item, kind, key) {
    const { text } = parseLabel(item.label);
    const disabled = this.#disabled(item);
    const toggle = 'checked' in item;
    const runnable = this.#runnable(item);
    const hasMenu = item.items !== undefined;
    const split = hasMenu && runnable;
    const sc = this.#shortcut(item);
    const tip = [textOf(item.tip) || text, sc && `(${sc})`].filter(Boolean).join(' ');
    const labelInMain = kind !== 'icon' && !(split && kind === 'large');
    const main = h('button', {
      type: 'button', class: `mbar-btn mbar-${kind}${item.danger ? ' mbar-danger' : ''}`, disabled, tabindex: '-1',
      title: kind === 'icon' || sc || item.tip ? tip : null,
      'aria-label': labelInMain ? null : text,
      'aria-pressed': toggle ? String(this.#checked(item)) : null,
      'aria-haspopup': hasMenu && !runnable ? 'menu' : null,
      dataset: { mbarKey: key },
    },
      item.icon ? icon(item.icon) : h('span', { class: 'ico mbar-noico' }),
      labelInMain && h('span', { class: 'mbar-label' }, text),
      hasMenu && !runnable && h('span', { class: 'mbar-caret', 'aria-hidden': 'true' }, '▾'),
    );
    main.addEventListener('click', () => (hasMenu && !runnable ? this.#popup(main, this.#toMenu(listOf(item.items))) : this.#run(item)));
    this.#itemOf.set(main, item);
    if (!split) return main;
    const arrow = h('button', {
      type: 'button', class: `mbar-btn mbar-arrow mbar-${kind}-arrow`, disabled, tabindex: '-1', 'aria-haspopup': 'menu',
      'aria-label': t('options', { name: text }), title: t('options', { name: text }), dataset: { mbarKey: `${key}/menu` },
    }, kind === 'large' && h('span', { class: 'mbar-label' }, text), h('span', { class: 'mbar-caret', 'aria-hidden': 'true' }, '▾'));
    arrow.addEventListener('click', () => this.#popup(arrow, this.#toMenu(listOf(item.items))));
    const wrap = h('span', { class: `mbar-split mbar-split-${kind}` }, main, arrow);
    this.#itemOf.set(wrap, item);
    return wrap;
  }

  /** A ribbon panel. level 0: as described; 1: large buttons become small; 2: one button that opens a menu. */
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
      b.addEventListener('click', () => this.#popup(b, this.#toMenu([...items, '-', ...more])));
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
        type: 'button', class: 'mbar-btn mbar-pmore', tabindex: '-1', 'aria-expanded': 'false', title: t('moreCommands'),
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
        into.append(this.#button(item, 'large', key));
      } else {
        if (!stack || stack.childElementCount >= STACK) {
          stack = h('div', { class: 'mbar-stack' });
          into.append(stack);
        }
        stack.append(this.#button(item, 'small', key));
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

  #fit() {
    if (!this.el.isConnected) return;
    this.#width = this.el.clientWidth;
    if (this.#state.style === 'classic') return this.#fitClassic();
    const { body, strip } = this.#els;
    if (!body || body.hidden || !strip?.clientWidth) return;
    if (this.#state.style === 'icons') this.#fitIcons(strip);
    else this.#fitRibbon(strip);
  }

  #fitClassic() {
    const { row, buttons, more } = this.#els;
    if (!row?.clientWidth) return;
    for (const b of buttons) b.hidden = false;
    more.hidden = true;
    if (row.scrollWidth > row.clientWidth + 1) {
      more.hidden = false;
      for (let i = buttons.length - 1; i >= 0 && row.scrollWidth > row.clientWidth + 1; i--) buttons[i].hidden = true;
    }
    const shown = [...buttons, more].filter(b => !b.hidden);
    if (!shown.some(b => b.tabIndex === 0)) {
      for (const b of [...buttons, more]) b.tabIndex = -1;
      if (shown[0]) shown[0].tabIndex = 0;
    }
  }

  #fitIcons(strip) {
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

  #fitRibbon(strip) {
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

  #overflowItems(strip, over) {
    const items = [];
    for (const part of strip.children) {
      if (part === over || !part.hidden) continue;
      if (part.classList.contains('mbar-gsep')) items.push('-');
      else {
        const item = this.#itemOf.get(part);
        if (item) items.push(item);
      }
    }
    return this.#toMenu(items);
  }

  // ---------- Menus and panels ----------

  /** Where focus goes back after a command from a menu: what had it before the bar. */
  #returnTarget() {
    if (this.#keysReturn) return this.#keysReturn;
    const a = document.activeElement;
    return a && a !== document.body && !this.el.contains(a) && !a.closest('.menu') ? a : null;
  }

  #popup(anchor, items, focusFirst = !!this.#keys || anchor.matches(':focus-visible')) {
    if (!items.length) return;
    const r = anchor.getBoundingClientRect();
    const back = this.#returnTarget();
    this.#exitKeys(false);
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

  #toggleMenu(tab, b) {
    if (this.#openTab === tab.id) closeMenu();
    else this.#openMenuFor(tab, b, b.matches(':focus-visible'));
  }

  #openMenuFor(tab, b, focusFirst = false) {
    const items = this.#tabMenu(tab);
    if (!this.#menuToken) this.#menuBack = this.#returnTarget();   // kept while ← → move along the bar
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

  #toggleOverflow(more) {
    if (this.#openTab === '\u0000more') return closeMenu();
    const items = this.#els.buttons.filter(b => b.hidden).map(b => {
      const tab = this.#tabs.find(x => x.id === b.dataset.tab);
      return { label: parseLabel(tab.label).text, items: this.#tabMenu(tab) };
    });
    if (!this.#menuToken) this.#menuBack = this.#returnTarget();
    this.#markOpen(more);
    const token = {};
    this.#menuToken = token;
    this.#openTab = '\u0000more';
    const r = more.getBoundingClientRect();
    openMenu(rtl() ? r.right : r.left, r.bottom + 1, items, {
      anchor: more, focusFirst: more.matches(':focus-visible'),
      onEdge: dir => this.#edge(more, dir),
      onClose: reason => {
        if (this.#menuToken !== token) return;
        this.#menuToken = null;
        this.#openTab = null;
        this.#markOpen(null);
        if (reason === 'escape' && more.isConnected) more.focus();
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

  /** ← / → out of an open menu: the next menu of the bar, or the next tab. */
  #edge(from, dir) {
    const list = this.#state.style === 'classic'
      ? [...this.#els.buttons, this.#els.more].filter(b => !b.hidden)
      : this.#els.tabButtons;
    const i = list.indexOf(from);
    if (i < 0 || list.length < 2) return;
    const to = list[(i + (dir === 'next' ? 1 : -1) + list.length) % list.length];
    if (to === this.#els.more) return this.#toggleOverflowFocus(to);
    const tab = this.#tabs.find(x => x.id === to.dataset.tab);
    if (!tab) return;
    if (this.#state.style === 'classic' || tab.menu) return this.#openMenuFor(tab, to, true);
    closeMenu();
    this.select(tab.id);
    if (this.#state.collapsed) this.#openFloat();
    this.#updateTabs();
    to.focus();
  }

  #toggleOverflowFocus(more) {
    closeMenu();
    more.focus();
    this.#toggleOverflow(more);
  }

  #tabClick(tab, b) {
    if (tab.menu) return this.#toggleMenu(tab, b);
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
    const br = body.getBoundingClientRect(), pr = panel.getBoundingClientRect();
    el.style.insetInlineStart = `${rtl() ? br.right - pr.right : pr.left - br.left}px`;
    el.style.minWidth = `${pr.width}px`;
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

  /** Arrows along a line of buttons (row of menus, tabs, quick access, panel). */
  #lineKey(e, list) {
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

  #rowKey(e, b) {
    if (this.#lineKey(e, [...this.#els.buttons, this.#els.more])) return;
    if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (b === this.#els.more) return this.#toggleOverflow(b);
      const tab = this.#tabs.find(x => x.id === b.dataset.tab);
      if (tab) this.#openMenuFor(tab, b, true);
    } else if (e.key === 'Escape') this.#exitKeys(true);
  }

  #tabKey(e, tab, b) {
    if (this.#lineKey(e, this.#els.tabButtons)) return;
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
    if (this.#lineKey(e, list)) return;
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

  #inScope() {
    const scope = this.#o.scope ?? this.el.closest('.window') ?? document.body;
    const a = document.activeElement;
    if (a && a !== document.body) return scope.contains(a);
    return !scope.classList.contains('window') || !scope.classList.contains('inactive');
  }

  #onKeyDown = e => {
    if (!this.el.isConnected) return;
    if (e.key === 'Alt') {
      if (!e.repeat) this.#altAlone = !e.ctrlKey && !e.shiftKey && !e.metaKey;
      return;
    }
    this.#altAlone = false;
    if (document.querySelector('body > .menu') || !this.#inScope()) return;
    if (e.key === 'F10' && !e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey) {
      e.preventDefault();
      e.stopPropagation();
      this.#toggleKeys();
      return;
    }
    if (this.#keys) this.#keyTip(e);
    else if (e.key === 'Escape' && this.#slide && !this.#slidePinned && !this.#slide.el.contains(e.target)) this.#closeSlide();
    else if (e.key === 'Escape' && this.#float && !this.el.contains(e.target)) this.#closeFloat(false);
  };

  #onKeyUp = e => {
    if (e.key !== 'Alt') return;
    const alone = this.#altAlone;
    this.#altAlone = false;
    if (!alone || !this.el.isConnected || document.querySelector('body > .menu') || !this.#inScope()) return;
    e.preventDefault();
    this.#toggleKeys();
  };

  #onAnyPointer = e => {
    this.#altAlone = false;
    if (this.#keys && !(e.target instanceof Element && this.el.contains(e.target))) this.#exitKeys(false);
  };

  #onBlur = () => {
    this.#altAlone = false;
  };

  #toggleKeys() {
    if (this.#keys) this.#exitKeys(true);
    else this.#enterKeys();
  }

  #enterKeys() {
    this.#keysReturn = this.el.contains(document.activeElement) ? null : document.activeElement;
    this.#keys = { level: 'top' };
    this.el.classList.add('mbar-keys');
    if (this.#state.style === 'classic') {
      ([...this.#els.buttons, this.#els.more].find(b => b.tabIndex === 0 && !b.hidden) ?? this.#els.buttons.find(b => !b.hidden))?.focus();
      return;
    }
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
  }

  #showTips() {
    this.#clearTips();
    const entries = [];
    if (this.#keys.level === 'top') {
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
    const er = this.el.getBoundingClientRect();
    entries.forEach((en, i) => {
      // Small buttons: under the icon, so the name stays readable
      const glyph = en.el.classList.contains('mbar-small') ? en.el.querySelector('.ico') : null;
      const r = (glyph ?? en.el).getBoundingClientRect();
      if (!keys[i] || !r.width) return;
      const tip = h('span', { class: 'mbar-kt', 'aria-hidden': 'true' }, keys[i]);
      tip.style.left = `${r.left - er.left + r.width / 2}px`;
      tip.style.top = `${r.bottom - er.top}px`;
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
    if (this.#state.style === 'classic') {
      const b = k && this.#els.buttons.find(x => !x.hidden && x.dataset.key === k);
      if (!b) return;
      e.preventDefault();
      e.stopPropagation();
      const tab = this.#tabs.find(x => x.id === b.dataset.tab);
      b.focus();
      if (tab) this.#openMenuFor(tab, b, true);
      return;
    }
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

  #settingsMenu(e) {
    e.preventDefault();
    const st = this.#state;
    const mark = on => (on ? 'check' : undefined);
    const items = [];
    if (this.#o.styles.length > 1) {
      items.push({ label: t('style'), items: this.#o.styles.map(s => ({ label: t(`style.${s}`), icon: mark(st.style === s), action: () => this.setStyle(s) })) });
    }
    if (st.style !== 'classic') {
      items.push({ label: t('autoHide'), icon: mark(st.collapsed), action: () => this.setCollapsed(!st.collapsed) });
      if (st.style === 'ribbon') items.push({ label: t('titles'), icon: mark(st.titles), action: () => this.setTitles(!st.titles) });
      if (this.#o.quick.length) items.push({ label: t('quick'), icon: mark(st.quick), action: () => this.setQuick(!st.quick) });
    }
    if (this.#saved) items.push('-', { label: t('reset'), action: () => this.reset() });
    if (!items.length) return;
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
