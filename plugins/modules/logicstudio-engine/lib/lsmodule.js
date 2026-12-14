import { compareVersions } from './registry.js';

/**
 * lsmodule.json: the manifest of a Logic Studio module (engine ≥ 2.0.0). A module is a folder with
 * this file and, as it says, blocks.js, components.js, docs/ and server.js:
 *
 *   {
 *     "name": "db",                                   a-z, 0-9 and «-», at most 41 characters
 *     "version": "2.0.0",
 *     "label": { "en": "SQL databases", "it": "Database SQL" },
 *     "description": { "en": "…", "it": "…" },        at most 300 characters each
 *     "icon": { "glyph": "database", "color": "#b7791f" },
 *     "category": "data",                             where the Marketplace lists it (CATEGORIES)
 *     "publisher": { "id": "gexylab", "name": "GexyLab" },
 *     "engine": ">=2.0.0",                            the engine versions it works with
 *     "dependencies": [{ "module": "core", "version": ">=2.0.0", "reason": "…" }],
 *     "replaces": ["logicstudio-db"],                 the kernel modules it takes the place of
 *     "types": ["db"],                                the prefixes of its blocks and components (db.query…)
 *     "blocks": "blocks.js", "components": "components.js", "docs": "docs",
 *     "server": "server.js",                          optional: runs in the kernel (actions, HTTP routes)
 *     "capabilities": ["net", "files"],               what it may do (shown before it is installed)
 *     "settings": [ … ], "defaultConfig": { … },      the administrators' settings (as module.json)
 *     "credits": [{ "name": "pg", "version": "8.23.1", "license": "MIT", "url": "…" }],
 *     "blockCount": 34, "componentCount": 0           written by the build
 *   }
 *
 * checkManifest(raw) → the manifest, cleaned, or throws an Error with an Italian message.
 */

export const CATEGORIES = ['base', 'math', 'signals', 'ui', 'charts', 'data', 'net', 'lilos', 'hardware', 'other'];
export const CAPABILITIES = ['net', 'files', 'notifications', 'events', 'hardware', 'processes'];
/** The kernel services a capability gives to server.js (ctx.service). */
export const SERVICES = { files: 'fs', notifications: 'notifications' };

const NAME = /^[a-z][a-z0-9-]{0,40}$/;
const VERSION = /^\d+\.\d+\.\d+(?:-[\w.]+)?$/;
const FILE = /^(?!.*\.\.)[\w.-]+(\/[\w.-]+){0,4}$/;
const COLOR = /^#[0-9a-fA-F]{6}$/;
const GLYPH = /^[a-z][a-z0-9-]{0,40}$/;
const RANGE = /^\s*(?:(>=|<=|>|<|=)?\s*\d+\.\d+\.\d+\s*)+$/;
const MAX_TEXT = 300;

const fail = message => { throw new Error(message); };

function text(value, field, max = MAX_TEXT, required = false) {
  if (value === undefined || value === null) return required ? fail(`lsmodule.json: manca ${field}`) : null;
  const entries = typeof value === 'string' ? [['en', value]] : value && typeof value === 'object' ? Object.entries(value) : fail(`lsmodule.json: ${field} non valido`);
  const out = {};
  for (const [lang, v] of entries) {
    if (!/^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$/.test(lang) || typeof v !== 'string') fail(`lsmodule.json: ${field}.${lang} non valido`);
    out[lang] = v.replace(/\s+/g, ' ').trim().slice(0, max);
  }
  if (!out.en) fail(`lsmodule.json: ${field} senza inglese (en)`);
  return out;
}

const file = (value, field) => {
  if (value === undefined || value === null) return null;
  return typeof value === 'string' && FILE.test(value) ? value : fail(`lsmodule.json: ${field} non è un percorso valido dentro il modulo`);
};

const list = (value, field, max = 50) => {
  if (value === undefined) return [];
  return Array.isArray(value) && value.length <= max ? value : fail(`lsmodule.json: ${field} deve essere una lista (al massimo ${max})`);
};

export function checkManifest(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) fail('lsmodule.json non è un oggetto');
  const name = NAME.test(raw.name ?? '') ? raw.name : fail(`lsmodule.json: nome non valido: ${raw.name}`);
  const version = VERSION.test(raw.version ?? '') ? raw.version : fail(`lsmodule.json: versione non valida: ${raw.version}`);
  const engine = raw.engine === undefined ? '>=2.0.0' : RANGE.test(raw.engine) ? raw.engine.trim() : fail('lsmodule.json: engine non valido (es. ">=2.0.0")');
  const dependencies = list(raw.dependencies, 'dependencies', 20).map(d => {
    if (!NAME.test(d?.module ?? '')) fail('lsmodule.json: una dipendenza senza modulo valido');
    if (d.version !== undefined && !RANGE.test(d.version)) fail(`lsmodule.json: versione della dipendenza ${d.module} non valida`);
    return { module: d.module, version: d.version?.trim() ?? null, reason: text(d.reason, `dipendenza ${d.module}`, 200) };
  });
  const capabilities = list(raw.capabilities, 'capabilities', CAPABILITIES.length).map(c => (CAPABILITIES.includes(c) ? c : fail(`lsmodule.json: capacità sconosciuta: ${c}`)));
  const icon = raw.icon && GLYPH.test(raw.icon.glyph ?? '') ? { glyph: raw.icon.glyph, color: COLOR.test(raw.icon.color ?? '') ? raw.icon.color : '#2da44e' } : { glyph: 'blocks', color: '#2da44e' };
  const settings = list(raw.settings, 'settings', 60).filter(s => s && typeof s.key === 'string' && /^[a-zA-Z][a-zA-Z0-9]{0,40}$/.test(s.key));
  const credits = list(raw.credits, 'credits', 100).filter(c => c && typeof c.name === 'string').map(c => ({
    name: String(c.name).slice(0, 100), version: c.version ? String(c.version).slice(0, 40) : null,
    license: c.license ? String(c.license).slice(0, 60) : null, url: typeof c.url === 'string' && /^https:\/\//.test(c.url) ? c.url.slice(0, 300) : null,
  }));
  const count = v => (Number.isInteger(v) && v >= 0 && v < 100_000 ? v : null);
  return {
    name, version, engine, dependencies, capabilities, icon, settings, credits,
    label: text(raw.label, 'label', 80, true),
    description: text(raw.description, 'description'),
    category: CATEGORIES.includes(raw.category) ? raw.category : 'other',
    publisher: raw.publisher && typeof raw.publisher.name === 'string' ? { id: String(raw.publisher.id ?? '').slice(0, 40), name: raw.publisher.name.slice(0, 80) } : null,
    replaces: list(raw.replaces, 'replaces', 10).filter(r => NAME.test(r ?? '')),
    types: list(raw.types, 'types', 20).filter(t => /^[a-z][a-z0-9]*$/.test(t ?? '')),
    blocks: file(raw.blocks, 'blocks'),
    components: file(raw.components, 'components'),
    docs: file(raw.docs, 'docs'),
    server: file(raw.server, 'server'),
    defaultConfig: raw.defaultConfig && typeof raw.defaultConfig === 'object' && !Array.isArray(raw.defaultConfig) ? JSON.parse(JSON.stringify(raw.defaultConfig)) : {},
    blockCount: count(raw.blockCount),
    componentCount: count(raw.componentCount),
  };
}

/** Whether `version` is in `range` (comparators separated by spaces: ">=2.0.0 <3.0.0"; a bare version is «=»). */
export function satisfies(version, range) {
  if (!range) return true;
  const parts = String(range).trim().match(/(>=|<=|>|<|=)?\s*\d+\.\d+\.\d+/g) ?? [];
  return parts.every(part => {
    const [, op = '=', v] = /^(>=|<=|>|<|=)?\s*(.+)$/.exec(part.trim());
    const c = compareVersions(version, v);
    return op === '>=' ? c >= 0 : op === '<=' ? c <= 0 : op === '>' ? c > 0 : op === '<' ? c < 0 : c === 0;
  });
}

/** What the Marketplace shows of a module (no paths of this computer). */
export function describe(m) {
  return {
    name: m.name, version: m.version, label: m.label, description: m.description, icon: m.icon, category: m.category,
    publisher: m.publisher, engine: m.engine, dependencies: m.dependencies, replaces: m.replaces, types: m.types,
    capabilities: m.capabilities, credits: m.credits, hasSettings: m.settings.length > 0, hasServer: !!m.server,
    blockCount: m.blockCount, componentCount: m.componentCount,
  };
}
