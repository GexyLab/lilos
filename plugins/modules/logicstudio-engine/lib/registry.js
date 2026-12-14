import { readFile, readdir, stat } from 'node:fs/promises';
import { isAbsolute, join } from 'node:path';
import { pathToFileURL } from 'node:url';

/**
 * The packages of blocks and of Componenti UI. A package registers itself with the engine:
 *
 *   register({
 *     name, version, label: { en, it },
 *     blocks: '/abs/blocks.js',           // optional: export const blocks = [...]
 *     components: '/abs/components.js',   // optional: export const components = [...]
 *     actions: { 'lilos.notify': async (user, args, tools) => … },   // optional: run in the kernel as the program's user (supervisor.js #action)
 *     docs: '/abs/docs',                  // optional: docs/<lang>/index.md and docs/<lang>/<type>.md (Markdown)
 *     scope: 'all' | <user id>,           // who sees it: everybody, or only that user (installed «for me»)
 *     replaces: ['logicstudio-core'],     // older packages it takes the place of (the kernel modules before 2.0.0)
 *     legacy: true,                       // a kernel module of before 2.0.0, through the service 'logicstudio'
 *   })
 *
 * Since engine 2.0.0 the packages are Logic Studio modules, loaded by the engine itself
 * (modules.js); the kernel modules of before (logicstudio-core…) still register through the service
 * 'logicstudio' until a module that replaces them is installed.
 *
 * Each user sees a view (view(userId)): the packages for everybody plus their own. When the same
 * name is in both, the newer version counts; a package replaced by one the user sees is left out.
 *
 * blocks.js runs in each user's worker; here it is only imported to read the definitions (nothing
 * in it may run at import). components.js runs in the browser (lilOS and the apps), with what it
 * needs passed to render(): it imports nothing, so it is read here the same way.
 */

const TYPE = /^[a-z][a-z0-9]*\.[a-zA-Z][a-zA-Z0-9]{0,40}$/;
const PORT = /^[a-zA-Z][a-zA-Z0-9]{0,30}$/;
const TYPES = new Set(['number', 'bool', 'text', 'object', 'list', 'any', 'pulse', 'matrix']);
const NAMING = new Set(['letter', 'number', 'user']);
const PACK = /^[a-z][a-z0-9-]{0,40}$/;
const SCOPE = /^(all|[\w-]{1,64})$/;

/** Compares two versions x.y.z: < 0, 0, > 0. */
export function compareVersions(a, b) {
  const pa = String(a).split(/[.+-]/).map(n => parseInt(n, 10) || 0);
  const pb = String(b).split(/[.+-]/).map(n => parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i++) if ((pa[i] ?? 0) !== (pb[i] ?? 0)) return (pa[i] ?? 0) - (pb[i] ?? 0);
  return 0;
}

export class Registry {
  #packs = new Map();       // '<scope>:<name>' → { name, version, scope, label, blocksFile, componentsFile, blocks: Map, components: Map, actions, replaces, legacy }
  #log;
  #version = 0;

  constructor(log) { this.#log = log; }

  /** Changes every time a package comes or goes: the catalog's ETag. */
  get version() { return this.#version; }

  async register({ name, version, label, blocks, components, actions, docs, scope = 'all', replaces = [], legacy = false } = {}) {
    if (!PACK.test(name ?? '')) throw new Error(`Pacchetto di Logic Studio senza nome valido: ${name}`);
    if (!SCOPE.test(scope ?? '')) throw new Error(`${name}: ambito non valido`);
    if (docs !== undefined && docs !== null && !isAbsolute(docs)) throw new Error(`${name}: la cartella della documentazione deve essere un percorso assoluto`);
    const pack = {
      name, version: String(version ?? '0.0.0'), scope, label: cleanLabel(label, name), blocksFile: null, componentsFile: null,
      blocks: new Map(), components: new Map(), actions: new Map(), upgrades: new Map(), docsDir: docs ?? null,
      replaces: (Array.isArray(replaces) ? replaces : []).filter(r => PACK.test(r ?? '')), legacy: !!legacy,
    };
    // The packages a type may clash with: those seen together with this one (everybody's, or the same user's),
    // never another version of the same package nor one it replaces or that replaces it
    const rivals = [...this.#packs.values()].filter(p => p.name !== name && (p.scope === 'all' || scope === 'all' || p.scope === scope)
      && !pack.replaces.includes(p.name) && !p.replaces.includes(name));
    const taken = type => rivals.some(p => p.blocks.has(type) || p.components.has(type));
    if (blocks) {
      if (!isAbsolute(blocks)) throw new Error(`${name}: il file dei blocchi deve essere un percorso assoluto`);
      const mod = await import(`${pathToFileURL(blocks).href}?v=${encodeURIComponent(pack.version)}`);
      for (const def of mod.blocks ?? []) {
        const problem = checkBlock(def);
        if (problem) { this.#log.warn(`${name}: blocco ${def?.type ?? '?'} scartato: ${problem}`); continue; }
        if (taken(def.type)) { this.#log.warn(`${name}: blocco ${def.type} già dato da un altro modulo: scartato`); continue; }
        pack.blocks.set(def.type, describeBlock(def, name));
        if (typeof def.upgrade === 'function') pack.upgrades.set(def.type, def.upgrade);
      }
      pack.blocksFile = blocks;
    }
    if (components) {
      if (!isAbsolute(components)) throw new Error(`${name}: il file delle componenti deve essere un percorso assoluto`);
      const mod = await import(`${pathToFileURL(components).href}?v=${encodeURIComponent(pack.version)}`);
      for (const def of mod.components ?? []) {
        const problem = checkComponent(def);
        if (problem) { this.#log.warn(`${name}: componente ${def?.type ?? '?'} scartata: ${problem}`); continue; }
        if (taken(def.type)) { this.#log.warn(`${name}: componente ${def.type} già data da un altro modulo: scartata`); continue; }
        pack.components.set(def.type, describeComponent(def, name));
      }
      pack.componentsFile = components;
      pack.componentsCode = await readFile(components, 'utf8');
    }
    for (const [key, fn] of Object.entries(actions ?? {})) {
      if (/^[a-z][a-z0-9]*\.[a-zA-Z][\w.]{0,60}$/.test(key) && typeof fn === 'function') pack.actions.set(key, fn);
    }
    const key = `${scope}:${name}`;
    this.#packs.set(key, pack);
    this.#version++;
    this.#log.info(`Logic Studio: modulo ${name} ${pack.version}${scope === 'all' ? '' : ` (utente ${scope})`} (${pack.blocks.size} blocchi, ${pack.components.size} componenti)`);
    return { unregister: () => { if (this.#packs.get(key) === pack) { this.#packs.delete(key); this.#version++; } } };
  }

  /** Every package registered, of everybody (for the engine's own bookkeeping, never for a user). */
  all() { return [...this.#packs.values()]; }

  /** The packages `userId` sees (null: only those for everybody): see the comment at the top. */
  visible(userId = null) {
    const byName = new Map();
    for (const p of this.#packs.values()) {
      if (p.scope !== 'all' && p.scope !== userId) continue;
      const had = byName.get(p.name);
      if (!had || compareVersions(p.version, had.version) > 0 || (compareVersions(p.version, had.version) === 0 && p.scope !== 'all')) byName.set(p.name, p);
    }
    const replaced = new Set([...byName.values()].flatMap(p => p.replaces));
    return [...byName.values()].filter(p => !replaced.has(p.name));
  }

  /** What `userId` sees, with the methods the engine uses for that user's programs and pages. */
  view(userId = null) { return new RegistryView(this, userId); }

  /** The legacy kernel modules still registered, and whether a module replaces them for everybody. */
  legacy() {
    const seen = this.visible(null);
    const replacedBy = name => seen.find(p => p.replaces.includes(name))?.name ?? null;
    return [...this.#packs.values()].filter(p => p.legacy).map(p => ({ name: p.name, version: p.version, replacedBy: replacedBy(p.name) }));
  }

  /** The pages of a docs/ folder in `lang`, read once per package version and language. */
  pages(p, lang) {
    const key = `${p.scope ?? 'all'}:${p.name}@${p.version}:${lang}`;
    if (!this.#docIndex.has(key)) this.#docIndex.set(key, readPages(p.docsDir, lang));
    return this.#docIndex.get(key);
  }

  #docIndex = new Map();
}

/**
 * The registry as one user sees it (Registry.view): every lookup the engine makes for that user's
 * programs, catalog and documentation goes through here.
 */
class RegistryView {
  #registry; #user; #packs = null; #at = -1;

  constructor(registry, userId) { this.#registry = registry; this.#user = userId; }

  get version() { return this.#registry.version; }

  /** The visible packages, computed again when the registry changed. */
  packs() {
    if (this.#at !== this.#registry.version) { this.#packs = this.#registry.visible(this.#user); this.#at = this.#registry.version; }
    return this.#packs;
  }

  /** A package by name; an old name (logicstudio-core) leads to the package that replaces it (core). */
  pack(name) {
    const list = this.packs();
    return list.find(p => p.name === name) ?? list.find(p => p.replaces.includes(name)) ?? null;
  }

  blockDef(type) {
    for (const p of this.packs()) if (p.blocks.has(type)) return p.blocks.get(type);
    return null;
  }

  componentDef(type) {
    for (const p of this.packs()) if (p.components.has(type)) return p.components.get(type);
    return null;
  }

  /** upgrade(config, from, added) of a block's definition (its settings saved by an older version), or null. */
  upgrade(type) {
    for (const p of this.packs()) if (p.upgrades.has(type)) return p.upgrades.get(type);
    return null;
  }

  action(key) {
    for (const p of this.packs()) if (p.actions.has(key)) return p.actions.get(key);
    return null;
  }

  /** What a worker loads: the blocks.js files. */
  blockFiles() {
    return this.packs().filter(p => p.blocksFile).map(p => ({ name: p.name, version: p.version, file: pathToFileURL(p.blocksFile).href }));
  }

  /** The catalog for the IDE and lilOS: every definition without its code. */
  catalog() {
    return {
      version: this.version,
      packages: this.packs().map(p => ({
        name: p.name, version: p.version, label: p.label, scope: p.scope === 'all' ? 'all' : 'me', replaces: p.replaces,
        blocks: [...p.blocks.values()], components: [...p.components.values()], hasComponents: !!p.componentsFile, hasDocs: !!p.docsDir,
      })),
    };
  }

  /**
   * A page of a package's documentation, in `lang` or else in English, else in Italian:
   * { pack, page, lang, markdown } or null. `extra` is a folder for a name that is not a package
   * (the engine's own pages). Names are checked here: never a path from outside.
   */
  async doc(packName, page, lang, extra = null) {
    const pack = extra?.name === packName ? null : this.pack(packName);
    const dir = extra?.name === packName ? extra.dir : pack?.docsDir;
    if (!dir || !DOC_PAGE.test(page ?? '') || !LANG.test(lang ?? '')) return null;
    for (const l of [...new Set([lang, lang.split('-')[0], 'en', 'it'])]) {
      try {
        const file = join(dir, l, `${page}.md`);
        if ((await stat(file)).size > MAX_DOC) continue;
        return { pack: pack?.name ?? packName, page, lang: l, markdown: await readFile(file, 'utf8') };
      } catch { /* not in this language */ }
    }
    return null;
  }

  /**
   * The pages of every package's documentation in `lang` (or the fallback language), with their
   * titles (the first «# » line): [{ pack, label, pages: [{ page, title }] }].
   */
  async docIndex(lang, extra = []) {
    const out = [];
    const sources = [...extra.map(e => ({ name: e.name, version: e.version, label: e.label, docsDir: e.dir, scope: 'engine' })), ...this.packs()];
    for (const p of sources) {
      if (!p.docsDir || !LANG.test(lang ?? '')) continue;
      out.push({ pack: p.name, label: p.label, pages: await this.#registry.pages(p, lang) });
    }
    return out;
  }
}

const DOC_PAGE = /^(?:index|[a-z][a-z0-9-]{0,40}|[a-z][a-z0-9]*\.[a-zA-Z][a-zA-Z0-9]{0,40})$/;
const LANG = /^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})?$/;
const MAX_DOC = 512 * 1024;

/** The pages of a docs/ folder: those in `lang`, plus those only in the fallback languages. */
async function readPages(dir, lang) {
  const pages = new Map();
  for (const l of [...new Set([lang, lang.split('-')[0], 'en', 'it'])]) {
    let names;
    try { names = (await readdir(join(dir, l))).filter(f => f.endsWith('.md') && DOC_PAGE.test(f.slice(0, -3))); } catch { continue; }
    for (const f of names) {
      const page = f.slice(0, -3);
      if (pages.has(page)) continue;
      const text = await readFile(join(dir, l, f), 'utf8').catch(() => '');
      const title = /^#\s+(.+)$/m.exec(text)?.[1]?.trim() ?? page;
      pages.set(page, { page, title: title.slice(0, 120) });
    }
  }
  return [...pages.values()].sort((a, b) => (a.page < b.page ? -1 : 1));
}

const cleanLabel = (label, fallback) => (label && typeof label === 'object' ? { en: String(label.en ?? fallback), ...(label.it && { it: String(label.it) }) } : { en: String(label ?? fallback) });

/**
 * Where a definition goes inside its category of the IDE's palette: { id, label, order } or null.
 * `order` puts the subcategories of a category in order, also across packages (0…999).
 */
/** A short text the IDE shows instead of the icon (`+`, `π`, `sin`, `AND`): 1-6 characters, no control characters. */
function cleanGlyph(g) {
  if (typeof g !== 'string') return null;
  const text = g.trim();
  const n = [...text].length;
  return n >= 1 && n <= 6 && !/[\u0000-\u001f\u007f]/.test(text) ? text : null;
}

function cleanSubcategory(sc) {
  if (!sc || typeof sc !== 'object' || !/^[a-zA-Z][a-zA-Z0-9]{0,30}$/.test(sc.id ?? '')) return null;
  const order = Number.isInteger(sc.order) && sc.order >= 0 && sc.order <= 999 ? sc.order : null;
  return { id: sc.id, label: cleanLabel(sc.label, sc.id), order };
}

function checkPorts(list) {
  if (list === undefined) return null;
  if (!Array.isArray(list)) return 'porte non valide';
  const seen = new Set();
  for (const p of list) {
    if (!PORT.test(p?.name ?? '') || p.name === 'error') return `porta non valida: ${p?.name}`;
    if (seen.has(p.name)) return `porta ripetuta: ${p.name}`;
    if (p.type !== undefined && !TYPES.has(p.type)) return `tipo non valido: ${p.type}`;
    seen.add(p.name);
  }
  return null;
}

function checkGrow(grow) {
  if (grow === undefined) return null;
  for (const [side, g] of Object.entries(grow ?? {})) {
    if (side !== 'inputs' && side !== 'outputs') return `grow.${side} non valido`;
    if (!Number.isInteger(g?.max) || g.max < 1 || g.max > 64) return `grow.${side}.max non valido`;
    if (g.type !== undefined && !TYPES.has(g.type)) return `grow.${side}.type non valido`;
    if (g.name !== undefined && !NAMING.has(g.name)) return `grow.${side}.name non valido`;
  }
  return null;
}

export function checkBlock(def) {
  if (!def || typeof def !== 'object') return 'non è un oggetto';
  if (!TYPE.test(def.type ?? '')) return 'tipo non valido (modulo.nome)';
  if (!Number.isInteger(def.version) || def.version < 1) return 'versione non valida';
  return checkPorts(def.inputs) ?? checkPorts(def.outputs) ?? checkGrow(def.grow)
    ?? (def.execution === 'loop' && typeof def.step !== 'function' ? 'un blocco «loop» deve avere step()' : null);
}

export function checkComponent(def) {
  if (!def || typeof def !== 'object') return 'non è un oggetto';
  if (!TYPE.test(def.type ?? '')) return 'tipo non valido (modulo.nome)';
  if (!Number.isInteger(def.version) || def.version < 1) return 'versione non valida';
  if (typeof def.render !== 'function') return 'manca render()';
  return checkPorts(def.inputs) ?? checkPorts(def.outputs) ?? checkGrow(def.grow);
}

const plainList = (list) => (Array.isArray(list) ? list.map(x => JSON.parse(JSON.stringify(x))) : []);

/** A block's definition as the IDE sees it: data only. */
function describeBlock(def, pack) {
  return {
    pack, type: def.type, version: def.version, category: String(def.category ?? 'other'), icon: def.icon ?? 'blocks',
    label: cleanLabel(def.label, def.type), description: def.description ? cleanLabel(def.description, '') : null,
    inputs: plainList(def.inputs), outputs: plainList(def.outputs), config: describeConfig(def),
    grow: def.grow ? JSON.parse(JSON.stringify(def.grow)) : null, role: def.role ?? null, showError: def.showError === true,
    execution: def.execution === 'loop' ? 'loop' : 'run', upgradable: typeof def.upgrade === 'function',
    // obsolete: replaced by other blocks; saved schemas still run it, the IDE no longer offers it
    obsolete: def.obsolete ? cleanLabel(def.obsolete === true ? '' : def.obsolete, '') : null,
    subcategory: cleanSubcategory(def.subcategory),
    glyph: cleanGlyph(def.glyph),
  };
}

/**
 * Settings that can become inputs (linkable settings): never these types (a password would leave
 * its seal, code would be chosen by the data, a console is a choice of the project) nor `atStart`
 * (read only when the block starts). A definition turns others off with `linkable: false`.
 */
const UNLINKABLE_TYPES = new Set(['secret', 'code', 'console']);
const UNLINKABLE_KEYS = new Set(['atStart']);

/**
 * A block's settings as the IDE and project.js see them, each with `link`: the name of the input
 * that already sets it (its `input`, or an input with the same name as its key: shown with
 * «Collega» instead of a new port), 'port' (it becomes the input `$<key>` when the user links it),
 * or null (it cannot be linked). `portLabel`: a short name for that input.
 */
function describeConfig(def) {
  const inputs = new Set((def.inputs ?? []).map(p => p?.name));
  return plainList(def.config).map(c => {
    if (!c || typeof c !== 'object' || typeof c.key !== 'string') return c;
    const out = { ...c };
    const input = typeof c.input === 'string' && inputs.has(c.input) ? c.input : inputs.has(c.key) ? c.key : null;
    if (c.linkable === false || def.role) out.link = null;
    else if (input) out.link = input;
    else out.link = SETTING_KEY.test(c.key) && !UNLINKABLE_TYPES.has(c.type) && !UNLINKABLE_KEYS.has(c.key) ? 'port' : null;
    if (out.portLabel !== undefined) out.portLabel = cleanLabel(c.portLabel, c.key);
    delete out.input;
    return out;
  });
}

/** A setting's key that can be the name of its input (`$` + key, see project.js). */
const SETTING_KEY = /^[a-zA-Z][a-zA-Z0-9]{0,30}$/;

/** A component's definition: ports seen from the schema (inputs = the schema sets, outputs = the user does). */
function describeComponent(def, pack) {
  return {
    pack, type: def.type, version: def.version, category: String(def.category ?? 'other'), icon: def.icon ?? 'window',
    label: cleanLabel(def.label, def.type), container: def.container === true,
    inputs: plainList(def.inputs), outputs: plainList(def.outputs), props: plainList(def.props),
    grow: def.grow ? JSON.parse(JSON.stringify(def.grow)) : null, size: def.size ?? null,
    subcategory: cleanSubcategory(def.subcategory), glyph: cleanGlyph(def.glyph),
  };
}
