import { Window, h, icon, fs, logic, messageBox, actionButton, resizeHandle, storage } from '@lilos/sdk';
import { pickFile } from '@lilos/system';
import * as system from '@lilos/system';   // logicHost: lilOS ≥ 1.37.0
import { TabBar } from '../shared/TabBar.js';
import { Workspace } from './workspace.js';
import { Explorer } from './explorer.js';
import { Palette } from './palette.js';
import { PaletteWindow } from './paletteWindow.js';
import { prefs } from './prefs.js';
import { SchemaEditor } from './schemaEditor.js';
import { WindowEditor } from './windowEditor.js';
import { ProjectMap } from './projectMap.js';
import { Inspector } from './inspector.js';
import { BottomPanel } from './bottom.js';
import { Runner } from './run.js';
import { Home } from './home.js';
import { openProjectOptions } from './options.js';
import { openStudioSettings } from './settings.js';
import { createApp } from './createApp.js';
import { showDoc, blockDocAddress } from './docs.js';
import { t, i18n } from './i18n.js';
import './logicstudio.css';

/**
 * Logic Studio IDE: projects of Logic Studio (schemas of logic blocks, windows made of
 * Componenti UI, consoles) edited and tried here; the engine (kernel module logicstudio-engine)
 * runs them.
 *
 *   left     Progetto (the project's elements, in folders: explorer.js) · Blocchi / Componenti (palette.js);
 *            or Progetto alone, with Blocchi / Componenti in a window of their own, as icons
 *            (paletteWindow.js; Impostazioni di Logic Studio → Blocchi e componenti, prefs.js)
 *   center   the tabs: Home (home.js), the project's map (projectMap.js), schemas (schemaEditor.js),
 *            windows (windowEditor.js)
 *   right    Proprietà of what is selected (inspector.js); ports are added and removed only there
 *   bottom   the consoles of the running test, Problemi (bottom.js)
 *
 * args.file: a .lsproj or .lsch to open (also from «Apri con»).
 */
export default function createMain({ args, openWindow } = {}) {
  // An app made from a project (.lsapp): lilOS runs it, the IDE does not open
  if (args?.file && isApp(args.file)) {
    system.logicHost?.runApp(args.file);
    const win = new Window({ title: t('app.name'), icon: 'blocks', width: 280, height: 120 });
    setTimeout(() => win.emit('close'), 0);
    return win;
  }
  const studio = new Studio(openWindow);
  if (args?.file && fs.exists(args.file)) studio.open(args.file);
  studio.win.on('launch', a => {
    if (a?.file && isApp(a.file)) system.logicHost?.runApp(a.file);
    else if (a?.file && fs.exists(a.file)) studio.open(a.file);
  });
  return studio.win;
}

let studios = 0;   // each IDE window has its own window of Blocchi

const isApp = id => fs.get(id)?.name.toLowerCase().endsWith('.lsapp');

class Studio {
  win; openWindow; ws = null; catalog = null;
  tabs = [];            // [{ key, kind: 'home'|'map'|'schema'|'window', label, path, view, doc }]
  active = null;
  paletteWindow = null;   // Blocchi / Componenti in a window of their own (paletteWindow.js)
  #paletteMode = prefs.get().palette;   // 'panel' | 'window' as last applied (applyPrefs)
  #abort = new AbortController();
  #id = ++studios;

  constructor(openWindow) {
    this.openWindow = openWindow;
    this.win = new Window({ title: t('app.name'), icon: 'blocks', width: 1240, height: 760, minWidth: 760, minHeight: 480 });
    // The middle button belongs to Logic Studio: it never moves the desk (and so the window)
    this.win.el.dataset.pan = 'native';
    this.win.getState = () => ({ file: this.ws ? this.ws.projectFile ?? this.ws.single : null });
    this.win.canClose = () => this.canClose();
    this.win.on('destroy', () => { this.#abort.abort(); this.runner?.stop(); this.closePalette(); });

    this.tabBar = new TabBar({ t, signal: this.#abort.signal, label: t('tabs.label'), newButton: false, reorder: true });
    this.tabBar.on('select', key => this.show(key));
    this.tabBar.on('close', key => this.closeTab(key));
    this.tabBar.on('move', ({ key, index }) => { const i = this.tabs.findIndex(x => x.key === key); const [tab] = this.tabs.splice(i, 1); this.tabs.splice(index, 0, tab); this.renderTabs(); });

    this.toolbar = h('div', { class: 'ls-tbar' });
    this.center = h('div', { class: 'ls-center' });
    this.explorer = new Explorer(this);
    this.palette = new Palette(this);
    this.inspector = new Inspector(this);
    this.bottom = new BottomPanel(this);
    this.runner = new Runner(this);
    this.status = h('div', { class: 'ls-sbar' });

    this.leftTabs = h('div', { class: 'ls-ltabs', role: 'tablist' });
    this.leftBody = h('div', { class: 'ls-lbody' });
    this.left = h('div', { class: 'ls-left' }, this.leftTabs, this.leftBody);
    this.right = h('div', { class: 'ls-right' }, this.inspector.el);
    const sizes = storage.get('logicstudio.panels', { left: 220, right: 280 });
    this.left.style.width = `${sizes.left}px`;
    this.right.style.width = `${sizes.right}px`;
    const grip = (panel, side, invert) => resizeHandle({
      get: () => panel.offsetWidth, min: 170, max: 480, reset: side === 'left' ? 220 : 280, invert, host: panel, label: t('left.resize'),
      set: (px, final) => { panel.style.width = `${px}px`; if (final) storage.set('logicstudio.panels', { ...storage.get('logicstudio.panels', {}), [side]: px }); },
    });
    const leftGrip = grip(this.left, 'left', false);
    const rightGrip = grip(this.right, 'right', true);
    // Both side panels fold into a thin strip, like the panel at the bottom; remembered with the sizes
    this.grips = { left: leftGrip, right: rightGrip };
    this.collapsed = { left: sizes.leftCollapsed === true, right: sizes.rightCollapsed === true };
    this.#applyCollapsed();
    this.main = h('div', { class: 'ls-main' }, this.center, this.bottom.el);
    this.win.body.append(h('div', { class: 'ls lgc-scope' },
      this.tabBar.el, this.toolbar,
      h('div', { class: 'ls-work' }, this.left, leftGrip, this.main, rightGrip, this.right),
      this.status));
    this.leftTab = 'project';
    this.home = new Home(this);
    this.explorer.render();
    this.bottom.render();
    this.tabs.push({ key: 'home', kind: 'home', label: t('tabs.home'), view: this.home });
    this.show('home');
    this.#keys();
    this.loadCatalog();
  }

  // ------------------------------------------------------------------ catalog and status

  async loadCatalog() {
    try {
      this.catalog = await logic.catalog({ fresh: true });
      this.limits = (await logic.status()).limits;
      this.components = await logic.allComponents();
      this.engineError = null;
    } catch (err) {
      this.catalog = { packages: [] };
      this.components = new Map();
      this.engineError = err.message;
    }
    for (const tab of this.tabs) tab.view?.setCatalog?.(this.catalog);
    this.palette.render();
    this.paletteWindow?.render();
    this.renderStatus();
  }

  blockDef(type) {
    for (const p of this.catalog?.packages ?? []) { const b = p.blocks.find(x => x.type === type); if (b) return b; }
    return null;
  }

  componentDef(type) {
    for (const p of this.catalog?.packages ?? []) { const c = p.components.find(x => x.type === type); if (c) return c; }
    return null;
  }

  label(obj) { return obj?.label?.[i18n.lang] ?? obj?.label?.en ?? obj?.type ?? ''; }

  /** The documentation's window on a page: 'ide/<page>', a block or component type, '<pack>[/<page>]' (docs.js). */
  showDoc(address) { return showDoc(this, address); }

  /** The page about what is selected in the tab shown (F1), else about that tab. */
  docOfSelection() {
    const tab = this.current;
    if (tab?.kind === 'schema') {
      const sel = tab.view.selection;
      if (sel.blocks.length === 1) return blockDocAddress(this, tab.view.doc.block(sel.blocks[0]), b => tab.view.componentOf(b));
      if (sel.groups?.length) return 'ide/groups';
      return sel.links.length ? 'ide/links' : 'ide/schemas';
    }
    if (tab?.kind === 'window') {
      const node = tab.view.selected && tab.view.doc.find(tab.view.selected)?.node;
      return node?.type ?? 'ide/windows';
    }
    if (tab?.kind === 'map') return 'ide/projects';
    return 'ide/index';
  }

  renderStatus() {
    const tab = this.current;
    const parts = [];
    if (this.engineError) parts.push(h('span', { class: 'ls-eng off' }, t('status.noEngine')));
    else parts.push(h('span', { class: 'ls-eng' }, t('status.engine', { n: (this.catalog?.packages ?? []).length })));
    if (tab?.view?.statusText) parts.push(h('span', {}, tab.view.statusText()));
    if (this.runner.program) parts.push(h('span', { class: 'ls-run-st' }, this.runner.statusText()));
    else if (this.runner.result) parts.push(h('span', { class: 'ls-run-st' }, this.runner.result));
    parts.push(h('span', { class: 'sp' }));
    if (this.ws) parts.push(h('span', {}, this.ws.project ? t('status.project', { name: this.ws.name }) : t('status.single')));
    this.status.replaceChildren(...parts);
  }

  // ------------------------------------------------------------------ project

  /** Opens a project (.lsproj) or a schema alone (.lsch); a .lsui opens its project if it is in one. */
  async open(fileId) {
    if (!(await this.canClose())) return;
    let target = fileId;
    const node = fs.get(fileId);
    if (node?.name.toLowerCase().endsWith('.lsui')) {
      const proj = findProjectAbove(node.parent);
      if (!proj) { await messageBox(this.win, { icon: 'warning', title: t('open.uiAlone'), text: t('open.uiAloneText') }); return; }
      target = proj;
    }
    try {
      const ws = await Workspace.open(target);
      this.setWorkspace(ws);
      if (node?.name.toLowerCase().endsWith('.lsui')) this.openElement('windows', ws.relative(fileId));
      else if (ws.single) this.openElement('schemas', fs.get(ws.single).name);
      else this.openMap();
      recent.add(target);
    } catch (err) {
      await messageBox(this.win, { icon: 'error', title: t('open.failed'), text: err.message });
    }
  }

  setWorkspace(ws) {
    this.runner.stop();
    for (const tab of this.tabs.filter(x => x.kind !== 'home')) tab.view?.destroy?.();
    this.tabs = this.tabs.filter(x => x.kind === 'home');
    this.ws = ws;
    ws.on('dirty', () => { this.renderTabs(); this.renderToolbar(); });
    ws.on('change', () => { this.explorer.render(); this.inspector.render(); });
    ws.project?.on('change', () => this.bottom.render());
    this.win.setTitle(t('app.name'), ws.name);
    this.explorer.render();
    this.bottom.render();
    this.renderTabs();
  }

  async newProject() {
    const res = await messageBox(this.win, {
      icon: 'blocks', title: t('new.title'), text: t('new.text', { folder: t('new.folder') }),
      fields: [{ name: 'name', label: t('new.name'), value: t('new.default'), required: true, maxLength: 80 }],
      buttons: ['cancel', { value: 'ok', label: t('new.create'), primary: true }],
    });
    if (res?.button !== 'ok') return;
    const base = ensureFolder(fs.root, t('new.folder'));
    const file = await Workspace.create(base, res.values.name);
    await this.open(file);
  }

  async openProjectPicker() {
    const file = await pickFile(this.openWindow, { title: t('open.pick'), exts: ['lsproj', 'lsch'] });
    if (file) await this.open(file.id ?? file);
  }

  /** Opens an element of the project in its tab. kind 'schemas' | 'windows', path relative to the project. */
  async openElement(kind, path) {
    const key = `${kind}:${path}`;
    if (this.tabs.some(x => x.key === key)) { this.show(key); return; }
    try {
      const doc = await this.ws.doc(path);
      const name = this.ws.single ? doc.data.name : this.ws.nameOf(kind, path) ?? path;
      const view = kind === 'schemas' ? new SchemaEditor(this, doc, name) : new WindowEditor(this, doc, name);
      this.tabs.push({ key, kind: kind === 'schemas' ? 'schema' : 'window', label: name, path, view, doc });
      doc.on('change', () => this.renderTabs());
      this.runner.attachTab(this.tabs.at(-1));
      this.show(key);
      const p = prefs.get();
      if (p.palette === 'window' && p.autoOpen) this.openPalette({ focus: false });
    } catch (err) {
      await messageBox(this.win, { icon: 'error', title: t('open.failed'), text: err.message });
    }
  }

  openMap() {
    if (!this.ws?.project) return;
    if (!this.tabs.some(x => x.key === 'map')) this.tabs.splice(this.tabs[0]?.kind === 'home' ? 1 : 0, 0, { key: 'map', kind: 'map', label: t('tabs.map', { name: this.ws.name }), view: new ProjectMap(this) });
    this.show('map');
  }

  /** The Home tab: it closes like the others and comes back (first) from the toolbar or the empty page. */
  openHome() {
    if (!this.tabs.some(x => x.kind === 'home')) this.tabs.unshift({ key: 'home', kind: 'home', label: t('tabs.home'), view: this.home });
    this.show('home');
  }

  get current() { return this.tabs.find(x => x.key === this.active) ?? null; }

  show(key) {
    const tab = this.tabs.find(x => x.key === key);
    if (!tab) return;
    this.current?.view?.hide?.();
    this.active = key;
    this.center.replaceChildren(tab.view.el);
    tab.view.show?.();
    this.renderTabs();
    this.renderToolbar();
    this.renderLeft();
    this.paletteWindow?.render();
    this.inspector.render();
    this.renderStatus();
  }

  async closeTab(key) {
    const tab = this.tabs.find(x => x.key === key);
    if (!tab) return;
    if (tab.doc?.dirty) {
      const res = await messageBox(this.win, {
        icon: 'warning', title: t('close.unsaved', { name: tab.label }), text: t('close.unsavedText'),
        buttons: ['cancel', { value: 'discard', label: t('close.discard'), danger: true }, { value: 'save', label: t('common.save'), primary: true }],
      });
      if (!res || res === 'cancel') return;
      if (res === 'save') await this.ws.save(tab.doc);
    }
    if (tab.kind !== 'home') tab.view.destroy?.();   // Home is kept, to come back
    const i = this.tabs.indexOf(tab);
    this.tabs.splice(i, 1);
    if (this.active !== key) this.renderTabs();
    else if (this.tabs.length) this.show(this.tabs[Math.max(0, i - 1)].key);
    else this.#showEmpty();
  }

  /** No tab open: a page with the way back to Home. */
  #showEmpty() {
    this.current?.view?.hide?.();
    this.active = null;
    this.center.replaceChildren(h('div', { class: 'ls-notabs' },
      h('p', {}, t('empty.text')),
      actionButton({ label: t('tb.home'), icon: icon('home'), onClick: () => this.openHome() })));
    this.renderTabs();
    this.renderToolbar();
    this.renderLeft();
    this.paletteWindow?.render();
    this.inspector.render();
    this.renderStatus();
  }

  renderTabs() {
    this.tabBar.render(this.tabs.map(x => ({
      key: x.key, label: x.label, icon: { home: 'home', map: 'grid', schema: 'blocks', window: 'window' }[x.kind],
      dirty: x.kind === 'map' ? !!this.ws?.project?.dirty : !!x.doc?.dirty,
    })), this.active);
  }

  // ------------------------------------------------------------------ toolbar

  renderToolbar() {
    const tab = this.current;
    const doc = tab?.doc ?? (tab?.kind === 'map' ? this.ws?.project : null);
    // Icons only: the name is in the tooltip (and read by screen readers); a button without an icon (the zoom %) shows its text
    const b = (glyph, label, onClick, { disabled = false, cls = '', title = null } = {}) => h('button', {
      class: `ls-tb ${cls}`, type: 'button', disabled, title: title ?? label ?? '', 'aria-label': title ?? label ?? '', onclick: onClick,
    }, glyph ? icon(glyph) : h('span', {}, label));
    const items = [];
    if (this.ws) {
      items.push(b('save', t('tb.save'), () => this.saveAll(), { disabled: !this.ws.dirty, title: `${t('tb.save')} (Ctrl+S)` }));
      items.push(h('span', { class: 'sep' }));
      items.push(b('undo', null, () => doc?.history.undo(), { disabled: !doc?.history.canUndo, title: t('tb.undo') }));
      items.push(b('redo', null, () => doc?.history.redo(), { disabled: !doc?.history.canRedo, title: t('tb.redo') }));
      items.push(h('span', { class: 'sep' }));
      if (this.runner.program) {
        items.push(b('play', this.runner.statusText(), null, { cls: 'run', disabled: true }));
        items.push(b('stop', t('tb.stop'), () => this.runner.stop(), { cls: 'stop' }));
      } else {
        items.push(b('play', t('tb.test'), () => this.runner.test(), { cls: 'test', title: `${t('tb.test')} (F5)` }));
      }
      {
        const args = this.runner.argsText();
        items.push(b('terminal', args ? t('tb.argsSet') : t('tb.args'), () => this.runner.editArgs(), { cls: args ? 'on' : '', title: args ? `${t('tb.argsHint')}: ${args}` : t('tb.argsHint'), disabled: !!this.runner.program }));
      }
      items.push(b('power', t('tb.activate'), () => this.runner.activate(), { title: t('tb.activateHint') }));
      items.push(h('span', { class: 'sep' }));
      if (tab?.view?.toolbar) items.push(...tab.view.toolbar(b));
      this.current?.view?.setLimits?.(this.limits ?? {});
      items.push(h('span', { class: 'sp' }));
      if (this.ws.project) {
        items.push(b('grid', t('tb.map'), () => this.openMap()));
        items.push(b('archive', t('tb.createApp'), () => createApp(this), { title: t('tb.createAppHint') }));
        items.push(b('gear', t('tb.options'), () => openProjectOptions(this)));
      }
    } else {
      items.push(b('plus', t('home.new'), () => this.newProject()));
      items.push(b('open', t('home.open'), () => this.openProjectPicker()));
      items.push(h('span', { class: 'sp' }));
    }
    if (!this.tabs.some(x => x.kind === 'home')) items.push(b('home', t('tb.home'), () => this.openHome()));
    if (this.paletteInWindow) {
      const label = tab?.kind === 'window' ? t('left.components') : t('left.blocks');
      items.push(b('blocks', label, () => this.togglePalette(), { cls: this.paletteWindow ? 'on' : '', title: `${label} (Ctrl+B)` }));
    }
    items.push(b('slider', t('tb.settings'), () => openStudioSettings(this)));
    items.push(b('help', null, () => this.showDoc(this.docOfSelection()), { title: `${t('tb.docs')} (F1)` }));
    this.toolbar.replaceChildren(...items);
    doc?.history && !doc._lsHistory && (doc._lsHistory = true, doc.history.on('change', () => this.renderToolbar()));
  }

  renderLeft() {
    const tab = this.current;
    // Blocchi / Componenti in a window of their own: the panel has only Progetto
    const alone = this.paletteInWindow;
    const second = tab?.kind === 'window' ? 'components' : 'blocks';
    if (alone) this.leftTab = 'project';
    else if (this.leftTab !== 'project') this.leftTab = second;
    const secondLabel = second === 'components' ? t('left.components') : t('left.blocks');
    if (this.collapsed.left) {
      // folded: the strip shows the two tabs written vertically; a click opens the panel on that tab
      const open = key => () => { this.leftTab = key; this.setCollapsed('left', false); };
      const vtab = (key, label) => h('button', { type: 'button', class: `ls-vtab${this.leftTab === key ? ' on' : ''}`, title: label, onclick: open(key) }, h('span', {}, label));
      this.leftTabs.replaceChildren(h('button', { type: 'button', class: 'ls-fold', title: t('side.expand'), 'aria-expanded': 'false', onclick: open(this.leftTab) }, icon('arrowRight')));
      this.leftBody.replaceChildren(h('div', { class: 'ls-vtabs' }, vtab('project', t('left.project')), alone ? null : vtab(second, secondLabel)));
      return;
    }
    const tabBtn = (key, label) => h('button', { type: 'button', role: 'tab', class: this.leftTab === key ? 'on' : '', 'aria-selected': String(this.leftTab === key), onclick: () => { this.leftTab = key; this.renderLeft(); } }, label);
    // replaceChildren writes null as text: only the nodes
    this.leftTabs.replaceChildren(...[tabBtn('project', t('left.project')), alone ? null : tabBtn(second, secondLabel),
      h('button', { type: 'button', class: 'ls-fold', title: t('side.collapse'), 'aria-expanded': 'true', onclick: () => this.setCollapsed('left', true) }, icon('arrowLeft'))].filter(Boolean));
    this.leftBody.replaceChildren(this.leftTab === 'project' ? this.explorer.el : this.palette.el);
    if (this.leftTab !== 'project') this.palette.render();
  }

  // ------------------------------------------------------------------ Blocchi / Componenti in a window

  get paletteInWindow() { return prefs.get().palette === 'window'; }

  /** Opens the window of Blocchi / Componenti; focus: true also brings it forward when it is already open. */
  openPalette({ focus = true } = {}) {
    if (!this.paletteInWindow) return null;
    let pw = this.paletteWindow;
    if (!pw || pw.closed) {
      pw = this.paletteWindow = new PaletteWindow(this);
      pw.win.on('destroy', () => { if (this.paletteWindow === pw) { this.paletteWindow = null; this.renderToolbar(); } });
      const at = pw.at;
      this.openWindow(pw.win, `logicstudio-palette:${this.#id}`, at ? { at } : {});
      this.renderToolbar();
    } else if (focus) {
      this.openWindow(pw.win, `logicstudio-palette:${this.#id}`);
    }
    return pw;
  }

  closePalette() {
    const pw = this.paletteWindow;
    if (!pw || pw.closed) return;
    pw.remember();
    pw.win.emit('close');
  }

  togglePalette() {
    if (this.paletteWindow && !this.paletteWindow.closed) this.closePalette();
    else this.openPalette();
  }

  /** Impostazioni di Logic Studio → Blocchi e componenti changed: the panel, the toolbar and the window follow. */
  applyPrefs() {
    const p = prefs.get(), was = this.#paletteMode;
    this.#paletteMode = p.palette;
    if (!this.paletteInWindow) this.closePalette();
    else if (this.paletteWindow) this.paletteWindow.applyPrefs();
    // Just moved from the panel to a window while a schema or a window is open: it opens at once
    else if (was !== 'window' && p.autoOpen && ['schema', 'window'].includes(this.current?.kind)) this.openPalette({ focus: false });
    this.renderLeft();
    this.renderToolbar();
  }

  /** Folds a side panel ('left' | 'right') into its strip, or opens it again; remembered. */
  setCollapsed(side, collapsed) {
    this.collapsed[side] = collapsed;
    this.#applyCollapsed();
    try { storage.set('logicstudio.panels', { ...storage.get('logicstudio.panels', {}), [`${side}Collapsed`]: collapsed }); } catch { /* not saved: only this session */ }
    if (side === 'left') this.renderLeft(); else this.inspector.render();
  }

  #applyCollapsed() {
    for (const side of ['left', 'right']) {
      this[side].classList.toggle('collapsed', this.collapsed[side]);
      this.grips[side].hidden = this.collapsed[side];
    }
  }

  // ------------------------------------------------------------------ saving, closing

  async saveAll() {
    if (!this.ws) return;
    try {
      await this.ws.saveAll();
    } catch (err) {
      await messageBox(this.win, { icon: 'error', title: t('save.failed'), text: err.message });
    }
    this.renderTabs();
    this.renderToolbar();
  }

  async canClose() {
    if (!this.ws?.dirty) return true;
    const res = await messageBox(this.win, {
      icon: 'warning', title: t('close.project', { name: this.ws.name }), text: t('close.unsavedText'),
      buttons: ['cancel', { value: 'discard', label: t('close.discard'), danger: true }, { value: 'save', label: t('close.saveAll'), primary: true }],
    });
    if (!res || res === 'cancel') return false;
    if (res === 'save') await this.saveAll();
    return true;
  }

  #keys() {
    this.win.el.addEventListener('keydown', e => {
      const mod = e.ctrlKey || e.metaKey;
      const editing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName ?? '');
      if (mod && e.key.toLowerCase() === 's') { e.preventDefault(); this.saveAll(); return; }
      if (e.key === 'F5') { e.preventDefault(); this.runner.program ? this.runner.stop() : this.runner.test(); return; }
      if (e.key === 'F1') { e.preventDefault(); this.showDoc(this.docOfSelection()); return; }
      if (mod && !e.shiftKey && e.key.toLowerCase() === 'b' && this.paletteInWindow) { e.preventDefault(); this.togglePalette(); return; }
      if (editing) return;
      const doc = this.current?.doc ?? (this.current?.kind === 'map' ? this.ws?.project : null);
      if (mod && !e.shiftKey && e.key.toLowerCase() === 'z') { e.preventDefault(); doc?.history.undo(); }
      else if (mod && (e.key.toLowerCase() === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z'))) { e.preventDefault(); doc?.history.redo(); }
    }, { signal: this.#abort.signal });
  }
}

/** The .lsproj of the nearest folder above (a window opened alone belongs to its project). */
function findProjectAbove(folderId) {
  for (let id = folderId; id; id = fs.get(id)?.parent) {
    const proj = fs.children(id).find(n => n.type === 'file' && n.name.toLowerCase().endsWith('.lsproj'));
    if (proj) return proj.id;
    if (id === fs.root) break;
  }
  return null;
}

function ensureFolder(parentId, name) {
  return fs.children(parentId).find(n => n.type === 'folder' && n.name.toLowerCase() === name.toLowerCase())?.id
    ?? fs.create(parentId, { type: 'folder', name }).id;
}

/** The projects opened lately (this user): ids of their files. */
export const recent = {
  list: () => (storage.get('logicstudio.recent', []) ?? []).filter(id => typeof id === 'string' && fs.exists(id)),
  add(id) { storage.set('logicstudio.recent', [id, ...this.list().filter(x => x !== id)].slice(0, 10)); },
};

