/**
 * The command `logic` of the command lilos (terminal-cli ≥ 1.2.0): the engine registers this file
 * with terminal-cli's service at its start (index.js), and the command lilos imports it in its own
 * process. It imports nothing: what it needs of the shell comes with the call.
 *
 *   export default ({ ShellError, Interrupt, ApiError, fs, i18n }) → { name, usage, summary, help, run(ctx) }
 *
 * logic: Logic Studio programs from the command line, through the engine's HTTP API
 * (logicstudio-engine, /api/modules/logicstudio-engine/…).
 *
 *   logic run [-q] [--active] [--name NAME] FILE [ARGUMENTS…]
 *       FILE: a project (.lsproj), a schema alone (.lsch) or an app made with «Crea app» (.lsapp),
 *       in lilOS's files. Everything after FILE goes to the program as it is (the blocks
 *       Argomenti and Opzione read it). The command waits: the lines of the consoles go to the
 *       output (warnings and errors to the error output, consoles other than the main one with
 *       their name), questions are asked here, Ctrl+C stops the program. When a block closes it
 *       (Exit) with a whole number from 0 to 255 that is the exit code; another value is written
 *       (texts as they are, the rest as JSON) and the code is 0; -q writes nothing. A program that
 *       fails gives 1, one stopped from elsewhere 1 too.
 *       --active: an active program (it goes on with the arguments, also after a restart of
 *       lilOS): started and left running, its id written.
 *   logic list [--all]     the programs (an administrator: everyone's with --all)
 *   logic stop ID          stops a program
 *
 * The engine stops a run from the command line nobody asks about for a minute (kind 'cli'):
 * here it is asked about every 400 ms, and every 15 s while a question waits for an answer.
 */
let ShellError, Interrupt, ApiError, fs, i18n;

const STRINGS = {
  "en": {
    "summary": "Logic Studio programs: run one with arguments, list them, stop them",
    "help": "logic run [-q] [--active] [--name NAME] FILE [ARGUMENTS…]\n    Runs a Logic Studio project (.lsproj), a schema alone (.lsch) or an app made with «Create app» (.lsapp)\n    and waits for it. Everything after FILE goes to the program as it is: the blocks Arguments (argv)\n    and Option (-x · --name) read it. The consoles write here (warnings and errors on the error output),\n    questions are asked here, Ctrl+C stops the program.\n    When a block Exit closes the program, a whole number from 0 to 255 becomes the exit code; another\n    value is written (-q: not written) and the code is 0. A program that fails, or is stopped from\n    elsewhere, gives 1.\n    --active    an active program with these arguments: it is started and left running (also after a\n                restart of lilOS); its id is written\n    --name NAME the program's name in the lists (default: the project's)\nlogic list [--all]   your programs (an administrator: everyone's with --all)\nlogic stop ID        stops a program\nNeeds the kernel module logicstudio-engine.",
    "usage": "usage: logic run [-q] [--active] [--name NAME] FILE [ARGUMENTS…] | logic list [--all] | logic stop ID",
    "badOption": "unknown option {option} (the program's arguments go after FILE)",
    "noEngine": "the Logic Studio engine does not answer (kernel module logicstudio-engine)",
    "noFile": "{path}: no such file",
    "notFile": "{path}: not a file",
    "badFile": "{path}: not a Logic Studio file",
    "notProgram": "{path}: not a project (.lsproj), a schema (.lsch) or an app (.lsapp)",
    "notStarted": "the program does not start: {error}",
    "active": "«{name}» is active: {id}",
    "failed": "the program failed: {error}",
    "stopped": "the program was stopped",
    "answer": "Answer:",
    "yesNo": "[yes/no]",
    "visible": "(what you type is shown)",
    "none": "No programs.",
    "unknown": "{id}: no such program",
    "kind.test": "test",
    "kind.active": "active",
    "kind.app": "app",
    "kind.cli": "command line",
    "state.starting": "starting",
    "state.running": "running",
    "state.stopped": "stopped",
    "state.failed": "failed",
    "state.waiting": "waiting"
  },
  "it": {
    "summary": "i programmi di Logic Studio: avviarne uno con degli argomenti, elencarli, fermarli",
    "help": "logic run [-q] [--active] [--name NOME] FILE [ARGOMENTI…]\n    Fa girare un progetto di Logic Studio (.lsproj), uno schema da solo (.lsch) o un'app fatta con «Crea app»\n    (.lsapp) e lo aspetta. Tutto quello che viene dopo FILE va al programma così com'è: lo leggono i blocchi\n    Argomenti (argv) e Opzione (-x · --nome). Le console scrivono qui (avvisi ed errori sull'uscita degli\n    errori), le domande si fanno qui, Ctrl+C ferma il programma.\n    Quando un blocco Exit chiude il programma, un numero intero da 0 a 255 diventa il codice di uscita; un\n    altro valore viene scritto (-q: non scritto) e il codice è 0. Un programma che va in errore, o che\n    viene fermato da un'altra parte, dà 1.\n    --active    un programma attivo con questi argomenti: parte e resta acceso (anche dopo un riavvio di\n                lilOS); viene scritto il suo id\n    --name NOME il nome del programma negli elenchi (predefinito: quello del progetto)\nlogic list [--all]   i tuoi programmi (un amministratore: quelli di tutti con --all)\nlogic stop ID        ferma un programma\nServe il modulo del kernel logicstudio-engine.",
    "usage": "uso: logic run [-q] [--active] [--name NOME] FILE [ARGOMENTI…] | logic list [--all] | logic stop ID",
    "badOption": "opzione sconosciuta {option} (gli argomenti del programma vanno dopo FILE)",
    "noEngine": "il motore di Logic Studio non risponde (modulo del kernel logicstudio-engine)",
    "noFile": "{path}: il file non c'è",
    "notFile": "{path}: non è un file",
    "badFile": "{path}: non è un file di Logic Studio",
    "notProgram": "{path}: non è un progetto (.lsproj), uno schema (.lsch) o un'app (.lsapp)",
    "notStarted": "il programma non parte: {error}",
    "active": "«{name}» è attivo: {id}",
    "failed": "il programma è andato in errore: {error}",
    "stopped": "il programma è stato fermato",
    "answer": "Risposta:",
    "yesNo": "[sì/no]",
    "visible": "(quello che scrivi si vede)",
    "none": "Nessun programma.",
    "unknown": "{id}: il programma non c'è",
    "kind.test": "prova",
    "kind.active": "attivo",
    "kind.app": "app",
    "kind.cli": "riga di comando",
    "state.starting": "in partenza",
    "state.running": "in esecuzione",
    "state.stopped": "fermo",
    "state.failed": "in errore",
    "state.waiting": "in attesa"
  }
};

const fill = (text, params) => text.replace(/\{(\w+)\}/g, (all, name) => (params && Object.hasOwn(params, name) ? String(params[name]) : all));
const t = (key, params) => fill(STRINGS[i18n?.lang === 'it' ? 'it' : 'en'][key] ?? STRINGS.en[key] ?? key, params);

const ENGINE = '/api/modules/logicstudio-engine';
const POLL_MS = 400;
const KEEP_ALIVE_MS = 15_000;
const KINDS = { lsproj: 'project', lsch: 'schema', lsapp: 'app' };

const fail = (message, code = 1) => { throw new ShellError(message, code); };

/** The engine answers, or says plainly that it is not there. */
async function api(ctx, method, path, json) {
  try {
    return await ctx.shell.client.request(method, `${ENGINE}${path}`, json === undefined ? {} : { json });
  } catch (err) {
    if (err instanceof ApiError && err.status === 404 && /^\/programs$|^\/status$/.test(path)) fail(t('noEngine'), 3);
    throw err;
  }
}

function parseRun(args) {
  const opts = { quiet: false, active: false, name: null };
  let i = 0;
  for (; i < args.length; i++) {
    const a = args[i];
    if (a === '-q' || a === '--quiet') opts.quiet = true;
    else if (a === '--active') opts.active = true;
    else if (a === '--name') { if (i + 1 >= args.length) fail(t('usage'), 2); opts.name = args[++i]; }
    else if (a.startsWith('--name=')) opts.name = a.slice(7);
    else if (a === '--') { i++; break; }
    else if (a.startsWith('-') && a !== '-') fail(t('badOption', { option: a }), 2);
    else break;
  }
  if (i >= args.length) fail(t('usage'), 2);
  return { opts, file: args[i], rest: args.slice(i + 1) };
}

/** A file of lilOS as JSON, by a path relative to the shell's folder. */
async function readJson(ctx, path) {
  const node = ctx.resolve(path);
  if (!node) fail(t('noFile', { path }));
  if (node.type !== 'file') fail(t('notFile', { path }));
  try {
    return JSON.parse(await fs.read(node.id));
  } catch {
    return fail(t('badFile', { path }));
  }
}

const dirOf = path => (path.includes('/') ? path.slice(0, path.lastIndexOf('/')) || '/' : '.');
const join = (dir, rel) => `${dir === '/' ? '' : dir}/${String(rel).replace(/^\.\//, '')}`;

/** What the engine runs: { project, schemas, windows }, and the program's name and source. */
async function documentsOf(ctx, file) {
  const ext = file.split('.').pop().toLowerCase();
  const kind = KINDS[ext];
  if (!kind) fail(t('notProgram', { path: file }));
  const node = ctx.resolve(file);
  const source = node ? { path: fs.path(node.id) } : null;
  if (kind === 'schema') {
    const doc = await readJson(ctx, file);
    const name = String(doc?.name || file.split('/').pop().replace(/\.lsch$/i, ''));
    return { documents: { project: null, schemas: { [name]: doc }, windows: {} }, name, source };
  }
  let projFile = file;
  if (kind === 'app') {
    const marker = await readJson(ctx, file);
    if (marker?.format !== 'lilos-lsapp/1' || typeof marker.project !== 'string') fail(t('badFile', { path: file }));
    projFile = join(dirOf(file), marker.project);
  }
  const project = await readJson(ctx, projFile);
  const base = dirOf(projFile);
  const read = async map => {
    const out = {};
    for (const [name, rel] of Object.entries(map ?? {})) out[name] = await readJson(ctx, join(base, rel));
    return out;
  };
  const documents = { project, schemas: await read(project?.schemas), windows: await read(project?.windows) };
  return { documents, name: String(project?.name || projFile.split('/').pop().replace(/\.lsproj$/i, '')), source: { path: fs.path(ctx.resolve(projFile).id) } };
}

/** The new lines of every console since the last call: written, the main console's plain. */
function linePrinter(ctx) {
  const seen = new Map();   // console id → { n, last }
  const key = l => `${l.at}|${l.level}|${l.text}`;
  return async consoles => {
    for (const c of consoles) {
      const s = seen.get(c.id) ?? { n: 0, last: null };
      let from = s.n;
      // the oldest lines went (a console keeps a few hundred KB): go on after the last one written
      if (s.last !== null && (c.lines.length < s.n || key(c.lines[s.n - 1] ?? {}) !== s.last)) {
        const at = c.lines.map(key).lastIndexOf(s.last);
        from = at + 1;
      }
      for (const line of c.lines.slice(from)) {
        const text = `${c.main ? '' : `[${c.name}] `}${line.text}\n`;
        if (line.level === 'warning' || line.level === 'error') await ctx.err(text);
        else await ctx.out(text);
      }
      if (c.lines.length) seen.set(c.id, { n: c.lines.length, last: key(c.lines.at(-1)) });
    }
  };
}

/** A question of a «Input (readline)» block, asked here; the program goes on being asked about meanwhile. */
async function ask(ctx, id, c) {
  const q = c.ask;
  const hint = q.kind === 'bool' ? ` ${t('yesNo')}` : '';
  await ctx.out(`${c.main ? '' : `[${c.name}] `}${q.prompt || t('answer')}${hint}${q.secret ? ` ${t('visible')}` : ''} `);
  const alive = setInterval(() => { api(ctx, 'GET', `/programs/${encodeURIComponent(id)}`).catch(() => {}); }, KEEP_ALIVE_MS);
  let line;
  try {
    line = await ctx.stdin.readLine();
  } finally {
    clearInterval(alive);
  }
  if (line == null) {
    await ctx.out('\n');
    await api(ctx, 'POST', `/programs/${encodeURIComponent(id)}/cancel`, { console: c.id, ask: q.id }).catch(() => {});
    return false;
  }
  if (!process.stdin.isTTY) await ctx.out(`${q.secret ? '•••' : line}\n`);
  await api(ctx, 'POST', `/programs/${encodeURIComponent(id)}/answer`, { console: c.id, ask: q.id, value: line }).catch(() => {});
  return true;
}

/** The exit code for the value a program closed with; the value written unless it is the code. */
async function finish(ctx, value, quiet) {
  if (Number.isInteger(value) && value >= 0 && value <= 255) return value;
  if (value === true || value === null || value === undefined) return 0;
  if (value === false) return 1;
  if (!quiet) await ctx.out(`${typeof value === 'string' ? value : JSON.stringify(value)}\n`);
  return 0;
}

async function run(ctx, args) {
  const { opts, file, rest } = parseRun(args);
  const { documents, name, source } = await documentsOf(ctx, file);
  const body = { kind: opts.active ? 'active' : 'cli', name: opts.name ?? name, documents, source, lang: i18n.code, args: rest };
  let program;
  try {
    program = await api(ctx, 'POST', '/programs', body);
  } catch (err) {
    if (err instanceof ApiError) fail(t('notStarted', { error: err.message }));
    throw err;
  }
  if (opts.active) {
    await ctx.out(`${t('active', { name: program.name, id: program.id })}\n`);
    return 0;
  }
  const id = encodeURIComponent(program.id);
  const print = linePrinter(ctx);
  const asked = new Set();
  try {
    for (;;) {
      const [p, consoles] = await Promise.all([api(ctx, 'GET', `/programs/${id}`), api(ctx, 'GET', `/programs/${id}/consoles`).catch(() => [])]);
      await print(consoles);
      if (p.status === 'stopped' || p.status === 'failed') {
        if (p.status === 'failed') { await ctx.error(t('failed', { error: p.error ?? '' })); return 1; }
        if (p.result) return finish(ctx, p.result.value, opts.quiet);
        await ctx.error(t('stopped'));
        return 1;
      }
      const question = consoles.find(c => c.ask && !asked.has(`${c.id}:${c.ask.id}`));
      if (question) {
        asked.add(`${question.id}:${question.ask.id}`);
        await ask(ctx, program.id, question);
        continue;
      }
      await ctx.shell.sleep(POLL_MS);
    }
  } catch (err) {
    // Ctrl+C (or the kernel gone): the program stops too
    if (err instanceof Interrupt) await api(ctx, 'DELETE', `/programs/${id}`).catch(() => {});
    throw err;
  }
}

async function list(ctx, args) {
  const all = args.includes('--all');
  const programs = await api(ctx, 'GET', `/programs${all ? '?all=1' : ''}`);
  if (!programs.length) { await ctx.out(`${t('none')}\n`); return 0; }
  const rows = programs.map(p => [p.id, t(`kind.${p.kind}`), t(`state.${p.status}`), p.name, all ? (p.user?.username ?? '') : null].filter(v => v !== null));
  const widths = rows[0].map((_, i) => Math.max(...rows.map(r => String(r[i]).length)));
  for (const r of rows) await ctx.out(`${r.map((v, i) => (i < r.length - 1 ? String(v).padEnd(widths[i]) : v)).join('  ')}\n`);
  return 0;
}

async function stop(ctx, args) {
  if (args.length !== 1) fail(t('usage'), 2);
  try {
    await api(ctx, 'DELETE', `/programs/${encodeURIComponent(args[0])}`);
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) fail(t('unknown', { id: args[0] }));
    throw err;
  }
  return 0;
}

const command = {
  name: 'logic',
  usage: 'logic run [-q] [--active] [--name NAME] FILE [ARGUMENTS…] | list [--all] | stop ID',
  get summary() { return t('summary'); },
  get help() { return t('help'); },
  async run(ctx) {
    const [sub, ...args] = ctx.args;
    switch (sub) {
      case 'run': return run(ctx, args);
      case 'list': return list(ctx, args);
      case 'stop': return stop(ctx, args);
      case undefined: case 'help': await ctx.out(`${t('help')}\n`); return sub ? 0 : 2;
      default: return fail(t('usage'), 2);
    }
  },
};

export default function logicCommand(given) {
  ({ ShellError, Interrupt, ApiError, fs, i18n } = given);
  return command;
}
