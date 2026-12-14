import { Ribbon, fs, shortcuts } from '@lilos/sdk';
import { CMD } from './commands.js';
import { openProjectOptions } from './options.js';
import { openStudioSettings } from './settings.js';
import { createApp } from './createApp.js';
import { blockDocAddress } from './docs.js';
import { t } from './i18n.js';
import { prefs } from './prefs.js';
import { saveAsTemplate, openTemplateManager } from './templateUi.js';

/**
 * The bar of a tab: each schema, window and the project's map has its own Ribbon (SDK) above it,
 * in the middle column; Home has none. File, Esegui, Visualizza and Aiuto are the same in every
 * tab, Home and the contextual tabs depend on its kind; every tab, File included, has panels, and
 * Home is the one shown first. The user's choices (fixed or auto-hide, panel titles, quick access)
 * are kept per kind of tab: folding the bar of one tab leaves the bars of the tabs already open as
 * they are. The main commands have a coloured icon (tone).
 */
export function createBar(studio, tab) {
  const bar = new Ribbon({
    id: `logicstudio.${tab.kind}`,
    quick: ['save', 'undo', 'redo', 'run'],
    scope: studio.win.el,
    tabs: tabsOf(studio, tab),
  });
  bar.select('home');
  bar.running = !!studio.runner.program;
  return bar;
}

/** What the bar shows changed (Blocchi in a window or in the panel): its tabs again, the user's choices kept. */
export function rebuildBar(studio, tab) {
  tab.bar.running = !!studio.runner.program;
  tab.bar.setTabs(tabsOf(studio, tab));
}

/** After a change: the contextual tabs that fit the selection, the buttons read again. */
export function refreshBar(studio, tab) {
  const bar = tab?.bar;
  if (!bar) return;
  const running = !!studio.runner.program;
  // Prova and Ferma are one button: it changes with the test
  if (bar.running !== running) { bar.running = running; bar.setTabs(tabsOf(studio, tab)); }
  for (const [id, show] of Object.entries(contexts(tab))) bar.context(id, show);
  bar.refresh();
}

// ------------------------------------------------------------------ the tabs

/** Names from the user's data (files, groups, blocks) in bar items: a '&' would mark the access key. */
const esc = text => String(text ?? '').replaceAll('&', '&&');

function tabsOf(studio, tab) {
  const doc = () => studio.currentDoc;
  const home = { schema: schemaHome, window: windowHome, map: mapHome }[tab.kind](studio, tab);
  return [
    { id: 'file', label: t('bar.file'), groups: fileGroups(studio) },
    { id: 'home', label: t('bar.home'), groups: [
      { label: t('bar.undo'), icon: 'undo', items: [
        { id: 'undo', label: t('tb.undo'), icon: 'undo', tone: 'blue', shortcut: 'Ctrl+Z', enabled: () => !!doc()?.history.canUndo, action: () => doc()?.history.undo() },
        { id: 'redo', label: t('tb.redo'), icon: 'redo', tone: 'blue', shortcut: 'Ctrl+Y', enabled: () => !!doc()?.history.canRedo, action: () => doc()?.history.redo() },
      ] },
      ...home,
    ] },
    { id: 'run', label: t('bar.run'), groups: runGroups(studio) },
    { id: 'view', label: t('bar.view'), groups: viewGroups(studio, tab) },
    { id: 'help', label: t('bar.help'), groups: helpGroups(studio, tab) },
    ...contextTabs(studio, tab),
  ];
}

function fileGroups(studio) {
  const project = () => !!studio.ws?.project;
  const recent = () => studio.recentFiles().map(id => ({ label: esc(fs.get(id)?.name ?? id), action: () => studio.open(id) }));
  return [
    { label: t('bar.new'), icon: 'plus', items: [
      { label: t('bar.newProject'), icon: 'folderPlus', tone: 'green', size: 'large', action: () => studio.newProject() },
      { label: t('explorer.new.schemas'), icon: 'blocks', tone: 'teal', enabled: project, action: () => studio.explorer.create('schemas') },
      { label: t('explorer.new.windows'), icon: 'window', tone: 'blue', enabled: project, action: () => studio.explorer.create('windows') },
    ] },
    { label: t('bar.open'), icon: 'open', items: [
      { label: t('bar.openProject'), icon: 'folderOpen', tone: 'orange', size: 'large', action: () => studio.openProjectPicker() },
      { label: t('bar.recent'), icon: 'clock', tone: 'orange', size: 'large', enabled: () => recent().length > 0, items: recent },
    ] },
    { label: t('bar.save'), icon: 'save', items: [
      { id: 'save', label: t('bar.saveAll'), icon: 'save', tone: 'blue', size: 'large', command: CMD.save, enabled: () => !!studio.ws?.dirty },
    ] },
    { label: t('tpl.group'), icon: 'template', items: [
      { label: t('tpl.saveAs'), icon: 'template', tone: 'purple', size: 'large', tip: t('tpl.saveAsHint'),
        enabled: () => ['schema', 'window'].includes(studio.current?.kind) || (studio.current?.kind === 'map' && project()),
        action: () => saveCurrent(studio) },
      { label: t('tpl.saveProject'), icon: 'template', enabled: project, action: () => saveAsTemplate(studio, { kind: 'project' }) },
      { label: t('tpl.manager'), icon: 'folderOpen', action: () => openTemplateManager(studio) },
    ] },
    { label: t('bar.project'), icon: 'grid', items: [
      { label: t('tb.options'), icon: 'gear', enabled: project, action: () => openProjectOptions(studio) },
      { label: t('tb.createApp'), icon: 'archive', tone: 'purple', enabled: project, tip: t('tb.createAppHint'), action: () => createApp(studio) },
    ] },
    { label: t('app.name'), icon: 'slider', items: [
      { label: t('home.settings'), icon: 'slider', size: 'large', tip: t('tb.settings'), action: () => openStudioSettings(studio) },
      { label: t('mk.title'), icon: 'download', tone: 'green', size: 'large', tip: t('tb.market'), action: () => studio.openMarket() },
    ] },
    { label: t('bar.tab'), icon: 'tabs', items: [
      { label: t('bar.closeTab'), icon: 'x', tone: 'red', size: 'large', action: () => studio.active && studio.closeTab(studio.active) },
    ] },
  ];
}

/** File → Template → Salva come template: the tab shown (a schema, a window; on the map the project). */
function saveCurrent(studio) {
  const tab = studio.current;
  if (tab?.kind === 'schema') tab.view.saveAsTemplate();
  else if (tab?.kind === 'window') tab.view.saveAsTemplate();
  else if (tab?.kind === 'map') saveAsTemplate(studio, { kind: 'project' });
}

function runGroups(studio) {
  const runner = studio.runner;
  const run = runner.program
    ? { id: 'run', label: t('tb.stop'), icon: 'stop', size: 'large', danger: true, shortcut: shortcuts.label(CMD.test), action: () => runner.stop() }
    : { id: 'run', label: t('tb.test'), icon: 'play', tone: 'green', size: 'large', command: CMD.test };
  return [
    { label: t('bar.test'), icon: 'play', items: [
      run,
      { label: t('tb.args'), icon: 'terminal', checked: () => !!runner.argsText(), enabled: () => !runner.program,
        tip: () => (runner.argsText() ? `${t('tb.argsHint')}: ${runner.argsText()}` : t('tb.argsHint')), action: () => runner.editArgs() },
    ] },
    { label: t('bar.service'), icon: 'power', items: [
      { label: t('tb.activate'), icon: 'power', tone: 'orange', size: 'large', tip: t('tb.activateHint'), action: () => runner.activate() },
    ] },
  ];
}

function viewGroups(studio, tab) {
  const groups = [];
  const canvas = tab.view.canvas;
  if (tab.kind === 'schema') {
    groups.push({ label: t('bar.zoom'), icon: 'search', items: [
      { label: t('tb.fit'), icon: 'fit', tone: 'teal', size: 'large', action: () => canvas.fit() },
      { label: t('tb.zoomIn'), icon: 'plus', action: () => canvas.zoomAt(1.2) },
      { label: t('tb.zoomOut'), icon: 'minus', action: () => canvas.zoomAt(1 / 1.2) },
      { label: t('tb.zoomReset'), icon: 'search', action: () => canvas.setView({ ...canvas.view, zoom: 1 }) },
    ] });
  } else if (tab.kind === 'map') {
    groups.push({ label: t('bar.zoom'), icon: 'search', items: [{ label: t('tb.fit'), icon: 'fit', tone: 'teal', size: 'large', action: () => canvas.fit() }] });
  }
  // How links and values are shown (Impostazioni → Schemi too): values on the ports, on the links (both off: hidden), arrows
  if (tab.kind === 'schema') {
    const p = () => prefs.get();
    groups.push({ label: t('bar.links'), icon: 'link', items: [
      { label: t('bar.portValues'), icon: 'portIn', tone: 'teal', tip: t('bar.portValuesHint'), checked: () => p().portValues, action: () => studio.setLinkPrefs({ portValues: !p().portValues }) },
      { label: t('bar.linkValues'), icon: 'tag', tone: 'teal', tip: t('bar.linkValuesHint'), checked: () => p().linkValues, action: () => studio.setLinkPrefs({ linkValues: !p().linkValues }) },
      { label: t('bar.linkArrows'), icon: 'arrowRight', tone: 'blue', tip: t('bar.linkArrowsHint'), checked: () => p().linkArrows, action: () => studio.setLinkPrefs({ linkArrows: !p().linkArrows }) },
    ] });
  }
  const panels = [
    { label: t('bar.leftPanel'), icon: 'sidebar', checked: () => !studio.collapsed.left, action: () => studio.setCollapsed('left', !studio.collapsed.left) },
    { label: t('bar.rightPanel'), icon: 'sidebar', checked: () => !studio.collapsed.right, action: () => studio.setCollapsed('right', !studio.collapsed.right) },
    { label: t('bar.consoles'), icon: 'terminal', checked: () => !studio.bottom.collapsed, action: () => studio.bottom.setCollapsed(!studio.bottom.collapsed) },
  ];
  if (studio.paletteInWindow) {
    panels.push({ label: t(tab.kind === 'window' ? 'bar.componentsWindow' : 'bar.blocksWindow'), icon: 'blocks', command: CMD.palette,
      checked: () => !!studio.paletteWindow && !studio.paletteWindow.closed });
  }
  groups.push({ label: t('bar.panels'), icon: 'sidebar', items: panels });
  const go = [];
  if (studio.ws?.project) go.push({ label: t('tb.map'), icon: 'grid', tone: 'teal', size: 'large', disabled: tab.kind === 'map', action: () => studio.openMap() });
  go.push({ label: t('tb.home'), icon: 'home', tone: 'blue', size: 'large', action: () => studio.openHome() });
  groups.push({ label: t('bar.goTo'), icon: 'home', items: go });
  return groups;
}

function helpGroups(studio, tab) {
  const page = { schema: 'ide/schemas', window: 'ide/windows', map: 'ide/projects' }[tab.kind];
  return [{ label: t('bar.help'), icon: 'help', items: [
    { label: t('tb.docs'), icon: 'help', tone: 'blue', size: 'large', command: CMD.docs },
    { label: t(`bar.guide.${tab.kind}`), icon: 'info', action: () => studio.showDoc(page) },
    { label: t('bar.guideIde'), icon: 'info', action: () => studio.showDoc('ide/index') },
    { label: t('bar.shortcuts'), icon: 'keyboard', action: () => studio.showDoc('ide/shortcuts') },
  ] }];
}

// ------------------------------------------------------------------ Home, by kind

function schemaHome(studio, tab) {
  const ed = tab.view, canvas = ed.canvas;
  const sel = () => canvas.selection;
  const ro = () => canvas.readOnly;
  const any = () => sel().blocks.length + sel().links.length + sel().groups.length > 0;
  return [
    { label: t('clip.group'), icon: 'paste', items: [
      { label: t('clip.paste'), icon: 'paste', tone: 'blue', size: 'large', shortcut: 'Ctrl+V', enabled: () => canvas.canPaste, action: () => ed.paste() },
      { label: t('clip.cut'), icon: 'cut', shortcut: 'Ctrl+X', enabled: () => !ro() && ed.hasSelection, action: () => ed.cut() },
      { label: t('clip.copy'), icon: 'copy', shortcut: 'Ctrl+C', enabled: () => ed.hasSelection, action: () => ed.copy() },
    ] },
    { label: t('bar.selection'), icon: 'lasso', items: [
      { label: t('menu.selectAll'), icon: 'lasso', shortcut: 'Ctrl+A', action: () => canvas.selectAll() },
      { label: t('menu.duplicate'), icon: 'copy', tone: 'blue', shortcut: 'Ctrl+D', enabled: () => !ro() && (sel().blocks.length + sel().groups.length > 0), action: () => canvas.duplicateSelection() },
      { label: t('bar.remove'), icon: 'trash', shortcut: 'Canc', danger: true, enabled: () => !ro() && any(), action: () => canvas.removeSelection() },
      { label: t('tpl.saveSelectionShort'), icon: 'template', tone: 'purple', size: 'large', tip: t('tpl.saveSelection'), enabled: () => ed.hasSelection, action: () => ed.saveSelectionAsTemplate() },
    ] },
    { label: t('bar.blocks'), icon: 'blocks', items: [
      { label: t('bar.addBlock'), icon: 'plus', tone: 'green', size: 'large', enabled: () => !ro(), action: () => studio.showPalette() },
      { label: t('menu.label'), icon: 'pencil', tone: 'yellow', enabled: () => !!ed.labelTarget(), action: () => ed.rename(ed.labelTarget()) },
      { label: t('menu.mirror'), icon: 'mirror', tone: 'purple', enabled: () => !ro() && ed.mirrorable().length > 0, action: () => ed.mirror() },
    ] },
    { label: t('bar.arrange'), icon: 'cols', items: [
      { label: t('tb.align'), icon: 'cols', tone: 'teal', size: 'large', tip: t('tb.alignHint'), enabled: () => !ro() && sel().blocks.length >= 2, items: () => ed.alignItems() },
      { label: t('group.make'), icon: 'group', tone: 'orange', shortcut: 'Ctrl+G', enabled: () => !ro() && ed.freeSelected().length > 0, action: () => canvas.groupSelection() },
      { label: t('group.ungroup'), icon: 'group', shortcut: 'Ctrl+Shift+G', enabled: () => !ro() && sel().groups.length > 0, action: () => canvas.ungroupSelection() },
    ] },
  ];
}

function windowHome(studio, tab) {
  const ed = tab.view;
  const design = () => ed.mode === 'design';
  return [
    { label: t('clip.group'), icon: 'paste', items: [
      { label: t('clip.paste'), icon: 'paste', tone: 'blue', size: 'large', shortcut: 'Ctrl+V', enabled: () => ed.canPaste, action: () => ed.paste() },
      { label: t('clip.cut'), icon: 'cut', shortcut: 'Ctrl+X', enabled: () => design() && !!ed.selected, action: () => ed.cut() },
      { label: t('clip.copy'), icon: 'copy', shortcut: 'Ctrl+C', enabled: () => design() && !!ed.selected, action: () => ed.copy() },
    ] },
    { label: t('bar.components'), icon: 'window', items: [
      { label: t('bar.addComponent'), icon: 'plus', tone: 'green', size: 'large', enabled: () => ed.mode === 'design', action: () => studio.showPalette() },
    ] },
    { label: t('bar.mode'), icon: 'pencil', items: [
      { label: t('window.design'), icon: 'pencil', tone: 'orange', size: 'large', checked: () => ed.mode === 'design', action: () => ed.setMode('design') },
      { label: t('window.preview'), icon: 'eye', tone: 'teal', size: 'large', checked: () => ed.mode !== 'design', action: () => ed.setMode('preview') },
    ] },
  ];
}

function mapHome(studio) {
  return [
    { label: t('bar.project'), icon: 'grid', items: [
      { label: t('explorer.new.schemas'), icon: 'blocks', tone: 'teal', size: 'large', action: () => studio.explorer.create('schemas') },
      { label: t('explorer.new.windows'), icon: 'window', tone: 'blue', size: 'large', action: () => studio.explorer.create('windows') },
    ] },
  ];
}

// ------------------------------------------------------------------ contextual tabs

function contextTabs(studio, tab) {
  if (tab.kind === 'schema') {
    const ed = tab.view, canvas = ed.canvas;
    const sel = () => canvas.selection;
    const ro = () => canvas.readOnly;
    const one = () => (sel().blocks.length === 1 ? ed.doc.block(sel().blocks[0]) : null);
    const def = () => studio.blockDef(one()?.type);
    const group = () => (sel().groups.length === 1 ? ed.doc.group(sel().groups[0]) : null);
    return [
      { id: 'block', label: t('bar.ctx.block'), context: true, groups: [
        { label: t('bar.ctx.block'), icon: 'blocks', items: [
          { label: t('menu.label'), icon: 'pencil', tone: 'yellow', enabled: () => !!ed.labelTarget(), action: () => ed.rename(ed.labelTarget()) },
          { label: t('menu.editText'), icon: 'pencil', enabled: () => !ro() && def()?.role === 'drawing', action: () => canvas.editText(sel().blocks[0]) },
          { label: t('menu.mirror'), icon: 'mirror', tone: 'purple', enabled: () => !ro() && ed.mirrorable().length > 0, action: () => ed.mirror() },
          { label: t('menu.duplicate'), icon: 'copy', tone: 'blue', shortcut: 'Ctrl+D', enabled: () => !ro(), action: () => canvas.duplicateSelection() },
          { label: t('menu.openWindow'), icon: 'window', enabled: () => def()?.role === 'component', action: () => ed.open(sel().blocks[0]) },
          { label: t('bar.blockDocs'), icon: 'help', tone: 'blue', enabled: () => !!one(), action: () => studio.showDoc(blockDocAddress(studio, one(), b => ed.componentOf(b))) },
        ] },
        { label: t('bar.group'), icon: 'group', items: [
          { label: t('group.make'), icon: 'group', tone: 'orange', shortcut: 'Ctrl+G', enabled: () => !ro() && ed.freeSelected().length > 0, action: () => canvas.groupSelection() },
          { label: t('group.addTo'), icon: 'group', enabled: () => !ro() && ed.freeSelected().length > 0 && ed.doc.groups.length > 0,
            items: () => ed.doc.groups.map(g => ({ label: esc(g.name), action: () => ed.doc.addToGroup(g.id, ed.freeSelected()) })) },
          { label: t('group.takeOut'), icon: 'arrowLeft', enabled: () => !ro() && ed.freeSelected().length < sel().blocks.length, action: () => ed.doc.removeFromGroup(sel().blocks) },
        ] },
        { label: t('bar.arrange'), icon: 'cols', items: [
          { label: t('tb.align'), icon: 'cols', enabled: () => !ro() && sel().blocks.length >= 2, items: () => ed.alignItems() },
          { label: t('bar.removeBlocks'), icon: 'trash', shortcut: 'Canc', danger: true, enabled: () => !ro(), action: () => canvas.removeSelection() },
        ] },
      ] },
      { id: 'group', label: t('bar.group'), context: true, groups: [
        { label: t('bar.group'), icon: 'group', items: [
          { label: t('bar.groupCollapsed'), icon: 'minus', enabled: () => !ro() && !!group(), checked: () => !!group()?.collapsed, action: () => ed.doc.setGroup(group().id, { collapsed: !group().collapsed }) },
          { label: t('group.rename'), icon: 'pencil', enabled: () => !ro() && !!group(), action: () => ed.renameGroup(group().id) },
          { label: t('group.threadToggle'), icon: 'chip', enabled: () => !ro() && !!group(), checked: () => !!group()?.thread, action: () => ed.doc.setGroup(group().id, { thread: !group().thread }) },
          { label: t('menu.duplicate'), icon: 'copy', shortcut: 'Ctrl+D', enabled: () => !ro(), action: () => canvas.duplicateSelection() },
          { label: t('group.ungroup'), icon: 'group', shortcut: 'Ctrl+Shift+G', enabled: () => !ro(), action: () => canvas.ungroupSelection() },
          { label: t('bar.groupDocs'), icon: 'help', action: () => studio.showDoc('ide/groups') },
          { label: t('group.remove'), icon: 'trash', shortcut: 'Canc', danger: true, enabled: () => !ro(), action: () => canvas.removeSelection() },
        ] },
      ] },
      { id: 'link', label: t('bar.ctx.link'), context: true, groups: [
        { label: t('bar.ctx.link'), icon: 'link', items: [
          { label: t('bar.linkDocs'), icon: 'help', action: () => studio.showDoc('ide/links') },
          { label: t('menu.removeLink'), icon: 'trash', shortcut: 'Canc', danger: true, enabled: () => !ro(), action: () => canvas.removeSelection() },
        ] },
      ] },
    ];
  }
  if (tab.kind === 'window') {
    const ed = tab.view;
    const node = () => (ed.selected ? ed.doc.find(ed.selected)?.node : null);
    return [
      { id: 'component', label: t('bar.ctx.component'), context: true, groups: [
        { label: t('bar.ctx.component'), icon: 'window', items: [
          { label: t('menu.openObject'), icon: 'blocks', tone: 'green', size: 'large', enabled: () => ed.objectsOf(ed.selected).length > 0,
            items: () => ed.objectsOf(ed.selected).map(o => ({ label: esc(o.schema), action: () => ed.openObject(ed.selected, o.schema) })),
            action: () => ed.openObject(ed.selected) },
          { label: t('clip.cut'), icon: 'cut', shortcut: 'Ctrl+X', enabled: () => !!node(), action: () => ed.cut() },
          { label: t('clip.copy'), icon: 'copy', shortcut: 'Ctrl+C', enabled: () => !!node(), action: () => ed.copy() },
          { label: t('tpl.saveAs'), icon: 'template', tone: 'purple', enabled: () => !!node(), action: () => ed.saveComponentAsTemplate() },
          { label: t('bar.componentDocs'), icon: 'help', tone: 'blue', enabled: () => !!node(), action: () => studio.showDoc(node().type) },
          { label: t('window.remove'), icon: 'trash', shortcut: 'Canc', danger: true, enabled: () => !!node(), action: () => ed.remove(ed.selected) },
        ] },
      ] },
    ];
  }
  // the map
  const map = tab.view;
  const ws = () => studio.ws;
  return [
    { id: 'element', label: t('bar.ctx.element'), context: true, groups: [
      { label: t('bar.ctx.element'), icon: 'grid', items: [
        { label: t('explorer.open'), icon: 'open', tone: 'green', size: 'large', enabled: () => !!map.selectedElement(), action: () => { const e = map.selectedElement(); studio.openElement(e.kind, e.path); } },
        { label: t('explorer.makeMain'), icon: 'star', tone: 'yellow', enabled: () => { const e = map.selectedElement(); return e?.kind === 'windows' && ws().project.data.main !== e.name; },
          action: () => { const e = map.selectedElement(); ws().project.setMain(e.name); ws().save(ws().project); studio.explorer.render(); } },
        { label: t('tpl.saveAs'), icon: 'template', tone: 'purple', enabled: () => !!map.selectedElement(), action: () => { const e = map.selectedElement(); studio.explorer.saveAsTemplate(e.kind, e.path, e.name); } },
        { label: t('menu.docs'), icon: 'help', action: () => studio.showDoc(map.selectedElement()?.kind === 'windows' ? 'ide/windows' : 'ide/schemas') },
      ] },
    ] },
  ];
}

/** Which contextual tabs the selection of the tab wants. */
function contexts(tab) {
  if (tab.kind === 'schema') {
    const sel = tab.view.canvas.selection;
    return { block: sel.blocks.length > 0, group: !sel.blocks.length && sel.groups.length > 0, link: !sel.blocks.length && !sel.groups.length && sel.links.length > 0 };
  }
  if (tab.kind === 'window') return { component: !!tab.view.selected && tab.view.mode === 'design' };
  return { element: !!tab.view.selectedElement() };
}
