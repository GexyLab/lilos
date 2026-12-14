import { Emitter, kernel } from '@lilos/sdk';

/**
 * Logic Studio: the client of the engine (kernel module logicstudio-engine). Needs the kernel and
 * the module installed (available / installed()). Part of the app (it was the SDK's logic up to
 * SDK 0.51.0).
 *
 *   logic.catalog() → { version, packages: [{ name, version, label, blocks, components, hasComponents }] }
 *   logic.status() → { limits, quota, active, tests, net, log, admin }
 *   logic.programs({ all }) → [program]          mine (an admin: everyone's with all)
 *   logic.start({ kind: 'test'|'active'|'app'|'cli', name, documents, source, lang, watch, args }) → program
 *                                                 args: the program's arguments, a list of texts (b.args;
 *                                                 the command line's for lilos logic run)
 *   logic.stop(id) / forget(id) / program(id) / restart(id)   restart: an active program again, with the modules as they are now (engine ≥ 2.0.0)
 *   logic.ui(id) → { 'window:component.port': value }   the last values its windows got
 *   logic.windows(id) → { name, main, windows, texts, entrypoints, consoles, options }   to open them
 *   logic.consoles(id) → [{ id, name, color, main, lines, ask, waiting }]
 *   logic.live(id) → LiveProgram                  the program live (WebSocket)
 *   logic.components(pack) → [component]          a package's Componenti UI, with render() (browser code)
 *   logic.logs({ program }) → [entry]
 *   logic.admin.users() / admin.setQuota(user, quota | null)
 *   logic.admin.modules() → { modules: [{ scope, user, name, version, state, error, label, credits }], legacy: [{ name, version, replacedBy }] }
 *   logic.admin.moduleSettings() → [{ name, label, version, settings, values }] / admin.setModuleSettings(name, values)
 *   logic.market.list({ fresh }) → { admin, sources, errors, problems, checkedAt, modules: [module] }   (engine ≥ 2.0.0)
 *   logic.market.updates({ fresh }) → [{ name, label, latest, installed, updates }]   (tells each new version once by a notification)
 *   logic.market.plan(name, scope, source?) → { scope, steps: [{ name, version, source, sourceName, reason }] }
 *   logic.market.install(name, scope, { source, config }) / update(name, scope) / remove(name, scope)
 *                                                 scope 'me' | 'all' (administrators): → { scope, done: [{ name, version, from?, error? }] }
 *   logic.market.request(name)                    asks the administrators to install it for everybody
 *   logic.market.addSource({ name, url, path }) / changeSource(id, { enabled, name }) / removeSource(id)   (administrators)
 *
 *   module   { name, version, label, description, icon, category, publisher, dependencies, replaces, types,
 *            capabilities, credits, blockCount, componentCount, latest, installed: { all, me },
 *            status: { all, me }, updates: { all, me }, source, sourceName, offered }
 *
 *   program  { id, owner, user, kind, name, source, status, error, started, stopped, args, result, consoles, windows, options }
 *            result { value, at }: a block closed it with that value (Exit), else null
 *            status 'starting' | 'running' | 'stopped' | 'failed' | 'waiting'
 *
 * Events: 'modules' after a module was installed, updated or removed here (the catalog changed).
 * A program with no one watching that asks for something, or an active program that stops on an
 * error, is told by the engine itself with a notification (lib/host.js opens what it points to).
 */
const MODULE = 'logicstudio-engine';

/** A running program, live: what it does, and the way to talk to it. */
export class LiveProgram extends Emitter {
  #port;
  #closed = false;

  /**
   * Events: 'hello' { program, consoles, ui }; 'status' { status, error, reason }; 'values' { values }
   * ('schema/block.port' → value); 'states' { states } ('schema/block' → 'run'|'idle'|'error');
   * 'ui' { window, component, port, value }; 'console' { event: 'line'|'clear'|'ask'|'done', console, … };
   * 'answered' { ask, result }; 'finished' { value } (a block closed the program: Exit; a 'status'
   * stopped follows); 'error' { message }; 'gone' (the connection closed).
   */
  constructor(port) {
    super();
    this.#port = port;
    port.onmessage = e => {
      let msg;
      try { msg = JSON.parse(e.data); } catch { return; }
      if (msg.t === 'gone') { this.#closed = true; this.emit('gone', msg); return; }
      if (msg.t.startsWith('console.')) { const { t, ...rest } = msg; this.emit('console', { event: t.slice(8), ...rest }); return; }
      const { t, ...rest } = msg;
      this.emit(t, rest);
    };
  }

  get closed() { return this.#closed; }

  #send(msg) { if (!this.#closed) this.#port.postMessage(JSON.stringify(msg)); }

  /**
   * Whether this connection wants the values on the ports ('values' events; on by default). Off: the
   * engine stops collecting and sending them when no one watching the program wants them (states,
   * consoles and windows go on); on again: the current values come at once. Engine ≥ 1.13.0.
   */
  values(on) { this.#send({ t: 'values', on: !!on }); }

  /** A value on an input of a block (the IDE's test panel). */
  input(schema, block, port, value) { this.#send({ t: 'input', schema, block, port, value }); }
  /** The user acted on a Componente UI. */
  component(window, component, port, value) { this.#send({ t: 'component', window, component, port, value }); }
  answer(console, ask, value) { this.#send({ t: 'answer', console, ask, value }); }
  cancel(console, ask) { this.#send({ t: 'cancel', console, ask }); }

  close() {
    if (this.#closed) return;
    this.#closed = true;
    this.#port.detach?.();
    this.#port.close?.();
  }
}

class Logic extends Emitter {
  #catalog = null;
  #components = new Map();   // 'pack@version' → Promise<[component]>
  #api = null;

  get available() { return kernel.connected; }

  get #m() { return (this.#api ??= kernel.module(MODULE)); }

  /** A request with a query (kernel.module() takes paths only): /modules/<engine><path>?<query>. */
  #withQuery(method, path, query) {
    const q = new URLSearchParams(Object.entries(query).filter(([, v]) => v !== undefined && v !== null && v !== '')).toString();
    return q ? kernel.request(method, `/modules/${MODULE}${path}?${q}`) : this.#m.request(method, path);
  }

  /** Whether the engine answers (installed and started). */
  async installed() {
    try { await this.status(); return true; } catch { return false; }
  }

  async catalog({ fresh = false } = {}) {
    if (!this.#catalog || fresh) this.#catalog = await this.#m.request('GET', '/catalog');
    return this.#catalog;
  }

  status() { return this.#m.request('GET', '/status'); }
  /** A secret setting of a block (type 'secret', a password), sealed by the engine for me on this lilOS: the text to keep in the schema (since 0.30.0). */
  async seal(value) { return (await this.#m.request('POST', '/seal', { value: String(value ?? '') })).sealed; }
  programs({ all = false } = {}) { return this.#withQuery('GET', '/programs', { all: all ? '1' : null }); }
  start(options) { return this.#m.request('POST', '/programs', options); }
  program(id) { return this.#m.request('GET', `/programs/${encodeURIComponent(id)}`); }
  stop(id) { return this.#m.request('DELETE', `/programs/${encodeURIComponent(id)}`); }
  restart(id) { return this.#m.request('POST', `/programs/${encodeURIComponent(id)}/restart`, {}); }
  forget(id) { return this.#withQuery('DELETE', `/programs/${encodeURIComponent(id)}`, { forget: '1' }); }
  ui(id) { return this.#m.request('GET', `/programs/${encodeURIComponent(id)}/ui`); }
  /** What opening its windows needs: { id, name, main, windows: { name: .lsui }, texts, entrypoints, consoles, options }. */
  windows(id) { return this.#m.request('GET', `/programs/${encodeURIComponent(id)}/windows`); }
  consoles(id) { return this.#m.request('GET', `/programs/${encodeURIComponent(id)}/consoles`); }
  logs({ program } = {}) { return this.#withQuery('GET', '/logs', { program }); }

  /**
   * The documentation of the packages (and of the engine), in `lang` or else in English:
   * [{ pack, label, pages: [{ page, title }] }]. Empty with an engine older than 1.1.0.
   */
  async docIndex(lang = 'en') {
    try {
      if (!/^[\w-]{1,16}$/.test(String(lang))) return [];
      return await this.#m.request('GET', `/docs/${lang}`);
    } catch (err) {
      if (err?.status === 404) return [];
      throw err;
    }
  }

  /**
   * A page of a package's documentation: page 'index', a block or component type ('core.add') or
   * another page name. → { pack, page, lang, markdown } (Markdown, for markdown()), or null.
   */
  async doc(pack, page = 'index', lang = 'en') {
    // Module paths have letters, digits, - and : only (never %): checked here, and a type's dot
    // goes as ':' (core.add → core:add)
    const [p, g, l] = [pack, page, lang].map(String);
    if (!/^[a-z][a-z0-9-]{0,40}$/.test(p) || !/^[a-z][\w-]{0,40}(\.[a-zA-Z]\w{0,40})?$/.test(g) || !/^[\w-]{1,16}$/.test(l)) return null;
    try {
      return await this.#m.request('GET', `/docs/${p}/${g.replace('.', ':')}/${l}`);
    } catch (err) {
      if (err?.status === 404) return null;
      throw err;
    }
  }

  live(id) { return new LiveProgram(this.#m.channel(`/live/${id}`)); }

  admin = Object.freeze({
    users: () => this.#m.request('GET', '/admin/users'),
    setQuota: (user, quota) => this.#m.request('PUT', `/admin/quotas/${encodeURIComponent(user)}`, quota),
    modules: () => this.#m.request('GET', '/admin/modules'),
    moduleSettings: () => this.#m.request('GET', '/admin/module-settings'),
    setModuleSettings: (name, values) => this.#m.request('PUT', `/admin/module-settings/${encodeURIComponent(name)}`, values),
  });

  /** After a change of the modules: the catalog and the components are read again. */
  #changed(result) {
    this.#catalog = null;
    this.#components.clear();
    this.emit('modules', result);
    return result;
  }

  market = Object.freeze({
    list: ({ fresh = false } = {}) => this.#withQuery('GET', '/market', { fresh: fresh ? '1' : null }),
    updates: ({ fresh = false, lang = null } = {}) => this.#withQuery('GET', '/market/updates', { fresh: fresh ? '1' : null, lang }),
    plan: (name, scope, source = null) => this.#withQuery('GET', '/market/plan', { name, scope, source }),
    install: (name, scope, { source = null, config = null } = {}) => this.#m.request('POST', '/market/install', { name, scope, source, config }).then(r => this.#changed(r)),
    update: (name, scope) => this.#m.request('POST', '/market/update', { name, scope }).then(r => this.#changed(r)),
    remove: (name, scope) => this.#m.request('POST', '/market/remove', { name, scope }).then(r => this.#changed(r)),
    request: (name, lang = null) => this.#m.request('POST', '/market/request', { name, lang }),
    addSource: ({ name, url, path }) => this.#m.request('POST', '/market/sources', { name, url, path }),
    changeSource: (id, changes) => this.#m.request('PUT', `/market/sources/${encodeURIComponent(id)}`, changes),
    removeSource: id => this.#m.request('DELETE', `/market/sources/${encodeURIComponent(id)}`),
  });

  /** A route of a module's server.js: /m/<module>/<path> (path with no query). */
  module(name, method, path, body) { return this.#m.request(method, `/m/${encodeURIComponent(name)}${path}`, body); }

  /**
   * The Componenti UI of a package, with their browser code: render(el, c) and the rest. The
   * engine serves the package's components.js; it imports nothing (what it needs comes in `c`).
   */
  async components(pack) {
    const cat = await this.catalog();
    const p = cat.packages.find(x => x.name === pack);
    if (!p?.hasComponents) return [];
    const key = `${p.name}@${p.version}`;
    if (!this.#components.has(key)) {
      const url = `/api/modules/${MODULE}/components/${encodeURIComponent(p.name)}?v=${encodeURIComponent(p.version)}`;
      this.#components.set(key, import(/* @vite-ignore */ url).then(m => {
        // A package's own styles (CSS text), once in the page
        if (typeof m.styles === 'string' && !document.querySelector(`style[data-logic-pack="${p.name}"]`)) {
          document.head.append(Object.assign(document.createElement('style'), { textContent: m.styles, dataset: { logicPack: p.name } }));
        }
        return Array.isArray(m.components) ? m.components : [];
      }).catch(err => {
        this.#components.delete(key);
        throw err;
      }));
    }
    return this.#components.get(key);
  }

  /** Every component of every package, by type. */
  async allComponents() {
    const cat = await this.catalog();
    const out = new Map();
    for (const p of cat.packages.filter(x => x.hasComponents)) {
      for (const c of await this.components(p.name).catch(() => [])) out.set(c.type, c);
    }
    return out;
  }

}

export const logic = new Logic();
