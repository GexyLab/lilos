import { app } from 'electron';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { language, t } from './i18n.js';
import { LILOS_DIR, useLilosDir } from './runtime.js';
import { settings } from './store.js';

/**
 * The options that print something and quit, without a window, the tray or the kernel (they work
 * also while the program is open: they come before the single instance lock, main.js):
 *   --version          the version of the program (package.json)
 *   --modules          the kernel modules of the lilOS of this computer, each with its version
 *   --module <name>    all about one module (also --module=<name>)
 * They read only the files of the installed lilOS (config.json, modules/<name>_<version>/module.json),
 * never a remote server's. Exit code 0, or 1 with the reason on stderr.
 */
const OPTIONS = ['--version', '--modules', '--module'];

/** The command-line arguments after the program (and after the app's folder with `electron .`). */
const args = () => process.argv.slice(app.isPackaged ? 1 : 2);

/** The first of the options above among the arguments, or null (the program starts as usual). */
export function cliCommand() {
  for (const [i, a] of args().entries()) {
    if (a.startsWith('--module=')) return { name: '--module', value: a.slice('--module='.length) };
    if (OPTIONS.includes(a)) return { name: a, value: args()[i + 1] ?? null };
  }
  return null;
}

class CliError extends Error {}

/** The lilOS of this computer: its folder, its config.json, its installed modules. */
function localLilos() {
  if (settings().local.dir) useLilosDir(settings().local.dir);
  let config;
  try {
    config = JSON.parse(readFileSync(join(LILOS_DIR, 'config.json'), 'utf8'));
  } catch {
    throw new CliError(t('cli.noLocal'));
  }
  const dir = join(LILOS_DIR, 'modules');
  const folders = existsSync(dir) ? readdirSync(dir, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name) : [];
  // <name>_<version>: the name may have "_" too, the version never
  const installed = new Map();
  for (const folder of folders) {
    const at = folder.lastIndexOf('_');
    if (at <= 0) continue;
    const name = folder.slice(0, at);
    if (!installed.has(name)) installed.set(name, []);
    installed.get(name).push(folder.slice(at + 1));
  }
  for (const versions of installed.values()) versions.sort(compareVersions);
  const active = new Map((config.modules ?? []).map(m => [m.name, m]));
  return { dir, config, installed, active };
}

function compareVersions(a, b) {
  const pa = a.split(/[.-]/), pb = b.split(/[.-]/);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const x = Number(pa[i] ?? 0), y = Number(pb[i] ?? 0);
    if (Number.isNaN(x) || Number.isNaN(y)) return String(pa[i] ?? '').localeCompare(String(pb[i] ?? ''));
    if (x !== y) return x - y;
  }
  return 0;
}

function readManifest(dir, name, version) {
  try {
    return JSON.parse(readFileSync(join(dir, `${name}_${version}`, 'module.json'), 'utf8'));
  } catch {
    return null;
  }
}

/** A text of a manifest: a string, or { en, it, … } in the program's language. */
const local = text => (text && typeof text === 'object' ? text[language()] ?? text.en ?? Object.values(text)[0] : text);

/** Passwords and keys of a configuration are not printed: a URL keeps its user, not its password. */
const SECRET = /pass|secret|token|apikey|api_key|private/i;
function hideSecrets(value, key = '', secretKeys = new Set()) {
  if (Array.isArray(value)) return value.map(v => hideSecrets(v, key, secretKeys));
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, hideSecrets(v, k, secretKeys)]));
  if (typeof value === 'string' && value && (SECRET.test(key) || secretKeys.has(key))) return '••••';
  if (typeof value === 'string') return value.replace(/^([a-z][\w+.-]*:\/\/[^:/@\s]*:)[^@\s]*@/i, '$1••••@');
  return value;
}

function printModules() {
  const { dir, installed, active } = localLilos();
  const names = [...new Set([...active.keys(), ...installed.keys()])].sort();
  if (!names.length) return [t('cli.noModules')];
  const shown = name => active.get(name)?.version ?? installed.get(name)?.at(-1) ?? '';
  const width = Math.max(...names.map(n => n.length));
  const vWidth = Math.max(...names.map(n => shown(n).length));
  return names.map(name => {
    const on = active.get(name);
    const versions = installed.get(name) ?? [];
    const others = versions.filter(v => v !== on?.version);
    let line = `${name.padEnd(width)}  ${shown(name).padEnd(vWidth)}`;
    if (!on) line += `  (${t('cli.inactive')})`;
    else if (!versions.includes(on.version)) line += `  (${t('cli.missing')})`;
    else if (readManifest(dir, name, on.version)?.required) line += `  (${t('cli.required')})`;
    if (on && others.length) line += `  ${t('cli.alsoInstalled', { versions: others.join(', ') })}`;
    return line.trimEnd();
  });
}

function printModule(name) {
  if (!name || name.startsWith('--')) throw new CliError(t('cli.moduleName'));
  const { dir, installed, active } = localLilos();
  const on = active.get(name);
  const versions = installed.get(name) ?? [];
  if (!on && !versions.length) throw new CliError(t('cli.unknownModule', { name }));
  const version = on?.version ?? versions.at(-1);
  const m = readManifest(dir, name, version) ?? {};
  const list = v => (Array.isArray(v) && v.length ? v.join(', ') : '—');
  const json = v => JSON.stringify(v, null, 2).replace(/\n/g, '\n  ');
  const rows = [
    [t('cli.field.name'), name],
    [t('cli.field.version'), version],
    [t('cli.field.status'), on ? (versions.includes(on.version) ? t('cli.active') : t('cli.missing')) : t('cli.inactive')],
    [t('cli.field.installed'), list(versions)],
    [t('cli.field.folder'), join(dir, `${name}_${version}`)],
    [t('cli.field.description'), local(m.description) || '—'],
    [t('cli.field.kernel'), m.kernel ?? '—'],
    [t('cli.field.required'), m.required ? t('cli.yes') : t('cli.no')],
    [t('cli.field.provides'), list(m.provides)],
    [t('cli.field.requires'), list(m.requires)],
  ];
  if (m.dependencies) rows.push([t('cli.field.dependencies'), Object.entries(m.dependencies).map(([k, v]) => `${k} ${v}`).join(', ') || '—']);
  if (m.data) rows.push([t('cli.field.data'), list(m.data)]);
  const width = Math.max(...rows.map(([k]) => k.length));
  const out = rows.map(([k, v]) => `${`${k}:`.padEnd(width + 2)}${v}`);
  const settingsList = Array.isArray(m.settings) ? m.settings : [];
  const secretKeys = new Set(settingsList.filter(s => s.type === 'password' || s.secret).map(s => s.key));
  if (settingsList.length) {
    out.push('', `${t('cli.field.settings')}:`);
    const current = { ...m.defaultConfig, ...on?.config };
    for (const s of settingsList) {
      const value = hideSecrets(current[s.key] ?? s.default, s.key, secretKeys);
      const range = s.min != null || s.max != null ? ` [${s.min ?? ''}…${s.max ?? ''}]` : '';
      out.push(`  ${s.key} = ${JSON.stringify(value)}${range}  ${local(s.label) ?? ''}`.trimEnd());
    }
  }
  if (m.defaultConfig && Object.keys(m.defaultConfig).length) out.push('', `${t('cli.field.defaultConfig')}:`, `  ${json(hideSecrets(m.defaultConfig, '', secretKeys))}`);
  if (on?.config && Object.keys(on.config).length) out.push('', `${t('cli.field.config')}:`, `  ${json(hideSecrets(on.config, '', secretKeys))}`);
  // What else the manifest says, as it is
  const known = new Set(['name', 'version', 'description', 'kernel', 'required', 'provides', 'requires', 'dependencies', 'data', 'settings', 'defaultConfig']);
  const rest = Object.entries(m).filter(([k]) => !known.has(k));
  if (rest.length) {
    out.push('', `${t('cli.field.other')}:`);
    for (const [k, v] of rest) out.push(`  ${k}: ${typeof v === 'string' ? v : json(v)}`);
  }
  return out;
}

const write = (stream, text) => new Promise(done => (text ? stream.write(`${text}\n`, () => done()) : done()));

/** Runs `command` (cliCommand()), prints, quits with 0 or 1. */
export async function runCli(command) {
  await app.whenReady();
  let code = 0;
  try {
    const lines = command.name === '--version' ? [app.getVersion()]
      : command.name === '--modules' ? printModules()
      : printModule(command.value);
    await write(process.stdout, lines.join('\n'));
  } catch (err) {
    code = 1;
    await write(process.stderr, err instanceof CliError ? err.message : String(err?.stack ?? err));
  }
  app.exit(code);
}
