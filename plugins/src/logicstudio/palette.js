import { h, icon, openMenu, storage } from '@lilos/sdk';
import { t } from './i18n.js';
import { paletteItems, matches, byCategory, subgroups, byLabel, categoryLabel, wireItem } from './paletteItems.js';

/**
 * Blocchi (or Componenti, in a window): what the installed packages give, by category, with a
 * search, as a list in the left panel (the other way to show them is paletteWindow.js). A click puts
 * it in the middle of the editor; dragging puts it where it is dropped; the context menu (and F1 on
 * an item) also opens its documentation. A click on a category folds it or opens it again; the
 * folded ones are remembered per list (blocks / components). While searching every category with
 * results is open, and folding one lasts only until the search changes.
 *
 * A crowded category is split into subcategories: a definition may have
 * `subcategory: { id, label: { en, it }, order }` (from the engine 1.9.0). Its blocks go under a
 * smaller heading, also foldable (key `<category>/<id>`), ordered by `order` and then by where they
 * first appear; blocks without one in such a category go under «Altri», at the end.
 */
const FOLD_KEY = 'logicstudio.palette';   // { blocks: [folded categories and category/subcategory], components: [...] }

export class Palette {
  el; #list; #search;
  #studio;
  #query = '';
  #folded = { blocks: new Set(), components: new Set() };
  #searchFolded = new Set();   // folded while searching, forgotten when the search changes

  constructor(studio) {
    this.#studio = studio;
    this.#search = h('input', { type: 'search', class: 'ls-search', placeholder: t('palette.search'), 'aria-label': t('palette.search') });
    this.#search.addEventListener('input', () => { this.#query = this.#search.value.trim().toLowerCase(); this.#searchFolded.clear(); this.render(); });
    const saved = storage.get(FOLD_KEY, {}) ?? {};
    for (const kind of ['blocks', 'components']) {
      if (Array.isArray(saved[kind])) saved[kind].filter(c => typeof c === 'string').forEach(c => this.#folded[kind].add(c));
    }
    this.#list = h('div', { class: 'ls-pal-list' });
    this.el = h('div', { class: 'ls-pal' }, this.#search, this.#list);
  }

  get kind() { return this.#studio.current?.kind === 'window' ? 'components' : 'blocks'; }

  #foldSet() { return this.#query ? this.#searchFolded : this.#folded[this.kind]; }

  #setFolded(keys, folded) {
    const set = this.#foldSet();
    for (const k of keys) folded ? set.add(k) : set.delete(k);
    if (!this.#query) {
      try { storage.set(FOLD_KEY, { blocks: [...this.#folded.blocks], components: [...this.#folded.components] }); } catch { /* not saved: only this session */ }
    }
    this.render();
  }

  #itemRow(def, pack, nested) {
    const studio = this.#studio;
    const row = h('button', {
      type: 'button', class: `ls-pal-it cat-${def.category}${nested ? ' nested' : ''}`, draggable: true, title: def.template ? `${pack.name} · ${pack.version}` : `${def.type} · ${pack.name} ${pack.version}`,
      disabled: !studio.current?.view?.place,
    }, icon(def.icon ?? 'blocks'), h('span', {}, studio.label(def)));
    return wireItem(studio, row, def);
  }

  render() {
    const studio = this.#studio;
    const kind = this.kind;
    const q = this.#query;
    const shown = paletteItems(studio, kind).filter(({ def }) => matches(studio, def, q));
    const groups = byCategory(shown, kind);
    const rows = [];
    const folds = this.#foldSet();
    const cats = groups.map(g => g.cat);
    const sort = byLabel(studio);
    for (const { cat, items: list } of groups) {
      const folded = folds.has(cat);
      const head = h('button', {
        type: 'button', class: `ls-pal-cat cat-${cat}${folded ? ' folded' : ''}`, 'aria-expanded': String(!folded),
        title: t(folded ? 'palette.expand' : 'palette.collapse'),
        onclick: () => this.#setFolded([cat], !folded),
      }, h('span', { class: 'tw', 'aria-hidden': 'true' }, folded ? '▸' : '▾'), h('i', { class: 'sw' }), h('span', { class: 'nm' }, categoryLabel(kind, cat)), h('span', { class: 'n' }, String(list.length)));
      head.addEventListener('contextmenu', e => {
        e.preventDefault();
        const r = head.getBoundingClientRect();
        openMenu(e.clientX || r.left + 24, e.clientY || r.bottom, [
          { label: t(folded ? 'palette.expand' : 'palette.collapse'), icon: folded ? 'plus' : 'minus', action: () => this.#setFolded([cat], !folded) },
          { label: t('palette.collapseAll'), disabled: cats.every(c => folds.has(c)), action: () => this.#setFolded(cats, true) },
          { label: t('palette.expandAll'), disabled: !cats.some(c => folds.has(c)), action: () => this.#setFolded(cats, false) },
        ]);
      });
      rows.push(head);
      if (folded) continue;
      const subs = subgroups(studio, list);
      if (!subs) {
        for (const { def, pack } of list.sort(sort)) rows.push(this.#itemRow(def, pack, false));
        continue;
      }
      const subKeys = subs.map(s => `${cat}/${s.id}`);
      for (const sub of subs) {
        const key = `${cat}/${sub.id}`;
        const subFolded = folds.has(key);
        const subHead = h('button', {
          type: 'button', class: `ls-pal-sub cat-${cat}${subFolded ? ' folded' : ''}`, 'aria-expanded': String(!subFolded),
          title: t(subFolded ? 'palette.expand' : 'palette.collapse'),
          onclick: () => this.#setFolded([key], !subFolded),
        }, h('span', { class: 'tw', 'aria-hidden': 'true' }, subFolded ? '▸' : '▾'), h('span', { class: 'nm' }, sub.label), h('span', { class: 'n' }, String(sub.items.length)));
        subHead.addEventListener('contextmenu', e => {
          e.preventDefault();
          const r = subHead.getBoundingClientRect();
          openMenu(e.clientX || r.left + 24, e.clientY || r.bottom, [
            { label: t(subFolded ? 'palette.expand' : 'palette.collapse'), icon: subFolded ? 'plus' : 'minus', action: () => this.#setFolded([key], !subFolded) },
            { label: t('palette.collapseSubs'), disabled: subKeys.every(k => folds.has(k)), action: () => this.#setFolded(subKeys, true) },
            { label: t('palette.expandSubs'), disabled: !subKeys.some(k => folds.has(k)), action: () => this.#setFolded(subKeys, false) },
          ]);
        });
        rows.push(subHead);
        if (subFolded) continue;
        for (const { def, pack } of sub.items.sort(sort)) rows.push(this.#itemRow(def, pack, true));
      }
    }
    if (!rows.length) rows.push(h('p', { class: 'ls-empty' }, studio.engineError ? t('palette.noEngine') : q ? t('palette.noMatch') : t('palette.empty')));
    // More blocks and components: the Marketplace
    if (!studio.engineError) rows.push(h('button', { type: 'button', class: 'ls-pal-more', onclick: () => studio.openMarket() }, icon('plus'), t('palette.more')));
    this.#list.replaceChildren(...rows);
  }
}
