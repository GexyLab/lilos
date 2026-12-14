import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { isAbsolute, join, sep } from 'node:path';
import { promisify } from 'node:util';
import { checkManifest, describe } from './lsmodule.js';
import { compareVersions } from './registry.js';

const run = promisify(execFile);

/**
 * Where the Logic Studio modules come from: a folder of a git repository (a source). The engine
 * reads it itself with the computer's git (lilOS needs git anyway for its AppStore): a shallow,
 * sparse copy of only that folder, at the newest version tag of the repository (vX.Y.Z), else at
 * its default branch. The credentials git already has work for private repositories.
 *
 *   source { id, name, url, path, enabled }   url: https://…, ssh://…, git@… or (development) the
 *                                             absolute path of a repository on this computer
 *
 * The folder has catalog.json, { name, format: 1, modules: ['core', 'db', …] }, and a folder per
 * module with its lsmodule.json (lsmodule.js).
 *
 * In development (a lilOS run from its sources, LILOS_DEV_REPOSITORY set by the kernel) the
 * official repository is read from that repository on this computer instead, as the AppStore does.
 */

export const OFFICIAL_URL = 'https://github.com/gexylab/lilos-plugins-official';
export const DEFAULT_SOURCE = Object.freeze({ id: 'gexylab', name: 'GexyLab', url: 'https://github.com/GexyLab/lilos-plugins-official', path: 'logicstudio-modules', enabled: true });

const CACHE_MS = 5 * 60_000;
const GIT_TIMEOUT = 180_000;
const MAX_CATALOG = 256 << 10;
const MAX_MODULES = 300;
const URL_OK = /^(https:\/\/[\w.-]+(:\d+)?\/[\w./~-]+|ssh:\/\/[\w.@-]+(:\d+)?\/[\w./~-]+|git@[\w.-]+:[\w./~-]+)$/;
const PATH_OK = /^(?!.*\.\.)[\w.-]+(\/[\w.-]+){0,6}$/;

export const normalizeUrl = url => String(url).trim().replace(/\.git$/i, '').replace(/\/+$/, '').toLowerCase();

/** A source as kept: checked, or throws an Error with an Italian message. A local path only in development. */
export function cleanSource(raw, { allowLocal = false } = {}) {
  const url = String(raw?.url ?? '').trim();
  const local = isAbsolute(url);
  if (!URL_OK.test(url) && !(local && allowLocal)) throw new Error('Indirizzo della fonte non valido: serve un repository git (https://…, ssh://… o git@…)');
  const path = String(raw?.path ?? 'logicstudio-modules').trim().replace(/^\/+|\/+$/g, '');
  if (!PATH_OK.test(path)) throw new Error('Cartella della fonte non valida');
  const name = String(raw?.name ?? '').replace(/\s+/g, ' ').trim().slice(0, 60) || url.split('/').slice(-1)[0];
  return { id: String(raw?.id ?? ''), name, url: local ? url.split(sep).join('/') : url, path, enabled: raw?.enabled !== false };
}

/** Where a url is read from: the development repository for the official one, when there is one. */
function readFrom(url) {
  const dev = process.env.LILOS_DEV_REPOSITORY;
  return dev && normalizeUrl(url) === OFFICIAL_URL ? dev.split(sep).join('/') : url;
}

async function git(args, cwd) {
  try {
    const { stdout } = await run('git', args, { cwd, timeout: GIT_TIMEOUT, windowsHide: true, maxBuffer: 8 << 20, env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } });
    return stdout;
  } catch (err) {
    if (err.code === 'ENOENT') throw new Error('git non è installato sul computer di lilOS: serve per scaricare i moduli');
    throw new Error(`git: ${String(err.stderr || err.message).trim().split('\n').slice(-1)[0].slice(0, 300)}`);
  }
}

/** The ref to read: the newest version tag (vX.Y.Z), else the default branch. */
async function newestRef(url) {
  const out = await git(['ls-remote', '--tags', '--', url]);
  const tags = out.split('\n').map(l => l.split('\t')[1]?.replace('refs/tags/', '')).filter(t => t && !t.endsWith('^{}') && /^v?\d+\.\d+\.\d+$/.test(t));
  if (!tags.length) return 'HEAD';
  return tags.sort((a, b) => compareVersions(b.replace(/^v/, ''), a.replace(/^v/, '')))[0];
}

const checkouts = new Map();   // 'url@path' → { at, promise: { dir, root, ref, commit } }

function forget(key) {
  const entry = checkouts.get(key);
  checkouts.delete(key);
  entry?.promise.then(c => rm(c.root, { recursive: true, force: true })).catch(() => {});
}

/**
 * A copy of the source's folder at its newest version: { dir (the folder), ref, commit }. Kept for
 * a few minutes and shared; fresh = true reads it again (a check for updates the user asked for).
 */
export async function checkout(source, { fresh = false } = {}) {
  const url = readFrom(source.url);
  const key = `${normalizeUrl(url)}@${source.path}`;
  const cached = checkouts.get(key);
  if (cached && !fresh && Date.now() - cached.at < CACHE_MS) return cached.promise;
  if (cached) forget(key);
  const promise = (async () => {
    const root = await mkdtemp(join(tmpdir(), 'lilos-ls-'));
    try {
      const ref = await newestRef(url);
      await git(['init', '-q'], root);
      await git(['config', 'core.autocrlf', 'false'], root);
      await git(['sparse-checkout', 'set', '--no-cone', `/${source.path}/`], root);
      await git(['fetch', '-q', '--depth', '1', '--filter=blob:none', '--', url, ref], root);
      await git(['-c', 'advice.detachedHead=false', 'checkout', '-q', 'FETCH_HEAD'], root);
      const commit = (await git(['rev-parse', 'HEAD'], root)).trim();
      const dir = join(root, ...source.path.split('/'));
      await stat(dir).catch(() => { throw new Error(`La fonte non ha la cartella ${source.path}`); });
      return { root, dir, ref, commit };
    } catch (err) {
      await rm(root, { recursive: true, force: true }).catch(() => {});
      throw err;
    }
  })();
  checkouts.set(key, { at: Date.now(), promise });
  promise.catch(() => { if (checkouts.get(key)?.promise === promise) checkouts.delete(key); });
  return promise;
}

/**
 * The modules a source offers: { ref, commit, name, modules: [{ ...describe(manifest), dir }], problems: [{ name, error }] }.
 * `dir` is the module's folder in the checkout, for the installer: never sent to a browser.
 */
export async function readCatalog(source, options) {
  const co = await checkout(source, options);
  let raw;
  try {
    const file = join(co.dir, 'catalog.json');
    if ((await stat(file)).size > MAX_CATALOG) throw new Error('troppo grande');
    raw = JSON.parse(await readFile(file, 'utf8'));
  } catch (err) {
    throw new Error(`catalog.json della fonte ${source.name} mancante o non valido (${err.message})`);
  }
  const names = (Array.isArray(raw?.modules) ? raw.modules : []).filter(n => /^[a-z][a-z0-9-]{0,40}$/.test(n ?? '')).slice(0, MAX_MODULES);
  const modules = [];
  const problems = [];
  for (const name of names) {
    const dir = join(co.dir, name);
    try {
      const manifest = checkManifest(JSON.parse(await readFile(join(dir, 'lsmodule.json'), 'utf8')));
      if (manifest.name !== name) throw new Error(`il nome in lsmodule.json è ${manifest.name}`);
      modules.push({ ...describe(manifest), manifest, dir });
    } catch (err) {
      problems.push({ name, error: err.message });
    }
  }
  return { ref: co.ref, commit: co.commit, name: String(raw?.name ?? source.name).slice(0, 80), modules, problems };
}

/** Removes the copies of the sources (the engine stops). */
export function clearCheckouts() {
  for (const key of [...checkouts.keys()]) forget(key);
}
