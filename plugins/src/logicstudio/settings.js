import { SettingsWindow, h, kernel, actionButton } from '@lilos/sdk';
import * as sdk from '@lilos/sdk';
import { logic as engine } from './lib/engine.js';
import { LOGIC_TYPE_COLORS } from './lib/ui/LogicCanvas.js';
import { launch } from '@lilos/system';
import { t, i18n } from './i18n.js';
import { prefs } from './prefs.js';

/**
 * Impostazioni di Logic Studio, a window of its own (before IDE 1.21.0 they were a tab of the Control Panel,
 * up to Control Panel 1.25.0):
 *   Il mio uso      what my programs use of my quota, and my programs
 *   Pacchetti       the packages of blocks and components installed
 *   Blocchi e componenti   where they are (the list in the left panel, or a window with icons) and how
 *                   that window looks (prefs.js: per user, every project)
 *   Pannelli        Proprietà and the consoles open by themselves
 *   Schemi          values on the ports and on the links (or hidden), the direction of the links, the colours of the types
 * What administrators decide for everybody (limits, quotas, every user's programs, hardware) is in
 * Control Panel → Logic Studio (Control Panel ≥ 1.27.0; it was here from IDE 1.21.0 to 1.25.x).
 * Everything is read again each time a tab is shown.
 */
const state = { status: null, programs: null, catalog: null, error: '', loading: false };
const isAdmin = () => kernel.user?.role === 'admin';
const logic = () => engine;

function reloadLogicStudio() {
  Object.assign(state, { status: null, programs: null, catalog: null, error: '' });
}

function load(rerender) {
  if (state.loading) return;
  state.loading = true;
  Promise.all([logic().status(), logic().programs(), logic().catalog({ fresh: true })]).then(([status, programs, catalog]) => {
    Object.assign(state, { status, programs, catalog, error: '' });
  }, err => { state.error = err.message; }).finally(() => { state.loading = false; rerender(); });
}

const ready = rerender => {
  if (!state.status && !state.error) load(rerender);
  return !!state.status;
};

const waiting = () => [{ rows: [{ label: state.error ? t('settings.noEngine') : t('settings.loading'), description: state.error || undefined }] }];

function bar(used, max, text = `${used} / ${max}`) {
  return h('span', { class: 'ls-set-bar' }, h('b', {}, text), h('i', {}, h('i', { style: `width:${max ? Math.min(100, (used / max) * 100) : 0}%` })));
}

function programTable(list, rerender) {
  if (!list.length) return h('p', { class: 'ls-set-empty' }, t('settings.noPrograms'));
  return h('table', { class: 'ls-set-table' },
    h('tr', {}, h('th', {}, t('settings.program')), h('th', {}, t('settings.kind')), h('th', {}, t('settings.state')), h('th', {}, t('settings.since')), h('th', {})),
    ...list.map(p => h('tr', {},
      h('td', {}, h('b', {}, p.name), p.source?.path ? h('small', {}, p.source.path) : null, p.error ? h('small', { class: 'err' }, p.error) : null),
      h('td', {}, t(`settings.kind.${p.kind}`)),
      h('td', {}, t(`settings.state.${p.status}`)),
      h('td', {}, p.started ? i18n.date(p.started, { dateStyle: 'short', timeStyle: 'short' }) : '—'),
      h('td', {}, p.status === 'running' || p.status === 'starting'
        ? actionButton({ label: t('settings.stop'), danger: true, confirm: t('settings.stopConfirm'), onClick: () => logic().stop(p.id).then(() => { reloadLogicStudio(); rerender(); }) })
        : actionButton({ label: t('settings.forget'), onClick: () => logic().forget(p.id).then(() => { reloadLogicStudio(); rerender(); }) })))));
}

function mineSections(rerender) {
  if (!ready(rerender)) return waiting();
  const s = state.status, q = s.quota;
  return [
    {
      title: t('settings.mine.usage'),
      rows: [
        { label: t('settings.active'), description: t('settings.activeHint'), control: bar(s.active, q.maxActive) },
        { label: t('settings.tests'), description: t('settings.testsHint', { min: s.limits.testMinutes }), control: bar(s.tests, q.maxTests) },
        { label: t('settings.net'), control: bar(s.net, q.netPerMinute) },
        { label: t('settings.log'), control: bar(s.log, q.logMb * 1024 * 1024, `${Math.round(s.log / 1024)} KB / ${q.logMb} MB`) },
        { label: t('settings.cpuMem'), control: t('settings.cpuMemValue', { cpu: q.cpuPercent, mem: q.memoryMb }) },
      ],
    },
    { title: t('settings.mine.programs'), content: () => programTable(state.programs ?? [], rerender) },
    // administrators: what they decide for everybody is in the Control Panel
    ...(isAdmin() ? [{
      title: t('settings.admin.title'),
      rows: [{ label: t('settings.admin.where'), description: t('settings.admin.whereHint'), control: () => actionButton({ label: t('settings.admin.open'), onClick: () => launch('settings', { tab: 'logicstudio' }) }) }],
    }] : []),
  ];
}

function packageSections(studio, rerender) {
  if (!ready(rerender)) return waiting();
  const lang = i18n.lang;
  const label = l => (l && typeof l === 'object' ? l[lang] ?? l.en : String(l ?? ''));
  return [{
    title: t('settings.packages.title'),
    rows: (state.catalog?.packages ?? []).map(p => ({
      label: `${label(p.label)} · ${p.name} ${p.version}`,
      description: t('settings.packages.counts', { blocks: p.blocks.length, components: p.components.length }),
    })),
  }, { rows: [{ label: t('settings.packages.more'), description: t('settings.packages.moreHint'), control: () => actionButton({ label: t('mk.title'), onClick: () => studio.openMarket() }) }] }];
}

/** Blocchi e componenti: a preference of the person, saved at once; the IDE follows (studio.applyPrefs). */
function paletteSections(studio, rerender) {
  const p = prefs.get();
  const set = patch => { prefs.set(patch); studio.applyPrefs(); rerender(); };
  const inWindow = p.palette === 'window';
  const off = !inWindow;
  return [
    {
      title: t('settings.palette.where'),
      rows: [{
        label: t('settings.palette.show'), description: t(inWindow ? 'settings.palette.windowHint' : 'settings.palette.panelHint'),
        control: () => sdk.segmented({
          value: p.palette, label: t('settings.palette.show'),
          options: [{ value: 'panel', label: t('settings.palette.panel') }, { value: 'window', label: t('settings.palette.window') }],
          onChange: v => set({ palette: v }),
        }),
      }],
    },
    {
      title: t('settings.palette.windowTitle'),
      rows: [
        {
          label: t('settings.palette.iconSize'),
          control: () => sdk.segmented({
            value: p.iconSize, label: t('settings.palette.iconSize'),
            options: ['s', 'm', 'l'].map(v => ({ value: v, label: t(`settings.palette.size.${v}`), disabled: off })),
            onChange: v => set({ iconSize: v }),
          }),
        },
        { label: t('settings.palette.names'), description: t('settings.palette.namesHint'), control: () => sdk.toggle({ value: p.names, disabled: off, label: t('settings.palette.names'), onChange: v => set({ names: v }) }) },
        { label: t('settings.palette.onTop'), description: t('settings.palette.onTopHint'), control: () => sdk.toggle({ value: p.onTop, disabled: off, label: t('settings.palette.onTop'), onChange: v => set({ onTop: v }) }) },
        { label: t('settings.palette.autoOpen'), description: t('settings.palette.autoOpenHint'), control: () => sdk.toggle({ value: p.autoOpen, disabled: off, label: t('settings.palette.autoOpen'), onChange: v => set({ autoOpen: v }) }) },
        ...(inWindow ? [{ label: t('settings.palette.openNow'), control: () => actionButton({ label: t('settings.palette.openButton'), onClick: () => studio.openPalette() }) }] : []),
      ],
    },
  ];
}

/** Pannelli: Proprietà and the consoles open by themselves when what they show changes (a preference of the person). */
function panelSections(rerender) {
  const p = prefs.get();
  return [{
    title: t('settings.panels.title'),
    rows: [{
      label: t('settings.panels.auto'), description: t('settings.panels.autoHint'),
      control: () => sdk.toggle({ value: p.autoPanels, label: t('settings.panels.auto'), onChange: v => { prefs.set({ autoPanels: v }); rerender(); } }),
    }],
  }];
}

/** Schemi: how links and values are shown, and the colours of the types (a preference of the person; Visualizza → Collegamenti too). */
function schemaSections(studio, rerender) {
  const p = prefs.get();
  const set = patch => { studio.setLinkPrefs(patch); rerender(); };
  const toggleRow = (key, label, hint) => ({
    label: t(label), description: t(hint),
    control: () => sdk.toggle({ value: p[key], label: t(label), onChange: v => set({ [key]: v }) }),
  });
  const colors = { ...LOGIC_TYPE_COLORS, ...p.typeColors };
  const changed = Object.keys(p.typeColors).length > 0;
  return [
    {
      title: t('settings.schemas.values'),
      rows: [
        toggleRow('portValues', 'settings.schemas.portValues', 'settings.schemas.portValuesHint'),
        toggleRow('linkValues', 'settings.schemas.linkValues', 'settings.schemas.linkValuesHint'),
        ...(!p.portValues && !p.linkValues ? [{ label: t('settings.schemas.hidden'), description: t('settings.schemas.hiddenHint') }] : []),
      ],
    },
    { title: t('settings.schemas.links'), rows: [toggleRow('linkArrows', 'settings.schemas.arrows', 'settings.schemas.arrowsHint')] },
    {
      title: t('settings.schemas.colors'),
      rows: [
        ...Object.keys(LOGIC_TYPE_COLORS).map(type => ({
          label: t(`settings.schemas.type.${type}`),
          control: () => sdk.textField({
            type: 'color', value: colors[type], label: t(`settings.schemas.type.${type}`), className: 'ls-set-color',
            onChange: v => {
              const next = { ...p.typeColors };
              if (String(v).toLowerCase() === LOGIC_TYPE_COLORS[type]) delete next[type]; else next[type] = String(v).toLowerCase();
              set({ typeColors: next });
            },
          }),
        })),
        ...(changed ? [{ label: t('settings.schemas.reset'), description: t('settings.schemas.resetHint'), control: () => actionButton({ label: t('settings.schemas.resetButton'), onClick: () => set({ typeColors: {} }) }) }] : []),
      ],
    },
  ];
}

/** The settings window of Logic Studio (one for the IDE), opened or brought forward on a tab. */
export function openStudioSettings(studio, tab) {
  let win = studio.settingsWindow;
  if (!win) {
    reloadLogicStudio();
    const rerender = () => win.view.render();
    win = new SettingsWindow({
      title: t('settings.title'), icon: 'slider', width: 900, height: 580,
      tabs: [
        { id: 'mine', icon: 'user', get label() { return t('settings.mine.label'); }, get description() { return t('settings.mine.description'); }, sections: () => mineSections(rerender) },
        { id: 'packages', icon: 'blocks', get label() { return t('settings.packages.label'); }, get description() { return t('settings.packages.description'); }, sections: () => packageSections(studio, rerender) },
        { id: 'palette', icon: 'grid', get label() { return t('settings.palette.label'); }, get description() { return t('settings.palette.description'); }, sections: () => paletteSections(studio, rerender) },
        { id: 'panels', icon: 'sidebar', get label() { return t('settings.panels.label'); }, get description() { return t('settings.panels.description'); }, sections: () => panelSections(rerender) },
        { id: 'schemas', icon: 'link', get label() { return t('settings.schemas.label'); }, get description() { return t('settings.schemas.description'); }, sections: () => schemaSections(studio, rerender) },
      ],
    });
    // Fresh numbers on each tab: programs start and stop, an admin changes the limits meanwhile
    win.view.on('select', () => { reloadLogicStudio(); win.view.render(); });
    const offLocale = sdk.locale?.on('change', () => { win.view.render(); win.setTitle(t('settings.title'), win.view.tab?.label ?? ''); });
    win.on('destroy', () => { offLocale?.(); if (studio.settingsWindow === win) studio.settingsWindow = null; });
    studio.settingsWindow = win;
  }
  if (tab && win.view.tab?.id !== tab) win.view.select(tab);
  studio.openWindow(win, 'settings');
  return win;
}
