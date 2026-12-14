import { Window, h, icon, appIcon, kernel, messageBox, actionButton, textField, selectField } from '@lilos/sdk';
import { logic } from './lib/engine.js';
import { t, i18n } from './i18n.js';

/**
 * The Marketplace of Logic Studio, a window of the IDE (Strumenti → Marketplace, «+ Altri moduli»
 * in Blocchi): the modules of blocks and components of the sources the administrators turned on
 * (GexyLab's, the official repository's folder logicstudio-modules/, is there by default), read
 * and installed by the engine (logicstudio-engine ≥ 2.0.0), never by lilOS.
 *
 *   Installa per me      every user, only for themselves
 *   Installa per tutti   administrators; the others «Chiedi per tutti» (a notification to them)
 *   Aggiorna / Aggiorna tutto   by hand; active programs take the new version when they start again
 *   Rimuovi              mine, or (administrators) everybody's
 *   Fonti                administrators: add, turn on and off, remove the sources (git repositories
 *                        with a folder of modules and its catalog.json)
 *
 * Installing shows first what comes with it (the dependencies, each with its reason) and what the
 * module may do (its capabilities). Opening the window reads the sources again; the IDE also asks
 * for updates at its start (the engine tells each new version once, by a notification).
 */
const CATEGORIES = ['base', 'math', 'signals', 'ui', 'charts', 'data', 'net', 'lilos', 'hardware', 'other'];
const isAdmin = () => kernel.user?.role === 'admin';
const text = l => (l && typeof l === 'object' ? l[i18n.lang] ?? l[String(i18n.lang).split('-')[0]] ?? l.en ?? '' : String(l ?? ''));

export class Market {
  win;
  #studio;
  #data = null;
  #error = '';
  #busy = '';
  #query = '';
  #category = '';
  #show = 'all';      // 'all' | 'installed' | 'updates'
  #list = h('div', { class: 'ls-mk-list', role: 'list' });
  #head = h('div', { class: 'ls-mk-head' });
  #note = h('div', { class: 'ls-mk-note', 'aria-live': 'polite' });

  constructor(studio) {
    this.#studio = studio;
    this.win = new Window({ title: t('mk.title'), icon: 'download', width: 860, height: 600, minWidth: 560, minHeight: 360 });
    const search = textField({ placeholder: t('mk.search'), label: t('mk.search'), onInput: v => { this.#query = String(v).trim().toLowerCase(); this.#render(); } });
    const cats = selectField({
      value: '', label: t('mk.category'),
      options: [{ value: '', label: t('mk.allCategories') }, ...CATEGORIES.map(c => ({ value: c, label: t(`mk.cat.${c}`) }))],
      onChange: v => { this.#category = v; this.#render(); },
    });
    const shows = selectField({
      value: 'all', label: t('mk.show'),
      options: [{ value: 'all', label: t('mk.show.all') }, { value: 'installed', label: t('mk.show.installed') }, { value: 'updates', label: t('mk.show.updates') }],
      onChange: v => { this.#show = v; this.#render(); },
    });
    this.#head.append(search, cats, shows,
      actionButton({ label: t('mk.check'), icon: icon('sync'), onClick: () => this.load({ fresh: true }) }),
      actionButton({ label: t('mk.updateAll'), primary: true, onClick: () => this.#updateAll() }),
      isAdmin() ? actionButton({ label: t('mk.sources'), icon: icon('gear'), onClick: () => this.#sources() }) : null);
    this.win.body.append(h('div', { class: 'ls-mk' }, this.#head, this.#note, this.#list));
    this.load({ fresh: true });
  }

  /** Reads the Marketplace again (fresh: the sources too, not the engine's copy of a few minutes). */
  async load({ fresh = false } = {}) {
    this.#busy = this.#busy || t('mk.reading');
    this.#render();
    try {
      this.#data = await logic.market.list({ fresh });
      this.#error = '';
    } catch (err) {
      this.#error = err.status === 404 ? t('mk.oldEngine') : err.message;
    }
    this.#busy = '';
    this.#render();
  }

  /** The modules shown, by the search, the category and what to show. */
  #visible() {
    const q = this.#query;
    return (this.#data?.modules ?? []).filter(m => {
      if (this.#category && m.category !== this.#category) return false;
      const installed = m.installed.me || m.installed.all;
      if (this.#show === 'installed' && !installed) return false;
      if (this.#show === 'updates' && !(m.updates.me || (this.#data.admin && m.updates.all))) return false;
      if (!q) return true;
      return [m.name, text(m.label), text(m.description), ...(m.types ?? [])].some(s => String(s).toLowerCase().includes(q));
    });
  }

  #render() {
    const notes = [];
    if (this.#busy) notes.push(h('p', { class: 'ls-mk-busy' }, this.#busy));
    if (this.#error) notes.push(h('p', { class: 'ls-mk-err' }, this.#error));
    for (const e of this.#data?.errors ?? []) notes.push(h('p', { class: 'ls-mk-err' }, t('mk.sourceError', { source: e.name, error: e.error })));
    if (this.#data?.checkedAt) notes.push(h('p', { class: 'ls-mk-hint' }, t('mk.checked', { when: i18n.date(this.#data.checkedAt, { dateStyle: 'short', timeStyle: 'short' }) })));
    this.#note.replaceChildren(...notes);
    if (!this.#data) { this.#list.replaceChildren(); return; }
    const list = this.#visible();
    this.#list.replaceChildren(...(list.length ? list.map(m => this.#card(m)) : [h('p', { class: 'ls-empty' }, t('mk.none'))]));
  }

  #card(m) {
    const admin = this.#data.admin;
    const busy = !!this.#busy;
    const tag = (cls, label) => h('span', { class: `ls-mk-tag ${cls}` }, label);
    const tags = [
      m.installed.me ? tag('me', t('mk.forMe', { version: m.installed.me })) : null,
      m.installed.all ? tag('all', t('mk.forAll', { version: m.installed.all })) : null,
      m.status.me?.state === 'failed' || m.status.all?.state === 'failed' ? tag('err', t('mk.failed')) : null,
      !m.offered ? tag('gone', t('mk.notOffered')) : null,
    ].filter(Boolean);
    const acts = [];
    const act = (label, fn, opts = {}) => { const b = actionButton({ label, ...opts, onClick: fn }); b.disabled = busy; acts.push(b); };
    if (m.offered && !m.installed.me && !m.installed.all) act(t('mk.installMe'), () => this.#install(m, 'me'), { primary: !admin });
    if (m.offered && admin && !m.installed.all) act(t('mk.installAll'), () => this.#install(m, 'all'), { primary: true });
    if (m.offered && !admin && !m.installed.all) act(t('mk.ask'), () => this.#ask(m));
    if (m.updates.me) act(t('mk.updateMe', { version: m.latest }), () => this.#do(m, () => logic.market.update(m.name, 'me')), { primary: true });
    if (admin && m.updates.all) act(t('mk.updateAllOne', { version: m.latest }), () => this.#do(m, () => logic.market.update(m.name, 'all')), { primary: true });
    if (m.installed.me) act(t('mk.removeMe'), () => this.#remove(m, 'me'), { danger: true });
    if (admin && m.installed.all && m.name !== 'core') act(t('mk.removeAll'), () => this.#remove(m, 'all'), { danger: true });
    const caps = (m.capabilities ?? []).map(c => t(`mk.capShort.${c}`));
    const counts = [m.blockCount ? t('mk.blocks', { n: m.blockCount }) : null, m.componentCount ? t('mk.components', { n: m.componentCount }) : null].filter(Boolean).join(' · ');
    return h('div', { class: 'ls-mk-card', role: 'listitem' },
      appIcon({ glyph: m.icon?.glyph ?? 'blocks', color: m.icon?.color ?? '#2da44e' }),
      h('div', { class: 'ls-mk-body' },
        h('div', { class: 'ls-mk-title' }, h('b', {}, text(m.label) || m.name), h('span', { class: 'ls-mk-ver' }, m.latest ?? m.version), ...tags),
        m.description ? h('p', {}, text(m.description)) : null,
        h('small', {}, [m.name, counts, m.publisher?.name, m.sourceName ? t('mk.from', { source: m.sourceName }) : null].filter(Boolean).join(' · ')),
        caps.length ? h('small', { class: 'ls-mk-caps' }, t('mk.capsLine', { caps: caps.join(', ') })) : null,
        m.status.me?.error || m.status.all?.error ? h('small', { class: 'err' }, m.status.me?.error ?? m.status.all?.error) : null),
      h('div', { class: 'ls-mk-acts' }, ...acts));
  }

  /** What installing means first (dependencies with their reasons, what the module may do), then the install. */
  async #install(m, scope) {
    let plan;
    try {
      plan = await logic.market.plan(m.name, scope);
    } catch (err) {
      await messageBox(this.win, { icon: 'error', title: t('mk.cannot', { module: text(m.label) || m.name }), text: err.message });
      return;
    }
    const deps = plan.steps.filter(s => s.name !== m.name);
    const caps = m.capabilities ?? [];
    const res = await messageBox(this.win, {
      icon: 'blocks', width: 520,
      title: scope === 'all' ? t('mk.confirmAll', { module: text(m.label) || m.name }) : t('mk.confirmMe', { module: text(m.label) || m.name }),
      text: scope === 'all' ? t('mk.confirmAllText') : t('mk.confirmMeText'),
      content: h('div', { class: 'ls-mk-plan' },
        deps.length ? h('div', {}, h('b', {}, t('mk.withIt')), h('ul', {}, ...deps.map(d => h('li', {}, `${d.name} ${d.version}`, d.reason ? h('small', {}, ` — ${text(d.reason)}`) : null)))) : null,
        caps.length ? h('div', {}, h('b', {}, t('mk.mayDo')), h('ul', {}, ...caps.map(c => h('li', {}, t(`mk.cap.${c}`))))) : null),
      buttons: ['cancel', { value: 'ok', label: t('mk.install'), primary: true }],
    });
    if (res !== 'ok') return;
    await this.#do(m, () => logic.market.install(m.name, scope));
  }

  async #remove(m, scope) {
    const res = await messageBox(this.win, {
      icon: 'warning', title: scope === 'all' ? t('mk.removeAllQ', { module: text(m.label) || m.name }) : t('mk.removeMeQ', { module: text(m.label) || m.name }),
      text: t('mk.removeText'), buttons: ['cancel', { value: 'ok', label: t('mk.remove'), danger: true }],
    });
    if (res !== 'ok') return;
    await this.#do(m, () => logic.market.remove(m.name, scope));
  }

  async #ask(m) {
    try {
      const { asked } = await logic.market.request(m.name, i18n.lang);
      await messageBox(this.win, { icon: 'info', title: t('mk.asked'), text: t('mk.askedText', { n: asked }) });
    } catch (err) {
      await messageBox(this.win, { icon: 'error', title: t('mk.askFailed'), text: err.message });
    }
  }

  /** A change of the modules: busy meanwhile, the IDE's catalog again after it, errors told. */
  async #do(m, work) {
    this.#busy = t('mk.working', { module: text(m.label) || m.name });
    this.#render();
    let failed = [];
    try {
      const r = await work();
      failed = (r?.done ?? []).filter(d => d.error).map(d => `${d.name}: ${d.error}`);
    } catch (err) {
      failed = [err.message];
    }
    this.#busy = '';
    await this.#studio.loadCatalog?.();
    await this.load();
    if (failed.length) await messageBox(this.win, { icon: 'error', title: t('mk.failedTitle'), text: failed.join('\n') });
  }

  async #updateAll() {
    const mods = (this.#data?.modules ?? []).filter(m => m.updates.me || (this.#data.admin && m.updates.all));
    if (!mods.length) { await messageBox(this.win, { icon: 'info', title: t('mk.upToDate'), text: t('mk.upToDateText') }); return; }
    this.#busy = t('mk.updating', { n: mods.length });
    this.#render();
    const failed = [];
    for (const m of mods) {
      for (const scope of [m.updates.me && 'me', this.#data.admin && m.updates.all && 'all'].filter(Boolean)) {
        try {
          const r = await logic.market.update(m.name, scope);
          failed.push(...(r?.done ?? []).filter(d => d.error).map(d => `${d.name}: ${d.error}`));
        } catch (err) {
          failed.push(`${m.name}: ${err.message}`);
        }
      }
    }
    this.#busy = '';
    await this.#studio.loadCatalog?.();
    await this.load();
    await messageBox(this.win, failed.length
      ? { icon: 'error', title: t('mk.failedTitle'), text: failed.join('\n') }
      : { icon: 'info', title: t('mk.updated'), text: t('mk.updatedText') });
  }

  /** The sources (administrators): turn on and off, remove, add one. */
  async #sources() {
    const rows = () => (this.#data?.sources ?? []).map(s => h('div', { class: 'ls-mk-src' },
      h('div', {}, h('b', {}, s.name), h('small', {}, `${s.url} · ${s.path}`)),
      actionButton({ label: s.enabled ? t('mk.srcOff') : t('mk.srcOn'), onClick: () => this.#sourceDo(() => logic.market.changeSource(s.id, { enabled: !s.enabled }), box) }),
      actionButton({ label: t('mk.srcRemove'), danger: true, confirm: t('mk.srcRemoveConfirm'), onClick: () => this.#sourceDo(() => logic.market.removeSource(s.id), box) })));
    const box = h('div', { class: 'ls-mk-srcs' });
    box.refresh = () => box.replaceChildren(...rows());
    box.refresh();
    const res = await messageBox(this.win, {
      icon: 'gear', width: 600, title: t('mk.sources'), text: t('mk.sourcesText'), content: box,
      fields: [
        { name: 'name', label: t('mk.srcName'), value: '', maxLength: 60 },
        { name: 'url', label: t('mk.srcUrl'), value: '', placeholder: 'https://github.com/…' },
        { name: 'path', label: t('mk.srcPath'), value: 'logicstudio-modules', maxLength: 120 },
      ],
      buttons: [{ value: 'close', label: t('mk.close') }, { value: 'add', label: t('mk.srcAdd'), primary: true }],
    });
    if (res?.button !== 'add' || !String(res.values.url ?? '').trim()) return;
    this.#busy = t('mk.reading');
    this.#render();
    try {
      await logic.market.addSource({ name: res.values.name, url: res.values.url, path: res.values.path });
    } catch (err) {
      await messageBox(this.win, { icon: 'error', title: t('mk.srcFailed'), text: err.message });
    }
    this.#busy = '';
    await this.load({ fresh: true });
  }

  async #sourceDo(work, box) {
    try { await work(); } catch (err) { await messageBox(this.win, { icon: 'error', title: t('mk.srcFailed'), text: err.message }); }
    await this.load({ fresh: true });
    box.refresh();
  }
}

/** Opens the Marketplace of an IDE window (one per IDE window). */
export function openMarket(studio) {
  if (!studio.market) {
    studio.market = new Market(studio);
    studio.market.win.on('destroy', () => { studio.market = null; });
  } else {
    studio.market.load({ fresh: true });
  }
  studio.openWindow(studio.market.win, 'market');
  return studio.market;
}

/** The block and component types a project uses (its schemas and its windows). */
export function typesOf(documents) {
  const types = new Set();
  for (const s of Object.values(documents?.schemas ?? {})) for (const b of s?.blocks ?? []) if (b?.type) types.add(b.type);
  const walk = n => { if (n?.type) types.add(n.type); (n?.children ?? []).forEach(walk); };
  for (const w of Object.values(documents?.windows ?? {})) walk(w?.root);
  return types;
}

/**
 * «Installa i moduli mancanti»: the types of a project that no module installed for this user has
 * are matched (by the prefix before the dot) with the modules the sources offer; the box offers to
 * install them for me (everybody) or for all (administrators). Resolves true when something was
 * installed (the caller reads its catalog again), false otherwise; silent when nothing is missing
 * or the engine has no Marketplace.
 */
export async function offerMissing(win, documents) {
  let missing;
  try {
    const catalog = await logic.catalog();
    const known = new Set();
    for (const p of catalog?.packages ?? []) for (const x of [...(p.blocks ?? []), ...(p.components ?? [])]) known.add(x.type);
    missing = [...typesOf(documents)].filter(type => type.includes('.') && !known.has(type));
  } catch { return false; }
  if (!missing.length) return false;
  let data;
  try { data = await logic.market.list(); } catch { return false; }
  const offered = (data?.modules ?? []).filter(m => m.offered);
  const pick = new Map();
  const unknown = [];
  for (const type of missing) {
    const prefix = type.split('.')[0];
    const found = offered.filter(m => (m.types ?? []).includes(prefix));
    if (!found.length) unknown.push(type);
    for (const m of found) pick.set(m.name, m);
  }
  const mods = [...pick.values()];
  const admin = data.admin;
  const res = await messageBox(win, {
    icon: 'blocks', width: 520, title: t('mk.missingTitle'),
    text: mods.length ? t('mk.missingText', { n: missing.length }) : t('mk.missingNone', { n: missing.length }),
    content: h('div', { class: 'ls-mk-plan' },
      mods.length ? h('ul', {}, ...mods.map(m => h('li', {}, `${text(m.label) || m.name} ${m.latest ?? m.version ?? ''}`, m.installed.me || m.installed.all ? h('small', {}, ` — ${t('mk.missingOld')}`) : null))) : null,
      unknown.length ? h('div', {}, h('b', {}, t('mk.missingUnknown')), h('ul', {}, ...unknown.slice(0, 12).map(x => h('li', {}, x)), unknown.length > 12 ? h('li', {}, '…') : null)) : null),
    buttons: mods.length
      ? ['cancel', { value: 'me', label: t('mk.installMe'), primary: !admin }, ...(admin ? [{ value: 'all', label: t('mk.installAll'), primary: true }] : [])]
      : ['ok'],
  });
  if (res !== 'me' && res !== 'all') return false;
  const failed = [];
  for (const m of mods) {
    try {
      const installed = m.installed[res === 'all' ? 'all' : 'me'];
      const r = installed ? await logic.market.update(m.name, res) : await logic.market.install(m.name, res);
      failed.push(...(r?.done ?? []).filter(d => d.error).map(d => `${d.name}: ${d.error}`));
    } catch (err) {
      failed.push(`${m.name}: ${err.message}`);
    }
  }
  if (failed.length) await messageBox(win, { icon: 'error', title: t('mk.failedTitle'), text: failed.join('\n') });
  return failed.length < mods.length;
}

/**
 * At the IDE's start: the engine looks for updates and tells each new version once by a
 * notification (in the IDE's language). Silent when the engine is older or unreachable.
 */
export function checkUpdates() {
  logic.market.updates({ lang: i18n.lang }).catch(() => {});
}
