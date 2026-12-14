import { Window, h, icon, fs, messageBox, actionButton, resizeHandle, storage } from '@lilos/sdk';
import { logic } from './lib/engine.js';
import { setLogicTypeColors } from './lib/ui/LogicCanvas.js';
import { pickFile } from '@lilos/system';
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
import { createBar, refreshBar as updateBar, rebuildBar } from './ribbon.js';
import { attachStudio } from './commands.js';
import { showDoc, blockDocAddress } from './docs.js';
import { templates, createProjectFrom } from './templates.js';
import { templateDef, openTemplateFile } from './templateUi.js';
import { askNewProject } from './newProject.js';
import { clipboard } from './clipboard.js';
import { t, i18n } from './i18n.js';
import { programWindows } from './lib/host.js';
import { openMarket as openMarketWindow, checkUpdates, offerMissing } from './market.js';
import './lib/ui/logic.css';
import './logicstudio.css';

// The entry point `panel`: the tab of the Control Panel (manifest contributes.controlPanel)
export { panel } from './panel.js';

/**
 * Logic Studio IDE: projects of Logic Studio (schemas of logic blocks, windows made of
 * Componenti UI, consoles) edited and tried here; the engine (kernel module logicstudio-engine)
 * runs them.
 *
 *   left     Progetto (the project's elements, in folders: explorer.js) · Blocchi / Componenti (palette.js);
 *            or Progetto alone, with Blocchi / Componenti in a window of their own, as icons
 *            (paletteWindow.js; Impostazioni di Logic Studio → Blocchi e componenti, prefs.js)
 *   center   the tabs: Home (home.js), the project's map (projectMap.js), schemas (schemaEditor.js),
 *            windows (windowEditor.js); under the tab strip, the Ribbon of the tab shown (ribbon.js:
 *            each tab has its own, Home none). The side panels go from the top to the bottom.
 *   right    Proprietà of what is selected (inspector.js); ports are added and removed only there
 *   bottom   the consoles of the running test, Problemi (bottom.js)
 *
 * args.file: a .lsproj or .lsch to open (also from «Apri con»); a .lstpl (a template) asks to add
 * it to the user's templates (templates.js, templateUi.js); a .lsapp (an app made from a project)
 * runs without the IDE's window (lib/host.js).
 * args.open (the engine's notifications): 'console' { id, console } and 'program' { id } open a
 * program's console or main window without the IDE's window; 'market' opens the IDE with the
 * Marketplace.
 */
export default function createMain({ args, openWindow } = {}) {
  programWindows.use(openWindow);
  // Only a program's windows: the IDE does not open
  if (withoutIde(args)) return runOnly(args);
  const studio = new Studio(openWindow);
  if (args?.file && fs.exists(args.file)) studio.open(args.file);
  if (args?.open === 'market') studio.openMarket?.();
  studio.win.on('launch', a => {
    if (withoutIde(a)) runOnly(a, { keep: true });
    else if (a?.open === 'market') studio.openMarket?.();
    else if (a?.file && fs.exists(a.file)) studio.open(a.file);
  });
  return studio.win;
}

const withoutIde = a => !!(a && ((a.file && isApp(a.file)) || a.open === 'console' || a.open === 'program'));

/**
 * What opens without the IDE: an app made from a project, a program's console or main window.
 * The launcher wants a window: an empty one that closes at once (not with keep, from 'launch').
 */
function runOnly(a, { keep = false } = {}) {
  if (a.file && isApp(a.file)) programWindows.runApp(a.file);
  else if (a.open === 'console' && typeof a.id === 'string') programWindows.openConsole(a.id, typeof a.console === 'string' ? a.console : null);
  else if (a.open === 'program' && typeof a.id === 'string') programWindows.openMain(a.id);
  if (keep) return null;
  const win = new Window({ title: t('app.name'), icon: 'blocks', width: 280, height: 120 });
  setTimeout(() => win.emit('close'), 0);
  return win;
}

let studios = 0;   // each IDE window has its own window of Blocchi
let updatesAsked = false;   // the engine is asked for updates once, at the first IDE window

const isApp = id => fs.get(id)?.name.toLowerCase().endsWith('.lsapp');
const isTemplate = id => fs.get(id)?.name.toLowerCase().endsWith('.lstpl');

class Studio {
  win; openWindow; ws = null; catalog = null;
  tabs = [];            // [{ key, kind: 'home'|'map'|'schema'|'window', label, path, view, doc, bar }]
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
    const detach = attachStudio(this);
    // the templates (in the palettes) and the clipboard (Incolla in the bars) are the same for every IDE window
    const onTemplates = () => { this.palette?.render(); this.paletteWindow?.render(); };
    const onClipboard = () => this.refreshBar();
    templates.on('change', onTemplates);
    clipboard.on('change', onClipboard);
    this.win.on('destroy', () => {
      this.#abort.abort(); detach(); this.runner?.stop(); this.closePalette(); this.market?.win.emit('close'); for (const tab of this.tabs) tab.bar?.destroy();
      templates.off('change', onTemplates); clipboard.off('change', onClipboard);
    });

    this.tabBar = new TabBar({ t, signal: this.#abort.signal, label: t('tabs.label'), newButton: false, reorder: true });
    this.tabBar.on('select', key => this.show(key));
    this.tabBar.on('close', key => this.closeTab(key));
    this.tabBar.on('move', ({ key, index }) => { const i = this.tabs.findIndex(x => x.key === key); const [tab] = this.tabs.splice(i, 1); this.tabs.splice(index, 0, tab); this.renderTabs(); });

    this.barHost = h('div', { class: 'ls-barhost' });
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
    // The saved object may hold only what changed (a folded panel, not its width): the widths fall back one by one
    const saved = storage.get('logicstudio.panels', {}) ?? {};
    const width = (v, d) => (Number.isFinite(v) ? Math.min(480, Math.max(170, v)) : d);
    const sizes = { ...saved, left: width(saved.left, 220), right: width(saved.right, 280) };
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
    // Proprietà starts folded (IDE 1.25.0): it opens when something is selected (reveal)
    this.collapsed = { left: sizes.leftCollapsed === true, right: sizes.rightCollapsed !== false };
    this.#applyCollapsed();
    // The tabs and the bar of the tab shown belong to the middle column: the side panels are full height
    this.main = h('div', { class: 'ls-main' }, this.tabBar.el, this.barHost, this.center, this.bottom.el);
    this.root = h('div', { class: 'ls lgc-scope' },
      h('div', { class: 'ls-work' }, this.left, leftGrip, this.main, rightGrip, this.right),
      this.status);
    this.win.body.append(this.root);
    // the colours of the types (Impostazioni → Schemi) on the ports of the palette and of Proprietà too
    setLogicTypeColors(this.root, prefs.get().typeColors);
    this.leftTab = 'project';
    this.home = new Home(this);
    this.explorer.render();
    this.bottom.render();
    this.tabs.push({ key: 'home', kind: 'home', label: t('tabs.home'), view: this.home });
    this.show('home');
    this.#keys();
    this.loadCatalog();
    templates.refresh();
    if (!updatesAsked) { updatesAsked = true; checkUpdates(); }
  }

  /** The Marketplace of this IDE window (market.js). */
  openMarket() { return openMarketWindow(this); }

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

  /** What a palette item is, from its type: a block or component, or a template ('tpl:<id>'). kind 'blocks' | 'components'. */
  itemDef(type, kind) {
    if (String(type).startsWith('tpl:')) {
      const meta = templates.get(type.slice(4));
      return meta && !meta.broken ? templateDef(meta) : null;
    }
    return kind === 'components' ? this.componentDef(type) : this.blockDef(type);
  }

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
    if (isTemplate(fileId)) { await openTemplateFile(this, fileId); return; }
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
      return;
    }
    // Blocks or components no installed module has: the Marketplace offers the modules that have them
    try {
      if (await offerMissing(this.win, await this.ws.documents())) await this.loadCatalog();
    } catch (err) {
      console.warn('[logicstudio] missing modules:', err);
    }
  }

  setWorkspace(ws) {
    this.runner.stop();
    for (const tab of this.tabs.filter(x => x.kind !== 'home')) { tab.view?.destroy?.(); tab.bar?.destroy(); }
    this.tabs = this.tabs.filter(x => x.kind === 'home');
    this.ws = ws;
    ws.on('dirty', () => { this.renderTabs(); this.refreshBar(); });
    ws.on('change', () => { this.explorer.render(); this.inspector.render(); });
    ws.project?.on('change', () => this.bottom.render());
    this.win.setTitle(t('app.name'), ws.name);
    this.explorer.render();
    this.bottom.render();
    this.renderTabs();
  }

  /**
   * Nuovo progetto: its name, and a type of project (an empty one of that type) or one of the
   * project templates, in one list (newProject.js). `template`: the one chosen already.
   */
  async newProject(template = null) {
    const res = await askNewProject(this, template);
    if (!res) return;
    const base = ensureFolder(fs.root, t('new.folder'));
    try {
      const file = res.template
        ? await createProjectFrom(base, res.name, await templates.read(res.template))
        : await Workspace.create(base, res.name, res.type);
      await this.open(file);
    } catch (err) {
      await messageBox(this.win, { icon: 'error', title: t('explorer.failed'), text: err.message });
    }
  }

  async openProjectPicker() {
    const file = await pickFile(this.openWindow, { title: t('open.pick'), exts: ['lsproj', 'lsch', 'lstpl'] });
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

  /** The Home tab: it closes like the others and comes back (first) from Visualizza → Vai a or the empty page. */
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
    if (tab.kind !== 'home') tab.bar ??= createBar(this, tab);
    this.barHost.replaceChildren(...(tab.bar ? [tab.bar.el] : []));
    tab.view.show?.();
    this.renderTabs();
    this.refreshBar();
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
    if (tab.kind !== 'home') { tab.view.destroy?.(); tab.bar?.destroy(); }   // Home is kept, to come back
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
    this.barHost.replaceChildren();
    this.center.replaceChildren(h('div', { class: 'ls-notabs' },
      h('p', {}, t('empty.text')),
      actionButton({ label: t('tb.home'), icon: icon('home'), onClick: () => this.openHome() })));
    this.renderTabs();
    this.refreshBar();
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

  // ------------------------------------------------------------------ the bar of the tab

  /** The document of the tab shown, for Annulla and Ripeti: the schema or window, the project on the map. */
  get currentDoc() {
    const tab = this.current;
    return tab?.doc ?? (tab?.kind === 'map' ? this.ws?.project : null);
  }

  /** Something changed (selection, history, test, settings): the bar of the tab shown follows. */
  refreshBar() {
    const tab = this.current;
    tab?.view?.setLimits?.(this.limits ?? {});
    const doc = this.currentDoc;
    if (doc?.history && !doc._lsHistory) { doc._lsHistory = true; doc.history.on('change', () => this.refreshBar()); }
    updateBar(this, tab);
  }

  /** The projects opened lately, for File → Apri recenti. */
  recentFiles() { return recent.list(); }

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
      pw.win.on('destroy', () => { if (this.paletteWindow === pw) { this.paletteWindow = null; this.refreshBar(); } });
      const at = pw.at;
      this.openWindow(pw.win, `logicstudio-palette:${this.#id}`, at ? { at } : {});
      this.refreshBar();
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

  /**
   * What a folded panel shows changed: it opens by itself, if Impostazioni di Logic Studio →
   * Pannelli says so. 'right' (Proprietà: something selected) or 'bottom' (the consoles: a line,
   * a problem). It is not remembered: the next start folds it again.
   */
  reveal(side) {
    if (!prefs.get().autoPanels) return;
    if (side === 'bottom') { if (this.bottom.collapsed) { this.bottom.setCollapsed(false, { remember: false }); this.refreshBar(); } return; }
    if (this.collapsed[side]) this.setCollapsed(side, false, { remember: false });
  }

  /** Home → Aggiungi blocco / Aggiungi componente: the window of Blocchi / Componenti, or their tab in the left panel. */
  showPalette() {
    if (this.paletteInWindow) { this.openPalette(); return; }
    this.leftTab = this.current?.kind === 'window' ? 'components' : 'blocks';
    if (this.collapsed.left) this.setCollapsed('left', false);
    else this.renderLeft();
  }

  /** Impostazioni di Logic Studio → Blocchi e componenti changed: the panel, the bars and the window follow. */
  /** How the schemas show links and values (Impostazioni → Schemi, Visualizza → Collegamenti): for a new canvas. */
  get linkDisplay() {
    const p = prefs.get();
    return { display: { portValues: p.portValues, linkValues: p.linkValues, arrows: p.linkArrows }, typeColors: p.typeColors };
  }

  /**
   * Changes the way links and values are shown (a patch of prefs), saved, and applies it at once to every
   * open schema and map, the palette and Proprietà; values hidden: the test stops sending them.
   */
  setLinkPrefs(patch) {
    prefs.set(patch);
    this.applyLinkPrefs();
    this.refreshBar();
  }

  applyLinkPrefs() {
    const { display, typeColors } = this.linkDisplay;
    setLogicTypeColors(this.root, typeColors);
    if (this.paletteWindow && !this.paletteWindow.closed) this.paletteWindow.applyPrefs();
    for (const tab of this.tabs) {
      const canvas = (tab.kind === 'schema' || tab.kind === 'map') ? tab.view?.canvas : null;
      if (!canvas) continue;
      canvas.setDisplay(display);
      canvas.setTypeColors(typeColors);
    }
    this.runner.live?.values(display.portValues || display.linkValues);
  }

  applyPrefs() {
    const p = prefs.get(), was = this.#paletteMode;
    this.#paletteMode = p.palette;
    if (!this.paletteInWindow) this.closePalette();
    else if (this.paletteWindow) this.paletteWindow.applyPrefs();
    // Just moved from the panel to a window while a schema or a window is open: it opens at once
    else if (was !== 'window' && p.autoOpen && ['schema', 'window'].includes(this.current?.kind)) this.openPalette({ focus: false });
    this.renderLeft();
    // «Blocchi in una finestra» comes and goes in Visualizza
    for (const tab of this.tabs) if (tab.bar) rebuildBar(this, tab);
    this.applyLinkPrefs();
    this.refreshBar();
  }

  /** Folds a side panel ('left' | 'right') into its strip, or opens it again; remembered. */
  /** Fold or open a side panel; remember: false when the IDE opens it by itself (reveal), so the next start folds it again. */
  setCollapsed(side, collapsed, { remember = true } = {}) {
    this.collapsed[side] = collapsed;
    this.#applyCollapsed();
    if (remember) try { storage.set('logicstudio.panels', { ...storage.get('logicstudio.panels', {}), [`${side}Collapsed`]: collapsed }); } catch { /* not saved: only this session */ }
    if (side === 'left') this.renderLeft(); else this.inspector.render();
    this.refreshBar();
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
    this.refreshBar();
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

  /**
   * Salva tutto, Prova, Documentazione and the window of Blocchi are in the keyboard registry
   * (commands.js). Annulla and Ripeti stay here: lilOS has its own Annulla in the registry, for the desk.
   */
  #keys() {
    this.win.el.addEventListener('keydown', e => {
      const mod = e.ctrlKey || e.metaKey;
      // F5 never reloads lilOS from here and F1 never opens the browser's help, not even while typing in a field
      if ((e.key === 'F5' || e.key === 'F1') && !mod && !e.altKey) e.preventDefault();
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName ?? '')) return;
      const doc = this.currentDoc;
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

