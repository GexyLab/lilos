import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

/**
 * terminal-cli: the command lilos, the Terminal of lilOS in a terminal of the computer.
 *
 *   lilos [options] [command …]      (the launcher next to run.js, see system/kernel/lilos.mjs)
 *   node system/kernel/cli.js terminal-cli sh -- [options] [command …]
 *
 * The kernel loads the module and gives it little to do: it runs as a command of cli.js, as a
 * client of the kernel that is on (its HTTP API, like lilOS's page). The shell and its commands are
 * the Terminal's (plugins/src/terminal), bundled with the command's own into cli.js, which is
 * imported only when the command runs: the kernel does not load the shell.
 *
 * The service `terminal-cli` (since 1.2.0): other kernel modules add a command of their own to the
 * command lilos, at their start (they list "terminal-cli" in "uses"):
 *
 *   ctx.service('terminal-cli')?.command({ module, name, file })
 *       name: the command (a-z, 0-9, -); file: the absolute path of a .js file of the module whose
 *       default export, called with { ShellError, Interrupt, ApiError, fs, i18n }, returns the
 *       command { name, usage, summary, help, run(ctx) } (as the Terminal's commands)
 *
 * The list is kept in the module's data folder (commands.json), because the command lilos runs in a
 * process of its own, without the other modules: it imports the files there (lib/commands.js). A
 * module that starts again writes its entry again; a file that is gone is left out.
 */
const HERE = dirname(fileURLToPath(import.meta.url));
const NAME = /^[a-z][a-z0-9-]{1,31}$/;
const listFile = dataDir => join(dataDir, 'commands.json');

function readList(dataDir) {
  try {
    const data = JSON.parse(readFileSync(listFile(dataDir), 'utf8'));
    return data && typeof data === 'object' && !Array.isArray(data) ? data : {};
  } catch {
    return {};
  }
}

export default {
  async init(ctx) {
    ctx.provide('terminal-cli', {
      command({ module, name, file } = {}) {
        if (!NAME.test(String(name)) || typeof file !== 'string' || !isAbsolute(file) || !file.endsWith('.js') || !existsSync(file)) {
          throw new Error(`terminal-cli: command not valid: ${String(name).slice(0, 40)}`);
        }
        const list = readList(ctx.dataDir);
        list[name] = { module: String(module ?? ''), file };
        mkdirSync(ctx.dataDir, { recursive: true });
        const tmp = `${listFile(ctx.dataDir)}.tmp`;
        writeFileSync(tmp, `${JSON.stringify(list, null, 2)}\n`);
        renameSync(tmp, listFile(ctx.dataDir));
      },
    });
  },

  commands: {
    async sh(options) {
      const { main } = await import(pathToFileURL(join(HERE, 'cli.js')).href);
      return main({ ...options, added: options.ctx?.dataDir ? readList(options.ctx.dataDir) : {} });
    },
  },
};
