import { execFile } from 'node:child_process';
import { cp, mkdir, readFile, rm, stat } from 'node:fs/promises';
import { isAbsolute, join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { checkManifest, describe, satisfies, SERVICES } from './lsmodule.js';
import { compareVersions } from './registry.js';
import { DEFAULT_SOURCE, cleanSource, readCatalog } from './sources.js';

const run = promisify(execFile);

/**
 * The Logic Studio modules (engine ≥ 2.0.0): installed, loaded and removed by the engine itself,
 * never by the kernel. A module is installed for everybody (scope 'all', by an administrator) or
 * for one user (scope = their id, «for me»), from a source an administrator turned on:
 *
 *   <data>/modules/all/<name>/<version>/            the module's files (a version per folder)
 *   <data>/modules/users/<user>/<name>/<version>/
 *   <data>/module-data/all/<name>/                  ctx.dataDir of its server.js, kept across versions
 *   <data>/module-data/users/<user>/<name>/
 *   <data>/market.json                              sources, what is installed, settings, notices
 *
 * server.js (optional) has the shape of a kernel module's index.js: export default { init(ctx), stop() }.
 * Its ctx (moduleContext) is made here: name, version, dir, dataDir, config, onConfig, log, fail,
 * provide (does nothing), service, route, emit, jsonStore, paths, settings. service('logicstudio')
 * registers the module's blocks in the engine; the kernel services only as its capabilities say
 * (lsmodule.js SERVICES). route(method, path, handler) answers at
 * /api/modules/logicstudio-engine/m/<name><path> (index.js dispatches it); a module «for me» answers
 * only to its user.
 *
 * Without server.js the engine registers the blocks, components and docs lsmodule.json names.
 *
 * A module that does not start is marked failed (status()) and the others go on.
 */

const MARKET_FILE = 'market.json';
const SCOPE_ALL = 'all';
const ROUTE_PATH = /^(\/[\w:-]+)+$/;
const METHODS = new Set(['GET', 'POST', 'PUT', 'DELETE']);
const MAX_DEPTH = 20;
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';

const err = (code, message) => Object.assign(new Error(message), { code });

export class ModuleHost {
  #ctx; #registry; #store; #loaded = new Map(); #catalogs = new Map(); #busy = Promise.resolve();
  #onChange;

  /**
   * @param {object} ctx        the engine's kernel ctx
   * @param {Registry} registry
   * @param {Function} onChange called after modules came or went (the engine restarts what waited for them)
   */
  constructor(ctx, registry, onChange = () => {}) {
    this.#ctx = ctx;
    this.#registry = registry;
    this.#onChange = onChange;
    this.#store = ctx.jsonStore(join(ctx.dataDir, MARKET_FILE), { clean: cleanMarket, invalid: 'empty' });
  }

  get #data() { return this.#store.current; }

  /** Reads market.json, installs the seed modules the engine carries (core) and loads every module installed. */
  async start() {
    await this.#store.read();
    await this.#seed();
    for (const [scope, list] of this.#scopes()) {
      for (const [name, rec] of Object.entries(list)) await this.#load(scope, name, rec.version).catch(() => {});
    }
  }

  async stop() {
    for (const key of [...this.#loaded.keys()]) await this.#unload(key).catch(() => {});
  }

  /** One change at a time: installs, updates and removals wait for each other. */
  #serial(fn) {
    const next = this.#busy.then(fn, fn);
    this.#busy = next.catch(() => {});
    return next;
  }

  /** [scope, { name: record }] for everybody and for each user. */
  #scopes() {
    return [[SCOPE_ALL, this.#data.installed.all], ...Object.entries(this.#data.installed.users)];
  }

  #installed(scope) {
    return scope === SCOPE_ALL ? this.#data.installed.all : (this.#data.installed.users[scope] ?? {});
  }

  #dir(scope, name, version) {
    const base = join(this.#ctx.dataDir, 'modules');
    return scope === SCOPE_ALL ? join(base, 'all', name, version) : join(base, 'users', scope, name, version);
  }

  #dataDir(scope, name) {
    const base = join(this.#ctx.dataDir, 'module-data');
    return scope === SCOPE_ALL ? join(base, 'all', name) : join(base, 'users', scope, name);
  }

  // ------------------------------------------------------------------ seed

  /**
   * The modules the engine carries in seed/ (core): installed for everybody when none of that name
   * is, or when the one installed is older. They make Logic Studio work without a network.
   */
  async #seed() {
    const seedDir = join(this.#ctx.dir, 'seed');
    let names = [];
    try { names = JSON.parse(await readFile(join(seedDir, 'seed.json'), 'utf8')).modules ?? []; } catch { return; }
    for (const name of names) {
      try {
        const src = join(seedDir, name);
        const manifest = checkManifest(JSON.parse(await readFile(join(src, 'lsmodule.json'), 'utf8')));
        const had = this.#data.installed.all[manifest.name];
        if (had && compareVersions(had.version, manifest.version) >= 0) continue;
        await this.#copy(src, SCOPE_ALL, manifest);
        await this.#store.change(d => { d.installed.all[manifest.name] = { version: manifest.version, source: 'seed', at: Date.now(), by: null }; });
        this.#ctx.log.info(`Logic Studio: modulo ${manifest.name} ${manifest.version} installato dal motore`);
      } catch (e) {
        this.#ctx.log.warn(`Logic Studio: modulo ${name} del motore non installato: ${e.message}`);
      }
    }
  }

  // ------------------------------------------------------------------ load / unload

  #key(scope, name) { return `${scope}:${name}`; }

  async #load(scope, name, version) {
    const key = this.#key(scope, name);
    const dir = this.#dir(scope, name, version);
    const entry = { scope, name, version, dir, manifest: null, impl: null, handles: [], routes: [], listeners: [], status: 'starting', error: null };
    try {
      entry.manifest = checkManifest(JSON.parse(await readFile(join(dir, 'lsmodule.json'), 'utf8')));
      if (!satisfies(this.#ctx.version, entry.manifest.engine)) throw new Error(`serve il motore ${entry.manifest.engine} (questo è ${this.#ctx.version})`);
      const old = this.#loaded.get(key);
      const ctx = this.#moduleContext(entry);
      if (entry.manifest.server) {
        const { default: impl } = await import(`${pathToFileURL(join(dir, entry.manifest.server)).href}?v=${encodeURIComponent(version)}`);
        if (!impl || typeof impl.init !== 'function') throw new Error(`${entry.manifest.server} non esporta { init }`);
        entry.impl = impl;
        await impl.init(ctx);
      } else {
        const abs = f => (f ? join(dir, f) : null);
        entry.handles.push(await this.#registry.register({
          name, version, label: entry.manifest.label, scope, replaces: entry.manifest.replaces,
          blocks: abs(entry.manifest.blocks), components: abs(entry.manifest.components), docs: abs(entry.manifest.docs),
        }));
      }
      entry.status = 'running';
      this.#loaded.set(key, entry);
      // The version before goes only now that this one works (its register was replaced by this one's)
      if (old && old !== entry) await this.#stopEntry(old);
      this.#onChange();
      return entry;
    } catch (e) {
      entry.status = 'failed';
      entry.error = e.message;
      for (const h of entry.handles) h.unregister();
      entry.handles = [];
      if (!this.#loaded.has(key)) this.#loaded.set(key, entry);
      this.#ctx.log.warn(`Logic Studio: modulo ${name} ${version}${scope === SCOPE_ALL ? '' : ` (utente ${scope})`} non avviato: ${e.message}`);
      throw err('failed', `Il modulo ${name} non è partito: ${e.message}`);
    }
  }

  async #stopEntry(entry) {
    try { await entry.impl?.stop?.(); } catch (e) { this.#ctx.log.warn(`Logic Studio: modulo ${entry.name}: stop: ${e.message}`); }
    for (const h of entry.handles) h.unregister();
    entry.handles = [];
    entry.routes = [];
    entry.status = 'stopped';
  }

  async #unload(key) {
    const entry = this.#loaded.get(key);
    if (!entry) return;
    this.#loaded.delete(key);
    await this.#stopEntry(entry);
    this.#onChange();
  }

  /** The ctx of a module's server.js (see the comment at the top). */
  #moduleContext(entry) {
    const engine = this.#ctx;
    const { scope, name, version, dir, manifest } = entry;
    const dataDir = this.#dataDir(scope, name);
    const config = scope === SCOPE_ALL ? { ...manifest.defaultConfig, ...(this.#data.settings[name] ?? {}) } : { ...manifest.defaultConfig };
    entry.config = config;
    const prefix = `Logic Studio, ${name}: `;
    const registry = this.#registry;
    const services = new Set(manifest.capabilities.map(c => SERVICES[c]).filter(Boolean));
    return {
      name, version, dir, dataDir, config,
      log: { info: m => engine.log.info(prefix + m), warn: m => engine.log.warn(prefix + m), error: m => engine.log.error(prefix + m) },
      fail: engine.fail,
      provide() { /* the kernel modules' services: a Logic Studio module provides none */ },
      service(service) {
        if (service === 'logicstudio') {
          return {
            api: 2,
            register: async info => {
              const handle = await registry.register({ ...info, name, version, scope, replaces: manifest.replaces });
              entry.handles.push(handle);
              return handle;
            },
          };
        }
        if (!services.has(service)) throw new Error(`${name}: il servizio "${service}" non è tra le sue capacità`);
        return engine.service(service);
      },
      route(method, path, handler) {
        if (!METHODS.has(method) || !ROUTE_PATH.test(path) || typeof handler !== 'function') throw new Error(`${name}: percorso non valido ${method} ${path}`);
        entry.routes.push({ method, parts: path.split('/').slice(1), handler });
      },
      socket() { throw new Error(`${name}: un modulo di Logic Studio non apre WebSocket`); },
      onConfig(fn) { if (typeof fn === 'function') entry.listeners.push(fn); },
      emit: (userId, event, data) => engine.emit(userId, event, data),
      jsonStore: (file, options) => engine.jsonStore(isAbsolute(file) ? file : join(dir, file), options),
      paths: engine.paths,
      ...(engine.settings && { settings: engine.settings }),
    };
  }

  /**
   * The module route for a request at /m/<name>/<rest…>: { handler, params } or null. A module «for
   * me» of the principal comes before the one for everybody; another user's never answers.
   */
  route(method, name, rest, principal) {
    const candidates = [principal?.id && this.#loaded.get(this.#key(principal.id, name)), this.#loaded.get(this.#key(SCOPE_ALL, name))].filter(e => e?.status === 'running');
    for (const entry of candidates) {
      for (const r of entry.routes) {
        if (r.method !== method || r.parts.length !== rest.length) continue;
        const params = {};
        if (r.parts.every((p, i) => (p.startsWith(':') ? ((params[p.slice(1)] = rest[i]), true) : p === rest[i]))) return { handler: r.handler, params };
      }
    }
    return null;
  }

  // ------------------------------------------------------------------ sources

  sources() { return this.#data.sources.map(s => ({ ...s })); }

  async addSource(raw, principal) {
    const s = cleanSource(raw, { allowLocal: !!process.env.LILOS_DEV_REPOSITORY });
    if (this.#data.sources.some(x => x.url.toLowerCase() === s.url.toLowerCase() && x.path === s.path)) throw err('conflict', 'Fonte già aggiunta');
    if (this.#data.sources.length >= 20) throw err('invalid', 'Al massimo 20 fonti');
    s.id = `s${Date.now().toString(36)}`;
    s.addedBy = principal.id;
    await readCatalog(s, { fresh: true });   // it must be readable before it is kept
    await this.#store.change(d => { d.sources.push(s); });
    return s;
  }

  async changeSource(id, { enabled, name }) {
    const s = this.#data.sources.find(x => x.id === id) ?? (() => { throw err('not_found', 'Fonte sconosciuta'); })();
    await this.#store.change(d => {
      const x = d.sources.find(y => y.id === s.id);
      if (typeof enabled === 'boolean') x.enabled = enabled;
      if (typeof name === 'string' && name.trim()) x.name = name.replace(/\s+/g, ' ').trim().slice(0, 60);
    });
    this.#catalogs.delete(id);
  }

  /** Removes a source; its modules stay installed (they are no longer updated from it). */
  async removeSource(id) {
    if (!this.#data.sources.some(x => x.id === id)) throw err('not_found', 'Fonte sconosciuta');
    await this.#store.change(d => { d.sources = d.sources.filter(x => x.id !== id); });
    this.#catalogs.delete(id);
  }

  /** The catalogs of the sources turned on: [{ source, modules, problems, error, checkedAt }]. */
  async catalogs({ fresh = false } = {}) {
    const out = [];
    for (const s of this.#data.sources.filter(x => x.enabled)) {
      const had = this.#catalogs.get(s.id);
      if (!fresh && had && Date.now() - had.checkedAt < 10 * 60_000) { out.push(had); continue; }
      let entry;
      try {
        const c = await readCatalog(s, { fresh });
        entry = { source: s, modules: c.modules, problems: c.problems, ref: c.ref, error: null, checkedAt: Date.now() };
      } catch (e) {
        entry = { source: s, modules: had?.modules ?? [], problems: [], ref: had?.ref ?? null, error: e.message, checkedAt: Date.now() };
      }
      this.#catalogs.set(s.id, entry);
      out.push(entry);
    }
    await this.#store.change(d => { d.checkedAt = Date.now(); });
    return out;
  }

  // ------------------------------------------------------------------ what a user sees

  /** The record of a module the principal sees: theirs first, then everybody's. */
  #seen(userId, name) {
    const mine = this.#data.installed.users[userId]?.[name];
    const all = this.#data.installed.all[name];
    if (mine && (!all || compareVersions(mine.version, all.version) >= 0)) return { scope: userId, ...mine };
    return all ? { scope: SCOPE_ALL, ...all } : null;
  }

  /**
   * The Marketplace for a user: { sources, modules, checkedAt, admin }. Each module of the
   * catalogs, with what is installed of it (installed: { all, me } versions) and whether an
   * update waits; the modules installed that no source offers any more are listed too.
   */
  async market(principal, { fresh = false } = {}) {
    const admin = principal.role === 'admin';
    const cats = await this.catalogs({ fresh });
    const byName = new Map();
    for (const c of cats) {
      for (const m of c.modules) {
        const had = byName.get(m.name);
        if (!had || compareVersions(m.version, had.version) > 0) byName.set(m.name, { ...omitDir(m), source: c.source.id, sourceName: c.source.name });
      }
    }
    const mine = this.#data.installed.users[principal.id] ?? {};
    const names = new Set([...byName.keys(), ...Object.keys(this.#data.installed.all), ...Object.keys(mine)]);
    const modules = [];
    for (const name of names) {
      const offered = byName.get(name) ?? null;
      const all = this.#data.installed.all[name] ?? null;
      const me = mine[name] ?? null;
      const loadedAll = this.#loaded.get(this.#key(SCOPE_ALL, name));
      const loadedMe = this.#loaded.get(this.#key(principal.id, name));
      const local = offered ?? (loadedMe?.manifest ?? loadedAll?.manifest ? describe(loadedMe?.manifest ?? loadedAll.manifest) : { name, version: (me ?? all).version, label: { en: name } });
      modules.push({
        ...local,
        latest: offered?.version ?? null,
        installed: { all: all?.version ?? null, me: me?.version ?? null },
        status: { all: loadedAll ? { state: loadedAll.status, error: loadedAll.error } : null, me: loadedMe ? { state: loadedMe.status, error: loadedMe.error } : null },
        updates: {
          all: !!(all && offered && compareVersions(offered.version, all.version) > 0),
          me: !!(me && offered && compareVersions(offered.version, me.version) > 0),
        },
        source: offered?.source ?? (me ?? all)?.source ?? null,
        sourceName: offered?.sourceName ?? null,
        offered: !!offered,
      });
    }
    modules.sort((a, b) => String(a.label?.en ?? a.name).localeCompare(String(b.label?.en ?? b.name)));
    return {
      admin,
      sources: this.#data.sources.map(s => ({ id: s.id, name: s.name, url: s.url, path: s.path, enabled: s.enabled })),
      errors: cats.filter(c => c.error).map(c => ({ source: c.source.id, name: c.source.name, error: c.error })),
      problems: cats.flatMap(c => c.problems.map(p => ({ source: c.source.id, ...p }))),
      checkedAt: this.#data.checkedAt ?? null,
      modules,
    };
  }

  /** The updates a user can make: the modules for them and, for an administrator, those for everybody. */
  async updates(principal, options) {
    const m = await this.market(principal, options);
    return m.modules.filter(x => x.updates.me || (m.admin && x.updates.all)).map(x => ({ name: x.name, label: x.label, latest: x.latest, installed: x.installed, updates: x.updates }));
  }

  // ------------------------------------------------------------------ install / update / remove

  #scopeFor(principal, scope) {
    if (scope === 'all') {
      if (principal.role !== 'admin') throw err('forbidden', 'Solo un amministratore installa per tutti');
      return SCOPE_ALL;
    }
    if (scope === 'me') return principal.id;
    throw err('invalid', 'Per chi: "me" o "all"');
  }

  /** Finds a module in the catalogs of the sources turned on (a given source, or the newest version). */
  async #find(name, sourceId = null) {
    let best = null;
    for (const c of await this.catalogs()) {
      if (sourceId && c.source.id !== sourceId) continue;
      const m = c.modules.find(x => x.name === name);
      if (m && (!best || compareVersions(m.version, best.m.version) > 0)) best = { m, source: c.source };
    }
    return best;
  }

  /**
   * What installing `name` for `scope` means: the module and the dependencies not yet seen there,
   * in the order to install them (dependencies first): [{ name, version, source, reason }].
   */
  async plan(principal, { name, scope, source = null }) {
    const target = this.#scopeFor(principal, scope);
    const order = [];
    const visit = async (n, range, depth, why) => {
      if (depth > MAX_DEPTH) throw err('invalid', 'Dipendenze troppo profonde');
      if (order.some(o => o.name === n)) return;
      const seen = target === SCOPE_ALL ? (this.#data.installed.all[n] ? { version: this.#data.installed.all[n].version } : null) : this.#seen(target, n);
      if (depth > 0 && seen && satisfies(seen.version, range)) return;
      const found = await this.#find(n, depth === 0 ? source : null);
      if (!found) throw err('not_found', depth === 0 ? `Modulo ${n} non trovato nelle fonti accese` : `Manca la dipendenza ${n} in tutte le fonti accese`);
      if (!satisfies(found.m.version, range)) throw err('invalid', `Serve ${n} ${range}: le fonti hanno ${found.m.version}`);
      if (!satisfies(this.#ctx.version, found.m.manifest.engine)) throw err('invalid', `${n} ${found.m.version} vuole il motore ${found.m.manifest.engine}: aggiorna Logic Studio`);
      for (const d of found.m.manifest.dependencies) await visit(d.module, d.version, depth + 1, d.reason);
      order.push({ name: n, version: found.m.version, source: found.source.id, sourceName: found.source.name, reason: why ?? null, manifest: found.m.manifest, dir: found.m.dir });
    };
    await visit(name, null, 0, null);
    return { scope: target === SCOPE_ALL ? 'all' : 'me', steps: order.map(({ manifest, dir, ...s }) => s), full: order };
  }

  /**
   * Installs (or updates) `name` and what it needs, for the principal or for everybody. `config`:
   * the settings to start with, when there are none yet (an admin moving a kernel module's settings).
   */
  install(principal, { name, scope, source = null, config = null }) {
    return this.#serial(async () => {
      const { full, scope: s } = await this.plan(principal, { name, scope, source });
      const target = s === 'all' ? SCOPE_ALL : principal.id;
      const done = [];
      for (const step of full) {
        const had = this.#installed(target)[step.name];
        if (had && compareVersions(had.version, step.version) >= 0 && step.name !== name) continue;
        await this.#copy(step.dir, target, step.manifest);
        if (target === SCOPE_ALL) await this.#adoptLegacy(step.manifest, config && step.name === name ? config : null);
        await this.#store.change(d => {
          const list = target === SCOPE_ALL ? d.installed.all : (d.installed.users[target] ??= {});
          list[step.name] = { version: step.version, source: step.source, at: Date.now(), by: principal.id };
        });
        try {
          await this.#load(target, step.name, step.version);
        } catch (e) {
          // The version before (if any) comes back as it was
          if (had && had.version !== step.version) {
            await this.#store.change(d => {
              const l = target === SCOPE_ALL ? d.installed.all : d.installed.users[target];
              if (l) l[step.name] = had;
            });
            await this.#load(target, step.name, had.version).catch(() => {});
            this.#dropLater(target, step.name, step.version);
          } else if (!had) {
            // A first install that does not start leaves nothing behind
            await this.#store.change(d => {
              const l = target === SCOPE_ALL ? d.installed.all : d.installed.users[target];
              if (l) delete l[step.name];
              if (target !== SCOPE_ALL && l && !Object.keys(l).length) delete d.installed.users[target];
            });
            await this.#unload(this.#key(target, step.name)).catch(() => {});
            await rm(this.#dir(target, step.name, step.version), { recursive: true, force: true }).catch(() => {});
          }
          done.push({ name: step.name, version: step.version, error: e.message });
          continue;
        }
        if (had && had.version !== step.version) this.#dropLater(target, step.name, had.version);
        done.push({ name: step.name, version: step.version, from: had?.version ?? null });
        this.#ctx.log.info(`Logic Studio: ${principal.username ?? principal.id} ha installato ${step.name} ${step.version}${target === SCOPE_ALL ? ' per tutti' : ''}`);
      }
      return { scope: s, done };
    });
  }

  /** Updates a module installed for the principal or for everybody to the newest version of the sources. */
  update(principal, { name, scope }) {
    const target = this.#scopeFor(principal, scope);
    if (!this.#installed(target)[name]) throw err('not_found', 'Modulo non installato');
    return this.install(principal, { name, scope });
  }

  /** Removes a module of the principal, or (an admin) of everybody: not while another needs it. */
  remove(principal, { name, scope }) {
    return this.#serial(async () => {
      const target = this.#scopeFor(principal, scope);
      const had = this.#installed(target)[name];
      if (!had) throw err('not_found', 'Modulo non installato');
      const needing = [];
      for (const [sc, list] of this.#scopes()) {
        if (target !== SCOPE_ALL && sc !== target) continue;
        for (const n of Object.keys(list)) {
          const m = this.#loaded.get(this.#key(sc, n))?.manifest;
          if (n !== name && m?.dependencies.some(d => d.module === name)) {
            // a user's module that also finds it among their own does not count for everybody's
            if (target === SCOPE_ALL && sc !== SCOPE_ALL && this.#installed(sc)[name]) continue;
            needing.push(sc === SCOPE_ALL ? n : `${n} (utente ${sc})`);
          }
        }
      }
      if (needing.length) throw err('conflict', `Serve ancora a: ${needing.join(', ')}`);
      await this.#unload(this.#key(target, name));
      await this.#store.change(d => {
        if (target === SCOPE_ALL) delete d.installed.all[name];
        else { delete d.installed.users[target]?.[name]; if (d.installed.users[target] && !Object.keys(d.installed.users[target]).length) delete d.installed.users[target]; }
      });
      // Later (a program may still be reading it), unless it came back in the meantime
      this.#later(async () => {
        if (this.#installed(target)[name]) return;
        await rm(join(this.#dir(target, name, had.version), '..'), { recursive: true, force: true });
      });
      this.#ctx.log.info(`Logic Studio: ${principal.username ?? principal.id} ha rimosso ${name}${target === SCOPE_ALL ? ' per tutti' : ''}`);
      return { name, scope: target === SCOPE_ALL ? 'all' : 'me' };
    });
  }

  /** Copies a module's folder into its place and installs its npm dependencies. */
  async #copy(src, scope, manifest) {
    const dest = this.#dir(scope, manifest.name, manifest.version);
    const rel = relative(join(this.#ctx.dataDir, 'modules'), dest);
    if (rel.startsWith('..') || isAbsolute(rel)) throw err('invalid', 'Percorso del modulo non valido');
    await rm(dest, { recursive: true, force: true });
    await mkdir(dest, { recursive: true });
    await cp(src, dest, { recursive: true, filter: p => !/[\\/](\.git|node_modules)([\\/]|$)/.test(relative(src, p) ? `/${relative(src, p)}` : '') });
    await this.#npm(dest);
  }

  /** npm install of a module with dependencies (as the kernel does for its modules: no scripts, no dev). */
  async #npm(dir) {
    let pkg;
    try { pkg = JSON.parse(await readFile(join(dir, 'package.json'), 'utf8')); } catch { return; }
    if (!pkg?.dependencies || !Object.keys(pkg.dependencies).length) return;
    const command = await stat(join(dir, 'package-lock.json')).then(() => 'ci', () => 'install');
    try {
      await run(npm, [command, '--omit=dev', '--no-audit', '--no-fund', '--ignore-scripts'], { cwd: dir, timeout: 300_000, shell: process.platform === 'win32', windowsHide: true });
    } catch (e) {
      throw err('unavailable', `Dipendenze del modulo non installate: ${String(e.stderr || e.message).split('\n')[0].slice(0, 260)}`);
    }
  }

  /**
   * A module that replaces a kernel module of before (logicstudio-db…): its data folder is copied
   * once (the kernel's <data>/modules-data/<old>), and the settings an admin brought along are kept.
   */
  async #adoptLegacy(manifest, config) {
    const dest = this.#dataDir(SCOPE_ALL, manifest.name);
    for (const old of manifest.replaces) {
      const from = join(this.#ctx.dataDir, '..', old);
      const there = await stat(dest).then(() => true, () => false);
      if (!there && await stat(from).then(s => s.isDirectory(), () => false)) {
        await mkdir(join(dest, '..'), { recursive: true });
        await cp(from, dest, { recursive: true });
        this.#ctx.log.info(`Logic Studio: dati di ${old} copiati per ${manifest.name}`);
      }
    }
    if (config && typeof config === 'object' && !this.#data.settings[manifest.name]) {
      const keys = new Set(manifest.settings.map(s => s.key));
      const kept = Object.fromEntries(Object.entries(config).filter(([k]) => keys.has(k)));
      if (Object.keys(kept).length) await this.#store.change(d => { d.settings[manifest.name] = JSON.parse(JSON.stringify(kept)); });
    }
  }

  #later(fn) { const t = setTimeout(() => fn().catch(() => {}), 60_000); t.unref?.(); }

  /** Deletes a version's folder later, unless that version is the installed one again by then. */
  #dropLater(scope, name, version) {
    this.#later(async () => {
      if (this.#installed(scope)[name]?.version === version) return;
      await rm(this.#dir(scope, name, version), { recursive: true, force: true });
    });
  }

  // ------------------------------------------------------------------ settings (administrators)

  /** The settings of the modules for everybody that have some: [{ name, label, settings, values }]. */
  settings() {
    const out = [];
    for (const entry of this.#loaded.values()) {
      if (entry.scope !== SCOPE_ALL || !entry.manifest?.settings.length) continue;
      out.push({ name: entry.name, label: entry.manifest.label, version: entry.version, settings: entry.manifest.settings, values: { ...entry.manifest.defaultConfig, ...(this.#data.settings[entry.name] ?? {}) } });
    }
    return out.sort((a, b) => a.name.localeCompare(b.name));
  }

  /** Changes the settings of a module for everybody: only its keys, checked as the settings say. */
  async setSettings(name, values) {
    const entry = this.#loaded.get(this.#key(SCOPE_ALL, name));
    if (!entry?.manifest) throw err('not_found', 'Modulo non installato per tutti');
    const next = { ...(this.#data.settings[name] ?? {}) };
    for (const s of entry.manifest.settings) {
      if (!(s.key in (values ?? {}))) continue;
      next[s.key] = checkSetting(s, values[s.key]);
    }
    await this.#store.change(d => { d.settings[name] = next; });
    Object.assign(entry.config ?? {}, entry.manifest.defaultConfig, next);
    for (const fn of entry.listeners) { try { fn(entry.config); } catch { /* the module's problem */ } }
    return this.settings().find(x => x.name === name);
  }

  // ------------------------------------------------------------------ state

  /** Every module installed with its state, for the administrators: [{ scope, user, name, version, state, error }]. */
  status() {
    return [...this.#loaded.values()].map(e => ({
      scope: e.scope === SCOPE_ALL ? 'all' : 'user', user: e.scope === SCOPE_ALL ? null : e.scope,
      name: e.name, version: e.version, state: e.status, error: e.error, label: e.manifest?.label ?? { en: e.name },
      credits: e.manifest?.credits ?? [],
    }));
  }

  /** The notices of updates already sent to a user (so each new version is told once). */
  noticed(userId) { return { ...(this.#data.notices[userId] ?? {}) }; }

  async notice(userId, versions) {
    await this.#store.change(d => { d.notices[userId] = { ...(d.notices[userId] ?? {}), ...versions }; });
  }
}

function omitDir({ dir, manifest, ...rest }) { return rest; }

/** A setting's value checked as module.json settings are (number with min/max, checkbox, text, select). */
function checkSetting(s, v) {
  if (s.type === 'checkbox') return v === true;
  if (s.type === 'number') {
    const n = Number(v);
    if (!Number.isFinite(n)) throw err('invalid', `${s.key}: serve un numero`);
    if ((s.min !== undefined && n < s.min) || (s.max !== undefined && n > s.max)) throw err('invalid', `${s.key}: tra ${s.min ?? '…'} e ${s.max ?? '…'}`);
    return n;
  }
  if (s.type === 'select') {
    const values = (s.options ?? []).map(o => (typeof o === 'object' ? o.value : o));
    if (!values.includes(v)) throw err('invalid', `${s.key}: scelta non valida`);
    return v;
  }
  return String(v ?? '').slice(0, 2000);
}

/** market.json, checked when read. */
function cleanMarket(raw) {
  const d = raw && typeof raw === 'object' ? raw : {};
  const records = list => Object.fromEntries(Object.entries(list && typeof list === 'object' ? list : {})
    .filter(([n, r]) => /^[a-z][a-z0-9-]{0,40}$/.test(n) && /^\d+\.\d+\.\d+/.test(r?.version ?? ''))
    .map(([n, r]) => [n, { version: r.version, source: typeof r.source === 'string' ? r.source : null, at: Number(r.at) || 0, by: typeof r.by === 'string' ? r.by : null }]));
  const users = d.installed?.users && typeof d.installed.users === 'object' ? d.installed.users : {};
  const sources = Array.isArray(d.sources) ? d.sources.filter(s => s && typeof s.url === 'string' && typeof s.id === 'string').map(s => ({
    id: s.id, name: String(s.name ?? s.url).slice(0, 60), url: s.url, path: typeof s.path === 'string' ? s.path : 'logicstudio-modules', enabled: s.enabled !== false, addedBy: s.addedBy ?? null,
  })) : null;
  return {
    // A new engine starts with GexyLab, as if an administrator had added it: it can be turned off or removed
    sources: sources ?? [{ ...DEFAULT_SOURCE, addedBy: null }],
    installed: {
      all: records(d.installed?.all),
      users: Object.fromEntries(Object.entries(users).filter(([u]) => /^[\w-]{1,64}$/.test(u)).map(([u, l]) => [u, records(l)])),
    },
    settings: d.settings && typeof d.settings === 'object' ? d.settings : {},
    notices: d.notices && typeof d.notices === 'object' ? d.notices : {},
    checkedAt: Number(d.checkedAt) || null,
  };
}
