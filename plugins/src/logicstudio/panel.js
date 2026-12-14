import { h, kernel, kernelModules, actionButton } from '@lilos/sdk';
import * as sdk from '@lilos/sdk';   // kernelSettings: missing in older lilOS
import { settingRows } from '../shared/fieldsForm.js';
import { launch } from '@lilos/system';
import { logic as engine } from './lib/engine.js';
import { t, i18n } from './i18n.js';

/**
 * Control Panel → Logic Studio: what administrators decide for every user of Logic Studio
 * (only for administrators, while its engine, the kernel module logicstudio-engine, runs). The
 * app gives the tab to the Control Panel (manifest contributes.controlPanel, entry point `panel`;
 * up to IDE 1.33.x the tab was the Control Panel's own):
 *   Limiti          the limits for everybody (the settings of logicstudio-engine)
 *   Quote           the default quotas, and a user's own
 *   In esecuzione   every user's programs, to stop them
 *   Hardware        who may use which devices (the module hardware, its routes /m/hardware/…)
 *   Moduli          the modules installed for everybody and for single users, their settings, the
 *                   old kernel packages to replace with modules
 *   Riconoscimenti  the libraries of the modules installed
 * What is of the person (Il mio uso, Moduli, Blocchi e componenti, Pannelli) is in Logic Studio,
 * Impostazioni. Everything is read again each time the tab is shown (reload).
 */
const MODULE = 'logicstudio-engine';
const QUOTA_KEYS = ['maxActive', 'maxTests', 'cpuPercent', 'memoryMb', 'netPerMinute', 'logMb'];
const state = { status: null, all: null, users: null, overrides: null, settings: null, error: '', loading: false };
const isAdmin = () => kernel.user?.role === 'admin';
const logic = () => engine;

export function reloadLogicStudio() {
  Object.assign(state, { status: null, all: null, users: null, overrides: null, settings: null, error: '' });
  Object.assign(hw, { policy: null, status: null, error: '', missing: false });
  Object.assign(mods, { list: null, legacy: null, settings: null, market: null, error: '', busy: '' });
}

function load(rerender) {
  if (state.loading) return;
  state.loading = true;
  Promise.all([
    logic().status(), logic().programs({ all: true }), logic().admin.users(), kernelModules.settings(MODULE),
    sdk.kernelSettings?.users ? sdk.kernelSettings.users().catch(() => null) : null,
  ]).then(([status, all, overrides, settings, users]) => {
    Object.assign(state, { status, all, overrides, settings, users, error: '' });
  }, err => { state.error = err.message; }).finally(() => { state.loading = false; rerender(); });
}

const ready = rerender => {
  if (!state.status && !state.error) load(rerender);
  return !!state.status;
};

const waiting = () => [{ rows: [{ label: state.error ? t('cp.noEngine') : t('cp.loading'), description: state.error || undefined }] }];

function programTable(list, rerender) {
  if (!list.length) return h('p', { class: 'ls-cp-empty' }, t('cp.noPrograms'));
  return h('table', { class: 'ls-cp-table' },
    h('tr', {}, h('th', {}, t('cp.program')), h('th', {}, t('cp.user')), h('th', {}, t('cp.kind')), h('th', {}, t('cp.state')), h('th', {}, t('cp.since')), h('th', {})),
    ...list.map(p => h('tr', {},
      h('td', {}, h('b', {}, p.name), p.source?.path ? h('small', {}, p.source.path) : null, p.error ? h('small', { class: 'err' }, p.error) : null),
      h('td', {}, p.user?.name ?? p.owner),
      h('td', {}, t(`cp.kind.${p.kind}`)),
      h('td', {}, t(`cp.state.${p.status}`)),
      h('td', {}, p.started ? i18n.date(p.started, { dateStyle: 'short', timeStyle: 'short' }) : '—'),
      h('td', {}, p.status === 'running' || p.status === 'starting'
        ? actionButton({ label: t('cp.stop'), danger: true, confirm: t('cp.stopConfirm'), onClick: () => logic().stop(p.id).then(() => { reloadLogicStudio(); rerender(); }) })
        : actionButton({ label: t('cp.forget'), onClick: () => logic().forget(p.id).then(() => { reloadLogicStudio(); rerender(); }) })))));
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
  if (!state.settings) return [{ rows: [{ label: t('cp.noSettings') }] }];
  const fields = state.settings.fields.filter(f => !f.key.startsWith('quota'));
  const group = keys => fields.filter(f => keys.includes(f.key));
  const save = (f, v) => saveSetting(f, v, rerender);
  return [
    { title: t('cp.limits.all'), rows: settingRows(group(['totalActive', 'totalMemoryMb', 'runsPer10s', 'blockSeconds', 'testMinutes', 'maxThreads']), state.settings.values, { t, save }) },
    { title: t('cp.limits.schemas'), rows: settingRows(group(['maxBlocks', 'maxLinks', 'maxAddedPorts']), state.settings.values, { t, save }) },
    { title: t('cp.limits.projects'), rows: settingRows(group(['maxSchemas', 'maxWindows', 'maxComponents', 'maxProjectLinks', 'maxConsoles', 'consoleLinesPerSecond', 'chartPoints', 'signalSamples']), state.settings.values, { t, save }) },
    { rows: [{ label: t('cp.limits.when'), description: t('cp.limits.whenHint') }] },
  ];
}

function quotaSections(rerender) {
  if (!ready(rerender)) return waiting();
  if (!state.settings) return [{ rows: [{ label: t('cp.noSettings') }] }];
  const defaults = state.settings.fields.filter(f => f.key.startsWith('quota'));
  const save = (f, v) => saveSetting(f, v, rerender);
  const overrides = new Map((state.overrides ?? []).map(u => [u.id, u]));
  const users = (state.users ?? []).length ? state.users : (state.overrides ?? []).map(u => ({ id: u.id, username: u.id, name: u.id }));
  const table = () => h('table', { class: 'ls-cp-table quotas' },
    h('tr', {}, h('th', {}, t('cp.user')), ...QUOTA_KEYS.map(k => h('th', {}, t(`cp.quota.${k}`))), h('th', {})),
    ...users.map(u => {
      const own = overrides.get(u.id)?.overrides ?? null;
      const values = { ...(overrides.get(u.id)?.quota ?? {}) };
      const inputs = QUOTA_KEYS.map(k => {
        const input = h('input', { class: `ctl-text ls-cp-num${own?.[k] !== undefined ? ' own' : ''}`, type: 'number', min: '0', value: String(own?.[k] ?? ''), placeholder: String(values[k] ?? ''), 'aria-label': `${u.name} · ${t(`cp.quota.${k}`)}` });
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
        h('td', {}, own ? actionButton({ label: t('cp.reset'), onClick: () => logic().admin.setQuota(u.id, null).then(() => { reloadLogicStudio(); rerender(); }) }) : null));
    }));
  return [
    { title: t('cp.quota.defaults'), rows: settingRows(defaults, state.settings.values, { t, save }) },
    { title: t('cp.quota.users'), content: () => h('div', {}, h('p', { class: 'ls-cp-hint' }, t('cp.quota.usersHint')), table()) },
  ];
}

function runningSections(rerender) {
  if (!ready(rerender)) return waiting();
  return [{ title: t('cp.running.title'), content: () => programTable(state.all ?? [], rerender) }];
}

/**
 * Hardware: who may use which kind of device through the blocks of the module hardware (its
 * routes GET/PUT /admin/policy and GET /status, under the engine's /m/hardware). Administrators
 * may always; the others only what is allowed to everybody or to them.
 */
const HW_MODULE = 'hardware';
const HW_CLASSES = ['serial', 'usb', 'hid', 'camera', 'audio', 'midi', 'system', 'gpio'];
const hw = { policy: null, status: null, error: '', loading: false, missing: false };

function loadHardware(rerender) {
  if (hw.loading) return;
  hw.loading = true;
  Promise.all([logic().module(HW_MODULE, 'GET', '/admin/policy'), logic().module(HW_MODULE, 'GET', '/status')])
    .then(([policy, status]) => Object.assign(hw, { policy, status, error: '', missing: false }),
      err => Object.assign(hw, { error: err.message, missing: err.status === 404 || err.code === 'not_found' }))
    .finally(() => { hw.loading = false; rerender(); });
}

async function saveHardware(next, rerender) {
  try {
    hw.policy = await logic().module(HW_MODULE, 'PUT', '/admin/policy', next);
    hw.error = '';
  } catch (err) {
    hw.error = err.message;
  }
  rerender();
}

function hardwareSections(rerender) {
  // the users of the table per user come with the engine's data: read them too, without waiting for them
  if (!state.status && !state.error) load(rerender);
  if (!hw.policy && !hw.error) { loadHardware(rerender); return [{ rows: [{ label: t('cp.loading') }] }]; }
  if (!hw.policy) {
    return [{ rows: [{ label: hw.missing ? t('cp.hw.missing') : t('cp.hw.error'), description: hw.missing ? t('cp.hw.missingHint') : hw.error }] }];
  }
  const policy = { defaultAllow: { ...(hw.policy.defaultAllow ?? {}) }, users: { ...(hw.policy.users ?? {}) } };
  const everybody = HW_CLASSES.map(c => ({
    label: t(`cp.hw.class.${c}`), description: t(`cp.hw.classHint.${c}`),
    control: () => sdk.toggle({ value: policy.defaultAllow[c] === true, label: t(`cp.hw.class.${c}`), onChange: v => saveHardware({ ...policy, defaultAllow: { ...policy.defaultAllow, [c]: v } }, rerender) }),
  }));
  const users = (state.users ?? []).filter(u => u.role !== 'admin');
  const cell = (u, c) => {
    const own = policy.users[u.id]?.[c];
    const select = h('select', { class: 'ctl-select', 'aria-label': `${u.name ?? u.username} · ${t(`cp.hw.class.${c}`)}` },
      ...[['', t('cp.hw.asAll')], ['yes', t('cp.hw.yes')], ['no', t('cp.hw.no')]].map(([v, label]) =>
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
    ? h('table', { class: 'ls-cp-table quotas' },
      h('tr', {}, h('th', {}, t('cp.user')), ...HW_CLASSES.map(c => h('th', {}, t(`cp.hw.class.${c}`)))),
      ...users.map(u => h('tr', {}, h('td', {}, h('b', {}, u.name ?? u.username), h('small', {}, u.username)), ...HW_CLASSES.map(c => cell(u, c)))))
    : h('p', { class: 'ls-cp-empty' }, t('cp.hw.noUsers')));
  // tools: { ffmpeg: true|false, … }; libraries: { serialport: 'ok' | 'non caricata' | 'errore: …' }
  const tools = Object.entries(hw.status?.tools ?? {});
  const libs = Object.entries(hw.status?.libraries ?? {});
  // kernel.module().request takes no ?query: the module's route through kernel.request
  const refresh = () => kernel.request('GET', `/modules/${MODULE}/m/${HW_MODULE}/status?refresh=1`)
    .then(status => { hw.status = status; }, err => { hw.error = err.message; }).finally(rerender);
  return [
    { title: t('cp.hw.everybody'), rows: [{ label: t('cp.hw.admins'), description: t('cp.hw.adminsHint') }, ...everybody] },
    // eight columns: the table scrolls sideways instead of going past the window's edge
    { title: t('cp.hw.perUser'), content: () => h('div', {}, h('p', { class: 'ls-cp-hint' }, t('cp.hw.perUserHint')), h('div', { style: 'overflow-x: auto; max-width: 100%' }, table())) },
    {
      title: t('cp.hw.tools'),
      rows: [
        ...libs.map(([name, v]) => ({ label: name, description: t('cp.hw.library'), control: v === 'ok' ? t('cp.hw.found') : String(v) })),
        ...tools.map(([name, v]) => ({ label: name, description: t('cp.hw.tool'), control: v ? t('cp.hw.found') : t('cp.hw.notFound') })),
        { label: t('cp.hw.refresh'), description: t('cp.hw.refreshHint'), control: () => actionButton({ label: t('cp.hw.refreshButton'), onClick: refresh }) },
      ],
    },
    ...(hw.error ? [{ rows: [{ label: t('cp.hw.error'), description: hw.error }] }] : []),
  ];
}

/**
 * Moduli: the Logic Studio modules installed for everybody (update, remove, their settings), the
 * ones users installed for themselves (shown only), and the old kernel packages (logicstudio-*,
 * up to engine 1.x) with the module that replaces them: replacing one installs the module for
 * everybody with the package's settings, then the old package can be removed.
 */
const mods = { list: null, legacy: null, settings: null, market: null, error: '', busy: '', loading: false };
const label = l => (l && typeof l === 'object' ? l[i18n.lang] ?? l[String(i18n.lang).split('-')[0]] ?? l.en ?? '' : String(l ?? ''));

function loadModules(rerender) {
  if (mods.loading) return;
  mods.loading = true;
  Promise.all([logic().admin.modules(), logic().admin.moduleSettings(), logic().market.list().catch(() => null)])
    .then(([{ modules, legacy }, settings, market]) => Object.assign(mods, { list: modules, legacy, settings, market, error: '' }),
      err => Object.assign(mods, { error: err.message }))
    .finally(() => { mods.loading = false; rerender(); });
}

async function modulesDo(what, work, rerender) {
  mods.busy = what;
  rerender();
  try {
    const r = await work();
    const failed = (r?.done ?? []).filter(d => d.error);
    mods.error = failed.map(d => `${d.name}: ${d.error}`).join(' · ');
  } catch (err) {
    mods.error = err.message;
  }
  mods.busy = '';
  Object.assign(mods, { list: null, legacy: null, settings: null, market: null });
  rerender();
}

/** The user's name for a user id (the users the engine's data brought), or the id. */
const userName = id => (state.users ?? []).find(u => u.id === id)?.name ?? (state.users ?? []).find(u => u.id === id)?.username ?? id;

function moduleSections(rerender) {
  if (!state.status && !state.error) load(rerender);
  if (!mods.list && !mods.error) { loadModules(rerender); return [{ rows: [{ label: t('cp.loading') }] }]; }
  if (!mods.list) return [{ rows: [{ label: t('cp.mods.error'), description: mods.error }] }];
  const offered = new Map((mods.market?.modules ?? []).map(m => [m.name, m]));
  const all = mods.list.filter(m => m.scope === 'all').sort((a, b) => label(a.label).localeCompare(label(b.label)));
  const users = mods.list.filter(m => m.scope === 'user');
  const busy = !!mods.busy;
  const stateText = m => (m.state === 'running' ? t('cp.mods.running') : m.state === 'failed' ? t('cp.mods.failed') : t('cp.mods.stopped'));
  const allTable = () => (all.length
    ? h('table', { class: 'ls-cp-table' },
      h('tr', {}, h('th', {}, t('cp.mods.module')), h('th', {}, t('cp.mods.version')), h('th', {}, t('cp.mods.state')), h('th', {})),
      ...all.map(m => {
        const o = offered.get(m.name);
        const newer = o?.updates?.all ? o.latest : null;
        return h('tr', {},
          h('td', {}, h('b', {}, label(m.label) || m.name), h('small', {}, m.name), m.error ? h('small', { class: 'err' }, m.error) : null),
          h('td', {}, m.version, newer ? h('small', {}, t('cp.mods.newer', { version: newer })) : null),
          h('td', {}, stateText(m)),
          h('td', {},
            newer ? actionButton({ label: t('cp.mods.update'), onClick: () => modulesDo(m.name, () => logic().market.update(m.name, 'all'), rerender) }) : null,
            m.name === 'core' ? null : actionButton({ label: t('cp.mods.remove'), danger: true, confirm: t('cp.mods.removeConfirm'), onClick: () => modulesDo(m.name, () => logic().market.remove(m.name, 'all'), rerender) })));
      }))
    : h('p', { class: 'ls-cp-empty' }, t('cp.mods.none')));
  const userTable = () => (users.length
    ? h('table', { class: 'ls-cp-table' },
      h('tr', {}, h('th', {}, t('cp.user')), h('th', {}, t('cp.mods.module')), h('th', {}, t('cp.mods.version')), h('th', {}, t('cp.mods.state'))),
      ...users.map(m => h('tr', {}, h('td', {}, userName(m.user)), h('td', {}, h('b', {}, label(m.label) || m.name), m.error ? h('small', { class: 'err' }, m.error) : null), h('td', {}, m.version), h('td', {}, stateText(m)))))
    : h('p', { class: 'ls-cp-empty' }, t('cp.mods.noneUsers')));
  // The old kernel packages: the module that replaces each one (installed, or offered by a source)
  const replacing = name => mods.legacy.find(l => l.name === name)?.replacedBy
    ?? (mods.market?.modules ?? []).find(m => (m.replaces ?? []).includes(name))?.name ?? null;
  const replace = async (old, by) => {
    // The package's settings go to the module (only when it has none yet)
    const values = await kernelModules.settings(old).then(s => s?.values ?? null, () => null);
    await modulesDo(by, () => logic().market.install(by, 'all', { config: values }), rerender);
  };
  const legacyRows = mods.legacy.map(l => {
    const by = replacing(l.name);
    const installed = by && all.some(m => m.name === by);
    return {
      label: `${l.name} ${l.version}`,
      description: !by ? t('cp.mods.legacyNone') : installed ? t('cp.mods.legacyDone', { module: by }) : t('cp.mods.legacyBy', { module: by }),
      control: () => (!by ? '' : installed
        ? actionButton({ label: t('cp.mods.legacyRemove'), danger: true, confirm: t('cp.mods.legacyRemoveConfirm'), onClick: () => modulesDo(l.name, () => kernelModules.remove(l.name), rerender) })
        : actionButton({ label: t('cp.mods.legacyReplace'), primary: true, onClick: () => replace(l.name, by) })),
    };
  });
  const save = name => (f, v) => {
    const entry = mods.settings.find(x => x.name === name);
    return logic().admin.setModuleSettings(name, { ...entry.values, [f.key]: v })
      .then(next => { Object.assign(entry, next); }, err => { mods.error = err.message; }).finally(rerender);
  };
  return [
    {
      title: t('cp.mods.all'),
      content: () => h('div', {},
        h('p', { class: 'ls-cp-hint' }, t('cp.mods.allHint')),
        allTable(),
        h('p', {}, actionButton({ label: t('cp.mods.market'), onClick: () => launch('logicstudio', { open: 'market' }) }))),
    },
    { title: t('cp.mods.users'), content: () => h('div', {}, h('p', { class: 'ls-cp-hint' }, t('cp.mods.usersHint')), userTable()) },
    ...mods.settings.map(m => ({
      title: t('cp.mods.settingsOf', { module: label(m.label) || m.name }),
      rows: settingRows(m.settings.map(f => ({ ...f, label: label(f.label), ...(f.hint && { hint: label(f.hint) }) })), m.values, { t, save: save(m.name) }),
    })),
    ...(legacyRows.length ? [{ title: t('cp.mods.legacy'), rows: [{ label: t('cp.mods.legacyHint') }, ...legacyRows] }] : []),
    ...(busy ? [{ rows: [{ label: t('cp.mods.busy', { module: mods.busy }) }] }] : []),
    ...(mods.error ? [{ rows: [{ label: t('cp.mods.error'), description: mods.error }] }] : []),
  ];
}

/** Riconoscimenti: the libraries of the modules installed (lsmodule.json credits, written by their build). */
function creditSections(rerender) {
  if (!mods.list && !mods.error) { loadModules(rerender); return [{ rows: [{ label: t('cp.loading') }] }]; }
  const byLib = new Map();
  for (const m of mods.list ?? []) {
    for (const c of m.credits ?? []) {
      const key = `${c.name}@${c.version}`;
      const e = byLib.get(key) ?? { ...c, modules: new Set() };
      e.modules.add(label(m.label) || m.name);
      byLib.set(key, e);
    }
  }
  const list = [...byLib.values()].sort((a, b) => a.name.localeCompare(b.name));
  if (!list.length) return [{ rows: [{ label: t('cp.credits.none') }] }];
  return [{
    title: t('cp.credits.title'),
    content: () => h('div', {},
      h('p', { class: 'ls-cp-hint' }, t('cp.credits.hint')),
      h('table', { class: 'ls-cp-table' },
        h('tr', {}, h('th', {}, t('cp.credits.library')), h('th', {}, t('cp.credits.license')), h('th', {}, t('cp.credits.usedBy'))),
        ...list.map(c => h('tr', {},
          h('td', {}, c.url ? h('a', { href: c.url, target: '_blank', rel: 'noopener noreferrer' }, c.name) : h('b', {}, c.name), h('small', {}, [c.version, c.copyright].filter(Boolean).join(' · '))),
          h('td', {}, c.license),
          h('td', {}, [...c.modules].join(', ')))))),
  }];
}

/**
 * The tab of the Control Panel (the app's entry point `panel`, see the manifest's
 * contributes.controlPanel): for administrators only, while the engine runs (null otherwise).
 */
export function panel({ rerender } = {}) {
  if (!isAdmin() || !kernel.connected) return null;
  return {
    get label() { return t('cp.label'); },
    get description() { return t('cp.description'); },
    reload: reloadLogicStudio,
    subtabs: [
      { id: 'limits', get label() { return t('cp.limits.label'); }, sections: () => limitSections(rerender) },
      { id: 'quotas', get label() { return t('cp.quota.label'); }, sections: () => quotaSections(rerender) },
      { id: 'running', get label() { return t('cp.running.label'); }, sections: () => runningSections(rerender) },
      { id: 'hardware', get label() { return t('cp.hw.label'); }, sections: () => hardwareSections(rerender) },
      { id: 'modules', get label() { return t('cp.mods.label'); }, sections: () => moduleSections(rerender) },
      { id: 'credits', get label() { return t('cp.credits.label'); }, sections: () => creditSections(rerender) },
    ],
  };
}
