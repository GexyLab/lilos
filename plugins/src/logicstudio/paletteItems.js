import { openMenu } from '@lilos/sdk';
import { t } from './i18n.js';
import { templates } from './templates.js';
import { templateDef, templatePack, PALETTE_KINDS, openTemplateManager } from './templateUi.js';

/**
 * What both palettes show (the list of the left panel, palette.js, and the window with icons,
 * paletteWindow.js): the blocks or components of the installed packages, by category, in order,
 * split into subcategories, with the same search and the same click / drag / context menu / F1.
 * The user's templates come first, in the category «Template» (their categories are its
 * subcategories): the blocks' palette has those of schemas, the components' one those of windows.
 */
export const BLOCK_ORDER = ['templates', 'value', 'constMath', 'constPhysics', 'constAstro', 'logic', 'math', 'text', 'object', 'list', 'matrix', 'units', 'signal', 'control', 'geometry', 'trig', 'functions', 'integrals', 'analysis', 'time', 'console', 'schema', 'ui', 'lilos', 'net', 'hardware', 'db', 'exception', 'program', 'draw', 'other'];
export const COMPONENT_ORDER = ['templates', 'text', 'values', 'commands', 'containers', 'charts', 'draw', 'other'];
export const DRAG_TYPE = 'application/x-logicstudio-item';
export const OTHER_SUB = '~other';   // the items without a subcategory in a category that has some

/** The icon of each category, for the groups of the window. */
export const CATEGORY_ICONS = {
  blocks: {
    templates: 'template', value: 'hash', constMath: 'calculator', constPhysics: 'bolt', constAstro: 'globe', logic: 'logic', math: 'calculator', text: 'text',
    object: 'braces', list: 'list', matrix: 'matrix', units: 'gauge', signal: 'wave', control: 'sync', geometry: 'shapes', trig: 'triangle',
    functions: 'function', integrals: 'integral', analysis: 'chart', time: 'clock', console: 'terminal', schema: 'portIn', ui: 'window',
    lilos: 'monitor', net: 'transfer', hardware: 'chip', db: 'database', exception: 'warning', program: 'play', draw: 'pencil', other: 'more',
  },
  components: { templates: 'template', text: 'text', values: 'slider', commands: 'press', containers: 'group', charts: 'chart', draw: 'pencil', other: 'more' },
};

/** The items of a list ('blocks' | 'components'): [{ def, pack }], without obsolete blocks and the objects of components. */
export function paletteItems(studio, kind) {
  const items = [];
  for (const p of studio.catalog?.packages ?? []) {
    for (const def of kind === 'blocks' ? p.blocks : p.components) {
      // the object of a component is made from the window, not from here
      if (def.role === 'component') continue;
      // replaced by other blocks: saved schemas still use it, it is no longer offered
      if (def.obsolete) continue;
      items.push({ def, pack: p });
    }
  }
  for (const meta of templates.list(PALETTE_KINDS[kind])) items.push({ def: templateDef(meta), pack: templatePack(meta) });
  return items;
}

/** Whether a definition answers a search (lower case): its name, its type, or exactly its glyph. */
export function matches(studio, def, q) {
  if (!q) return true;
  return studio.label(def).toLowerCase().includes(q) || def.type.toLowerCase().includes(q) || (def.glyph ?? '').toLowerCase() === q
    || (def.template?.description ?? '').toLowerCase().includes(q);
}

export const categoryOf = (def, kind) => {
  const order = kind === 'blocks' ? BLOCK_ORDER : COMPONENT_ORDER;
  return order.includes(def.category) ? def.category : 'other';
};

/** The items by category, in the palette's order: [{ cat, items }] (only the categories with items). */
export function byCategory(items, kind) {
  const groups = new Map();
  for (const it of items) {
    const cat = categoryOf(it.def, kind);
    (groups.get(cat) ?? groups.set(cat, []).get(cat)).push(it);
  }
  return (kind === 'blocks' ? BLOCK_ORDER : COMPONENT_ORDER).filter(c => groups.has(c)).map(cat => ({ cat, items: groups.get(cat) }));
}

/** The subcategories of a category's items, in order: [{ id, label, items }]; null when it has none. */
export function subgroups(studio, list) {
  if (!list.some(it => it.def.subcategory)) return null;
  const subs = new Map();
  list.forEach((it, i) => {
    const sc = it.def.subcategory;
    const id = sc?.id ?? OTHER_SUB;
    if (!subs.has(id)) subs.set(id, { id, label: sc ? studio.label(sc) : t('palette.otherSub'), order: sc ? (sc.order ?? Infinity) : Infinity, first: sc ? i : Infinity, items: [] });
    subs.get(id).items.push(it);
  });
  return [...subs.values()].sort((a, b) => a.order - b.order || a.first - b.first);
}

export const byLabel = studio => (a, b) => studio.label(a.def).localeCompare(studio.label(b.def));

export const categoryLabel = (kind, cat) => t(`cat.${kind}.${cat}`);

/**
 * What an item does, in both palettes: a click puts it in the middle of the editor; dragging puts it
 * where it is dropped; the context menu adds it or opens its documentation, as F1 does.
 */
export function wireItem(studio, el, def) {
  const view = () => studio.current?.view;
  el.addEventListener('click', () => view()?.place?.(def));
  el.addEventListener('dragstart', e => { e.dataTransfer.setData(DRAG_TYPE, def.type); e.dataTransfer.effectAllowed = 'copy'; });
  const docOf = () => (def.template ? 'ide/templates' : def.type);
  el.addEventListener('contextmenu', e => {
    e.preventDefault();
    const r = el.getBoundingClientRect();
    openMenu(e.clientX || r.left + 24, e.clientY || r.bottom, [
      { label: t('palette.add'), icon: 'plus', disabled: !view()?.place, action: () => view()?.place?.(def) },
      def.template ? { label: t('tpl.manager'), icon: 'template', action: () => openTemplateManager(studio, def.template.id) } : null,
      { label: t('menu.docs'), icon: 'help', shortcut: 'F1', action: () => studio.showDoc(docOf()) },
    ].filter(Boolean));
  });
  el.addEventListener('keydown', e => {
    if (e.key === 'F1') { e.preventDefault(); e.stopPropagation(); studio.showDoc(docOf()); }
  });
  if (def.template?.description) el.title = `${el.title}\n${def.template.description}`;
  return el;
}
