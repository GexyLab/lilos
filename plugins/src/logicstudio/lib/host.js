import { Window, h, fs, locale, notifications, storage, actionButton } from '@lilos/sdk';
import { pickFile } from '@lilos/system';
import { logic } from './engine.js';
import { LogicUI } from './ui/LogicUI.js';
import { LogicConsoles, LogicConsoleView } from './ui/LogicConsole.js';
import { t } from '../i18n.js';
import { offerMissing } from '../market.js';

// The app's texts: locales.json, host.*
const say = (text, level = 'warning') => notifications.send({ text, level }).catch(() => {});

/**
 * The windows of the programs of Logic Studio, opened by the app also without the IDE's window
 * (D88, then the Marketplace): a program running in the engine (an active program, or the
 * program of an app made from a project) shows its windows here, drawn with LogicUI and bound to
 * the program live.
 *
 *   programWindows.use(openWindow)              the opener of the app's windows (each launch gives one)
 *   programWindows.openMain(programId)          its main window
 *   programWindows.openWindow(programId, name)  one of its windows (a button's «Apri una finestra»)
 *   programWindows.openConsole(programId, console)   a console (or all of them together: null)
 *   programWindows.runApp(fileId)               an app made from a project («Crea app»), run without
 *                                               installing it: its .lsapp file; the program lasts
 *                                               while its windows are open
 *
 * A window opens as its .lsui says: normal or maximized (`state`), as a dialog (`modal`: the other
 * windows of the program cannot be used until it closes; the consoles and the IDE stay free) and
 * always in front (`onTop`). The windows of a program are a group of their own.
 *
 * The consoles follow the project's option «Fuori dall'IDE»: all of them when its windows open,
 * only when a block asks for something (and closed after the answer), never, or all in the main
 * one. A question with no window of the program open is a notification the engine sends, which
 * opens the console here (the app's main entry point with { open: 'console', id, console }).
 */
class ProgramWindows {
  #open = null;
  #programs = new Map();     // id → { info, live, consoles: LogicConsoles, windows: Map(name → Window), consoleWins: Map(id|'*' → Window), ui }
  #limits = null;            // the engine's global limits (chartPoints…)
  #apps = new Set();         // ids of the programs of apps run here: stopped with their last window

  /** The opener of the app's windows (see the launcher): the latest one given. */
  use(openWindow) { if (typeof openWindow === 'function') this.#open = openWindow; }

  #show(win, key, options = {}) {
    if (!this.#open) throw new Error(t('host.gone'));
    return this.#open(win, key, options);
  }

  /** The program's state here: its documents, its live connection, its consoles. */
  async #program(id) {
    let p = this.#programs.get(id);
    if (p) return p;
    this.#limits ??= (await logic.status().catch(() => ({}))).limits ?? null;
    const info = await logic.windows(id);
    if (info.status !== 'running' && info.status !== 'starting') throw new Error(t('host.notRunning', { name: info.name }));
    const live = logic.live(id);
    p = { info, live, consoles: new LogicConsoles(live), windows: new Map(), consoleWins: new Map(), ui: await logic.ui(id).catch(() => ({})) };
    this.#programs.set(id, p);
    const mode = info.consoles?.outside ?? 'onInput';
    p.consoles.on('ask', ({ console }) => {
      if (mode === 'onInput' || mode === 'all') this.openConsole(id, console);
      else if (mode === 'main') this.openConsole(id, null);
    });
    p.consoles.on('done', ({ console }) => {
      if (mode === 'onInput' && info.consoles?.closeAfterAnswer !== false) p.consoleWins.get(console)?.emit('close');
    });
    live.on('status', ({ status }) => { if (status === 'stopped' || status === 'failed') this.#ended(id); });
    live.on('gone', () => this.#ended(id));
    return p;
  }

  /** The program stopped: its windows close, its connection goes. */
  #ended(id) {
    const p = this.#programs.get(id);
    if (!p) return;
    this.#programs.delete(id);
    this.#apps.delete(id);
    for (const w of [...p.windows.values(), ...p.consoleWins.values()]) w.emit('close');
    p.consoles.destroy();
    p.live.close();
  }

  /** The last window of a program closed (consoles apart): nothing to keep open. */
  #maybeRelease(id) {
    const p = this.#programs.get(id);
    // An app run from its folder ends with its last window
    if (p && !p.windows.size && this.#apps.has(id)) {
      this.#apps.delete(id);
      for (const w of p.consoleWins.values()) w.emit('close');
      logic.stop(id).then(() => logic.forget(id)).catch(() => {});
      return;
    }
    if (!p || p.windows.size || p.consoleWins.size) return;
    this.#programs.delete(id);
    p.consoles.destroy();
    p.live.close();
  }

  /** Whether a program has windows open here. */
  isOpen(id) { return this.#programs.has(id); }

  async openMain(id) {
    try {
      const p = await this.#program(id);
      if (!p.info.main) { say(t('host.noWindows', { name: p.info.name })); return; }
      await this.openWindow(id, p.info.main);
    } catch (err) {
      say(err.message || t('host.gone'));
    }
  }

  async openWindow(id, name) {
    const p = await this.#program(id);
    const doc = p.info.windows[name];
    if (!doc) return;
    const key = `logic:${id}:${name}`;
    const open = p.windows.get(name);
    if (open) { this.#show(open, key); open.emit('launch'); return; }
    const first = !p.windows.size;
    const size = doc.size ?? { w: 480, h: 360 };
    const win = new Window({
      title: doc.title || name, subtitle: p.info.name, icon: 'blocks', width: size.w, height: size.h + 30,
      minWidth: Math.min(320, size.w), minHeight: Math.min(200, size.h + 30),
      resizable: size.resizable !== false, modal: doc.modal === true, onTop: doc.onTop === true,
    });
    const texts = p.info.texts?.[locale.code] ?? p.info.texts?.[locale.code?.split('-')[0]] ?? {};
    const ui = new LogicUI({ window: doc, components: await logic.allComponents(), lang: locale.code, texts, host: this.#hostFor(id, win), mode: 'live' });
    ui.attach(p.live, name);
    if (p.info.options?.keepValues !== false) ui.restore(p.ui);
    ui.on('action', ({ action }) => {
      if (action.kind === 'open' && action.window) this.openWindow(id, action.window);
      if (action.kind === 'close') win.emit('close');
    });
    win.body.append(h('div', { class: 'logic-win' }, ui.el));
    win.on('destroy', () => { ui.destroy(); (win.logicUrls ?? []).forEach(u => URL.revokeObjectURL(u)); p.windows.delete(name); this.#maybeRelease(id); });
    p.windows.set(name, win);
    // Its group: a dialog blocks the program's windows, not the consoles nor the IDE
    this.#show(win, key, { group: `program:${id}`, maximized: doc.state === 'maximized' });
    // «Mostrale tutte»: every console with the first window; «Tutte nella principale», at the start
    const mode = p.info.consoles?.outside;
    if (first && mode === 'all') for (const c of p.consoles.list()) this.openConsole(id, c.id);
    if (first && mode === 'main' && p.info.consoles?.mainOpens !== 'onInput') this.openConsole(id, null);
  }

  /** A console of the program in its window (null: all of them together, «Tutte nella principale»). */
  async openConsole(id, console = null) {
    let p;
    try { p = await this.#program(id); } catch (err) { say(err.message || t('host.gone')); return; }
    const key = console ?? '*';
    const winKey = `logic:${id}:console:${key}`;
    const open = p.consoleWins.get(key);
    if (open) { this.#show(open, winKey); return; }
    const c = console ? p.consoles.get(console) : null;
    const win = new Window({ title: console ? t('host.consoleTitle', { name: c?.name ?? console }) : t('host.consoleAll'), subtitle: p.info.name, icon: 'terminal', width: 560, height: 320 });
    const view = new LogicConsoleView(p.consoles, { console });
    win.body.append(view.el);
    win.on('destroy', () => { view.destroy(); p.consoleWins.delete(key); this.#maybeRelease(id); });
    p.consoleWins.set(key, win);
    this.#show(win, winKey);
    setTimeout(() => view.focus(), 50);
  }

  /**
   * Runs an app made from a project without installing it: <folder>/<id>.lsapp says where its
   * manifest (lilos.json) and its project are. Only for the user who runs it; it lasts while its
   * windows are open.
   */
  async runApp(fileId) {
    let manifest = null;
    try {
      const node = fs.get(fileId);
      const marker = JSON.parse(await fs.read(fileId));
      if (marker?.format !== 'lilos-lsapp/1') throw new Error(t('host.badApp'));
      const under = (start, rel) => {
        let id = start;
        for (const part of String(rel).split('/').filter(Boolean)) {
          id = fs.children(id).find(n => n.name === part)?.id;
          if (!id) throw new Error(t('host.badApp'));
        }
        return id;
      };
      manifest = JSON.parse(await fs.read(under(node.parent, marker.manifest ?? 'lilos.json')));
      const projFile = under(node.parent, marker.project);
      const project = JSON.parse(await fs.read(projFile));
      const read = async map => Object.fromEntries(await Promise.all(Object.entries(map ?? {}).map(async ([name, rel]) => [name, JSON.parse(await fs.read(under(fs.get(projFile).parent, rel)))])));
      const documents = { project, schemas: await read(project.schemas), windows: await read(project.windows) };
      // Modules the project needs and this user lacks: the Marketplace offers them first
      await offerMissing(null, documents).catch(() => false);
      if (!(await this.#consent(manifest, documents, fs.path(fileId)))) return null;
      const program = await logic.start({ kind: 'app', name: manifest.name ?? project.name, documents, source: { path: fs.path(projFile) }, lang: locale.code });
      this.#apps.add(program.id);
      await this.openMain(program.id);
      return program;
    } catch (err) {
      say(t('host.appFailed', { name: manifest?.name ?? fs.get(fileId)?.name ?? '', error: err.message }), 'error');
      return null;
    }
  }

  /**
   * What an app may do as the user who runs it (its blocks that use files, the network…): asked
   * once for that package as it is now; a changed package asks again.
   */
  async #consent(manifest, documents, path) {
    const types = new Set(Object.values(documents.schemas).flatMap(s => (s.blocks ?? []).map(b => String(b.type))));
    const caps = [];
    // the database blocks reach servers (as a request does) and SQLite reads and writes a file of the home
    if ([...types].some(x => /^lilos\.(file|folder|exists)/.test(x)) || types.has('db.sqlite')) caps.push('capFiles');
    if ([...types].some(x => /^(net|mongo|redis|influx|es)\.|^db\.(postgres|mysql|mssql|oracle|clickhouse)$/.test(x))) caps.push('capNet');
    if (types.has('lilos.notify')) caps.push('capNotify');
    if (types.has('lilos.event')) caps.push('capEvents');
    if ([...types].some(x => x.startsWith('hw.'))) caps.push('capHardware');
    if (!caps.length) return true;
    const bytes = new TextEncoder().encode(JSON.stringify([path, documents]));
    const digest = [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map(b => b.toString(16).padStart(2, '0')).join('');
    const granted = storage.get('logicstudio.consents', []) ?? [];
    if (granted.includes(digest)) return true;
    const ok = await new Promise(resolve => {
      const win = new Window({ title: t('host.consentTitle', { name: manifest.name ?? '' }), icon: 'shield', width: 440, height: 340, resizable: false });
      let answered = false;
      const answer = v => { answered = true; resolve(v); win.emit('close'); };
      win.body.append(h('div', { class: 'logic-consent' },
        h('p', {}, t('host.consentText')),
        h('ul', {}, ...caps.map(c => h('li', {}, t(`host.${c}`)))),
        h('p', { class: 'hint' }, t('host.consentFrom', { path })),
        h('div', { class: 'acts' }, actionButton({ label: t('host.cancel'), onClick: () => answer(false) }), actionButton({ label: t('host.run'), primary: true, onClick: () => answer(true) }))));
      win.on('destroy', () => { if (!answered) resolve(false); });
      this.#show(win, `logic:consent:${digest.slice(0, 12)}`);
    });
    if (ok) storage.set('logicstudio.consents', [digest, ...granted.filter(d => d !== digest)].slice(0, 200));
    return ok;
  }

  /** What the components of a window may ask of lilOS. */
  #hostFor(id, win) {
    const p = this.#programs.get(id);
    const folder = () => {
      const path = p?.info.source?.path;
      const node = path ? fs.resolve(path) : null;
      return node ? node.parent : null;
    };
    return {
      chartPoints: this.#limits?.chartPoints,
      openWindow: name => this.openWindow(id, name),
      closeWindow: () => win.emit('close'),
      consoleView: consoleId => new LogicConsoleView(p.consoles, { console: consoleId }).el,
      resourceUrl: async path => {
        let at = folder();
        for (const part of String(path).split('/').filter(Boolean)) at = at ? fs.children(at).find(n => n.name === part)?.id : null;
        if (!at || fs.get(at)?.type !== 'file') return null;
        const url = URL.createObjectURL(await fs.readBlob(at));
        (win.logicUrls ??= []).push(url);
        return url;
      },
      pickFile: async ({ kind = 'file', exts = null } = {}) => {
        const node = await pickFile((w, key) => this.#show(w, key), { kind, exts });
        return node ? fs.path(node.id ?? node) : null;
      },
    };
  }
}

export const programWindows = new ProgramWindows();
