import { pathToFileURL } from 'node:url';
import { existsSync } from 'node:fs';
import { fs } from '@lilos/sdk';
import { commands as terminal } from '../../../src/terminal/commands/index.js';
import { ShellError, Interrupt } from '../../../src/terminal/shell/signals.js';
import { appstoreCommand } from './appstore.js';
import { ApiError } from './client.js';
import { licenseCommand } from './eula.js';
import { i18n } from './strings.js';

/**
 * The commands of the command lilos: the Terminal's, plus its own (appstore, license), which talk to
 * the kernel and exist only here, plus those other kernel modules registered with the service
 * `terminal-cli` (index.js: Logic Studio's engine adds `logic`). Its own win over the Terminal's with
 * the same name; a registered one never replaces a command that is there.
 */
const own = new Map([appstoreCommand, licenseCommand].map(c => [c.name, c]));
const added = new Map();

/**
 * The commands registered by other modules ({ [name]: { module, file } }, the service's list):
 * each file is imported here and its default export called with what it needs of the shell. A file
 * that is gone (its module removed) or fails is left out, silently.
 */
export async function addCommands(entries = {}) {
  for (const [name, entry] of Object.entries(entries)) {
    if (own.has(name) || terminal.has(name) || added.has(name) || !entry?.file || !existsSync(entry.file)) continue;
    try {
      const mod = await import(pathToFileURL(entry.file).href);
      const command = mod.default?.({ ShellError, Interrupt, ApiError, fs, i18n });
      if (command?.name === name && typeof command.run === 'function') added.set(name, command);
    } catch {
      // left out: the command lilos still works without it
    }
  }
}

export const commands = {
  get: name => own.get(name) ?? terminal.get(name) ?? added.get(name),
  has: name => own.has(name) || terminal.has(name) || added.has(name),
  names: () => [...new Set([...terminal.names(), ...own.keys(), ...added.keys()])],
  values: () => [...terminal.values().filter(c => !own.has(c.name)), ...own.values(), ...added.values()],
};
