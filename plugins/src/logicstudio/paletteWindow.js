import { Window, h, icon, storage } from '@lilos/sdk';
import { setLogicTypeColors } from './lib/ui/LogicCanvas.js';
import { t } from './i18n.js';
import { prefs } from './prefs.js';
import { paletteItems, matches, byCategory, subgroups, byLabel, categoryLabel, wireItem, CATEGORY_ICONS } from './paletteItems.js';

/**
 * Blocchi (or Componenti) in a window of its own, as icons: chosen in Impostazioni di Logic Studio →
 * Blocchi e componenti (prefs.palette = 'window'); then the left panel has only Progetto.
 *
 *   Gruppi      the categories, as tiles with their icon, colour and number of items
 *   a group     its items as icons with the name under them (prefs.names), split into sections by
 *               subcategory («Altri» last)
 *
 * The search on top searches the page shown: in a group only that group (with «Anche in altri
 * gruppi: N · Cerca ovunque» when other groups have results), on the groups' page everywhere, the
 * results split by group (each with «Apri ›»). Going to another page empties the search, except
 * «Cerca ovunque» and «Apri ›», which bring it along. Esc empties the search, then goes back to the
 * groups; Backspace in the empty search and Alt+← go back too. The arrows move between the icons.
 *
 * An item does what it does in the list (paletteItems.wireItem): click, drag, context menu, F1.
 * The list shown (blocks / components) follows the tab of the IDE. The window remembers its place,
 * its size and the last page of each list (storage 'logicstudio.paletteWindow').
 */
const STATE_KEY = 'logicstudio.paletteWindow';   // { x, y, w, h, page: { blocks, components } }
const CAT = /^[a-zA-Z]{1,40}$/;

function readState() {
  const s = storage.get(STATE_KEY, {}) ?? {};
  const num = (v, min, max) => (Number.isFinite(v) && v >= min && v <= max ? v : null);
  return {
    x: num(s.x, -10000, 100000), y: num(s.y, -10000, 100000),
    w: num(s.w, 240, 2000), h: num(s.h, 260, 2000),
    page: { blocks: CAT.test(s.page?.blocks ?? '') ? s.page.blocks : null, components: CAT.test(s.page?.components ?? '') ? s.page.components : null },
  };
}

/** Glyph size by length: one character larger, more than three smaller. */
const glyphClass = g => { const n = [...g].length; return n > 3 ? 'gl long' : n === 1 ? 'gl one' : 'gl'; };

export class PaletteWindow {
  win;
  #studio;
  #root; #search; #scope; #nav; #body;
  #page;
  #query = '';
  #kind = 'blocks';

  constructor(studio) {
    this.#studio = studio;
    const saved = readState();
    this.#page = saved.page;
    this.saved = saved;
    this.win = new Window({
      title: t('left.blocks'), subtitle: t('app.name'), icon: 'blocks', width: saved.w ?? 340, height: saved.h ?? 560,
      minWidth: 240, minHeight: 260, maximizable: false, onTop: prefs.get().onTop,
    });
    this.#search = h('input', { type: 'search', class: 'ls-pw-q', 'aria-label': t('palette.search') });
    this.#search.addEventListener('input', () => { this.#query = this.#search.value; this.#render(); });
    this.#search.addEventListener('keydown', e => this.#searchKey(e));
    this.#scope = h('div', { class: 'ls-pw-scope', 'aria-live': 'polite' });
    this.#nav = h('div', { class: 'ls-pw-nav' });
    this.#body = h('div', { class: 'ls-pw-body' });
    this.#body.addEventListener('keydown', e => this.#arrows(e));
    this.#root = h('div', { class: 'ls lgc-scope ls-pw' },
      h('label', { class: 'ls-pw-search' }, icon('search'), this.#search),
      this.#scope, this.#nav, this.#body,
      h('div', { class: 'ls-pw-foot' }, t('pw.foot')));
    this.win.body.append(this.#root);
    this.win.el.addEventListener('keydown', e => {
      if (e.altKey && e.key === 'ArrowLeft' && this.#page[this.#kind]) { e.preventDefault(); this.#go(null); }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') { e.preventDefault(); this.#search.focus(); this.#search.select(); }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') { e.preventDefault(); this.win.emit('close'); }
    });
    // closed by the user, or with the IDE: its place and size for the next time
    this.win.on('dismiss', () => this.remember());
    this.applyPrefs();
    this.render();
  }

  get closed() { return !this.win.el.isConnected; }

  /** Where to open it again: the point of the screen of its top left corner, if it is still on the screen. */
  get at() {
    const { x, y } = this.saved;
    if (x === null || y === null || x > innerWidth - 60 || y > innerHeight - 40 || x < -200 || y < 0) return null;
    return { x, y };
  }

  remember() {
    if (!this.win.el.isConnected) return;
    const r = this.win.el.getBoundingClientRect();
    const state = { x: Math.round(r.left), y: Math.round(r.top), w: this.win.el.offsetWidth, h: this.win.el.offsetHeight, page: this.#page };
    this.saved = { ...this.saved, ...state };
    try { storage.set(STATE_KEY, state); } catch { /* not saved: only this session */ }
  }

  /** The preferences that change how it looks (icon size, names) or where it stays (on top). */
  applyPrefs() {
    const p = prefs.get();
    setLogicTypeColors(this.#root, p.typeColors);
    this.#root.classList.remove('s', 'm', 'l');
    this.#root.classList.add(p.iconSize);
    this.#root.classList.toggle('no-names', !p.names);
    this.win.onTop = p.onTop;
  }

  /** Shown again: the list follows the IDE's tab (blocks for a schema, components for a window). */
  render() {
    const kind = this.#studio.current?.kind === 'window' ? 'components' : 'blocks';
    if (kind !== this.#kind) { this.#kind = kind; this.#query = ''; }
    this.win.setTitle(kind === 'blocks' ? t('left.blocks') : t('left.components'), t('app.name'));
    this.#render();
  }

  #go(page, keepQuery = false) {
    this.#page[this.#kind] = page;
    if (!keepQuery) this.#query = '';
    this.#render();
    this.#search.focus({ preventScroll: true });
    try { storage.set(STATE_KEY, { ...storage.get(STATE_KEY, {}), page: this.#page }); } catch { /* only this session */ }
  }

  #searchKey(e) {
    if (e.key === 'Escape') {
      if (this.#query) { e.preventDefault(); e.stopPropagation(); this.#query = ''; this.#render(); }
      else if (this.#page[this.#kind]) { e.preventDefault(); e.stopPropagation(); this.#go(null); }
    } else if (e.key === 'Backspace' && !this.#search.value && this.#page[this.#kind]) {
      e.preventDefault(); this.#go(null);
    } else if (e.key === 'ArrowDown') {
      const first = this.#body.querySelector('.ls-pw-tile:not(:disabled), .ls-pw-grp');
      if (first) { e.preventDefault(); first.focus(); }
    } else if (e.key === 'Enter') {
      const first = this.#body.querySelector('.ls-pw-tile:not(:disabled), .ls-pw-grp');
      if (first) { e.preventDefault(); first.click(); }
    }
  }

  /** The arrows between the icons (and the groups): ← → in the reading order, ↑ ↓ to the nearest one above / below. */
  #arrows(e) {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key) || e.altKey || e.ctrlKey || e.metaKey) return;
    const all = [...this.#body.querySelectorAll('.ls-pw-tile, .ls-pw-grp')];
    const i = all.indexOf(document.activeElement);
    if (i < 0) return;
    e.preventDefault();
    const rtl = getComputedStyle(this.#body).direction === 'rtl';
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      const step = (e.key === 'ArrowRight') !== rtl ? 1 : -1;
      all[Math.max(0, Math.min(all.length - 1, i + step))].focus();
      return;
    }
    const here = all[i].getBoundingClientRect();
    const down = e.key === 'ArrowDown';
    let best = null, bestScore = Infinity;
    for (const el of all) {
      const r = el.getBoundingClientRect();
      const dy = down ? r.top - here.bottom : here.top - r.bottom;
      if (dy < -2) continue;
      const score = dy * 4 + Math.abs(r.left + r.width / 2 - (here.left + here.width / 2));
      if (score < bestScore) { best = el; bestScore = score; }
    }
    if (best) best.focus();
    else if (!down) this.#search.focus();
  }

  #render() {
    const studio = this.#studio;
    const kind = this.#kind;
    const all = paletteItems(studio, kind);
    const cats = byCategory(all, kind);
    let page = this.#page[kind];
    if (page && !cats.some(c => c.cat === page)) page = null;   // a package removed meanwhile
    const group = page ? cats.find(c => c.cat === page) : null;
    const q = this.#query.trim().toLowerCase();
    const groupName = group ? categoryLabel(kind, group.cat) : '';

    if (this.#search.value !== this.#query) this.#search.value = this.#query;
    this.#search.placeholder = group ? t('pw.searchIn', { group: groupName }) : t(kind === 'blocks' ? 'pw.searchAllBlocks' : 'pw.searchAllComponents');
    this.#scope.replaceChildren(group ? t('pw.scopeGroup', { group: groupName }) : t('pw.scopeAll'));

    if (group) {
      this.#nav.replaceChildren(
        h('button', { type: 'button', class: 'ls-pw-back', title: `${t('pw.groups')} (Alt+←)`, onclick: () => this.#go(null) }, icon('arrowLeft'), h('span', {}, t('pw.groups'))),
        h('span', { class: 'ls-pw-crumb', 'aria-hidden': 'true' }, '/'),
        h('i', { class: `ls-pw-sw cat-${group.cat}` }),
        h('b', {}, groupName),
        h('span', { class: 'n' }, String(group.items.length)));
    } else {
      this.#nav.replaceChildren(h('b', {}, t(kind === 'blocks' ? 'left.blocks' : 'left.components')),
        h('span', { class: 'n' }, t('pw.count', { groups: cats.length, items: all.length })));
    }

    const out = [];
    const sort = byLabel(studio);
    const tiles = list => h('div', { class: 'ls-pw-tiles' }, ...list.sort(sort).map(({ def, pack }) => this.#tile(def, pack)));
    if (!all.length) {
      out.push(h('p', { class: 'ls-empty' }, studio.engineError ? t('palette.noEngine') : t('palette.empty')));
    } else if (!group && !q) {
      out.push(h('div', { class: 'ls-pw-groups' }, ...cats.map(({ cat, items }) => h('button', {
        type: 'button', class: `ls-pw-grp cat-${cat}`, onclick: () => this.#go(cat),
      }, h('span', { class: 'gi' }, icon(CATEGORY_ICONS[kind][cat] ?? 'more')), h('span', { class: 'nm' }, categoryLabel(kind, cat)), h('span', { class: 'n' }, String(items.length))))));
    } else if (!group) {
      for (const { cat, items } of cats) {
        const hits = items.filter(({ def }) => matches(studio, def, q));
        if (!hits.length) continue;
        out.push(h('div', { class: `ls-pw-sec cat-${cat}` }, h('i', { class: 'ls-pw-sw' }), h('span', { class: 'nm' }, categoryLabel(kind, cat)), h('span', { class: 'n' }, String(hits.length)),
          h('button', { type: 'button', class: 'ls-pw-open', onclick: () => this.#go(cat, true) }, t('pw.open'))));
        out.push(tiles(hits));
      }
      if (!out.length) out.push(h('p', { class: 'ls-empty' }, t('pw.noMatch', { q: this.#query.trim() })));
    } else {
      const here = group.items.filter(({ def }) => matches(studio, def, q));
      const subs = subgroups(studio, here);
      if (subs) {
        for (const sub of subs) {
          out.push(h('div', { class: 'ls-pw-sec sub' }, h('span', { class: 'nm' }, sub.label), h('span', { class: 'n' }, String(sub.items.length))));
          out.push(tiles(sub.items));
        }
      } else if (here.length) out.push(tiles(here));
      if (q && !here.length) out.push(h('p', { class: 'ls-empty' }, t('pw.noMatchIn', { q: this.#query.trim(), group: groupName })));
      if (q) {
        const others = cats.filter(c => c !== group).reduce((n, c) => n + c.items.filter(({ def }) => matches(studio, def, q)).length, 0);
        if (others) {
          out.push(h('div', { class: 'ls-pw-more' }, h('span', {}, t('pw.alsoElsewhere', { n: others })),
            h('button', { type: 'button', onclick: () => this.#go(null, true) }, icon('search'), t('pw.searchEverywhere'))));
        }
      }
    }
    // More blocks and components: the Marketplace
    if (!studio.engineError && !group) out.push(h('button', { type: 'button', class: 'ls-pal-more', onclick: () => studio.openMarket() }, icon('plus'), t('palette.more')));
    this.#body.replaceChildren(...out);
  }

  #tile(def, pack) {
    const studio = this.#studio;
    const label = studio.label(def);
    const tile = h('button', {
      type: 'button', class: `ls-pw-tile cat-${def.category}`, draggable: true, title: def.template ? `${label}\n${pack.name} · ${pack.version}` : `${label}\n${def.type} · ${pack.name} ${pack.version}`, 'aria-label': label,
      disabled: !studio.current?.view?.place,
    }, h('span', { class: 'ic', 'aria-hidden': 'true' }, def.glyph ? h('span', { class: glyphClass(def.glyph) }, def.glyph) : icon(def.icon ?? 'blocks')),
    h('span', { class: 'nm', 'aria-hidden': 'true' }, label));
    return wireItem(studio, tile, def);
  }
}
