import { storage } from '@lilos/sdk';
import { LOGIC_TYPE_COLORS } from './lib/ui/LogicCanvas.js';

/**
 * The preferences of the person using Logic Studio (per user, every project): Impostazioni di
 * Logic Studio → Blocchi e componenti.
 *   palette    'window' (a window of its own, as icons; the default) | 'panel' (the list in the left panel)
 *   iconSize   's' | 'm' | 'l'     the icons of the window
 *   names      the name under each icon (many blocks share an icon)
 *   onTop      the window stays above the other windows
 *   autoOpen   the window opens by itself when a schema or a window of the project is opened
 *   autoPanels Proprietà and the consoles, folded, open by themselves when what they show changes
 *              (something selected, a console line, a problem)
 * Impostazioni di Logic Studio → Schemi (and Visualizza → Collegamenti):
 *   portValues  the values of a test next to the names of the inputs
 *   linkValues  the values of a test on the links (both off: values hidden, the engine does not even send them)
 *   linkArrows  small arrows with the direction of the links
 *   typeColors  { <type>: '#rrggbb' } the colours of the types (links and ports) the person changed; {} the defaults
 */
const KEY = 'logicstudio.prefs';
const DEFAULTS = { palette: 'window', iconSize: 'm', names: true, onTop: true, autoOpen: true, autoPanels: true, portValues: true, linkValues: true, linkArrows: true, typeColors: {} };
const isColors = v => !!v && typeof v === 'object' && !Array.isArray(v)
  && Object.entries(v).every(([k, c]) => k in LOGIC_TYPE_COLORS && typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c));
const CHECK = {
  palette: v => v === 'panel' || v === 'window',
  iconSize: v => v === 's' || v === 'm' || v === 'l',
  names: v => typeof v === 'boolean',
  onTop: v => typeof v === 'boolean',
  autoOpen: v => typeof v === 'boolean',
  autoPanels: v => typeof v === 'boolean',
  portValues: v => typeof v === 'boolean',
  linkValues: v => typeof v === 'boolean',
  linkArrows: v => typeof v === 'boolean',
  typeColors: isColors,
};

export const prefs = {
  get() {
    const saved = storage.get(KEY, {}) ?? {};
    const out = { ...DEFAULTS };
    for (const [k, ok] of Object.entries(CHECK)) if (ok(saved[k])) out[k] = saved[k];
    return out;
  },
  set(patch) {
    const next = { ...this.get() };
    for (const [k, v] of Object.entries(patch)) if (CHECK[k]?.(v)) next[k] = v;
    try { storage.set(KEY, next); } catch { /* not saved: only this session */ }
    return next;
  },
};
