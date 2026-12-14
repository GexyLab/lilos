import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { Registry } from './lib/registry.js';
import { Supervisor, publicProgram } from './lib/supervisor.js';
import { Logs } from './lib/logs.js';
import { cleanOverrides, globalLimits, QUOTA } from './lib/limits.js';
import { Secrets } from './lib/secrets.js';
import { ModuleHost } from './lib/modules.js';
import { clearCheckouts } from './lib/sources.js';

/**
 * Logic Studio Engine: runs the schemas and projects of Logic Studio (logic blocks, dataflow) for
 * every user, in a worker per user, with quotas per user and limits for all (module settings).
 * The blocks and the Componenti UI come from the Logic Studio modules, which the engine itself
 * installs from its sources, for everybody or for one user, and loads (lib/modules.js, since
 * 2.0.0): the Marketplace of the IDE. The kernel modules of before 2.0.0 (logicstudio-core…) still
 * register through the service 'logicstudio' until a module replaces them (lib/registry.js).
 * Each user sees the modules for everybody plus their own (Registry.view).
 * At its start it adds the command `logic` to the command lilos (cli.js, through the service of
 * terminal-cli ≥ 1.2.0, when that module is there).
 *
 * API (/api/modules/logicstudio-engine…, signed-in users; apps with the permission
 * kernel:logicstudio-engine):
 *   GET    /catalog                      blocks and components of the installed packages
 *   GET    /components/:pack             the browser code of a package's components (JavaScript)
 *   GET    /docs/:lang                   the documentation's pages of every package (and of the engine), with titles
 *   GET    /docs/:pack/:page/:lang       a page: { pack, page, lang, markdown } (page: index, a type as core:add, or a name)
 *   GET    /status                       limits, my quota and what I use
 *   POST   /seal                         { value } → { sealed }: a secret setting of a block (type 'secret', such as
 *                                        a password), sealed for me on this lilOS (lib/secrets.js)
 *   GET    /programs[?all=1]             my programs (an admin: everyone's with all=1)
 *   POST   /programs                     { kind: 'test'|'active'|'app', name, documents, source, lang } → program
 *   GET    /programs/:id
 *   DELETE /programs/:id[?forget=1]      stops it (forget: removes it from the list too)
 *   POST   /programs/:id/restart         (owner) an active program stopped and started again: the modules as they are now
 *   POST   /programs/:id/input           { schema, block, port, value }
 *   POST   /programs/:id/component       { window, component, port, value }
 *   GET    /programs/:id/ui              the last values sent to its windows
 *   GET    /programs/:id/consoles        its consoles, lines and questions
 *   POST   /programs/:id/answer          { console, ask, value }       POST /programs/:id/cancel { console, ask }
 *   GET    /logs[?program=]              my log
 *   GET    /admin/users                  (admins) programs and quotas of each user
 *   PUT    /admin/quotas/:user           (admins) { maxActive, … } | null
 *   WS     /live/:id                     a program live: status, values, states, ui, consoles; in: values { on }
 *                                        (this connection wants the values or not: on by default), input,
 *                                        component, answer, cancel
 *
 * The Marketplace (lib/modules.js):
 *   GET    /market[?fresh=1]             { admin, sources, errors, problems, checkedAt, modules } (fresh: reads the sources again)
 *   GET    /market/updates[?fresh=1]     the updates I can make; a notification tells each new version once
 *   GET    /market/plan?name=&scope=     what installing it means: { scope, steps: [{ name, version, source, reason }] }
 *   POST   /market/install               { name, scope: 'me'|'all', source?, config? } (all: admins; config: settings to start with)
 *   POST   /market/update                { name, scope }
 *   POST   /market/remove                { name, scope }
 *   POST   /market/request               { name } a user asks the administrators to install it for everybody
 *   POST   /market/sources               (admins) { url, path?, name? }   PUT /market/sources/:id { enabled?, name? }   DELETE /market/sources/:id
 *   GET    /admin/modules                (admins) every module installed with its state, and the kernel modules of before
 *   GET    /admin/module-settings        (admins) the settings of the modules for everybody
 *   PUT    /admin/module-settings/:name  (admins) { key: value, … }
 *   *      /m/:module/…                  the HTTP routes of a module's server.js (ctx.route)
 */

const MAX_DOCUMENTS = 8 << 20;
const MAX_VALUE = 256 * 1024;
const ID = /^[\w-]{1,64}$/;

let supervisor, registry, restoreTimer, host;

export default {
  async init(ctx) {
    await mkdir(ctx.dataDir, { recursive: true });
    // The database blocks keep away from the kernel's databases (lib/shared/dbcore.js): the kernel
    // names its config.json (LILOS_KERNEL_CONFIG); with an older kernel it is two folders above this one's data
    process.env.LILOS_KERNEL_CONFIG ??= join(ctx.dataDir, '..', '..', 'config.json');
    registry = new Registry(ctx.log);
    const store = ctx.jsonStore(join(ctx.dataDir, 'active.json'), { clean: d => ({ programs: Array.isArray(d?.programs) ? d.programs : [] }) });
    const quotas = ctx.jsonStore(join(ctx.dataDir, 'quotas.json'), { clean: d => ({ users: d?.users && typeof d.users === 'object' ? d.users : {} }) });
    await Promise.all([store.read(), quotas.read()]);
    const logs = new Logs(ctx.dataDir);
    const secrets = new Secrets(ctx.dataDir);
    // What the owner of a program is told (the notifications service, when there is one): in the program's language
    let notifyProgram = () => {};
    supervisor = new Supervisor({ ctx, registry, store, quotas, logs, secrets, workerFile: join(ctx.dir, 'worker.js'), notify: (p, kind, data) => notifyProgram(p, kind, data) });

    // A package that arrives may be what a saved program was waiting for
    const restoreSoon = (ms = 500) => {
      clearTimeout(restoreTimer);
      restoreTimer = setTimeout(() => supervisor.restore().catch(err => ctx.log.warn(`Logic Studio: programmi attivi non ripartiti: ${err.message}`)), ms);
    };

    // The kernel modules of before 2.0.0 (logicstudio-core…) register here, for everybody
    ctx.provide('logicstudio', {
      api: 2,
      async register(info) {
        const handle = await registry.register({ ...info, scope: 'all', legacy: true, replaces: [] });
        restoreSoon();
        return handle;
      },
      catalog: () => registry.view(null).catalog(),
    });

    host = new ModuleHost(ctx, registry, () => restoreSoon());
    await host.start();

    // lilos logic: the command of the command lilos (terminal-cli ≥ 1.2.0 imports cli.js in its own process)
    try {
      ctx.service('terminal-cli')?.command?.({ module: 'logicstudio-engine', name: 'logic', file: join(ctx.dir, 'cli.js') });
    } catch (err) {
      ctx.log.warn(`Logic Studio: comando lilos logic non registrato: ${err.message}`);
    }

    const user = principal => (principal?.kind === 'user' && ID.test(principal.id ?? '') ? principal : ctx.fail('forbidden', 'Serve un utente'));
    const isAdmin = principal => principal?.role === 'admin';
    const mine = (principal, id) => {
      const p = supervisor.get(id) ?? ctx.fail('not_found', 'Programma sconosciuto');
      if (p.owner !== principal.id && !isAdmin(principal)) ctx.fail('not_found', 'Programma sconosciuto');
      return p;
    };
    const value = v => {
      if (v !== undefined && JSON.stringify(v).length > MAX_VALUE) ctx.fail('too_large', 'Valore troppo grande (al massimo 256 KB)');
      return v;
    };
    const who = p => ({ id: p.id, username: p.username ?? p.id, name: p.name ?? p.username ?? p.id, role: p.role ?? 'user' });

    const view = principal => registry.view(user(principal).id);
    const admin = principal => (isAdmin(user(principal)) ? principal : ctx.fail('forbidden', 'Solo un amministratore'));
    const failWith = e => ctx.fail(e.code ?? 'invalid', e.message);

    ctx.route('GET', '/catalog', ({ principal }) => view(principal).catalog());

    ctx.route('GET', '/components/:pack', ({ principal, params, res }) => {
      const pack = view(principal).pack(params.pack);
      if (!pack?.componentsCode) ctx.fail('not_found', 'Pacchetto senza componenti');
      res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' });
      res.end(pack.componentsCode);
    });

    // The documentation: the packages' docs/ folders, and the engine's own (pages logicstudio-engine/…)
    const engineDocs = () => ({ name: ctx.name, version: ctx.version, label: { en: 'Logic Studio Engine', it: 'Logic Studio Engine' }, dir: join(ctx.dir, 'docs') });
    ctx.route('GET', '/docs/:lang', async ({ principal, params }) => {
      return view(principal).docIndex(params.lang, [engineDocs()]);
    });
    ctx.route('GET', '/docs/:pack/:page/:lang', async ({ principal, params }) => {
      // a type comes as core:add (the SDK's module paths have no dots)
      return (await view(principal).doc(params.pack, String(params.page).replace(':', '.'), params.lang, engineDocs())) ?? ctx.fail('not_found', 'Pagina della documentazione non trovata');
    });

    // A secret setting of a block (a password): the schema keeps it sealed, only the kernel opens it
    ctx.route('POST', '/seal', async ({ principal, json }) => {
      const p = user(principal);
      const { value: v } = await json(16 << 10);
      if (typeof v !== 'string' || v.length > 4096) ctx.fail('invalid', 'Serve un testo di al massimo 4096 caratteri');
      return { sealed: await secrets.seal(p.id, v) };
    });

    ctx.route('GET', '/status', ({ principal }) => {
      const p = user(principal);
      return { limits: globalLimits(ctx.config), quotaKeys: Object.keys(QUOTA), ...supervisor.usage(p.id), admin: isAdmin(p) };
    });

    ctx.route('GET', '/programs', ({ principal, query }) => {
      const p = user(principal);
      return supervisor.list({ owner: query.get('all') === '1' && isAdmin(p) ? null : p.id });
    });

    ctx.route('POST', '/programs', async ({ principal, json }) => {
      const p = user(principal);
      const body = await json(MAX_DOCUMENTS);
      const lang = typeof body?.lang === 'string' && /^[a-z]{2}(-[A-Z]{2})?$/.test(body.lang) ? body.lang : 'en';
      const source = body?.source && typeof body.source.path === 'string' ? { path: body.source.path.slice(0, 1000) } : null;
      return supervisor.start(who(p), { kind: body?.kind, name: body?.name, documents: body?.documents ?? {}, source, lang, watch: !!body?.watch, args: body?.args });
    });

    // Asking keeps a run from the command line going (kind 'cli', see supervisor.touch)
    ctx.route('GET', '/programs/:id', ({ principal, params }) => {
      const p = mine(user(principal), params.id);
      if (p.owner === principal.id) supervisor.touch(p.id);
      return publicProgram(p);
    });

    // Riavvia ora: an active program of mine starts again (with the modules as they are now)
    ctx.route('POST', '/programs/:id/restart', async ({ principal, params }) => {
      const p = mine(user(principal), params.id);
      if (p.owner !== principal.id) ctx.fail('forbidden', 'Solo chi lo possiede lo riavvia');
      return publicProgram(await supervisor.restart(p.id));
    });

    ctx.route('DELETE', '/programs/:id', async ({ principal, params, query }) => {
      const p = mine(user(principal), params.id);
      if (query.get('forget') === '1') await supervisor.remove(p.id);
      else await supervisor.stop(p.id, principal.id === p.owner ? null : 'Fermato da un amministratore');
    });

    ctx.route('POST', '/programs/:id/input', async ({ principal, params, json }) => {
      const p = mine(user(principal), params.id);
      const b = await json();
      supervisor.input(p.id, { schema: String(b?.schema ?? ''), block: String(b?.block ?? ''), port: String(b?.port ?? ''), value: value(b?.value) });
    });

    ctx.route('POST', '/programs/:id/component', async ({ principal, params, json }) => {
      const p = mine(user(principal), params.id);
      const b = await json();
      supervisor.component(p.id, { window: String(b?.window ?? ''), component: String(b?.component ?? ''), port: String(b?.port ?? ''), value: value(b?.value) });
    });

    ctx.route('GET', '/programs/:id/ui', ({ principal, params }) => supervisor.uiState(mine(user(principal), params.id).id));

    // What lilOS needs to open the windows of a program without the IDE: their documents, the
    // main one, the translations, what the consoles do outside the IDE, the options of the app
    ctx.route('GET', '/programs/:id/windows', ({ principal, params }) => {
      const p = mine(user(principal), params.id);
      const project = p.documents?.project ?? null;
      return {
        id: p.id, name: p.name, source: p.source ?? null, status: p.status,
        main: project?.main ?? Object.keys(p.documents?.windows ?? {})[0] ?? null,
        windows: p.documents?.windows ?? {}, texts: project?.texts ?? {}, entrypoints: project?.entrypoints ?? {},
        consoles: p.spec?.consoles ?? null, options: p.spec?.options ?? null,
      };
    });
    ctx.route('GET', '/programs/:id/consoles', ({ principal, params }) => mine(user(principal), params.id).consoles?.state() ?? []);

    ctx.route('POST', '/programs/:id/answer', async ({ principal, params, json }) => {
      const p = mine(user(principal), params.id);
      const b = await json();
      return { result: p.consoles?.answer(String(b?.console ?? ''), Number(b?.ask), String(b?.value ?? '').slice(0, 4000)) ?? 'stale' };
    });

    ctx.route('POST', '/programs/:id/cancel', async ({ principal, params, json }) => {
      const p = mine(user(principal), params.id);
      const b = await json();
      p.consoles?.cancel(String(b?.console ?? ''), Number(b?.ask));
    });

    ctx.route('GET', '/logs', ({ principal, query }) => logs.read(user(principal).id, { program: query.get('program') }));

    ctx.route('GET', '/admin/users', ({ principal }) => {
      if (!isAdmin(user(principal))) ctx.fail('forbidden', 'Solo un amministratore');
      const owners = new Set([...supervisor.list().map(p => p.owner), ...Object.keys(quotas.current.users ?? {})]);
      return [...owners].map(id => ({ id, overrides: quotas.current.users?.[id] ?? null, ...supervisor.usage(id), programs: supervisor.list({ owner: id }) }));
    });

    ctx.route('PUT', '/admin/quotas/:user', async ({ principal, params, json }) => {
      if (!isAdmin(user(principal))) ctx.fail('forbidden', 'Solo un amministratore');
      if (!ID.test(params.user)) ctx.fail('invalid', 'Utente non valido');
      const overrides = cleanOverrides(await json());
      await quotas.change(d => { if (overrides) d.users[params.user] = overrides; else delete d.users[params.user]; });
      return supervisor.usage(params.user);
    });

    // A program live, for the IDE and for the windows lilOS opens
    ctx.socket('/live/:id', ({ principal, params, accept }) => {
      const p = mine(user(principal), params.id);
      const ws = accept({ maxMessage: 512 * 1024 });
      const send = msg => { try { if (ws.buffered < 4 << 20) ws.send(JSON.stringify(msg)); } catch { /* closed */ } };
      const off = supervisor.watch(p.id, send);
      send({ t: 'hello', program: publicProgram(p), consoles: p.consoles?.state() ?? [], ui: supervisor.uiState(p.id) });
      if (p.status === 'running' || p.status === 'starting') supervisor.snapshot(p.id).then(values => send({ t: 'values', values })).catch(() => {});
      ws.on('message', data => {
        let msg;
        try { msg = JSON.parse(String(data)); } catch { return; }
        try {
          if (msg.t === 'values') {
            // values hidden in the IDE: the engine collects them only while someone wants them
            supervisor.wantValues(p.id, send, !!msg.on);
            if (msg.on && (p.status === 'running' || p.status === 'starting')) supervisor.snapshot(p.id).then(values => send({ t: 'values', values })).catch(() => {});
          } else if (msg.t === 'input') supervisor.input(p.id, { schema: String(msg.schema), block: String(msg.block), port: String(msg.port), value: value(msg.value) });
          else if (msg.t === 'component') supervisor.component(p.id, { window: String(msg.window), component: String(msg.component), port: String(msg.port), value: value(msg.value) });
          else if (msg.t === 'answer') send({ t: 'answered', ask: msg.ask, result: p.consoles?.answer(String(msg.console), Number(msg.ask), String(msg.value ?? '').slice(0, 4000)) ?? 'stale' });
          else if (msg.t === 'cancel') p.consoles?.cancel(String(msg.console), Number(msg.ask));
        } catch (err) {
          send({ t: 'error', message: err?.text ?? err?.message ?? String(err) });
        }
      });
      ws.on('close', off);
    });

    // ---------------------------------------------------------------- the Marketplace
    const cleanName = v => (/^[a-z][a-z0-9-]{0,40}$/.test(v ?? '') ? v : ctx.fail('invalid', 'Nome del modulo non valido'));
    const scopeOf = v => (v === 'all' || v === 'me' ? v : ctx.fail('invalid', 'Per chi: "me" o "all"'));
    const notifications = () => { try { return ctx.service('notifications'); } catch { return null; } };
    const tell = async (userId, level, text, args = { open: 'market' }) => {
      try { await notifications()?.send(userId, { from: { app: 'logicstudio', name: 'Logic Studio' }, level, text, action: { entry: 'main', args } }); } catch { /* no notifications: nothing to tell */ }
    };
    const labelOf = (m, lang = 'it') => m?.label?.[lang] ?? m?.label?.en ?? m?.name;
    const say = (lang, en, it) => (String(lang ?? '').startsWith('it') ? it : en);
    notifyProgram = (p, kind, data) => {
      if (kind === 'failed') {
        tell(p.owner, 'error', say(p.lang, `${p.name} stopped: ${data.error}`, `${p.name} si è fermato: ${data.error}`), { open: 'program', id: p.id });
      } else if (kind === 'ask') {
        const c = p.spec?.consoles?.list?.find(x => x.id === data.console);
        const name = c?.name ?? data.console;
        const mainOnly = p.spec?.consoles?.outside === 'main';
        tell(p.owner, 'info', say(p.lang, `${p.name}: the console ${name} asks for something`, `${p.name}: la console ${name} chiede qualcosa`), { open: 'console', id: p.id, console: mainOnly ? null : data.console });
      }
    };

    ctx.route('GET', '/market', async ({ principal, query }) => {
      try { return await host.market(user(principal), { fresh: query.get('fresh') === '1' }); } catch (e) { failWith(e); }
    });

    ctx.route('GET', '/market/updates', async ({ principal, query }) => {
      const p = user(principal);
      let list;
      try { list = await host.updates(p, { fresh: query.get('fresh') === '1' }); } catch (e) { failWith(e); }
      // A notification for each version not told yet
      const told = host.noticed(p.id);
      const fresh = list.filter(u => told[u.name] !== u.latest);
      if (fresh.length) {
        // In the language of the IDE that asked (?lang=)
        const lang = query.get('lang');
        const names = fresh.map(u => labelOf(u, say(lang, 'en', 'it'))).slice(0, 5).join(', ');
        const more = fresh.length > 5 ? '…' : '';
        await tell(p.id, 'info', fresh.length === 1
          ? say(lang, `Logic Studio: a new version of ${names} is available`, `Logic Studio: c'è una versione nuova di ${names}`)
          : say(lang, `Logic Studio: new versions of ${fresh.length} modules are available (${names}${more})`, `Logic Studio: ci sono versioni nuove di ${fresh.length} moduli (${names}${more})`));
        await host.notice(p.id, Object.fromEntries(fresh.map(u => [u.name, u.latest])));
      }
      return list;
    });

    ctx.route('GET', '/market/plan', async ({ principal, query }) => {
      try {
        const { steps, scope } = await host.plan(user(principal), { name: cleanName(query.get('name')), scope: scopeOf(query.get('scope')), source: query.get('source') || null });
        return { scope, steps };
      } catch (e) { failWith(e); }
    });

    ctx.route('POST', '/market/install', async ({ principal, json }) => {
      const p = user(principal);
      const b = await json(64 << 10);
      const config = b?.config && typeof b.config === 'object' && isAdmin(p) ? b.config : null;
      try { return await host.install(p, { name: cleanName(b?.name), scope: scopeOf(b?.scope), source: typeof b?.source === 'string' ? b.source : null, config }); } catch (e) { failWith(e); }
    });

    ctx.route('POST', '/market/update', async ({ principal, json }) => {
      const b = await json();
      try { return await host.update(user(principal), { name: cleanName(b?.name), scope: scopeOf(b?.scope) }); } catch (e) { failWith(e); }
    });

    ctx.route('POST', '/market/remove', async ({ principal, json }) => {
      const b = await json();
      try { return await host.remove(user(principal), { name: cleanName(b?.name), scope: scopeOf(b?.scope) }); } catch (e) { failWith(e); }
    });

    // Someone who is not an administrator asks for a module for everybody: each administrator gets a notification
    ctx.route('POST', '/market/request', async ({ principal, json }) => {
      const p = user(principal);
      const b = await json();
      const name = cleanName(b?.name);
      let users = [];
      try { users = await ctx.service('users').list(); } catch { ctx.fail('unavailable', 'Non trovo gli amministratori'); }
      const admins = users.filter(u => u.role === 'admin' && u.id !== p.id);
      if (!admins.length) ctx.fail('unavailable', 'Non ci sono amministratori a cui chiederlo');
      const who = p.name ?? p.username ?? p.id;
      // In the language of the one who asks (b.lang)
      for (const a of admins) await tell(a.id, 'info', say(b?.lang, `${who} asks to install the Logic Studio module «${name}» for everybody`, `${who} chiede di installare per tutti il modulo di Logic Studio «${name}»`), { open: 'market', module: name });
      return { asked: admins.length };
    });

    ctx.route('POST', '/market/sources', async ({ principal, json }) => {
      const p = admin(principal);
      const b = await json();
      try { return await host.addSource({ url: b?.url, path: b?.path, name: b?.name }, p); } catch (e) { failWith(e); }
    });
    ctx.route('PUT', '/market/sources/:id', async ({ principal, params, json }) => {
      admin(principal);
      const b = await json();
      try { await host.changeSource(params.id, { enabled: b?.enabled, name: b?.name }); } catch (e) { failWith(e); }
    });
    ctx.route('DELETE', '/market/sources/:id', async ({ principal, params }) => {
      admin(principal);
      try { await host.removeSource(params.id); } catch (e) { failWith(e); }
    });

    ctx.route('GET', '/admin/modules', ({ principal }) => {
      admin(principal);
      return { modules: host.status(), legacy: registry.legacy() };
    });
    ctx.route('GET', '/admin/module-settings', ({ principal }) => { admin(principal); return host.settings(); });
    ctx.route('PUT', '/admin/module-settings/:name', async ({ principal, params, json }) => {
      admin(principal);
      try { return await host.setSettings(cleanName(params.name), await json()); } catch (e) { failWith(e); }
    });

    // The HTTP routes of the modules' server.js: /m/<module>/<up to 4 parts>
    const dispatch = method => async req => {
      const { principal, params } = req;
      user(principal);
      const rest = ['a', 'b', 'c', 'd'].map(k => params[k]).filter(v => v !== undefined);
      const found = host.route(method, String(params.module), rest, principal) ?? ctx.fail('not_found', 'Percorso sconosciuto');
      return found.handler({ ...req, params: found.params });
    };
    for (const method of ['GET', 'POST', 'PUT', 'DELETE']) {
      for (const path of ['/m/:module/:a', '/m/:module/:a/:b', '/m/:module/:a/:b/:c', '/m/:module/:a/:b/:c/:d']) ctx.route(method, path, dispatch(method));
    }

    ctx.onConfig(() => ctx.log.info('Logic Studio: limiti aggiornati (valgono per i programmi che partono da ora)'));
    restoreSoon(3000);
  },

  async stop() {
    clearTimeout(restoreTimer);
    await supervisor?.shutdown();
    await host?.stop();
    clearCheckouts();
  },
};
