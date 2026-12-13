import { SettingsWindow, h, kernel, kernelModules, actionButton } from '@lilos/sdk';
import * as sdk from '@lilos/sdk';   // kernelSettings: missing in older lilOS
import { settingRows } from '../shared/fieldsForm.js';
import { t, i18n } from './i18n.js';
import { prefs } from './prefs.js';

/**
 * Impostazioni di Logic Studio, a window of its own (before IDE 1.21.0 they were a tab of the Control Panel,
 * up to Control Panel 1.25.0):
 *   Il mio uso      what my programs use of my quota, and my programs
 *   Pacchetti       the packages of blocks and components installed
 *   Blocchi e componenti   where they are (the list in the left panel, or a window with icons) and how
 *                   that window looks (prefs.js: per user, every project)
 *   Limiti          (admins) the limits for everybody (the settings of logicstudio-engine)
 *   Quote           (admins) the default quotas, and a user's own
 *   In esecuzione   (admins) every user's programs, to stop them
 *   Hardware        (admins) who may use which devices (module logicstudio-hardware)
 * Everything is read again each time a tab is shown.
 */
const MODULE = 'logicstudio-engine';
const QUOTA_KEYS = ['maxActive', 'maxTests', 'cpuPercent', 'memoryMb', 'netPerMinute', 'logMb'];
const state = { status: null, programs: null, all: null, users: null, overrides: null, settings: null, catalog: null, error: '', loading: false };
const isAdmin = () => kernel.user?.role === 'admin';
const logic = () => sdk.logic;

function reloadLogicStudio() {
  Object.assign(state, { status: null, programs: null, all: null, users: null, overrides: null, settings: null, catalog: null, error: '' });
  Object.assign(hw, { policy: null, status: null, error: '', missing: false });
}

function load(rerender) {
  if (state.loading) return;
  state.loading = true;
  const admin = isAdmin();
  Promise.all([
    logic().status(), logic().programs(), logic().catalog({ fresh: true }),
    admin ? logic().programs({ all: true }) : null,
    admin ? logic().admin.users() : null,
    admin ? kernelModules.settings(MODULE) : null,
    admin && sdk.kernelSettings?.users ? sdk.kernelSettings.users().catch(() => null) : null,
  ]).then(([status, programs, catalog, all, overrides, settings, users]) => {
    Object.assign(state, { status, programs, catalog, all, overrides, settings, users, error: '' });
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

function programTable(list, rerender, { owner = false } = {}) {
  if (!list.length) return h('p', { class: 'ls-set-empty' }, t('settings.noPrograms'));
  return h('table', { class: 'ls-set-table' },
    h('tr', {}, h('th', {}, t('settings.program')), owner ? h('th', {}, t('settings.user')) : null, h('th', {}, t('settings.kind')), h('th', {}, t('settings.state')), h('th', {}, t('settings.since')), h('th', {})),
    ...list.map(p => h('tr', {},
      h('td', {}, h('b', {}, p.name), p.source?.path ? h('small', {}, p.source.path) : null, p.error ? h('small', { class: 'err' }, p.error) : null),
      owner ? h('td', {}, p.user?.name ?? p.owner) : null,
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
  ];
}

async function saveSetting(f, value, rerender) {
  try {
    state.settings = await kernelModules.saveSettings(MODULE, { ...state.settings.values, [f.key]: value });
  } catch (err) {
    state.error = err.message;
  }
  state.status = null;
  rerender();
}

function limitSections(rerender) {
  if (!ready(rerender)) return waiting();
  if (!state.settings) return [{ rows: [{ label: t('settings.noSettings') }] }];
  const fields = state.settings.fields.filter(f => !f.key.startsWith('quota'));
  const group = keys => fields.filter(f => keys.includes(f.key));
  const save = (f, v) => saveSetting(f, v, rerender);
  return [
    { title: t('settings.limits.all'), rows: settingRows(group(['totalActive', 'totalMemoryMb', 'runsPer10s', 'blockSeconds', 'testMinutes', 'maxThreads']), state.settings.values, { t, save }) },
    { title: t('settings.limits.schemas'), rows: settingRows(group(['maxBlocks', 'maxLinks', 'maxAddedPorts']), state.settings.values, { t, save }) },
    { title: t('settings.limits.projects'), rows: settingRows(group(['maxSchemas', 'maxWindows', 'maxComponents', 'maxProjectLinks', 'maxConsoles', 'consoleLinesPerSecond', 'chartPoints', 'signalSamples']), state.settings.values, { t, save }) },
    { rows: [{ label: t('settings.limits.when'), description: t('settings.limits.whenHint') }] },
  ];
}

function quotaSections(rerender) {
  if (!ready(rerender)) return waiting();
  if (!state.settings) return [{ rows: [{ label: t('settings.noSettings') }] }];
  const defaults = state.settings.fields.filter(f => f.key.startsWith('quota'));
  const save = (f, v) => saveSetting(f, v, rerender);
  const overrides = new Map((state.overrides ?? []).map(u => [u.id, u]));
  const users = (state.users ?? []).length ? state.users : (state.overrides ?? []).map(u => ({ id: u.id, username: u.id, name: u.id }));
  const table = () => h('table', { class: 'ls-set-table quotas' },
    h('tr', {}, h('th', {}, t('settings.user')), ...QUOTA_KEYS.map(k => h('th', {}, t(`settings.quota.${k}`))), h('th', {})),
    ...users.map(u => {
      const own = overrides.get(u.id)?.overrides ?? null;
      const values = { ...(overrides.get(u.id)?.quota ?? {}) };
      const inputs = QUOTA_KEYS.map(k => {
        const input = h('input', { class: `ctl-text ls-set-num${own?.[k] !== undefined ? ' own' : ''}`, type: 'number', min: '0', value: String(own?.[k] ?? ''), placeholder: String(values[k] ?? ''), 'aria-label': `${u.name} · ${t(`settings.quota.${k}`)}` });
        input.addEventListener('change', async () => {
          const next = { ...(own ?? {}) };
          if (input.value === '') delete next[k]; else next[k] = Number(input.value);
          await logic().admin.setQuota(u.id, Object.keys(next).length ? next : null).catch(err => { state.error = err.message; });
          reloadLogicStudio();
          rerender();
        });
        return h('td', {}, input);
      });
      return h('tr', {}, h('td', {}, h('b', {}, u.name ?? u.username), h('small', {}, u.username)), ...inputs,
        h('td', {}, own ? actionButton({ label: t('settings.reset'), onClick: () => logic().admin.setQuota(u.id, null).then(() => { reloadLogicStudio(); rerender(); }) }) : null));
    }));
  return [
    { title: t('settings.quota.defaults'), rows: settingRows(defaults, state.settings.values, { t, save }) },
    { title: t('settings.quota.users'), content: () => h('div', {}, h('p', { class: 'ls-set-hint' }, t('settings.quota.usersHint')), table()) },
  ];
}

function runningSections(rerender) {
  if (!ready(rerender)) return waiting();
  return [{ title: t('settings.running.title'), content: () => programTable(state.all ?? [], rerender, { owner: true }) }];
}

function packageSections(rerender) {
  if (!ready(rerender)) return waiting();
  const lang = i18n.lang;
  const label = l => (l && typeof l === 'object' ? l[lang] ?? l.en : String(l ?? ''));
  return [{
    title: t('settings.packages.title'),
    rows: (state.catalog?.packages ?? []).map(p => ({
      label: `${label(p.label)} · ${p.name} ${p.version}`,
      description: t('settings.packages.counts', { blocks: p.blocks.length, components: p.components.length }),
    })),
  }, { rows: [{ label: t('settings.packages.more'), description: t('settings.packages.moreHint') }] }];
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

/**
 * Hardware (admins): who may use which kind of device through the blocks of logicstudio-hardware
 * (its routes GET/PUT /admin/policy and GET /status). Administrators may always; the others only
 * what is allowed to everybody or to them.
 */
const HW_MODULE = 'logicstudio-hardware';
const HW_CLASSES = ['serial', 'usb', 'hid', 'camera', 'audio', 'midi', 'system', 'gpio'];
const hw = { policy: null, status: null, error: '', loading: false, missing: false };

function loadHardware(rerender) {
  if (hw.loading) return;
  hw.loading = true;
  const api = kernel.module(HW_MODULE);
  Promise.all([api.request('GET', '/admin/policy'), api.request('GET', '/status')])
    .then(([policy, status]) => Object.assign(hw, { policy, status, error: '', missing: false }),
      err => Object.assign(hw, { error: err.message, missing: err.status === 404 || err.code === 'not_found' }))
    .finally(() => { hw.loading = false; rerender(); });
}

async function saveHardware(next, rerender) {
  try {
    hw.policy = await kernel.module(HW_MODULE).request('PUT', '/admin/policy', next);
    hw.error = '';
  } catch (err) {
    hw.error = err.message;
  }
  rerender();
}

function hardwareSections(rerender) {
  // the users of the table per user come with the engine's data: read them too, without waiting for them
  if (isAdmin() && !state.status && !state.error) load(rerender);
  if (!hw.policy && !hw.error) { loadHardware(rerender); return [{ rows: [{ label: t('settings.loading') }] }]; }
  if (!hw.policy) {
    return [{ rows: [{ label: hw.missing ? t('settings.hw.missing') : t('settings.hw.error'), description: hw.missing ? t('settings.hw.missingHint') : hw.error }] }];
  }
  const policy = { defaultAllow: { ...(hw.policy.defaultAllow ?? {}) }, users: { ...(hw.policy.users ?? {}) } };
  const everybody = HW_CLASSES.map(c => ({
    label: t(`settings.hw.class.${c}`), description: t(`settings.hw.classHint.${c}`),
    control: () => sdk.toggle({ value: policy.defaultAllow[c] === true, label: t(`settings.hw.class.${c}`), onChange: v => saveHardware({ ...policy, defaultAllow: { ...policy.defaultAllow, [c]: v } }, rerender) }),
  }));
  const users = (state.users ?? []).filter(u => u.role !== 'admin');
  const cell = (u, c) => {
    const own = policy.users[u.id]?.[c];
    const select = h('select', { class: 'ctl-select', 'aria-label': `${u.name ?? u.username} · ${t(`settings.hw.class.${c}`)}` },
      ...[['', t('settings.hw.asAll')], ['yes', t('settings.hw.yes')], ['no', t('settings.hw.no')]].map(([v, label]) =>
        h('option', { value: v, selected: (own === true ? 'yes' : own === false ? 'no' : '') === v }, label)));
    select.addEventListener('change', () => {
      const mine = { ...(policy.users[u.id] ?? {}) };
      if (select.value === '') delete mine[c]; else mine[c] = select.value === 'yes';
      const next = { ...policy.users };
      if (Object.keys(mine).length) next[u.id] = mine; else delete next[u.id];
      saveHardware({ ...policy, users: next }, rerender);
    });
    return h('td', {}, select);
  };
  const table = () => (users.length
    ? h('table', { class: 'ls-set-table quotas' },
      h('tr', {}, h('th', {}, t('settings.user')), ...HW_CLASSES.map(c => h('th', {}, t(`settings.hw.class.${c}`)))),
      ...users.map(u => h('tr', {}, h('td', {}, h('b', {}, u.name ?? u.username), h('small', {}, u.username)), ...HW_CLASSES.map(c => cell(u, c)))))
    : h('p', { class: 'ls-set-empty' }, t('settings.hw.noUsers')));
  // tools: { ffmpeg: true|false, … }; libraries: { serialport: 'ok' | 'non caricata' | 'errore: …' }
  const tools = Object.entries(hw.status?.tools ?? {});
  const libs = Object.entries(hw.status?.libraries ?? {});
  // kernel.module().request takes no ?query: the module's route through kernel.request
  const refresh = () => kernel.request('GET', `/modules/${HW_MODULE}/status?refresh=1`)
    .then(status => { hw.status = status; }, err => { hw.error = err.message; }).finally(rerender);
  return [
    { title: t('settings.hw.everybody'), rows: [{ label: t('settings.hw.admins'), description: t('settings.hw.adminsHint') }, ...everybody] },
    // eight columns: the table scrolls sideways instead of going past the window's edge
    { title: t('settings.hw.perUser'), content: () => h('div', {}, h('p', { class: 'ls-set-hint' }, t('settings.hw.perUserHint')), h('div', { style: 'overflow-x: auto; max-width: 100%' }, table())) },
    {
      title: t('settings.hw.tools'),
      rows: [
        ...libs.map(([name, v]) => ({ label: name, description: t('settings.hw.library'), control: v === 'ok' ? t('settings.hw.found') : String(v) })),
        ...tools.map(([name, v]) => ({ label: name, description: t('settings.hw.tool'), control: v ? t('settings.hw.found') : t('settings.hw.notFound') })),
        { label: t('settings.hw.refresh'), description: t('settings.hw.refreshHint'), control: () => actionButton({ label: t('settings.hw.refreshButton'), onClick: refresh }) },
      ],
    },
    ...(hw.error ? [{ rows: [{ label: t('settings.hw.error'), description: hw.error }] }] : []),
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

/** The settings window of Logic Studio (one for the IDE), opened or brought forward on a tab. */
export function openStudioSettings(studio, tab) {
  let win = studio.settingsWindow;
  if (!win) {
    reloadLogicStudio();
    const rerender = () => win.view.render();
    const admin = isAdmin();
    win = new SettingsWindow({
      title: t('settings.title'), icon: 'slider', width: 900, height: 580,
      tabs: [
        { get group() { return t('settings.group.mine'); } },
        { id: 'mine', icon: 'user', get label() { return t('settings.mine.label'); }, get description() { return t('settings.mine.description'); }, sections: () => mineSections(rerender) },
        { id: 'packages', icon: 'blocks', get label() { return t('settings.packages.label'); }, get description() { return t('settings.packages.description'); }, sections: () => packageSections(rerender) },
        { id: 'palette', icon: 'grid', get label() { return t('settings.palette.label'); }, get description() { return t('settings.palette.description'); }, sections: () => paletteSections(studio, rerender) },
        { id: 'panels', icon: 'sidebar', get label() { return t('settings.panels.label'); }, get description() { return t('settings.panels.description'); }, sections: () => panelSections(rerender) },
        ...(admin ? [
          { get group() { return t('settings.group.admin'); } },
          { id: 'limits', icon: 'gauge', get label() { return t('settings.limits.label'); }, get description() { return t('settings.limits.description'); }, sections: () => limitSections(rerender) },
          { id: 'quotas', icon: 'chart', get label() { return t('settings.quota.label'); }, get description() { return t('settings.quota.description'); }, sections: () => quotaSections(rerender) },
          { id: 'running', icon: 'play', get label() { return t('settings.running.label'); }, get description() { return t('settings.running.description'); }, sections: () => runningSections(rerender) },
          { id: 'hardware', icon: 'chip', get label() { return t('settings.hw.label'); }, get description() { return t('settings.hw.description'); }, sections: () => hardwareSections(rerender) },
        ] : []),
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
