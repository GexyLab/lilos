import { fs, Emitter, notifications } from '@lilos/sdk';
import { LogicSchema, LogicProject, LOGIC_FORMATS, LOGIC_EXTENSIONS } from './lib/model.js';
import { t } from './i18n.js';
import { projectType } from './projectTypes.js';

/**
 * Templates of Logic Studio: a schema, a part of a schema (blocks and groups), a window, a part of a
 * window (a component with what is inside it) or a whole project, saved to be used again. Each one
 * is a file .lstpl (JSON, format lilos-lstpl/1) in ~/Logic Studio/Template/, in a subfolder for its
 * category (one level). The same objects are what the IDE's clipboard holds (clipboard.js).
 *
 *   { format, kind, name, description, saved, uses: { package: version }, preview: 'data:image/svg+xml,…',
 *     content,              fragment / schema: a fragment (LogicSchema.extract); window: a .lsui;
 *                           windowPart: a component; project: { project, schemas: { path: lsch },
 *                           windows: { path: lsui } } (project.app.runs: its type, projectTypes.js)
 *     consoles: [{ id, name, color }]   the consoles its blocks and components write to
 *     resources: { 'risorse/…': base64 }   the files of risorse/ it uses (window, windowPart, project)
 *     texts: { lang: { text: translation } } }   the translations of its windows' texts
 *
 * The passwords of the blocks (settings of type 'secret', sealed for the user on this lilOS) never
 * go into a template: forSaving() takes them away. When a template (or what was copied) is used,
 * adapt*() fits it to the project it arrives in: objects of components, consoles, windows opened
 * by buttons, resources, translations; what changed is told in a notification (tell()).
 */

export const TEMPLATE_FOLDER = 'Template';
export const KINDS = Object.freeze(['fragment', 'schema', 'window', 'windowPart', 'project']);
const MAX_RESOURCES = 10 * 1024 * 1024;   // the files of risorse/ a template carries, together
const MAX_FILE = 64 * 1024 * 1024;        // a .lstpl read from disk
const plain = v => !!v && typeof v === 'object' && !Array.isArray(v);
const clone = v => JSON.parse(JSON.stringify(v));
const SAFE_PART = /^[^/\\:*?"<>|\u0000-\u001f]{1,120}$/;
const MAX_RESOURCES_TEXT = Math.ceil(MAX_RESOURCES / 3) * 4;   // the same, as base64
const BAD_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const safeKey = k => typeof k === 'string' && !BAD_KEYS.has(k);
/** An object of untrusted keys, without the keys that reach Object.prototype: a plain object with no prototype-ish keys. */
const safeEntries = (obj, keep) => Object.fromEntries(Object.entries(obj).filter(([k, v]) => safeKey(k) && keep(k, v)));
/** A sealed secret of a block (lib/secrets.js of logicstudio-engine): 'ls1:…'. */
const SEALED = /^ls\d+:/;

// ------------------------------------------------------------------ the file

/** A template from a file's text (or object), checked: throws when it is not one. */
export function parseTemplate(json) {
  const raw = typeof json === 'string' ? JSON.parse(json) : json;
  if (!plain(raw) || raw.format !== LOGIC_FORMATS.template || !KINDS.includes(raw.kind)) throw new Error(t('tpl.notTemplate'));
  const name = String(raw.name ?? '').trim().slice(0, 80);
  if (!name) throw new Error(t('tpl.notTemplate'));
  const out = {
    format: LOGIC_FORMATS.template, kind: raw.kind, name,
    description: typeof raw.description === 'string' ? raw.description.slice(0, 500) : '',
    saved: typeof raw.saved === 'string' ? raw.saved : null,
    uses: plain(raw.uses) ? safeEntries(raw.uses, (k, v) => typeof v === 'string') : {},
    preview: typeof raw.preview === 'string' && raw.preview.startsWith('data:image/svg+xml') ? raw.preview : null,
    content: plain(raw.content) ? raw.content : {},
    consoles: Array.isArray(raw.consoles) ? raw.consoles.filter(c => plain(c) && typeof c.id === 'string').map(c => ({ id: c.id, name: String(c.name ?? c.id).slice(0, 60), ...(typeof c.color === 'string' && { color: c.color }) })) : [],
    resources: plain(raw.resources) ? safeEntries(raw.resources, (k, v) => safeResource(k) && typeof v === 'string') : {},
    texts: plain(raw.texts) ? safeEntries(raw.texts, (k, v) => plain(v)) : {},
  };
  for (const [lang, table] of Object.entries(out.texts)) out.texts[lang] = safeEntries(table, (k, v) => typeof v === 'string');
  if (Object.values(out.resources).reduce((n, v) => n + v.length, 0) > MAX_RESOURCES_TEXT) throw new Error(t('tpl.tooBig'));
  return out;
}

/** A path of risorse/ that may be written: no '..', no empty or odd parts. */
function safeResource(path) {
  const parts = String(path).split('/');
  return parts.length >= 2 && parts[0] === 'risorse' && parts.slice(1).every(p => p !== '.' && p !== '..' && SAFE_PART.test(p));
}

/** A path of a schema or window of a project template: in schemi/ or ui/, with the right extension. */
function safeElement(path, kind) {
  const [folder, ext] = kind === 'schemas' ? ['schemi', LOGIC_EXTENSIONS.schema] : ['ui', LOGIC_EXTENSIONS.window];
  const parts = String(path).split('/');
  return parts.length >= 2 && parts[0] === folder && parts.slice(1).every(p => p !== '.' && p !== '..' && SAFE_PART.test(p)) && parts.at(-1).toLowerCase().endsWith(`.${ext}`);
}

export const templateText = tpl => `${JSON.stringify(tpl, null, 2)}\n`;

/** A .lstpl of the home, read and checked (at most MAX_FILE): throws when it is not one. */
export async function readTemplateFile(id) {
  const node = fs.get(id);
  if (!node) throw new Error(t('tpl.gone'));
  if ((node.size ?? 0) > MAX_FILE) throw new Error(t('tpl.tooBig'));
  return parseTemplate(await fs.read(id));
}

// ------------------------------------------------------------------ the store

/**
 * The user's templates: ~/Logic Studio/Template and its subfolders (categories). One for all the
 * IDE windows of the page; 'change' when the list changed (a file saved, renamed, removed…).
 */
class TemplateStore extends Emitter {
  #items = [];          // [{ id, kind, name, description, category, saved, uses, preview, runs (projects: their type) }]
  #cache = new Map();   // node id → { stamp, meta }
  #loading = null;
  #timer = null;
  #watching = false;

  get items() { return this.#items; }

  /** The folder of the templates (made when `create`), or null. */
  folder(create = false) {
    const base = childNamed(fs.root, t('new.folder')) ?? (create ? fs.create(fs.root, { type: 'folder', name: t('new.folder') }) : null);
    if (!base) return null;
    return (childNamed(base.id, TEMPLATE_FOLDER) ?? (create ? fs.create(base.id, { type: 'folder', name: TEMPLATE_FOLDER }) : null))?.id ?? null;
  }

  /** The categories: the subfolders of the templates' folder. */
  categories() {
    const folder = this.folder();
    return folder ? fs.children(folder).filter(n => n.type === 'folder').map(n => n.name).sort((a, b) => a.localeCompare(b)) : [];
  }

  /** Reads the list again (the files changed meanwhile are read again, the others come from the cache). */
  refresh() {
    this.#watch();
    this.#loading ??= this.#load().finally(() => { this.#loading = null; });
    return this.#loading;
  }

  async #load() {
    const folder = this.folder();
    const found = [];
    const scan = (id, category) => {
      for (const n of fs.children(id)) {
        if (n.type === 'folder' && !category) scan(n.id, n.name);
        else if (n.type === 'file' && n.name.toLowerCase().endsWith(`.${LOGIC_EXTENSIONS.template}`)) found.push({ node: n, category });
      }
    };
    if (folder) scan(folder, null);
    const items = [];
    for (const { node, category } of found) {
      const stamp = `${node.modified ?? ''}:${node.size ?? ''}`;
      let meta = this.#cache.get(node.id)?.stamp === stamp ? this.#cache.get(node.id).meta : null;
      if (!meta) {
        try {
          if ((node.size ?? 0) > MAX_FILE) throw new Error('too big');
          const tpl = parseTemplate(await fs.read(node.id));
          meta = { kind: tpl.kind, name: tpl.name, description: tpl.description, saved: tpl.saved, uses: tpl.uses, preview: tpl.preview, runs: tpl.kind === 'project' ? projectType(tpl.content.project) : null };
        } catch {
          meta = { broken: true, kind: null, name: node.name.replace(/\.lstpl$/i, ''), description: '', saved: null, uses: {}, preview: null, runs: null };
        }
        this.#cache.set(node.id, { stamp, meta });
      }
      items.push({ id: node.id, category, file: node.name, ...meta });
    }
    items.sort((a, b) => a.name.localeCompare(b.name));
    this.#items = items;
    this.emit('change');
    return items;
  }

  /** The templates of some kinds (not the unreadable ones). */
  list(kinds = KINDS) { return this.#items.filter(it => !it.broken && kinds.includes(it.kind)); }

  get(id) { return this.#items.find(it => it.id === id) ?? null; }

  async read(id) { return readTemplateFile(id); }

  /** The template with that name in that category ('' or null: none), or null. */
  find(name, category = null) {
    const n = String(name).trim().toLowerCase();
    return this.#items.find(it => (it.category ?? '') === (category ?? '') && it.name.toLowerCase() === n) ?? null;
  }

  /** Saves a template in a category (made if missing); `replace`: the node of the one it takes the place of. Returns the node id. */
  async save(tpl, category = null, { replace = null } = {}) {
    const folder = this.#categoryFolder(category, true);
    let id = replace && fs.get(replace) ? replace : null;
    if (id && fs.get(id).parent !== folder) { fs.trash([id]); id = null; }
    if (!id) id = fs.create(folder, { type: 'file', name: fs.uniqueName(folder, `${fileBase(tpl.name)}.${LOGIC_EXTENSIONS.template}`) }).id;
    else if (fs.get(id).name !== `${fileBase(tpl.name)}.${LOGIC_EXTENSIONS.template}`) fs.rename(id, fs.uniqueName(folder, `${fileBase(tpl.name)}.${LOGIC_EXTENSIONS.template}`, id));
    await fs.write(id, templateText(tpl));
    await this.refresh();
    return id;
  }

  /** Changes name and description of a template (its file follows the name). */
  async update(id, { name, description }) {
    const tpl = await this.read(id);
    if (typeof name === 'string' && name.trim()) tpl.name = name.trim().slice(0, 80);
    if (typeof description === 'string') tpl.description = description.slice(0, 500);
    const node = fs.get(id);
    const want = `${fileBase(tpl.name)}.${LOGIC_EXTENSIONS.template}`;
    if (node.name !== want) fs.rename(id, fs.uniqueName(node.parent, want, id));
    await fs.write(id, templateText(tpl));
    await this.refresh();
  }

  /** Moves a template to another category ('' or null: none). */
  async move(id, category) {
    const folder = this.#categoryFolder(category, true);
    const node = fs.get(id);
    if (!node || node.parent === folder) return;
    const name = fs.uniqueName(folder, node.name);
    fs.move(id, folder);
    if (fs.get(id).name !== name) fs.rename(id, name);
    await this.refresh();
  }

  /** To the trash. */
  async remove(id) {
    fs.trash([id]);
    await this.refresh();
  }

  /** A copy of a .lstpl from elsewhere among the templates (no category). Returns the new node id. */
  async import(fileId) {
    const tpl = await readTemplateFile(fileId);
    return this.save(tpl, null);
  }

  /** Whether a node is inside the templates' folder. */
  isInside(id) {
    const folder = this.folder();
    return !!folder && fs.isInside(id, folder);
  }

  #categoryFolder(category, create) {
    const root = this.folder(create);
    const name = fs.cleanName(String(category ?? '').trim()).slice(0, 60);
    if (!name) return root;
    return (childNamed(root, name) ?? (create ? fs.create(root, { type: 'folder', name }) : null))?.id ?? root;
  }

  /** Follows the files: a change under the templates' folder reads the list again, a little later. */
  #watch() {
    if (this.#watching) return;
    this.#watching = true;
    fs.on('change', e => {
      const folder = this.folder();
      const id = e?.node?.id ?? null;
      const touches = !folder ? (e?.node?.name === TEMPLATE_FOLDER) : (id && (id === folder || fs.isInside(id, folder) || this.#items.some(it => it.id === id))) || (e?.parent && (e.parent === folder || fs.isInside(e.parent, folder)));
      if (!touches) return;
      clearTimeout(this.#timer);
      this.#timer = setTimeout(() => this.refresh(), 250);
    });
  }
}

export const templates = new TemplateStore();

function childNamed(parentId, name) {
  return parentId ? fs.children(parentId).find(n => n.name.toLowerCase() === String(name).toLowerCase()) ?? null : null;
}

const fileBase = name => fs.cleanName(String(name)).slice(0, 80) || 'template';

// ------------------------------------------------------------------ making templates

/** The packages a list of block / component types comes from: { name: version }. */
function usesOf(studio, types) {
  const out = {};
  for (const type of new Set(types)) {
    const pack = (studio.catalog?.packages ?? []).find(p => p.blocks.some(b => b.type === type) || p.components.some(c => c.type === type));
    if (pack) out[pack.name] = pack.version;
    else out[type.split('.')[0]] = '';
  }
  return out;
}

/** The fields of a definition of a type ('secret', 'console', 'resource', 'action'). */
const blockFields = (studio, b, type) => (studio.blockDef(b.type)?.config ?? []).filter(c => c.type === type);
const propFields = (studio, n, type) => (studio.componentDef(n.type)?.props ?? []).filter(p => p.type === type);

/**
 * The keys of a block's settings that are passwords: those of type 'secret', and any value sealed by
 * the engine ('ls1:…'), so a block of a package not installed keeps none either.
 */
export function secretKeys(studio, b) {
  const keys = new Set(blockFields(studio, b, 'secret').filter(f => b.config?.[f.key]).map(f => f.key));
  for (const [k, v] of Object.entries(b.config ?? {})) if (typeof v === 'string' && SEALED.test(v)) keys.add(k);
  return [...keys];
}

/** Takes the passwords out of the blocks of a fragment, in place: how many blocks had some. */
export function stripSecrets(studio, blocks) {
  let n = 0;
  for (const b of blocks ?? []) {
    const keys = secretKeys(studio, b);
    for (const k of keys) delete b.config[k];
    if (keys.length) n++;
  }
  return n;
}

/** The consoles of the project (or of a schema alone). */
function consoleList(studio, schemaDoc = null) {
  return studio.ws?.project?.data.consoles.list ?? schemaDoc?.data.consoles?.list ?? [{ id: 'main', name: t('console.main') }];
}

/** The consoles the blocks and components use: [{ id, name, color }]. */
function usedConsoles(studio, blocks = [], nodes = [], schemaDoc = null) {
  const ids = new Set();
  for (const b of blocks) for (const f of blockFields(studio, b, 'console')) ids.add(b.config?.[f.key] ?? f.default ?? 'main');
  for (const n of nodes) for (const p of propFields(studio, n, 'console')) ids.add(n.props?.[p.key] ?? p.default ?? 'main');
  const list = consoleList(studio, schemaDoc);
  return [...ids].filter(Boolean).map(id => list.find(c => c.id === id) ?? { id, name: id });
}

const walkNodes = (node, fn) => { fn(node); (node.children ?? []).forEach(c => walkNodes(c, fn)); };
const nodesOf = node => { const out = []; walkNodes(node, n => out.push(n)); return out; };

/** The files of risorse/ the components use, as base64 (at most MAX_RESOURCES together): { resources, left } (left: paths left out). */
async function resourcesOf(studio, nodes) {
  const ws = studio.ws;
  const paths = new Set();
  for (const n of nodes) for (const p of propFields(studio, n, 'resource')) { const v = n.props?.[p.key]; if (typeof v === 'string' && v) paths.add(v.replace(/^\/+/, '')); }
  return readResources(ws, [...paths]);
}

async function readResources(ws, paths) {
  const resources = {};
  const left = [];
  let total = 0;
  for (const path of paths) {
    const node = ws?.nodeAt?.(path);
    if (!node || node.type !== 'file' || !safeResource(path)) continue;
    const blob = await fs.readBlob(node.id);
    if (total + blob.size > MAX_RESOURCES) { left.push(path); continue; }
    total += blob.size;
    resources[path] = await toBase64(blob);
  }
  return { resources, left };
}

/** The translations of the project for the texts of some components. */
function textsOf(studio, nodes) {
  const all = studio.ws?.project?.data.texts ?? {};
  const used = new Set();
  for (const n of nodes) for (const v of Object.values(n.props ?? {})) if (typeof v === 'string' && v) used.add(v);
  const out = {};
  for (const [lang, table] of Object.entries(all)) {
    const picked = Object.fromEntries(Object.entries(table ?? {}).filter(([k]) => used.has(k)));
    if (Object.keys(picked).length) out[lang] = picked;
  }
  return out;
}

function base(kind, name, description, content, extra = {}) {
  return { format: LOGIC_FORMATS.template, kind, name: String(name).trim().slice(0, 80), description: String(description ?? '').slice(0, 500), saved: new Date().toISOString(), uses: {}, preview: null, content, consoles: [], resources: {}, texts: {}, ...extra };
}

/**
 * A template (or a clipboard item) from a fragment of a schema. secrets: false takes the passwords
 * away (templates, the text of the system clipboard). Returns { tpl, removed } (passwords taken away).
 */
export function fragmentTemplate(studio, fragment, { kind = 'fragment', name = '', description = '', schemaDoc = null, secrets = false } = {}) {
  const content = clone(fragment);
  const removed = secrets ? 0 : stripSecrets(studio, content.blocks);
  const tpl = base(kind, name, description, content, {
    uses: usesOf(studio, content.blocks.map(b => b.type)),
    consoles: usedConsoles(studio, content.blocks, [], schemaDoc),
    preview: schemaPreview(content),
  });
  return { tpl, removed };
}

/** A template (or a clipboard item) from a component of a window with what is inside it, or from a whole window (kind 'window', `node` its .lsui). */
export async function windowTemplate(studio, data, { kind = 'windowPart', name = '', description = '' } = {}) {
  const content = clone(data);
  const nodes = kind === 'window' ? nodesOf(content.root) : nodesOf(content);
  const { resources, left } = await resourcesOf(studio, nodes);
  const tpl = base(kind, name, description, content, {
    uses: usesOf(studio, nodes.map(n => n.type)),
    consoles: usedConsoles(studio, [], nodes),
    resources, texts: textsOf(studio, nodes),
    preview: windowPreview(kind === 'window' ? content.root : content),
  });
  return { tpl, left };
}

/** A template of the whole project open: its schemas and windows as they are now (saved or not), risorse/. */
export async function projectTemplate(studio, { name = '', description = '' } = {}) {
  const ws = studio.ws;
  const project = ws.project.toJSON();
  project.app = { id: null, glyph: null, color: null, runs: projectType(project) };
  const schemas = {}, windows = {};
  const types = [];
  let removed = 0;
  for (const path of Object.values(project.schemas)) {
    const data = (await ws.doc(path)).toJSON();
    removed += stripSecrets(studio, data.blocks);
    types.push(...data.blocks.map(b => b.type));
    schemas[path] = data;
  }
  const nodes = [];
  for (const path of Object.values(project.windows)) {
    const data = (await ws.doc(path)).toJSON();
    nodes.push(...nodesOf(data.root));
    windows[path] = data;
  }
  types.push(...nodes.map(n => n.type));
  // risorse/ whole
  const folder = ws.groups.find(g => g.key === 'resources')?.folder;
  const paths = [];
  const walk = id => { for (const n of fs.children(id)) { if (n.type === 'folder') walk(n.id); else paths.push(ws.relative(n.id)); } };
  if (folder) walk(folder);
  const { resources, left } = await readResources(ws, paths);
  const tpl = base('project', name, description, { project, schemas, windows }, {
    uses: usesOf(studio, types), resources, preview: projectPreview(project),
  });
  return { tpl, removed, left };
}

// ------------------------------------------------------------------ previews (small SVG drawings)

const svgUri = body => `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 100">${body}</svg>`)}`;

/** The blocks of a fragment, as boxes. */
export function schemaPreview(fragment) {
  const blocks = fragment?.blocks ?? [];
  if (!blocks.length) return svgUri('');
  const x0 = Math.min(...blocks.map(b => b.x)), y0 = Math.min(...blocks.map(b => b.y));
  const x1 = Math.max(...blocks.map(b => b.x + 150)), y1 = Math.max(...blocks.map(b => b.y + 60));
  const k = Math.min(150 / Math.max(1, x1 - x0), 90 / Math.max(1, y1 - y0), 0.5);
  const ox = (160 - (x1 - x0) * k) / 2, oy = (100 - (y1 - y0) * k) / 2;
  const pos = new Map(blocks.map(b => [b.id, [ox + (b.x - x0) * k, oy + (b.y - y0) * k]]));
  const w = 130 * k, hgt = 40 * k;
  const lines = (fragment.links ?? []).filter(l => pos.has(l.from[0]) && pos.has(l.to[0])).map(l => {
    const [ax, ay] = pos.get(l.from[0]), [bx, by] = pos.get(l.to[0]);
    return `<path d="M${(ax + w).toFixed(1)} ${(ay + hgt / 2).toFixed(1)}L${bx.toFixed(1)} ${(by + hgt / 2).toFixed(1)}" stroke="#7aa2f7" stroke-width="1"/>`;
  });
  const boxes = blocks.map(b => { const [x, y] = pos.get(b.id); return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${hgt.toFixed(1)}" rx="2" fill="#fff" stroke="#9aa1ad"/>`; });
  return svgUri(lines.join('') + boxes.join(''));
}

/** The components of a window (or of a container), as nested boxes: columns stack, rows go side by side. */
export function windowPreview(root) {
  const out = [];
  const draw = (node, x, y, w, hgt, depth) => {
    const kids = node.children ?? [];
    const container = Array.isArray(node.children);
    out.push(`<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${hgt.toFixed(1)}" rx="2" fill="${container ? 'none' : node.type === 'ui.button' ? '#3b6ef5' : '#fff'}" stroke="${container ? '#c3cad4' : '#9aa1ad'}"${container ? ' stroke-dasharray="2 1.5"' : ''}/>`);
    if (!kids.length || depth > 6) return;
    const row = node.type === 'ui.row';
    const pad = 3, n = kids.length;
    const cw = row ? (w - pad * (n + 1)) / n : w - pad * 2;
    const ch = row ? hgt - pad * 2 : Math.min(18, (hgt - pad * (n + 1)) / n);
    kids.forEach((c, i) => draw(c, row ? x + pad + i * (cw + pad) : x + pad, row ? y + pad : y + pad + i * (ch + pad), Math.max(2, cw), Math.max(2, ch), depth + 1));
  };
  draw(root, 4, 4, 152, 92, 0);
  return svgUri(out.join(''));
}

/** A project: its schemas and windows as boxes in a row each. */
function projectPreview(project) {
  const s = Object.keys(project.schemas ?? {}).slice(0, 6), w = Object.keys(project.windows ?? {}).slice(0, 6);
  const box = (i, n, y, fill) => { const bw = Math.min(40, (150 - 6 * (n - 1)) / Math.max(1, n)); return `<rect x="${(5 + i * (bw + 6)).toFixed(1)}" y="${y}" width="${bw.toFixed(1)}" height="30" rx="3" fill="${fill}" stroke="#9aa1ad"/>`; };
  return svgUri([...s.map((_, i) => box(i, s.length, 14, '#fff')), ...w.map((_, i) => box(i, w.length, 56, '#e8eefe'))].join(''));
}

// ------------------------------------------------------------------ using templates (and what was copied)

/**
 * Fits a fragment to the schema it goes into (in place), and returns what changed, as texts:
 * - the object of a component (core.component) whose window or component is not in this project,
 *   or whose component has its object here already, gets them empty, to choose again;
 * - a block that writes to a console the project does not have writes to one with the same name,
 *   else to the main one;
 * - the blocks of packages that are not installed are told.
 */
export function adaptFragment(studio, schemaDoc, fragment, consoles = []) {
  const notes = [];
  const ws = studio.ws;
  const project = ws?.project?.data ?? null;
  const taken = new Set();
  for (const b of schemaDoc?.data.blocks ?? []) {
    if (studio.blockDef(b.type)?.role === 'component' && b.config?.component) taken.add(`${b.config.window}\u0000${b.config.component}`);
  }
  let cleared = 0;
  for (const b of fragment.blocks) {
    if (studio.blockDef(b.type)?.role !== 'component') continue;
    b.config ??= {};
    const win = b.config.window;
    const path = project && safeKey(win) && Object.hasOwn(project.windows, win) ? project.windows[win] : null;
    const doc = path ? ws.loaded(path) : null;
    const key = `${win}\u0000${b.config.component}`;
    if (!path) { if (win || b.config.component) cleared++; b.config.window = ''; b.config.component = ''; continue; }
    if (b.config.component && (taken.has(key) || (doc && !doc.find(b.config.component)))) { b.config.component = ''; cleared++; continue; }
    if (b.config.component) taken.add(key);
  }
  if (cleared) notes.push(t('tpl.note.components', { n: cleared }));
  const moved = mapConsoles(studio, fragment.blocks, consoles, schemaDoc, (b, f) => b.config?.[f.key] ?? f.default, (b, f, v) => { (b.config ??= {})[f.key] = v; }, blockFields);
  if (moved.length) notes.push(t('tpl.note.consoles', { list: moved.join(', ') }));
  const missing = [...new Set(fragment.blocks.filter(b => !studio.blockDef(b.type)).map(b => b.type.split('.')[0]))];
  if (missing.length) notes.push(t('tpl.note.missing', { list: missing.join(', ') }));
  return notes;
}

/**
 * The consoles used that the project does not have: to the one with the same name, else to the
 * main one. Returns the names of the consoles moved to the main one.
 */
function mapConsoles(studio, items, consoles, schemaDoc, get, set, fields) {
  const here = consoleList(studio, schemaDoc);
  const moved = new Set();
  for (const it of items) {
    for (const f of fields(studio, it, 'console')) {
      const id = get(it, f);
      if (!id || here.some(c => c.id === id && (c.name === (consoles.find(x => x.id === id)?.name ?? c.name)))) continue;
      const name = consoles.find(x => x.id === id)?.name ?? id;
      const same = here.find(c => c.name === name);
      set(it, f, same?.id ?? 'main');
      if (!same) moved.add(name);
    }
  }
  return [...moved];
}

/**
 * Fits a component (with what is inside it) to the window and project it goes into, in place:
 * buttons that open a window the project does not have do nothing; consoles as for the blocks;
 * the files of risorse/ it carries are written to the project (the same file already there is used,
 * another file with that name gets a new name) and its translations added. Returns the notes.
 */
export async function adaptComponent(studio, node, tpl, { windowName = null } = {}) {
  const notes = [];
  const ws = studio.ws;
  const nodes = nodesOf(node);
  const windows = ws?.project?.data.windows ?? {};
  let actions = 0;
  for (const n of nodes) {
    for (const p of propFields(studio, n, 'action')) {
      const a = n.props?.[p.key];
      if (a?.kind === 'open' && (!safeKey(a.window) || !Object.hasOwn(windows, a.window) || a.window === windowName)) { n.props[p.key] = { kind: 'none' }; actions++; }
    }
  }
  if (actions) notes.push(t('tpl.note.actions', { n: actions }));
  const moved = mapConsoles(studio, nodes, tpl.consoles ?? [], null, (n, p) => n.props?.[p.key] ?? p.default, (n, p, v) => { (n.props ??= {})[p.key] = v; }, propFields);
  if (moved.length) notes.push(t('tpl.note.consoles', { list: moved.join(', ') }));
  const renamed = await installResources(ws, tpl.resources ?? {});
  for (const n of nodes) {
    for (const p of propFields(studio, n, 'resource')) {
      const v = n.props?.[p.key];
      if (typeof v === 'string' && renamed.has(v.replace(/^\/+/, ''))) n.props[p.key] = renamed.get(v.replace(/^\/+/, ''));
    }
  }
  if (!ws?.project && Object.keys(tpl.resources ?? {}).length) notes.push(t('tpl.note.noResources'));
  addTexts(ws, tpl.texts);
  const missing = [...new Set(nodes.filter(n => n.id !== 'root' && !studio.componentDef(n.type)).map(n => n.type.split('.')[0]))];
  if (missing.length) notes.push(t('tpl.note.missing', { list: missing.join(', ') }));
  return notes;
}

/** Writes the files of a template into risorse/ of the project open: old path → path used (only those that changed). */
async function installResources(ws, resources) {
  const out = new Map();
  if (!ws?.project) return out;
  for (const [path, b64] of Object.entries(resources)) {
    if (!safeResource(path)) continue;
    const bytes = fromBase64(b64);
    const parts = path.split('/');
    let folder = ws.folder;
    for (const part of parts.slice(0, -1)) folder = (childNamed(folder, part) ?? fs.create(folder, { type: 'folder', name: part })).id;
    const name = parts.at(-1);
    const existing = childNamed(folder, name);
    if (existing?.type === 'file') {
      const same = await fs.readBlob(existing.id).then(b => b.arrayBuffer()).then(buf => equalBytes(new Uint8Array(buf), bytes)).catch(() => false);
      if (same) continue;
    }
    const finalName = existing ? fs.uniqueName(folder, name) : name;
    const node = fs.create(folder, { type: 'file', name: finalName });
    await fs.write(node.id, bytes);
    if (finalName !== name) out.set(path, [...parts.slice(0, -1), finalName].join('/'));
  }
  return out;
}

/** Adds translations to the project: the texts it has already keep theirs. */
function addTexts(ws, texts) {
  const project = ws?.project;
  if (!project || !plain(texts) || !Object.keys(texts).length) return;
  const now = clone(project.data.texts ?? {});
  let changed = false;
  for (const [lang, table] of Object.entries(texts)) {
    if (!safeKey(lang) || !plain(table)) continue;
    if (!Object.hasOwn(now, lang) || !plain(now[lang])) now[lang] = {};
    for (const [k, v] of Object.entries(table)) if (safeKey(k) && typeof v === 'string' && !Object.hasOwn(now[lang], k)) { now[lang][k] = v; changed = true; }
  }
  if (changed) { project.setTexts(now); ws.save(project).catch(() => {}); }
}

/** Tells what changed in a notification (nothing to tell: nothing sent). */
export function tell(notes, level = 'warning') {
  const list = (notes ?? []).filter(Boolean);
  if (!list.length) return;
  notifications.send({ app: 'logicstudio', text: list.join(' '), level }).catch(() => {});
}

/**
 * A new project from a template: <parent>/<name>/ with its .lsproj, schemi/, ui/ and risorse/ as
 * the template has them. Returns the id of the .lsproj.
 */
export async function createProjectFrom(parentId, name, tpl) {
  const clean = fs.cleanName(String(name ?? ''));
  if (!clean) throw new Error(t('ws.noName'));
  const folderName = fs.uniqueName(parentId, clean);
  const folder = fs.create(parentId, { type: 'folder', name: folderName });
  for (const g of ['schemi', 'ui', 'risorse']) fs.create(folder.id, { type: 'folder', name: g });
  const c = tpl.content ?? {};
  const project = LogicProject.parse({ ...(plain(c.project) ? c.project : {}), format: LOGIC_FORMATS.project });
  const write = async (path, text) => {
    const parts = path.split('/');
    let id = folder.id;
    for (const part of parts.slice(0, -1)) id = (childNamed(id, part) ?? fs.create(id, { type: 'folder', name: part })).id;
    const node = fs.create(id, { type: 'file', name: parts.at(-1) });
    await fs.write(node.id, text);
  };
  const keep = { schemas: {}, windows: {} };
  for (const [kind, key] of [['schemas', 'schemas'], ['windows', 'windows']]) {
    const files = plain(c[key]) ? c[key] : {};
    for (const [elName, path] of Object.entries(project.data[kind])) {
      if (!safeElement(path, kind) || !plain(files[path])) continue;
      await write(path, `${JSON.stringify(files[path], null, 2)}\n`);
      keep[kind][elName] = path;
    }
  }
  for (const [path, b64] of Object.entries(tpl.resources ?? {})) if (safeResource(path)) await write(path, fromBase64(b64));
  project.edit('init', data => {
    data.name = folderName;
    data.schemas = keep.schemas;
    data.windows = keep.windows;
    if (!(data.main in data.windows)) data.main = Object.keys(data.windows)[0] ?? null;
    data.app = { id: null, glyph: null, color: null, runs: projectType(data) };
  }, { record: false });
  const projFile = fs.create(folder.id, { type: 'file', name: `${folderName}.${LOGIC_EXTENSIONS.project}` });
  await fs.write(projFile.id, project.toText());
  return projFile.id;
}

/** A fragment from a template of a schema or of a part of a schema, checked. */
export const templateFragment = tpl => LogicSchema.fragment(tpl.content);

// ------------------------------------------------------------------ bytes

async function toBase64(blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

function fromBase64(b64) {
  try {
    const s = atob(String(b64));
    const out = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
    return out;
  } catch { return new Uint8Array(0); }
}

function equalBytes(a, b) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}
