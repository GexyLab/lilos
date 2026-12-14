import { h, openMenu, messageBox } from '@lilos/sdk';
import { LogicCanvas } from './lib/ui/LogicCanvas.js';
import { portsOf, typesMatch, linkKey } from './lib/model.js';
import { DRAG_TYPE } from './paletteItems.js';
import { blockDocAddress } from './docs.js';
import { clipboard } from './clipboard.js';
import { templates, fragmentTemplate, adaptFragment, templateFragment, tell } from './templates.js';
import { saveAsTemplate } from './templateUi.js';
import { t, i18n } from './i18n.js';

/**
 * A schema (.lsch) in its tab: the canvas (SDK LogicCanvas), the blocks dropped from the palette,
 * the menus. Ports are added and removed in the properties sidebar (inspector.js), never here.
 * Copia / Taglia / Incolla go through the IDE's clipboard (clipboard.js); what is pasted, and the
 * templates put here, are fitted to this schema first (templates.adaptFragment).
 */
export class SchemaEditor {
  el; canvas; doc; name;
  #studio;
  #limits = { maxBlocks: 200, maxLinks: 600 };
  #windows = null;

  constructor(studio, doc, name) {
    this.#studio = studio;
    this.doc = doc;
    this.name = name;
    // the project's windows, loaded: pasted objects of components are checked against them
    this.#windows = Promise.all(Object.values(studio.ws?.project?.data.windows ?? {}).map(p => studio.ws.doc(p).catch(() => null))).catch(() => null);
    this.canvas = new LogicCanvas({
      schema: doc, catalog: studio.catalog, lang: i18n.lang,
      componentOf: b => this.componentOf(b),
      labels: {
        error: t('port.error'), missing: t('block.missing'), run: t('group.run'), group: t('group.name'), blocks: t('group.blocks'),
        thread: t('group.thread'), collapse: t('group.collapse'), runOff: t('group.runOff'),
      },
      ...studio.linkDisplay,
      clipboard: {
        write: f => this.#copy(f),
        read: () => this.#fromClipboard(),
        has: () => clipboard.kind === 'fragment',
      },
    });
    this.el = h('div', { class: 'ls-editor ls-schema' }, this.canvas.el);
    // the bar too: its contextual tabs and «Allinea», from 2 selected blocks
    this.canvas.on('select', () => {
      const s = this.canvas.selection;
      if (s.blocks.length + s.links.length + s.groups.length) studio.reveal('right');
      studio.inspector.render(); studio.refreshBar();
    });
    this.canvas.on('open', ({ id }) => this.open(id));
    this.canvas.on('contextmenu', e => this.#menu(e));
    this.canvas.on('linkDrop', e => this.#quickAdd(e));
    this.canvas.on('view', () => studio.renderStatus());
    doc.on('change', () => { studio.inspector.render(); studio.renderStatus(); });
    this.el.addEventListener('dragover', e => { if (e.dataTransfer.types.includes(DRAG_TYPE)) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; } });
    this.el.addEventListener('drop', e => {
      const type = e.dataTransfer.getData(DRAG_TYPE);
      const def = type && studio.itemDef(type, 'blocks');
      if (!def) return;
      e.preventDefault();
      this.place(def, this.canvas.toWorld(e.clientX, e.clientY));
    });
    // The objects of components need their windows' definitions
    this.#loadWindows();
    requestAnimationFrame(() => { if (!doc.data.blocks.length || !doc.data.view?.zoom) this.canvas.fit(); });
  }

  get selection() { return this.canvas.selection; }

  async #loadWindows() {
    const ws = this.#studio.ws;
    if (!ws?.project) return;
    for (const path of Object.values(ws.project.data.windows)) await ws.doc(path).catch(() => null);
    this.canvas.refresh(true);
  }

  /** For the object of a Componente UI: the component's definition and its added ports. */
  componentOf(block) {
    const ws = this.#studio.ws;
    const path = ws?.project?.data.windows[block.config.window];
    const win = path ? ws.loaded(path) : null;
    const node = win?.find(block.config.component)?.node;
    if (!node) return null;
    return { def: this.#studio.componentDef(node.type), added: node.added ?? { inputs: [], outputs: [] } };
  }

  setCatalog(catalog) { this.canvas.setCatalog(catalog); }
  show() { this.canvas.el.focus({ preventScroll: true }); }
  destroy() { this.canvas.destroy(); }

  place(def, at = null) {
    if (def?.template) { this.insertTemplate(def.template, at); return null; }
    if (this.doc.data.blocks.length >= this.#limits.maxBlocks) {
      messageBox(this.#studio.win, { icon: 'warning', title: t('limit.blocks', { n: this.#limits.maxBlocks }) });
      return null;
    }
    return this.canvas.place(def, at);
  }

  setLimits(limits) { this.#limits = { ...this.#limits, ...limits }; }

  // ------------------------------------------------------------------ clipboard and templates

  /** Copia: the fragment to the IDE's clipboard (passwords kept there, not in the system's text). */
  #copy(fragment) {
    const studio = this.#studio;
    const { tpl: own } = fragmentTemplate(studio, fragment, { schemaDoc: this.doc, secrets: true });
    const { tpl: shared } = fragmentTemplate(studio, fragment, { schemaDoc: this.doc });
    clipboard.set(own, shared);
  }

  /** Incolla: the clipboard's fragment fitted to this schema, or null (nothing there, or too many blocks). */
  #fromClipboard() {
    const item = clipboard.kind === 'fragment' ? clipboard.get() : null;
    return item ? this.#fit(templateFragment(item), item.consoles) : null;
  }

  /** A fragment fitted to this schema (adaptFragment, notes told), or null when the blocks would be too many. */
  #fit(fragment, consoles = []) {
    if (this.doc.data.blocks.length + fragment.blocks.length > this.#limits.maxBlocks) {
      messageBox(this.#studio.win, { icon: 'warning', title: t('limit.blocks', { n: this.#limits.maxBlocks }) });
      return null;
    }
    tell(adaptFragment(this.#studio, this.doc, fragment, consoles));
    return fragment;
  }

  /** A template of a schema (or of a part of one) into this schema: at `at` (a world point), else where Incolla puts things. */
  async insertTemplate(meta, at = null) {
    if (this.canvas.readOnly) return;
    try {
      const tpl = await templates.read(meta.id);
      if (tpl.kind !== 'fragment' && tpl.kind !== 'schema') return;
      await this.#windows;
      const fragment = this.#fit(templateFragment(tpl), tpl.consoles);
      if (fragment) this.canvas.paste(fragment, at);
    } catch (err) {
      messageBox(this.#studio.win, { icon: 'error', title: t('tpl.useFailed'), text: err.message });
    }
  }

  /** Copia, Taglia, Incolla and «Salva come template» for the menus and the bar. */
  get hasSelection() { const s = this.canvas.selection; return s.blocks.length + s.groups.length > 0; }
  copy() { this.canvas.copySelection(); this.#studio.refreshBar(); }
  cut() { this.canvas.cutSelection(); this.#studio.refreshBar(); }
  paste(at = null) { this.canvas.paste(null, at); }
  saveSelectionAsTemplate() { if (this.hasSelection) saveAsTemplate(this.#studio, { kind: 'fragment', editor: this }); }
  saveAsTemplate() { saveAsTemplate(this.#studio, { kind: 'schema', doc: this.doc, name: this.name }); }

  #clipItems(world = null) {
    const ro = this.canvas.readOnly;
    const sel = this.hasSelection;
    return [
      { label: t('clip.cut'), icon: 'cut', shortcut: 'Ctrl+X', disabled: ro || !sel, action: () => this.cut() },
      { label: t('clip.copy'), icon: 'copy', shortcut: 'Ctrl+C', disabled: !sel, action: () => this.copy() },
      { label: t('clip.paste'), icon: 'paste', shortcut: 'Ctrl+V', disabled: !this.canvas.canPaste, action: () => this.paste(world) },
    ];
  }

  statusText() {
    return t('status.schema', { blocks: this.doc.data.blocks.length, maxBlocks: this.#limits.maxBlocks, links: this.doc.data.links.length, maxLinks: this.#limits.maxLinks, zoom: Math.round(this.canvas.view.zoom * 100) });
  }

  /** The selected blocks that can be mirrored: those with ports (not the drawings). */
  mirrorable() {
    return this.canvas.selection.blocks.filter(id => {
      const b = this.doc.block(id);
      return b && this.#studio.blockDef(b.type)?.role !== 'drawing';
    });
  }

  /** Mirrors the selected blocks (one step of the history): each one turns over, inputs and outputs change side. */
  mirror() {
    const ids = this.mirrorable();
    if (ids.length && !this.canvas.readOnly) this.doc.setMirror(ids);
  }

  /** The «Allinea» menu: horizontally (left, centre, right, spread), vertically (top, middle, bottom, spread). */
  alignItems() {
    const n = this.canvas.selection.blocks.length;
    const item = (how, disabled = false) => ({ label: t(`align.${how}`), disabled, action: () => this.align(how) });
    return [
      item('left'), item('center'), item('right'), item('spreadX', n < 3),
      '-',
      item('top'), item('middle'), item('bottom'), item('spreadY', n < 3),
    ];
  }

  /**
   * Lines up the selected blocks (one step of the history): 'left' | 'center' | 'right' | 'top' |
   * 'middle' | 'bottom' on the edge (or centre) of the box around them; 'spreadX' | 'spreadY' leave
   * the first and last where they are and the same gap between the others (from 3 blocks).
   */
  align(how) {
    const list = this.canvas.selection.blocks.map(id => {
      const b = this.doc.block(id);
      const el = this.canvas.el.querySelector(`.lgc-block[data-id="${CSS.escape(id)}"]`);
      return b && { id, x: b.x, y: b.y, w: el?.offsetWidth ?? 160, h: el?.offsetHeight ?? 80 };
    }).filter(Boolean);
    if (list.length < 2 || this.canvas.readOnly) return;
    const x0 = Math.min(...list.map(r => r.x)), x1 = Math.max(...list.map(r => r.x + r.w));
    const y0 = Math.min(...list.map(r => r.y)), y1 = Math.max(...list.map(r => r.y + r.h));
    const pos = Object.fromEntries(list.map(r => [r.id, [r.x, r.y]]));
    const spread = (axis, size, from, to) => {
      if (list.length < 3) return;
      const sorted = [...list].sort((a, b) => a[axis] - b[axis]);
      const gap = (to - from - sorted.reduce((s, r) => s + r[size], 0)) / (sorted.length - 1);
      let at = from;
      for (const r of sorted) { pos[r.id][axis === 'x' ? 0 : 1] = at; at += r[size] + gap; }
    };
    for (const r of list) {
      const p = pos[r.id];
      if (how === 'left') p[0] = x0;
      else if (how === 'center') p[0] = (x0 + x1 - r.w) / 2;
      else if (how === 'right') p[0] = x1 - r.w;
      else if (how === 'top') p[1] = y0;
      else if (how === 'middle') p[1] = (y0 + y1 - r.h) / 2;
      else if (how === 'bottom') p[1] = y1 - r.h;
    }
    if (how === 'spreadX') spread('x', 'w', x0, x1);
    if (how === 'spreadY') spread('y', 'h', y0, y1);
    const moved = list.filter(r => Math.round(pos[r.id][0]) !== r.x || Math.round(pos[r.id][1]) !== r.y);
    if (moved.length) this.doc.place(Object.fromEntries(moved.map(r => [r.id, pos[r.id]])));
  }

  /** A double click (or «Apri finestra»): the window of a component's object. */
  open(id) {
    const block = this.doc.block(id);
    const def = block && this.#studio.blockDef(block.type);
    // The object of a component: its window
    if (def?.role === 'component') {
      const path = this.#studio.ws?.project?.data.windows[block.config.window];
      if (path) this.#studio.openElement('windows', path);
    }
  }

  #menu(e) {
    const items = [];
    const sel = this.canvas.selection;
    if (e.kind === 'block') {
      const block = this.doc.block(e.id);
      const def = this.#studio.blockDef(block?.type);
      items.push(...this.#clipItems());
      items.push({ label: t('menu.duplicate'), icon: 'copy', shortcut: 'Ctrl+D', action: () => this.canvas.duplicateSelection() });
      if (def?.role === 'drawing') items.push({ label: t('menu.editText'), icon: 'pencil', disabled: this.canvas.readOnly, action: () => this.canvas.editText(e.id) });
      else items.push({ label: t('menu.label'), icon: 'pencil', action: () => this.rename(e.id) });
      if (def?.role !== 'drawing') items.push({ label: t('menu.mirror'), icon: 'mirror', disabled: this.canvas.readOnly, action: () => this.mirror() });
      items.push(...this.#groupItemsOfBlocks(sel.blocks));
      if (sel.blocks.length > 1 && !this.canvas.readOnly) items.push({ label: t('tb.align'), icon: 'cols', items: this.alignItems() });
      if (def?.role === 'component') items.push({ label: t('menu.openWindow'), icon: 'window', action: () => this.open(e.id) });
      items.push({ label: t('tpl.saveSelection'), icon: 'template', action: () => this.saveSelectionAsTemplate() });
      items.push({ label: t('menu.docs'), icon: 'help', shortcut: 'F1', action: () => this.#studio.showDoc(blockDocAddress(this.#studio, block, b => this.componentOf(b))) });
      items.push('-');
      items.push({ label: t(sel.blocks.length > 1 ? 'menu.removeBlocks' : 'menu.removeBlock', { n: sel.blocks.length }), icon: 'trash', danger: true, shortcut: 'Canc', action: () => this.canvas.removeSelection() });
    } else if (e.kind === 'group') {
      items.push(...this.#clipItems());
      items.push('-');
      items.push(...this.#groupItems(e.id));
    } else if (e.kind === 'link') {
      items.push({ label: t('menu.docs'), icon: 'help', action: () => this.#studio.showDoc('ide/links') });
      items.push('-');
      items.push({ label: t('menu.removeLink'), icon: 'trash', danger: true, shortcut: 'Canc', action: () => this.canvas.removeSelection() });
    } else {
      items.push({ label: t('menu.addHere'), icon: 'plus', action: () => this.#quickAdd({ world: e.world, clientX: e.clientX, clientY: e.clientY }) });
      items.push({ label: t('clip.pasteHere'), icon: 'paste', shortcut: 'Ctrl+V', disabled: !this.canvas.canPaste, action: () => this.paste(e.world) });
      items.push({ label: t('menu.selectAll'), shortcut: 'Ctrl+A', action: () => this.canvas.selectAll() });
      items.push({ label: t('tb.fit'), icon: 'fit', action: () => this.canvas.fit() });
      items.push('-');
      items.push({ label: t('menu.docsSchema'), icon: 'help', shortcut: 'F1', action: () => this.#studio.showDoc('ide/schemas') });
    }
    openMenu(e.clientX, e.clientY, items);
  }

  /** The block «Etichetta» works on: one block selected, not a drawing. */
  labelTarget() {
    const ids = this.canvas.selection.blocks;
    const block = ids.length === 1 ? this.doc.block(ids[0]) : null;
    return block && this.#studio.blockDef(block.type)?.role !== 'drawing' ? block.id : null;
  }

  /** The selected blocks that are in no group. */
  freeSelected() { return this.canvas.selection.blocks.filter(id => !this.doc.groupOf(id)); }

  /** For selected blocks: make a group of them, put them into one, take them out of theirs. */
  #groupItemsOfBlocks(ids) {
    if (this.canvas.readOnly) return [];
    const free = ids.filter(id => !this.doc.groupOf(id));
    const items = [];
    if (free.length) {
      items.push({ label: t('group.make'), icon: 'group', shortcut: 'Ctrl+G', action: () => this.canvas.groupSelection() });
      const open = this.doc.groups;
      if (open.length) items.push({ label: t('group.addTo'), icon: 'group', items: open.map(g => ({ label: g.name, action: () => this.doc.addToGroup(g.id, free) })) });
    }
    if (free.length < ids.length) items.push({ label: t('group.takeOut'), icon: 'arrowLeft', action: () => this.doc.removeFromGroup(ids) });
    return items;
  }

  /** The menu of a group (its header, or the group collapsed). */
  #groupItems(id) {
    const g = this.doc.group(id);
    if (!g) return [];
    const ro = this.canvas.readOnly;
    return [
      { label: t(g.collapsed ? 'group.expand' : 'group.collapse'), icon: g.collapsed ? 'plus' : 'minus', disabled: ro, action: () => this.doc.setGroup(id, { collapsed: !g.collapsed }) },
      { label: t('group.rename'), icon: 'pencil', disabled: ro, action: () => this.renameGroup(id) },
      { label: t('group.threadToggle'), icon: g.thread ? 'check' : 'chip', disabled: ro, action: () => this.doc.setGroup(id, { thread: !g.thread }) },
      { label: t('menu.duplicate'), icon: 'copy', shortcut: 'Ctrl+D', disabled: ro, action: () => this.canvas.duplicateSelection() },
      { label: t('group.ungroup'), icon: 'group', shortcut: 'Ctrl+Shift+G', disabled: ro, action: () => this.canvas.ungroupSelection() },
      { label: t('tpl.saveSelection'), icon: 'template', action: () => this.saveSelectionAsTemplate() },
      { label: t('menu.docs'), icon: 'help', shortcut: 'F1', action: () => this.#studio.showDoc('ide/groups') },
      '-',
      { label: t('group.remove'), icon: 'trash', danger: true, shortcut: 'Canc', disabled: ro, action: () => this.canvas.removeSelection() },
    ];
  }

  async renameGroup(id) {
    const g = this.doc.group(id);
    const res = await messageBox(this.#studio.win, {
      icon: 'pencil', title: t('group.rename'),
      fields: [{ name: 'name', label: t('inspector.name'), value: g?.name ?? '', maxLength: 80 }],
      buttons: ['cancel', { value: 'ok', label: t('common.ok'), primary: true }],
    });
    if (res?.button === 'ok' && String(res.values.name ?? '').trim()) this.doc.setGroup(id, { name: String(res.values.name) });
  }

  /** «Etichetta»: the name of a block shown on it. */
  async rename(id) {
    const block = this.doc.block(id);
    const res = await messageBox(this.#studio.win, {
      icon: 'pencil', title: t('menu.label'), text: t('menu.labelText'),
      fields: [{ name: 'label', label: t('inspector.label'), value: block?.label ?? '', maxLength: 80 }],
      buttons: ['cancel', { value: 'ok', label: t('common.ok'), primary: true }],
    });
    if (res?.button === 'ok') this.doc.setLabel(id, String(res.values.label ?? '').trim());
  }

  /**
   * A link dropped on nothing (or «Aggiungi un blocco qui»): the blocks that fit, to put there.
   * With `from`, the new block's first input that fits gets the link.
   */
  #quickAdd({ from = null, world, clientX, clientY }) {
    const studio = this.#studio;
    let fromType = null;
    if (from) {
      const block = this.doc.block(from[0]);
      const def = studio.blockDef(block?.type);
      fromType = def ? portsOf(block, def).outputs.find(p => p.name === from[1])?.type ?? 'any' : 'any';
    }
    const items = this.#addItems(world, from && { from, fromType });
    if (items.length) openMenu(clientX, clientY, items);
  }

  /** The blocks to add, by category: at `world` (else the middle of the view); with `link`, the first input that fits gets it. */
  #addItems(world, link) {
    const studio = this.#studio;
    const { from = null, fromType = null } = link ?? {};
    const defs = (studio.catalog?.packages ?? []).flatMap(p => p.blocks).filter(d => !d.role || d.role === 'schemaOut');
    const fitting = defs.filter(d => !from || d.inputs.some(p => typesMatch(fromType, p.type ?? 'any')));
    const byCat = new Map();
    for (const d of fitting) (byCat.get(d.category) ?? byCat.set(d.category, []).get(d.category)).push(d);
    return [...byCat].map(([cat, list]) => ({
      label: t(`cat.blocks.${cat}`) ?? cat,
      items: list.sort((a, b) => studio.label(a).localeCompare(studio.label(b))).map(d => ({
        label: studio.label(d), icon: d.icon,
        action: () => {
          const id = this.place(d, world);
          if (!id || !from) return;
          const input = d.inputs.find(p => typesMatch(fromType, p.type ?? 'any'));
          if (input) this.doc.connect(from, [id, input.name]);
        },
      })),
    }));
  }

  /** The links of the selection that would go if these blocks went (for the inspector's message). */
  linksOf(ids) {
    const set = new Set(ids);
    return this.doc.data.links.filter(l => set.has(l.from[0]) || set.has(l.to[0])).map(linkKey);
  }
}
