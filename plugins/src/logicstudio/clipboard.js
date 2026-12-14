import { Emitter } from '@lilos/sdk';
import { LOGIC_FORMATS } from './lib/model.js';

/**
 * The clipboard of Logic Studio: one for every IDE window of the page, so what is copied in a
 * project pastes into another one. It holds what Copia / Taglia took as a template object
 * (templates.js): kind 'fragment' (blocks and groups of a schema) or 'windowPart' (a component with
 * what is inside it, its files of risorse/ and translations). The passwords of the blocks stay in
 * it: it is this user's, on this lilOS.
 *
 * The same thing goes to the system clipboard as JSON text (format lilos-lsclip/1), without the
 * passwords, to be put in a message or a file; Incolla takes only from here.
 *
 * Events: 'change' (something new in it).
 */
const MAX_TEXT = 10 * 1024 * 1024;
let item = null;

class Clipboard extends Emitter {
  /** 'fragment' | 'windowPart' | null */
  get kind() { return item?.kind ?? null; }

  /** A copy of what it holds, or null. */
  get() { return item ? JSON.parse(JSON.stringify(item)) : null; }

  /** Puts a template object in; `shared`: the same without passwords, for the system clipboard. */
  set(tpl, shared = tpl) {
    item = JSON.parse(JSON.stringify(tpl));
    this.emit('change');
    try {
      const { kind, content, uses, consoles, resources, texts } = shared;
      const text = `${JSON.stringify({ format: LOGIC_FORMATS.clipboard, kind, content, uses, consoles, resources, texts }, null, 2)}\n`;
      if (text.length <= MAX_TEXT) navigator.clipboard?.writeText(text).catch(() => {});
    } catch { /* the system clipboard is not there: the IDE's is enough */ }
  }
}

export const clipboard = new Clipboard();
