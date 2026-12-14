import { h } from '../../core/dom.js';
import { Emitter } from '../../core/events.js';
import { icon } from '../icons.js';
import { selectionGesture } from '../selectionGesture.js';
import { portsOf, linkKey, typesMatch, logicText, GROUP_RUN, PORT_TYPES } from '../../core/logicModel.js';
import { formatLogicValue } from './format.js';
import { drawShape, drawColor, drawTextStyle } from './shapes.js';

/**
 * The drawing of a Logic Studio schema (LogicSchema): blocks, their ports, the links between them
 * and the groups, on a canvas that pans and zooms. Ports are never added, removed, hidden or shown
 * here (only in the properties sidebar): the added ones are shown with their name in italics; the
 * hidden ones (portHidden: the output «error» unless shown) are not drawn, unless they are linked.
 *
 * Drawings (blocks with role 'drawing': Testo and Forma of the base package) are texts and shapes
 * on the sheet, below the links and the blocks, with no ports: they move, are selected, copied and
 * removed like blocks. A selected one has a handle at its bottom right corner to resize it (a
 * text: its width); a double click writes its text right there (Ctrl+Enter or a click elsewhere
 * keeps it, Esc leaves it as it was). A shape without a fill is taken only by its line.
 *
 * Mirrored blocks (`mirror: true`, LogicSchema.setMirror) have their inputs on the right and their
 * outputs on the left, and their links come in and go out on those sides; drawings and groups are
 * never mirrored.
 *
 * Groups: an open group is a frame around its blocks (it follows them), with its port «Run» in
 * the header: the dot on the left edge is reached from outside, the one after «Run» goes to the
 * blocks inside. The ports a group exposes have a ring. A collapsed group is drawn as one block:
 * «Run» and the exposed ports; the links inside it are not drawn.
 *
 *   const canvas = new LogicCanvas({ schema, catalog, lang, componentOf, labels });
 *   el.append(canvas.el);
 *   canvas.on('select', ({ blocks, links, groups }) => …)
 *
 * Options
 *   schema        LogicSchema
 *   catalog       logic.catalog() (its packages' blocks)
 *   lang          the language of the labels
 *   componentOf   block → { def, added } | null: for the object of a Componente UI, the component's
 *                 definition and added ports (its ports are the component's)
 *   labels        { error, missing, run, group, blocks, thread } the host app's texts (defaults: lilOS's;
 *                 blocks: '{n} blocks')
 *   readOnly      no editing (a program shown live)
 *   display       { portValues, linkValues, arrows } how links and values are shown (setDisplay; all true by default)
 *   typeColors    { <type>: '#rrggbb' } the colours of the port types (setTypeColors; LOGIC_TYPE_COLORS are the defaults)
 *   clipboard     where Copia / Taglia put the blocks and Incolla takes them (see Clipboard below)
 *
 * Values of a running program (attach): next to the name of each input (portValues), and on each link,
 * in a label halfway (linkValues). With either one on, the pointer over a link shows its last value. With
 * both off the values are hidden: the canvas does not listen to them at all (and does not show them on hover).
 *
 * The colour of a link is its type: the type of its output; for an output of any type, the type of the
 * input it reaches; when that is any type too, the type of the last value that passed (values on).
 *
 * Direction (arrows): small arrows on the links, in screen pixels (the same at any zoom). A link whose
 * blocks are both in view has one 20 px from each block. An end out of view gets one where the link
 * comes in from that side, 50 px from the edge of the view and at least 12 px past the label on the
 * edge; a link that never gets that far into the view has none on that side. A link shorter than 200 px
 * on the screen has one arrow only: 20 px from the block it leaves when it goes out of the view, 20 px
 * from the block it reaches when it comes into the view or both blocks are in view (shorter than 30 px:
 * none), on the side of the block it reaches when neither is in view.
 *
 * Mouse: drag a block to move it (the selected ones together); drag a group by its header (or a
 * collapsed one) to move it with its blocks; a block dropped inside an open group goes into it;
 * drag from an output to an input to link them (the link follows the pointer), from a linked input
 * to take its link away; with Ctrl (Cmd) held, click a port and then other ports of the other
 * side: on releasing Ctrl the links go from the first port to each of the others (one step of the
 * history; Esc, or the first port clicked again, gives up; a port clicked again is left out); drag
 * the background to select with a rectangle, with the middle button (or Space held) to move the
 * view; the wheel zooms where the pointer is; double click on a collapsed group opens it, on the
 * header of an open one collapses it, on a drawing writes its text. Keys (the canvas focused): Canc removes the selection, Ctrl+A
 * selects all, Ctrl+D duplicates, Ctrl+C copies, Ctrl+X cuts, Ctrl+V pastes (where the pointer is,
 * else in the middle of the view), Ctrl+G makes a group of the selected blocks, Ctrl+Shift+G undoes
 * the selected groups, arrows move the selection, Esc deselects.
 *
 * Clipboard (option `clipboard`): { write(fragment, schema), read(schema) → fragment | null, has(schema) }.
 * The fragments are LogicSchema.extract()'s; read may give back a fragment changed for that schema.
 * Default LOGIC_PAGE_CLIPBOARD, one for the whole page; false: no Copia / Taglia / Incolla.
 *
 * Links that leave the view: where a link with one end in view crosses the edge of the view, a label
 * shows the name of the block at the other end (of the blocks, when links of one port leave the view
 * close to each other); a
 * click on a name brings that block to the middle of the view and selects it.
 *
 * Events: 'select' { blocks, links, groups } · 'open' { id } (double click on a block) ·
 * 'contextmenu' { kind: 'block'|'link'|'group'|'canvas', id, link, clientX, clientY, world } ·
 * 'linkDrop' { from, world, clientX, clientY } (a link dropped on nothing) · 'view' { x, y, zoom }
 */

const MIN_ZOOM = 0.2, MAX_ZOOM = 2.5, GRID = 20;
const ARROW_NEAR = 20, ARROW_EDGE = 50, ARROW_PAST_LABEL = 12, ARROW_SHORT = 200, ARROW_NONE = 30;

/** The colours of the port types (and of the error links) when an app sets none: the ones of logic.css. */
export const LOGIC_TYPE_COLORS = Object.freeze({
  number: '#58a6ff', bool: '#f0b429', text: '#3fb950', object: '#bc8cff', list: '#39c5bb',
  matrix: '#2fb7a5', any: '#9aa1ad', pulse: '#f778ba', error: '#ff2b2b',
});
const COLOR = /^#[0-9a-f]{6}$/i;

/**
 * Sets the colours of the port types on an element that holds Logic Studio drawings (a canvas, a palette,
 * a scope): the CSS variables --lt-<type>. A type missing (or not a #rrggbb colour) goes back to its default.
 */
export function setLogicTypeColors(el, colors = {}) {
  for (const type of Object.keys(LOGIC_TYPE_COLORS)) {
    const c = colors?.[type];
    if (typeof c === 'string' && COLOR.test(c)) el.style.setProperty(`--lt-${type}`, c);
    else el.style.removeProperty(`--lt-${type}`);
  }
}

/** The port type of a value (for the links of ports of any type): null when it has none. */
function typeOfValue(v) {
  if (typeof v === 'number') return 'number';
  if (typeof v === 'boolean') return 'bool';
  if (typeof v === 'string') return 'text';
  if (Array.isArray(v)) return v.length && v.every(r => Array.isArray(r)) ? 'matrix' : 'list';
  if (v && typeof v === 'object') return 'object';
  return null;
}
const PAD = 16, HEAD = 28;   // a group's frame: space around its blocks, height of its header

/**
 * The clipboard of the canvases that get none of their own: one for the whole page, so blocks copied
 * in a schema paste into another one (of the same app or not). It keeps a copy of the fragment.
 */
let pageClip = null;
export const LOGIC_PAGE_CLIPBOARD = Object.freeze({
  write: fragment => { pageClip = JSON.parse(JSON.stringify(fragment)); },
  read: () => (pageClip ? JSON.parse(JSON.stringify(pageClip)) : null),
  has: () => !!pageClip?.blocks?.length,
});

export class LogicCanvas extends Emitter {
  el; #world; #svg; #band; #arrows;
  #schema; #catalog; #lang; #componentOf; #labels; #readOnly;
  #defs = new Map();
  #view = { x: 0, y: 0, zoom: 1 };
  #blocks = new Map();     // id → { el, ports: Map('in:name'|'out:name' → el), sig }
  #groups = new Map();     // id → { el, ports: Map, sig, collapsed, x, y } (a frame, or a collapsed group)
  #sel = new Set();
  #selLinks = new Set();
  #selGroups = new Set();
  #live = null; #liveOff = []; #values = new Map(); #states = new Map(); #schemaName = '';
  #drawing = false; #space = false; #temp = null;
  #pick = null;            // Ctrl + clicks on ports: { first: { bid, side, port }, picked: [...], rubber, off }
  #edges;                  // the labels of the links that leave the view
  #ends = [];              // the links drawn: [{ a, b, type, from, to }], world points of their ends (for #edges and the arrows)
  #display = { portValues: true, linkValues: true, arrows: true };
  #clipboard = LOGIC_PAGE_CLIPBOARD;
  #pointer = null;         // the pointer on the canvas (a world point), for Incolla
  #onValues = null;        // the listener of the values while attached and values are shown
  #listening = false;      // #onValues is on the live program
  #offs = [];

  constructor({ schema, catalog, lang = 'en', componentOf = () => null, labels = {}, readOnly = false, display = {}, typeColors = null, clipboard = LOGIC_PAGE_CLIPBOARD } = {}) {
    super();
    this.#clipboard = clipboard || null;
    this.#schema = schema;
    this.#lang = lang;
    this.#componentOf = componentOf;
    this.#labels = {
      error: logicText('error'), missing: logicText('missing'), run: 'Run', group: 'Group', blocks: '{n} blocks', thread: 'Thread',
      collapse: 'Collapse', runOff: 'Nothing is linked to Run: the group does not start', ...labels,
    };
    this.#readOnly = readOnly;
    this.setCatalog(catalog);
    this.#svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    this.#svg.setAttribute('class', 'lgc-links');
    this.#world = h('div', { class: 'lgc-world' }, this.#svg);
    this.#edges = h('div', { class: 'lgc-edges' });
    this.#arrows = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    this.#arrows.setAttribute('class', 'lgc-arrows');
    this.#arrows.setAttribute('aria-hidden', 'true');
    this.el = h('div', { class: 'lgc', tabIndex: 0, dataset: { wheel: 'native', pan: 'native' } }, this.#world, this.#arrows, this.#edges);
    this.#setDisplay(display);
    if (typeColors) setLogicTypeColors(this.el, typeColors);
    this.#view = { ...(schema.data.view ?? { x: 0, y: 0, zoom: 1 }) };
    this.#bind();
    if (typeof ResizeObserver === 'function') {
      const ro = new ResizeObserver(() => this.#drawEdges());
      ro.observe(this.el);
      this.#offs.push(() => ro.disconnect());
    }
    const onChange = () => this.refresh();
    schema.on('change', onChange);
    this.#offs.push(() => schema.off('change', onChange));
    this.refresh();
  }

  get view() { return { ...this.#view }; }
  get selection() { return { blocks: [...this.#sel], links: [...this.#selLinks], groups: [...this.#selGroups] }; }
  get readOnly() { return this.#readOnly; }

  setCatalog(catalog) {
    this.#defs = new Map((catalog?.packages ?? []).flatMap(p => p.blocks.map(b => [b.type, b])));
    if (this.#world) this.refresh(true);
  }

  def(type) { return this.#defs.get(type) ?? null; }

  setReadOnly(on) { this.#readOnly = !!on; this.el.classList.toggle('lgc-ro', this.#readOnly); }

  get display() { return { ...this.#display }; }

  /**
   * How links and values are shown: { portValues, linkValues, arrows } (booleans; the ones left out stay).
   * Both values off: the values of an attached program are not listened to any more (and are forgotten).
   */
  setDisplay(patch = {}) {
    const before = this.#valuesShown;
    this.#setDisplay(patch);
    if (this.#live && before !== this.#valuesShown) {
      if (this.#valuesShown) this.#listenValues(); else this.#forgetValues();
    }
    this.#showValues();
    this.#drawLinks();
  }

  #setDisplay(patch) {
    for (const k of ['portValues', 'linkValues', 'arrows']) if (typeof patch?.[k] === 'boolean') this.#display[k] = patch[k];
    this.el.classList.toggle('lgc-noportv', !this.#display.portValues);
  }

  get #valuesShown() { return this.#display.portValues || this.#display.linkValues; }

  /** The colours of the port types (setLogicTypeColors on this canvas): { <type>: '#rrggbb' }, {} for the defaults. */
  setTypeColors(colors = {}) { setLogicTypeColors(this.el, colors); }

  destroy() {
    this.#endPick(false);
    this.detach();
    this.#offs.forEach(f => f());
    this.el.remove();
  }

  // ------------------------------------------------------------------ drawing

  /** Draws again what changed (all = true: everything). */
  refresh(all = false) {
    const data = this.#schema.data;
    const groups = this.#schema.groups;
    const hiddenIn = new Map();   // block id → its collapsed group
    for (const g of groups) if (g.collapsed) for (const id of g.blocks) hiddenIn.set(id, g);
    const exposed = new Map();    // block id → Set('in:port'|'out:port') exposed by its open group
    for (const g of groups) if (!g.collapsed) for (const e of g.expose) (exposed.get(e.block) ?? exposed.set(e.block, new Set()).get(e.block)).add(`${e.side}:${e.port}`);
    const seen = new Set();
    // The linked ports of each block: they are drawn filled, and never hidden
    const linked = new Map();
    const mark = (id, key) => { if (!linked.has(id)) linked.set(id, new Set()); linked.get(id).add(key); };
    for (const l of data.links) { mark(l.from[0], `out:${l.from[1]}`); mark(l.to[0], `in:${l.to[1]}`); }
    for (const b of data.blocks) {
      if (hiddenIn.has(b.id)) continue;
      seen.add(b.id);
      const def = this.#defs.get(b.type);
      const comp = def?.role === 'component' ? this.#componentOf(b) : null;
      const on = linked.get(b.id) ?? new Set();
      const ex = exposed.get(b.id) ?? new Set();
      const sig = JSON.stringify([b, !!def, comp?.def?.type, comp?.added, this.#lang, [...on].sort(), [...ex].sort()]);
      let entry = this.#blocks.get(b.id);
      if (entry?.editing) continue;   // its text is being written: drawn again when done
      if (!entry || entry.sig !== sig || all) {
        const fresh = def?.role === 'drawing' ? this.#drawingEl(b, def) : this.#blockEl(b, def, comp, on, ex);
        if (entry) entry.el.replaceWith(fresh.el); else this.#world.append(fresh.el);
        entry = { ...fresh, sig };
        this.#blocks.set(b.id, entry);
      } else {
        entry.el.style.left = `${b.x}px`;
        entry.el.style.top = `${b.y}px`;
      }
      entry.el.classList.toggle('sel', this.#sel.has(b.id));
      const state = this.#states.get(b.id);
      entry.el.classList.toggle('run', state === 'run');
      entry.el.classList.toggle('err', state === 'error');
    }
    for (const [id, entry] of this.#blocks) if (!seen.has(id)) { entry.el.remove(); this.#blocks.delete(id); this.#sel.delete(id); }
    // Groups (after the blocks: a frame takes the size of its blocks)
    const seenGroups = new Set();
    for (const g of groups) {
      seenGroups.add(g.id);
      const runLinked = data.links.some(l => l.to[0] === g.id);
      const innerLinked = data.links.some(l => l.from[0] === g.id);
      const sig = JSON.stringify([g, runLinked, innerLinked, this.#lang, g.collapsed ? this.#collapsedSig(g, linked) : null]);
      let entry = this.#groups.get(g.id);
      if (!entry || entry.sig !== sig || all) {
        const fresh = g.collapsed ? this.#collapsedEl(g, linked, runLinked) : this.#frameEl(g, runLinked, innerLinked);
        if (entry) entry.el.replaceWith(fresh.el); else this.#world.prepend(fresh.el);
        entry = { ...fresh, sig, collapsed: g.collapsed };
        this.#groups.set(g.id, entry);
      }
      this.#placeGroup(g, entry);
      entry.el.classList.toggle('sel', this.#selGroups.has(g.id));
      entry.el.classList.toggle('run', this.#states.get(g.id) === 'run');
    }
    for (const [id, entry] of this.#groups) if (!seenGroups.has(id)) { entry.el.remove(); this.#groups.delete(id); this.#selGroups.delete(id); }
    // Frames below the blocks, the svg of the links below everything
    this.#world.prepend(...[...this.#groups.values()].filter(e => !e.collapsed).map(e => e.el));
    this.#world.prepend(this.#svg);
    const keys = new Set(data.links.map(linkKey));
    for (const k of this.#selLinks) if (!keys.has(k)) this.#selLinks.delete(k);
    this.#applyView();
    this.#drawLinks();
  }

  #blockEl(b, def, comp, linked, exposed = new Set()) {
    const lang = this.#lang;
    const all = def ? portsOf(b, def, { lang, component: comp, errorLabel: this.#labels.error }) : { inputs: [], outputs: [] };
    const linkedIn = new Set([...linked].filter(k => k.startsWith('in:')).map(k => k.slice(3)));
    const linkedOut = new Set([...linked].filter(k => k.startsWith('out:')).map(k => k.slice(4)));
    // Hidden ports are not drawn, unless linked (a schema saved before they were hidden)
    const ports = { inputs: all.inputs.filter(p => !p.hidden || linkedIn.has(p.name)), outputs: all.outputs.filter(p => !p.hidden || linkedOut.has(p.name)) };
    const { title, kind, sub } = this.#titles(b, def, comp);
    const portEls = new Map();
    const row = (p, side) => {
      const el = portRow(p, side, b.id, p.name, (side === 'in' ? linkedIn : linkedOut).has(p.name));
      if (side === 'in' && (p.setting ? !p.trigger : b.ports?.[p.name]?.trigger === false)) el.classList.add('notrigger');
      // a linked setting's input: a diamond, the first one under a dashed line
      if (p.setting) el.classList.add('setting', ...(p === ports.inputs.find(q => q.setting) ? ['first'] : []));
      if (exposed.has(`${side}:${p.name}`)) el.classList.add('exposed');
      portEls.set(`${side}:${p.name}`, el);
      return el;
    };
    const el = h('div', {
      class: `lgc-block cat-${def?.category ?? 'missing'}${def ? '' : ' ghost'}${def?.role ? ` role-${def.role}` : ''}${b.mirror ? ' mirror' : ''}`,
      dataset: { id: b.id },
      style: `left:${b.x}px;top:${b.y}px`,
    },
    h('div', { class: 'lgc-h' }, icon(def?.icon ?? 'warning'), h('span', { class: 'lgc-t' }, title), kind ? h('span', { class: 'lgc-k' }, kind) : null),
    sub ? h('div', { class: 'lgc-sub' }, sub) : null,
    h('div', { class: 'lgc-ports' }, ...ports.inputs.map(p => row(p, 'in')), ...ports.outputs.map(p => row(p, 'out'))));
    return { el, ports: portEls };
  }

  /**
   * A drawing: a text, or a shape (its definition has the setting «shape») with its text inside.
   * Sizes and colours come from the block's settings, colours only when they are colours.
   */
  #drawingEl(b, def) {
    const c = b.config ?? {};
    const isShape = (def.config ?? []).some(x => x.key === 'shape');
    const handle = h('i', { class: 'lgc-rs', dataset: { rs: b.id } });
    const style = `left:${b.x}px;top:${b.y}px`;
    if (!isShape) {
      const bg = drawColor(c.background);
      const align = ['start', 'center', 'end'].includes(c.align) ? c.align : 'start';
      const w = Number(c.w) > 0 ? Math.min(4000, Math.max(20, Number(c.w))) : 0;
      const text = String(c.text ?? '');
      const box = h('div', {
        class: `lgc-dt${text ? '' : ' empty'}${bg ? ' bg' : ''}`,
        style: `${drawTextStyle(c, drawColor(c.color))};text-align:${align};${bg ? `background:${bg};` : ''}${w ? `width:${w}px;` : ''}`,
      }, text || (def.label?.[this.#lang] ?? def.label?.en ?? ''));
      return { el: h('div', { class: 'lgc-block lgc-draw lgc-draw-text', dataset: { id: b.id, draw: 'text' }, style }, box, handle), ports: new Map() };
    }
    const svg = drawShape(c);
    // a thick line nobody sees, to take a shape by its line (a shape without a fill is taken only there)
    const sw = Math.max(10, Math.min(40, Number(c.strokeWidth) || 0) + 8);
    for (const n of [...svg.children]) {
      if (n.classList.contains('head')) continue;
      const hit = n.cloneNode();
      for (const [k, v] of Object.entries({ stroke: 'transparent', 'stroke-width': sw, fill: 'none', class: 'lgc-dhit' })) hit.setAttribute(k, String(v));
      hit.removeAttribute('stroke-dasharray');
      svg.append(hit);
    }
    const text = String(c.text ?? '');
    const filled = c.shape !== 'line' && !!drawColor(c.fill);
    const label = h('div', { class: `lgc-dt${text ? '' : ' empty'}`, style: drawTextStyle({ size: c.textSize }), hidden: !text }, text);
    const el = h('div', {
      class: `lgc-block lgc-draw lgc-draw-shape${filled ? ' filled' : ''}`,
      dataset: { id: b.id, draw: 'shape' },
      style: `${style};width:${svg.getAttribute('width')}px;height:${svg.getAttribute('height')}px`,
    }, svg, label, handle);
    return { el, ports: new Map() };
  }

  /** Writes the text of a drawing right on it: Ctrl+Enter or a click elsewhere keeps it, Esc leaves it as it was. */
  editText(id) {
    const entry = this.#blocks.get(id);
    const b = this.#schema.block(id);
    if (this.#readOnly || !entry || !b || this.#defs.get(b.type)?.role !== 'drawing' || entry.editing) return;
    const box = entry.el.querySelector('.lgc-dt');
    if (!box) return;
    const before = String(b.config?.text ?? '');
    entry.editing = true;
    entry.el.classList.add('editing');
    box.hidden = false;
    box.classList.remove('empty');
    box.textContent = before;
    box.contentEditable = 'plaintext-only';
    if (box.contentEditable !== 'plaintext-only') box.contentEditable = 'true';
    box.spellcheck = false;
    box.focus({ preventScroll: true });
    getSelection()?.selectAllChildren(box);
    const done = keep => {
      box.removeEventListener('blur', onBlur);
      box.removeEventListener('keydown', onKey);
      box.contentEditable = 'false';
      entry.editing = false;
      entry.el.classList.remove('editing');
      const value = box.innerText.replace(/\n$/, '').slice(0, 2000);
      entry.sig = '';   // drawn again from the settings
      if (keep && value !== before) this.#schema.setConfig(id, 'text', value);
      else this.refresh();
      this.el.focus({ preventScroll: true });
    };
    const onBlur = () => done(true);
    const onKey = e => {
      e.stopPropagation();
      if (e.key === 'Escape') { e.preventDefault(); done(false); }
      else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); done(true); }
    };
    box.addEventListener('blur', onBlur);
    box.addEventListener('keydown', onKey);
  }

  /** Dragging the corner of a drawing: its size (a text: its width) follows; one step of the history at the end. */
  #resizeDrag(e, id) {
    const b = this.#schema.block(id);
    const entry = this.#blocks.get(id);
    const def = b && this.#defs.get(b.type);
    if (this.#readOnly || !b || !entry || def?.role !== 'drawing') return;
    e.preventDefault();
    e.stopPropagation();
    const isShape = entry.el.dataset.draw === 'shape';
    const w0 = isShape ? (Number(b.config.w) || 200) : (Number(b.config.w) || entry.el.offsetWidth);
    const h0 = Number(b.config.h) || 120;
    const sx = e.clientX, sy = e.clientY;
    let size = null;
    const move = ev => {
      const round = ev.altKey ? v => Math.round(v) : snap;
      const w = Math.min(4000, Math.max(isShape ? 4 : 20, round(w0 + (ev.clientX - sx) / this.#view.zoom)));
      const hh = Math.min(4000, Math.max(4, round(h0 + (ev.clientY - sy) / this.#view.zoom)));
      size = { w, h: hh };
      const fresh = this.#drawingEl({ ...b, config: { ...b.config, w, ...(isShape && { h: hh }) } }, def);
      entry.el.style.cssText = fresh.el.style.cssText;
      entry.el.replaceChildren(...fresh.el.childNodes);
      this.#layoutGroups();
    };
    const end = () => {
      removeEventListener('pointermove', move);
      removeEventListener('pointerup', end);
      if (!size) return;
      entry.sig = '';
      this.#schema.edit('resize', data => {
        const x = data.blocks.find(k => k.id === id);
        if (!x) return;
        x.config.w = size.w;
        if (isShape) x.config.h = size.h;
      });
      this.refresh();
    };
    addEventListener('pointermove', move);
    addEventListener('pointerup', end);
  }

  /** A block's title, the word beside it and the line under it. */
  #titles(b, def, comp) {
    const lang = this.#lang;
    const name = def ? (def.label?.[lang] ?? def.label?.en ?? def.type) : b.type;
    let title = b.label || name, kind = '';
    let sub = def ? summary(b, def, lang) : this.#labels.missing;
    if (def?.role === 'schemaIn' || def?.role === 'schemaOut') { title = b.config.port || name; kind = name; sub = ''; }
    // The object of a UI area: "UI > <area name>", so it reads as a piece of the window
    if (def?.role === 'component') { title = `UI > ${b.label || comp?.def?.label?.[lang] || comp?.def?.label?.en || name}`; sub = `${b.config.window ?? ''} › ${b.config.component ?? ''}`; }
    return { title, kind, sub };
  }

  // ---- groups

  /** The exposed ports of a group: [{ block, side, port, label, type, title }] in its order. */
  #exposedPorts(g) {
    const out = [];
    for (const e of g.expose) {
      const b = this.#schema.block(e.block);
      const def = b && this.#defs.get(b.type);
      if (!def) continue;
      const comp = def.role === 'component' ? this.#componentOf(b) : null;
      const ports = portsOf(b, def, { lang: this.#lang, component: comp, errorLabel: this.#labels.error });
      const p = ports[e.side === 'in' ? 'inputs' : 'outputs'].find(x => x.name === e.port);
      if (!p) continue;
      out.push({ block: e.block, side: e.side, port: e.port, label: e.name || p.label, type: p.type, title: this.#titles(b, def, comp).title, added: p.added, error: p.error });
    }
    // Two ports with the same name on one side: the block's title tells them apart
    for (const p of out) if (!g.expose.find(e => e.block === p.block && e.side === p.side && e.port === p.port)?.name && out.some(q => q !== p && q.side === p.side && q.label === p.label)) p.label = `${p.title} · ${p.label}`;
    return out;
  }

  #collapsedSig(g, linked) {
    return this.#exposedPorts(g).map(p => [p.block, p.side, p.port, p.label, p.type, linked.get(p.block)?.has(`${p.side}:${p.port}`)]);
  }

  /** A collapsed group: one block with «Run» and the ports it exposes. */
  #collapsedEl(g, linked, runLinked) {
    const portEls = new Map();
    const run = portRow({ name: GROUP_RUN, label: this.#labels.run, type: 'pulse' }, 'in', g.id, GROUP_RUN, runLinked);
    run.classList.add('lgc-run');
    if (!runLinked) run.title = this.#labels.runOff ?? '';
    portEls.set(`in:${GROUP_RUN}`, run);
    const rows = [run];
    const exposed = this.#exposedPorts(g);
    for (const side of ['in', 'out']) {
      for (const p of exposed.filter(x => x.side === side)) {
        const el = portRow(p, side, p.block, p.port, !!linked.get(p.block)?.has(`${side}:${p.port}`));
        el.title = `${p.title} › ${p.port}`;
        portEls.set(`${side}:${p.block}.${p.port}`, el);
        rows.push(el);
      }
    }
    const el = h('div', { class: `lgc-block lgc-grp-c${g.thread ? ' thread' : ''}${runLinked ? '' : ' off'}`, dataset: { group: g.id } },
      h('div', { class: 'lgc-h' }, icon('group'), h('span', { class: 'lgc-t' }, g.name), g.thread ? h('span', { class: 'lgc-k', title: this.#labels.thread }, icon('chip')) : null),
      h('div', { class: 'lgc-sub' }, this.#labels.blocks.replace('{n}', String(g.blocks.length))),
      h('div', { class: 'lgc-ports' }, ...rows));
    return { el, ports: portEls };
  }

  /** An open group: a frame around its blocks; «Run» in the header (from outside on the left edge, to the inside after the word). */
  #frameEl(g, runLinked, innerLinked) {
    const portEls = new Map();
    const runIn = portRow({ name: GROUP_RUN, label: this.#labels.run, type: 'pulse' }, 'in', g.id, GROUP_RUN, runLinked);
    runIn.classList.add('lgc-run');
    const runOut = portRow({ name: GROUP_RUN, label: '', type: 'pulse' }, 'out', g.id, GROUP_RUN, innerLinked);
    runOut.classList.add('lgc-run', 'inner');
    portEls.set(`in:${GROUP_RUN}`, runIn);
    portEls.set(`out:${GROUP_RUN}`, runOut);
    const head = h('div', { class: 'lgc-gh', dataset: { group: g.id } },
      runIn, runOut,
      icon('group'), h('span', { class: 'lgc-t' }, g.name),
      g.thread ? h('span', { class: 'lgc-k', title: this.#labels.thread }, icon('chip'), this.#labels.thread) : null,
      h('button', { type: 'button', class: 'lgc-gx', dataset: { collapse: g.id }, title: this.#labels.collapse ?? '', 'aria-label': this.#labels.collapse ?? '' }, icon('minus')));
    const el = h('div', { class: `lgc-grp${g.thread ? ' thread' : ''}${runLinked ? '' : ' off'}`, dataset: { frame: g.id } }, head);
    return { el, ports: portEls };
  }

  /** Where a group is: a collapsed one at the top left of its blocks; a frame around them. */
  #placeGroup(g, entry) {
    const blocks = g.blocks.map(id => this.#schema.block(id)).filter(Boolean);
    if (!blocks.length) return;
    if (g.collapsed) {
      entry.x = Math.min(...blocks.map(b => b.x));
      entry.y = Math.min(...blocks.map(b => b.y));
      entry.el.style.left = `${entry.x}px`;
      entry.el.style.top = `${entry.y}px`;
      return;
    }
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const b of blocks) {
      const el = this.#blocks.get(b.id)?.el;
      x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y);
      x1 = Math.max(x1, b.x + (el?.offsetWidth || 140)); y1 = Math.max(y1, b.y + (el?.offsetHeight || 60));
    }
    entry.x = x0 - PAD;
    entry.y = y0 - PAD - HEAD;
    // at least as wide as its header (Run, the name, the thread, −)
    const head = entry.el.firstElementChild;
    // (an icon is an <svg>: it has no offsetWidth, its box is measured on screen and taken back to world units)
    const width = c => c.offsetWidth ?? c.getBoundingClientRect().width / this.#view.zoom;
    const need = head ? [...head.children].reduce((w, c) => w + width(c), 0) + 6 * head.children.length + 10 : 0;
    Object.assign(entry.el.style, { left: `${entry.x}px`, top: `${entry.y}px`, width: `${Math.max(x1 - x0 + PAD * 2, need)}px`, height: `${y1 - y0 + PAD * 2 + HEAD}px` });
  }

  #layoutGroups() {
    for (const g of this.#schema.groups) {
      const entry = this.#groups.get(g.id);
      if (entry) this.#placeGroup(g, entry);
    }
  }

  /** The open group whose frame is at a world point (to drop blocks into it), or null. */
  groupAt(world) {
    for (const g of this.#schema.groups) {
      const entry = this.#groups.get(g.id);
      if (!entry || g.collapsed) continue;
      const w = entry.el.offsetWidth, ht = entry.el.offsetHeight;
      if (world.x >= entry.x && world.x <= entry.x + w && world.y >= entry.y && world.y <= entry.y + ht) return g.id;
    }
    return null;
  }

  /** The element of a port: of a block, of a group's «run», or the one a collapsed group shows for a block inside it. */
  #portEl(id, side, port) {
    const g = this.#schema.group(id);
    if (g) return this.#groups.get(id)?.ports.get(`${side}:${port}`) ?? null;
    const holder = this.#schema.groupOf(id);
    if (holder?.collapsed) return this.#groups.get(holder.id)?.ports.get(`${side}:${id}.${port}`) ?? null;
    return this.#blocks.get(id)?.ports.get(`${side}:${port}`) ?? null;
  }

  /**
   * Where a port's dot is, in world coordinates, and `dir`: the way its link leaves it (1 to the
   * right, -1 to the left; a mirrored block's ports the other way).
   */
  #portAt(id, side, port) {
    const el = this.#portEl(id, side, port);
    if (!el) return null;
    const g = this.#schema.group(id);
    const holder = g ? null : this.#schema.groupOf(id);
    if (g || holder?.collapsed) {
      const entry = this.#groups.get(g?.id ?? holder.id);
      if (g && !g.collapsed) {
        // the frame's header: «run» from outside on the left edge; to the inside after its word
        const x = entry.x + (side === 'in' ? 0 : el.offsetLeft + el.offsetWidth);
        return { x, y: entry.y + el.offsetTop + el.offsetHeight / 2, dir: side === 'in' ? -1 : 1 };
      }
      return { x: entry.x + (side === 'in' ? 0 : entry.el.offsetWidth), y: entry.y + el.offsetTop + el.offsetHeight / 2, dir: side === 'in' ? -1 : 1 };
    }
    const entry = this.#blocks.get(id);
    const b = this.#schema.block(id);
    const right = (side === 'out') !== !!b.mirror;
    const x = b.x + (right ? entry.el.offsetWidth : 0);
    const y = b.y + el.offsetTop + el.offsetHeight / 2;
    return { x, y, dir: right ? 1 : -1 };
  }

  /** A link inside a collapsed group (both ends in it, or from its «run»): not drawn. */
  #insideCollapsed(l) {
    const scope = (end, from) => (this.#schema.group(end[0]) ? (from ? end[0] : null) : this.#schema.groupOf(end[0])?.id ?? null);
    const a = scope(l.from, true), b = scope(l.to, false);
    return !!a && a === b && !!this.#schema.group(a)?.collapsed;
  }

  #drawLinks() {
    const ns = 'http://www.w3.org/2000/svg';
    this.#svg.replaceChildren();
    for (const old of this.#world.querySelectorAll('.lgc-val')) old.remove();
    this.#ends = [];
    for (const l of this.#schema.data.links) {
      if (this.#insideCollapsed(l)) continue;
      const a = this.#portAt(l.from[0], 'out', l.from[1]);
      const b = this.#portAt(l.to[0], 'in', l.to[1]);
      if (!a || !b) continue;
      const key = linkKey(l);
      const type = this.#portEl(l.from[0], 'out', l.from[1])?.dataset.type ?? 'any';
      const toType = this.#portEl(l.to[0], 'in', l.to[1])?.dataset.type ?? 'any';
      const value = this.#values.get(`${l.from[0]}.${l.from[1]}`);
      // its colour: an output of any type takes the type of the input, else of the value passing
      const shown = type !== 'any' ? type : toType !== 'any' ? toType : typeOfValue(value) ?? 'any';
      const d = curve(a, b);
      const hit = document.createElementNS(ns, 'path');
      hit.setAttribute('d', d);
      hit.setAttribute('class', 'lgc-hit');
      hit.dataset.link = key;
      const path = document.createElementNS(ns, 'path');
      path.setAttribute('d', d);
      path.setAttribute('class', `lgc-link t-${shown}${this.#selLinks.has(key) ? ' sel' : ''}${l.from[1] === 'error' ? ' error' : ''}${typesMatch(type, toType) ? '' : ' mismatch'}`);
      path.dataset.link = key;
      this.#svg.append(hit, path);
      this.#ends.push({ a, b, type: l.from[1] === 'error' ? 'error' : shown, from: [l.from[0], l.from[1]], to: [l.to[0], l.to[1]] });
      if (value !== undefined) {
        path.classList.add('live');
        // its last value under the pointer (values shown on the ports, on the links, or both)
        const tip = document.createElementNS(ns, 'title');
        tip.textContent = formatLogicValue(value, this.#lang);
        hit.append(tip);
        if (this.#display.linkValues) {
          const pill = h('span', { class: `lgc-val${l.from[1] === 'error' ? ' error' : ''}`, style: `left:${(a.x + b.x) / 2}px;top:${(a.y + b.y) / 2}px` }, formatLogicValue(value, this.#lang));
          this.#world.append(pill);
        }
      }
    }
    if (this.#temp) this.#svg.append(this.#temp);
    this.#drawPick();
    this.#drawEdges();
  }

  /**
   * The labels on the edge of the view: a link with one end in view and the other out of it gets,
   * where its curve leaves the view, the name of the block at the far end. The links of one port that
   * leave the view close to each other share a label (the names of all their blocks). Labels on one
   * side do not overlap.
   */
  #drawEdges() {
    const box = this.#edges;
    if (!box) return;
    box.replaceChildren();
    this.#arrows.replaceChildren();
    const W = this.el.clientWidth, H = this.el.clientHeight;
    if (!W || !H || !this.#ends.length) return;
    const M = 6;   // the labels stay this far from the edge
    const { x: vx, y: vy, zoom } = this.#view;
    const screen = p => ({ x: vx + p.x * zoom, y: vy + p.y * zoom });
    const inView = p => p.x >= M && p.x <= W - M && p.y >= M && p.y <= H - M;
    const labels = new Map();   // 'visible port|side' → [{ side, xs, ys, type, names: Map(id → name) }]
    for (const e of this.#ends) {
      const fromIn = inView(screen(e.a)), toIn = inView(screen(e.b));
      if (fromIn === toIn) continue;
      // along the curve, from the end in view, to where it leaves the view
      const at = t => screen(bezier(e.a, e.b, fromIn ? t : 1 - t));
      let lo = 0, hi = 1;
      for (let i = 1; i <= 24; i++) { if (!inView(at(i / 24))) { hi = i / 24; break; } lo = i / 24; }
      for (let i = 0; i < 12; i++) { const mid = (lo + hi) / 2; if (inView(at(mid))) lo = mid; else hi = mid; }
      const p = at(lo);
      const side = p.x <= M + 1 ? 'l' : p.x >= W - M - 1 ? 'r' : p.y <= M + 1 ? 't' : 'b';
      const near = fromIn ? e.from : e.to;
      const far = this.#endName(fromIn ? e.to[0] : e.from[0]);
      const key = `${fromIn ? 'out' : 'in'}:${near[0]}.${near[1]}|${side}`;
      // one label for the links of one port that leave the view close to each other
      const along = side === 'l' || side === 'r' ? 'ys' : 'xs';
      const pos = along === 'ys' ? p.y : p.x;
      const list = labels.get(key) ?? labels.set(key, []).get(key);
      let label = list.find(x => Math.abs(x[along].reduce((s, v) => s + v, 0) / x[along].length - pos) < 32);
      if (!label) list.push(label = { side, xs: [], ys: [], type: e.type, names: new Map() });
      label.xs.push(p.x); label.ys.push(p.y);
      label.names.set(far.id, far.name);
    }
    const placed = [];
    for (const { side, xs, ys, type, names } of [...labels.values()].flat()) {
      const all = [...names];
      const shown = all.slice(0, 3);
      const el = h('div', { class: `lgc-edge ${side}`, style: `--pc: var(--lt-${type}, var(--lt-any))` },
        h('span', { class: 'lgc-edge-a', 'aria-hidden': 'true' }, { l: '←', r: '→', t: '↑', b: '↓' }[side]),
        ...shown.map(([id, name]) => h('button', { type: 'button', class: 'lgc-edge-n', dataset: { id }, title: name }, name)),
        all.length > shown.length ? h('span', { class: 'lgc-edge-more', title: all.slice(3).map(([, n]) => n).join(', ') }, `+${all.length - shown.length}`) : null);
      box.append(el);
      const w = el.offsetWidth, ht = el.offsetHeight;
      const px = xs.reduce((s, v) => s + v, 0) / xs.length, py = ys.reduce((s, v) => s + v, 0) / ys.length;
      let x = side === 'l' ? M : side === 'r' ? W - M - w : px - w / 2;
      let y = side === 't' ? M : side === 'b' ? H - M - ht : py - ht / 2;
      x = Math.min(Math.max(M, x), Math.max(M, W - M - w));
      y = Math.min(Math.max(M, y), Math.max(M, H - M - ht));
      placed.push({ el, side, x, y, w, h: ht });
    }
    // On each side, one after the other along the edge
    for (const side of ['l', 'r', 't', 'b']) {
      const along = side === 'l' || side === 'r' ? 'y' : 'x', size = along === 'y' ? 'h' : 'w';
      let end = -Infinity;
      for (const p of placed.filter(q => q.side === side).sort((a, b) => a[along] - b[along])) {
        p[along] = Math.max(p[along], end + 3);
        end = p[along] + p[size];
      }
    }
    for (const p of placed) Object.assign(p.el.style, { left: `${p.x}px`, top: `${p.y}px` });
    if (this.#display.arrows) this.#drawArrows(W, H, M, screen, inView, placed);
  }

  /** The arrows of the direction, in screen pixels over the drawing (see the class comment). */
  #drawArrows(W, H, M, screen, inView, labels) {
    const ns = 'http://www.w3.org/2000/svg';
    const dist = (p, side) => (side === 'l' ? p.x : side === 'r' ? W - p.x : side === 't' ? p.y : H - p.y);
    // how far from the edge an arrow goes on a side: 50 px, or 12 px past a label there
    const needOn = (side, p) => {
      let need = ARROW_EDGE;
      for (const l of labels) {
        if (l.side !== side) continue;
        const across = side === 'l' || side === 'r' ? p.y >= l.y - 3 && p.y <= l.y + l.h + 3 : p.x >= l.x - 3 && p.x <= l.x + l.w + 3;
        if (!across) continue;
        const span = side === 'l' ? l.x + l.w : side === 'r' ? W - l.x : side === 't' ? l.y + l.h : H - l.y;
        need = Math.max(need, span + ARROW_PAST_LABEL);
      }
      return need;
    };
    const out = [];
    for (const e of this.#ends) {
      const a = screen(e.a), b = screen(e.b);
      const aIn = inView(a), bIn = inView(b);
      // the curve on the screen, sampled, with the length so far
      const n = Math.min(400, Math.max(24, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 4)));
      const pts = [];
      let len = 0;
      for (let i = 0; i <= n; i++) {
        const p = screen(bezier(e.a, e.b, i / n));
        if (i) len += Math.hypot(p.x - pts[i - 1].x, p.y - pts[i - 1].y);
        pts.push({ x: p.x, y: p.y, s: len });
      }
      const atLength = s => { const i = pts.findIndex(p => p.s >= s); return i < 0 ? n : i; };
      const put = i => out.push({ i, pts, type: e.type });
      const short = len < ARROW_SHORT;
      if (aIn && bIn) {
        if (!short) put(atLength(ARROW_NEAR));
        if (len >= ARROW_NONE) put(atLength(len - ARROW_NEAR));
        continue;
      }
      // a short link: one arrow, near the block in view (going out of the view: the one it leaves)
      if (short && (aIn || bIn)) { put(aIn ? atLength(ARROW_NEAR) : atLength(len - ARROW_NEAR)); continue; }
      if (aIn) put(atLength(ARROW_NEAR));
      if (bIn) put(atLength(len - ARROW_NEAR));
      // each end out of view: from that end, where the curve comes into the view, then far enough in
      // (a short link with neither block in view: only on the side of the block it reaches)
      for (const [far, order] of [[!aIn && !short, [...pts.keys()]], [!bIn, [...pts.keys()].reverse()]]) {
        if (!far) continue;
        const first = order.findIndex(k => inView(pts[k]));
        if (first <= 0) continue;
        const prev = pts[order[first - 1]];
        const side = prev.x < M ? 'l' : prev.x > W - M ? 'r' : prev.y < M ? 't' : 'b';
        const need = needOn(side, pts[order[first]]);
        const k = order.slice(first).find(k => inView(pts[k]) && dist(pts[k], side) >= need);
        if (k !== undefined) put(k);
      }
    }
    for (const { i, pts, type } of out) {
      const p = pts[i], q = pts[Math.min(pts.length - 1, i + 1)], r = pts[Math.max(0, i - 1)];
      const deg = Math.atan2(q.y - r.y, q.x - r.x) * 180 / Math.PI;
      const tri = document.createElementNS(ns, 'path');
      tri.setAttribute('d', 'M4 0L-4 -4L-2.3 0L-4 4Z');
      tri.setAttribute('class', `lgc-arrow t-${type}`);
      tri.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${deg.toFixed(1)})`);
      this.#arrows.append(tri);
    }
  }

  /** The name a label shows for the end of a link: the block, or the group it is drawn as. */
  #endName(id) {
    const holder = this.#schema.groupOf(id);
    const g = this.#schema.group(id) ?? (holder?.collapsed ? holder : null);
    if (g) return { id: g.id, name: g.name };
    const b = this.#schema.block(id);
    const def = b && this.#defs.get(b.type);
    const comp = def?.role === 'component' ? this.#componentOf(b) : null;
    return { id, name: b ? this.#titles(b, def, comp).title : id };
  }

  /** Brings a block (or a group) to the middle of the view, at the same zoom, and selects it. */
  reveal(id) {
    const g = this.#schema.group(id);
    const entry = g ? this.#groups.get(id) : this.#blocks.get(id);
    const b = g ? null : this.#schema.block(id);
    if (!entry || (!g && !b)) return;
    const x = (g ? entry.x : b.x) + entry.el.offsetWidth / 2, y = (g ? entry.y : b.y) + entry.el.offsetHeight / 2;
    const { zoom } = this.#view;
    this.setView({ x: this.el.clientWidth / 2 - x * zoom, y: this.el.clientHeight / 2 - y * zoom, zoom });
    if (g) this.select([], [], { groups: [id] }); else this.select([id]);
  }

  #applyView() {
    const { x, y, zoom } = this.#view;
    this.#world.style.transform = `translate(${x}px, ${y}px) scale(${zoom})`;
    this.el.style.backgroundPosition = `${x}px ${y}px`;
    this.el.style.backgroundSize = `${GRID * zoom}px ${GRID * zoom}px`;
    this.#drawEdges();
  }

  // ------------------------------------------------------------------ view

  toWorld(clientX, clientY) {
    const r = this.el.getBoundingClientRect();
    return { x: (clientX - r.left - this.#view.x) / this.#view.zoom, y: (clientY - r.top - this.#view.y) / this.#view.zoom };
  }

  /** The middle of what is visible, in world coordinates. */
  center() {
    const r = this.el.getBoundingClientRect();
    return this.toWorld(r.left + r.width / 2, r.top + r.height / 2);
  }

  setView(view, { save = true } = {}) {
    this.#view = { x: view.x, y: view.y, zoom: Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, view.zoom)) };
    this.#applyView();
    this.emit('view', this.view);
    if (save && !this.#readOnly) {
      clearTimeout(this._viewTimer);
      this._viewTimer = setTimeout(() => this.#schema.setView(this.#view), 400);
    }
  }

  zoomAt(factor, clientX, clientY) {
    const r = this.el.getBoundingClientRect();
    const cx = clientX ?? r.left + r.width / 2, cy = clientY ?? r.top + r.height / 2;
    const zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, this.#view.zoom * factor));
    const k = zoom / this.#view.zoom;
    this.setView({ x: cx - r.left - (cx - r.left - this.#view.x) * k, y: cy - r.top - (cy - r.top - this.#view.y) * k, zoom });
  }

  /** Everything (or the given blocks) in view. */
  fit(ids = null) {
    const boxes = [];
    for (const b of this.#schema.data.blocks) {
      if (ids && !ids.includes(b.id)) continue;
      const el = this.#blocks.get(b.id)?.el;
      if (el) boxes.push([b.x, b.y, b.x + el.offsetWidth, b.y + el.offsetHeight]);
    }
    for (const [id, entry] of this.#groups) {
      if (ids && !this.#schema.group(id)?.blocks.some(b => ids.includes(b))) continue;
      boxes.push([entry.x, entry.y, entry.x + entry.el.offsetWidth, entry.y + entry.el.offsetHeight]);
    }
    const r = this.el.getBoundingClientRect();
    if (!boxes.length || !r.width) { this.setView({ x: r.width / 2 || 0, y: r.height / 2 || 0, zoom: 1 }); return; }
    const x0 = Math.min(...boxes.map(b => b[0])), y0 = Math.min(...boxes.map(b => b[1]));
    const x1 = Math.max(...boxes.map(b => b[2] || b[0] + 160)), y1 = Math.max(...boxes.map(b => b[3] || b[1] + 80));
    const pad = 48;
    const zoom = Math.min(1.2, Math.max(MIN_ZOOM, Math.min((r.width - pad * 2) / Math.max(1, x1 - x0), (r.height - pad * 2) / Math.max(1, y1 - y0))));
    this.setView({ x: r.width / 2 - ((x0 + x1) / 2) * zoom, y: r.height / 2 - ((y0 + y1) / 2) * zoom, zoom });
  }

  // ------------------------------------------------------------------ selection

  select(blocks = [], links = [], { add = false, groups = [] } = {}) {
    if (!add) { this.#sel.clear(); this.#selLinks.clear(); this.#selGroups.clear(); }
    blocks.forEach(id => this.#sel.add(id));
    links.forEach(k => this.#selLinks.add(k));
    groups.forEach(id => this.#selGroups.add(id));
    this.#selectionChanged();
  }

  #selectionChanged() {
    for (const [id, entry] of this.#blocks) entry.el.classList.toggle('sel', this.#sel.has(id));
    for (const [id, entry] of this.#groups) entry.el.classList.toggle('sel', this.#selGroups.has(id));
    this.#drawLinks();
    this.emit('select', this.selection);
  }

  removeSelection() {
    if (this.#readOnly) return;
    const links = this.#schema.data.links.filter(l => this.#selLinks.has(linkKey(l)));
    if (this.#selGroups.size) this.#schema.removeGroups([...this.#selGroups], { blocks: [...this.#sel] });
    else if (this.#sel.size) this.#schema.removeBlocks([...this.#sel]);
    else if (links.length) this.#schema.disconnect(links);
    this.#sel.clear();
    this.#selLinks.clear();
    this.#selGroups.clear();
    this.emit('select', this.selection);
  }

  /** A group of the selected blocks (those in no group); it gets selected. Returns its id, or null. */
  groupSelection() {
    if (this.#readOnly || !this.#sel.size) return null;
    const taken = new Set(this.#schema.groups.map(g => g.name));
    let n = this.#schema.groups.length + 1;
    while (taken.has(`${this.#labels.group} ${n}`)) n++;
    const id = this.#schema.addGroup([...this.#sel], { name: `${this.#labels.group} ${n}` });
    if (id) this.select([], [], { groups: [id] });
    return id;
  }

  /** Undoes the selected groups: their blocks stay, selected. */
  ungroupSelection() {
    if (this.#readOnly || !this.#selGroups.size) return;
    const blocks = [...this.#selGroups].flatMap(id => this.#schema.group(id)?.blocks ?? []);
    this.#schema.ungroup([...this.#selGroups]);
    this.select(blocks);
  }

  /** Copies of the selection, one step of the history: blocks (Ctrl+D) and groups with their blocks. */
  duplicateSelection() {
    if (this.#readOnly || (!this.#sel.size && !this.#selGroups.size)) return;
    const f = this.#schema.extract([...this.#sel], [...this.#selGroups]);
    // blocks all of one group (and no group selected): the copies stay in it
    const homes = new Set([...this.#sel].map(id => this.#schema.groupOf(id)?.id ?? null));
    const home = !this.#selGroups.size && homes.size === 1 ? [...homes][0] : null;
    const { blocks, groups } = this.#schema.insert(f, { x: f.origin[0] + 24, y: f.origin[1] + 24, group: home, what: 'duplicate' });
    this.select(blocks.filter(id => !groups.includes(this.#schema.groupOf(id)?.id)), [], { groups });
  }

  // ------------------------------------------------------------------ clipboard

  /** The selection as a fragment (LogicSchema.extract): blocks and groups with their blocks; null when nothing is selected. */
  selectionFragment() {
    if (!this.#sel.size && !this.#selGroups.size) return null;
    return this.#schema.extract([...this.#sel], [...this.#selGroups]);
  }

  /** Ctrl+C: the selection goes to the clipboard. Returns the fragment, or null. */
  copySelection() {
    const f = this.selectionFragment();
    if (f && this.#clipboard) this.#clipboard.write(f, this.#schema);
    return f;
  }

  /** Ctrl+X: the selection goes to the clipboard and away from the schema (removing is one step of the history). */
  cutSelection() {
    if (this.#readOnly) return null;
    const f = this.copySelection();
    if (f) this.removeSelection();
    return f;
  }

  /**
   * Ctrl+V: a fragment (the clipboard's, unless one is given) into the schema, one step of the
   * history: its top left corner at `at` (a world point), else where the pointer is on the canvas,
   * else in the middle of the view, a step further while that place is taken; inside an open group
   * when it lands in one. What is pasted gets selected. Returns { blocks, groups }, or null.
   */
  paste(fragment = null, at = null) {
    if (this.#readOnly) return null;
    const f = fragment ?? this.#clipboard?.read(this.#schema);
    if (!f?.blocks?.length) return null;
    const p = at ?? this.#pointer ?? this.center();
    let x = snap(p.x), y = snap(p.y);
    if (!at) while (this.#schema.data.blocks.some(b => Math.abs(b.x - x) < 16 && Math.abs(b.y - y) < 16)) { x += 30; y += 30; }
    const res = this.#schema.insert(f, { x, y, group: this.groupAt({ x, y }), what: 'paste' });
    this.select(res.blocks.filter(id => !res.groups.includes(this.#schema.groupOf(id)?.id)), [], { groups: res.groups });
    this.el.focus({ preventScroll: true });
    return res;
  }

  /** Whether the clipboard has something to paste here. */
  get canPaste() { return !this.#readOnly && !!this.#clipboard?.has?.(this.#schema); }

  /** Adds a block of a definition (at a world point, or in the middle of the view) and selects it; dropped in an open group, it goes into it. */
  place(def, at = null) {
    if (this.#readOnly) return null;
    const p = at ?? this.center();
    let x = snap(p.x - 70), y = snap(p.y - 20);
    // Clicked in the palette again and again: each one a step further, not on top of the last
    if (!at) while (this.#schema.data.blocks.some(b => Math.abs(b.x - x) < 16 && Math.abs(b.y - y) < 16)) { x += 30; y += 30; }
    const id = this.#schema.addBlock(def, { x, y, group: at ? this.groupAt(at) : null });
    this.select([id]);
    this.el.focus({ preventScroll: true });
    return id;
  }

  // ------------------------------------------------------------------ live

  /** Shows a running program on the drawing: values on the links and ports, blocks' (and groups') states. */
  attach(live, schemaName) {
    this.detach();
    this.#live = live;
    this.#schemaName = schemaName;
    const prefix = `${schemaName}/`;
    this.#onValues = ({ values }) => {
      for (const [key, v] of Object.entries(values)) if (key.startsWith(prefix)) this.#values.set(key.slice(prefix.length), v);
      this.#showValues();
    };
    // values hidden: not listened to at all
    if (this.#valuesShown) this.#listenValues();
    const onStates = ({ states }) => {
      for (const [key, s] of Object.entries(states)) if (key.startsWith(prefix)) this.#states.set(key.slice(prefix.length), s);
      for (const [id, entry] of this.#blocks) {
        const s = this.#states.get(id);
        entry.el.classList.toggle('run', s === 'run');
        entry.el.classList.toggle('err', s === 'error');
      }
      for (const [id, entry] of this.#groups) entry.el.classList.toggle('run', this.#states.get(id) === 'run');
    };
    live.on('states', onStates);
    this.#liveOff = [() => this.#forgetValues(), () => live.off('states', onStates)];
    this.el.classList.add('lgc-live');
  }

  #listenValues() {
    if (this.#listening || !this.#live || !this.#onValues) return;
    this.#live.on('values', this.#onValues);
    this.#listening = true;
  }

  /** Values hidden (or detached): no more listening, the values kept are forgotten and wiped off the drawing. */
  #forgetValues() {
    if (this.#listening) this.#live?.off('values', this.#onValues);
    this.#listening = false;
    this.#values.clear();
    for (const entry of [...this.#blocks.values(), ...this.#groups.values()]) {
      for (const p of entry.ports.values()) { const v = p.querySelector('.lgc-v'); if (v) v.textContent = ''; }
    }
  }

  detach() {
    this.#liveOff.forEach(f => f());
    this.#liveOff = [];
    this.#live = null;
    this.#onValues = null;
    this.#values.clear();
    this.#states.clear();
    this.el.classList.remove('lgc-live');
    for (const entry of [...this.#blocks.values(), ...this.#groups.values()]) {
      entry.el.classList.remove('run', 'err');
      for (const p of entry.ports.values()) { const v = p.querySelector('.lgc-v'); if (v) v.textContent = ''; }
    }
    this.#drawLinks();
  }

  #showValues() {
    if (this._valuesFrame) return;
    this._valuesFrame = requestAnimationFrame(() => {
      this._valuesFrame = 0;
      // the values next to the inputs only when they are shown there
      const onPorts = this.#display.portValues;
      for (const entry of [...this.#blocks.values(), ...this.#groups.values()]) {
        for (const [key, el] of entry.ports) {
          if (!key.startsWith('in:')) continue;
          const v = onPorts ? this.#values.get(el.dataset.vkey) : undefined;
          const out = el.querySelector('.lgc-v');
          if (out) out.textContent = v === undefined ? '' : formatLogicValue(v, this.#lang, 12);
        }
      }
      this.#drawLinks();
    });
  }

  // ------------------------------------------------------------------ input

  #bind() {
    const el = this.el;
    el.addEventListener('wheel', e => {
      e.preventDefault();
      if (e.ctrlKey || e.metaKey || !e.shiftKey) this.zoomAt(Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.0015)), e.clientX, e.clientY);
      else this.setView({ ...this.#view, x: this.#view.x - e.deltaY });
    }, { passive: false });

    el.addEventListener('pointerdown', e => {
      if (e.target.closest?.('.lgc-dt[contenteditable="true"], .lgc-dt[contenteditable="plaintext-only"]')) return;   // writing a drawing's text
      // a label of a link that leaves the view: its block comes in view
      const edgeName = e.button === 0 ? e.target.closest?.('.lgc-edge-n') : null;
      if (edgeName) { e.preventDefault(); this.reveal(edgeName.dataset.id); el.focus({ preventScroll: true }); return; }
      if (e.target.closest?.('.lgc-edge')) { e.preventDefault(); return; }
      el.focus({ preventScroll: true });
      if (e.button === 1 || (e.button === 0 && this.#space)) { e.preventDefault(); this.#pan(e); return; }
      if (e.button !== 0) return;
      const dot = e.target.closest('.lgc-dot');
      const block = e.target.closest('.lgc-block');
      const head = e.target.closest('.lgc-gh');
      const link = e.target.closest('[data-link]');
      const collapse = e.target.closest('[data-collapse]');
      if (collapse) { e.preventDefault(); if (!this.#readOnly) this.#schema.setGroup(collapse.dataset.collapse, { collapsed: true }); return; }
      const portRowEl = e.target.closest('.lgc-p');
      if ((e.ctrlKey || e.metaKey) && portRowEl?.dataset.bid && !this.#readOnly) { e.preventDefault(); this.#pickPort(portRowEl, e); return; }
      if (dot && !this.#readOnly) { e.preventDefault(); this.#linkDrag(e, dot.parentElement); return; }
      const rs = e.target.closest('.lgc-rs');
      if (rs && !this.#readOnly) { this.#resizeDrag(e, rs.dataset.rs); return; }
      if (block?.dataset.group) { this.#groupDrag(e, block.dataset.group); return; }
      if (head) { this.#groupDrag(e, head.dataset.group); return; }
      if (block) { this.#blockDrag(e, block.dataset.id); return; }
      if (link) { this.select([], [link.dataset.link], { add: e.shiftKey }); return; }
      this.#bandSelect(e);
    });

    // where the pointer is, for Incolla (Ctrl+V)
    el.addEventListener('pointermove', e => { this.#pointer = this.toWorld(e.clientX, e.clientY); });
    el.addEventListener('pointerleave', () => { this.#pointer = null; });

    el.addEventListener('dblclick', e => {
      if (e.target.closest('.lgc-edges > *')) return;
      if (e.target.closest('.lgc-dot, [data-collapse]')) return;
      const block = e.target.closest('.lgc-block');
      const head = e.target.closest('.lgc-gh');
      if (block?.dataset.group) { if (!this.#readOnly) this.#schema.setGroup(block.dataset.group, { collapsed: false }); return; }
      if (head) { if (!this.#readOnly) this.#schema.setGroup(head.dataset.group, { collapsed: true }); return; }
      if (block?.dataset.draw) { this.editText(block.dataset.id); return; }
      if (block) this.emit('open', { id: block.dataset.id });
    });

    el.addEventListener('contextmenu', e => {
      e.preventDefault();
      if (e.target.closest('.lgc-edges > *')) return;
      const block = e.target.closest('.lgc-block');
      const head = e.target.closest('.lgc-gh');
      const link = e.target.closest('[data-link]');
      const world = this.toWorld(e.clientX, e.clientY);
      const group = block?.dataset.group ?? head?.dataset.group;
      if (group) {
        if (!this.#selGroups.has(group)) this.select([], [], { groups: [group] });
        this.emit('contextmenu', { kind: 'group', id: group, clientX: e.clientX, clientY: e.clientY, world });
      } else if (block) {
        if (!this.#sel.has(block.dataset.id)) this.select([block.dataset.id]);
        this.emit('contextmenu', { kind: 'block', id: block.dataset.id, clientX: e.clientX, clientY: e.clientY, world });
      } else if (link) {
        this.select([], [link.dataset.link]);
        this.emit('contextmenu', { kind: 'link', link: link.dataset.link, clientX: e.clientX, clientY: e.clientY, world });
      } else {
        this.emit('contextmenu', { kind: 'canvas', clientX: e.clientX, clientY: e.clientY, world });
      }
    });

    el.addEventListener('keydown', e => {
      if (e.target !== el) return;
      const mod = e.ctrlKey || e.metaKey;
      if (e.key === ' ') { this.#space = true; el.classList.add('lgc-pan'); e.preventDefault(); return; }
      if (e.key === 'Delete' || e.key === 'Backspace') { this.removeSelection(); e.preventDefault(); }
      else if (mod && e.key.toLowerCase() === 'a') { this.selectAll(); e.preventDefault(); }
      else if (mod && e.key.toLowerCase() === 'd' && (this.#sel.size || this.#selGroups.size) && !this.#readOnly) { this.duplicateSelection(); e.preventDefault(); }
      else if (mod && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'c' && this.#clipboard && (this.#sel.size || this.#selGroups.size)) { this.copySelection(); e.preventDefault(); }
      else if (mod && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'x' && this.#clipboard && (this.#sel.size || this.#selGroups.size) && !this.#readOnly) { this.cutSelection(); e.preventDefault(); }
      else if (mod && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'v' && this.#clipboard && !this.#readOnly) { this.paste(); e.preventDefault(); }
      else if (mod && e.key.toLowerCase() === 'g' && !this.#readOnly) { if (e.shiftKey) this.ungroupSelection(); else this.groupSelection(); e.preventDefault(); }
      else if (e.key === 'Escape') { if (this.#pick) this.#endPick(false); else this.select([]); }
      else if (e.key.startsWith('Arrow') && (this.#sel.size || this.#selGroups.size) && !this.#readOnly) {
        const step = e.shiftKey ? GRID : 1;
        const [dx, dy] = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
        const positions = {};
        for (const id of this.#movingIds()) { const b = this.#schema.block(id); if (b) positions[id] = [b.x + dx, b.y + dy]; }
        this.#schema.place(positions);
        e.preventDefault();
      }
    });
    el.addEventListener('keyup', e => { if (e.key === ' ') { this.#space = false; el.classList.remove('lgc-pan'); } });
    el.addEventListener('blur', () => { this.#space = false; el.classList.remove('lgc-pan'); });
  }

  /** The blocks that move with the selection: the selected ones and those of the selected groups. */
  #movingIds() {
    const ids = new Set(this.#sel);
    for (const id of this.#selGroups) for (const b of this.#schema.group(id)?.blocks ?? []) ids.add(b);
    return [...ids];
  }

  /** Selects every block drawn and every collapsed group. */
  selectAll() {
    const collapsed = this.#schema.groups.filter(g => g.collapsed);
    const hidden = new Set(collapsed.flatMap(g => g.blocks));
    this.select(this.#schema.data.blocks.filter(b => !hidden.has(b.id)).map(b => b.id), [], { groups: collapsed.map(g => g.id) });
  }

  #pan(e) {
    const start = { ...this.#view }, sx = e.clientX, sy = e.clientY;
    this.el.classList.add('lgc-panning');
    const move = ev => this.setView({ ...start, x: start.x + ev.clientX - sx, y: start.y + ev.clientY - sy });
    const end = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', end); this.el.classList.remove('lgc-panning'); };
    addEventListener('pointermove', move);
    addEventListener('pointerup', end);
  }

  #bandSelect(e) {
    const add = e.shiftKey;
    const before = add ? [...this.#sel] : [];
    const beforeGroups = add ? [...this.#selGroups] : [];
    const collapsed = () => [...this.#groups].filter(([id]) => this.#schema.group(id)?.collapsed);
    selectionGesture(e, {
      container: this.el,
      onUpdate: hit => {
        const ids = [...this.#blocks].filter(([, entry]) => hit(entry.el.getBoundingClientRect())).map(([id]) => id);
        for (const [id, entry] of this.#blocks) entry.el.classList.toggle('sel', before.includes(id) || ids.includes(id));
        for (const [id, entry] of collapsed()) entry.el.classList.toggle('sel', beforeGroups.includes(id) || hit(entry.el.getBoundingClientRect()));
      },
      onEnd: hit => {
        if (!hit) { this.select([]); return; }
        const ids = [...this.#blocks].filter(([, entry]) => hit(entry.el.getBoundingClientRect())).map(([id]) => id);
        const groups = collapsed().filter(([, entry]) => hit(entry.el.getBoundingClientRect())).map(([id]) => id);
        this.select([...new Set([...before, ...ids])], [], { groups: [...new Set([...beforeGroups, ...groups])] });
      },
    });
  }

  /** Moves blocks while the pointer moves (the selected ones, or those of the dragged groups); one step of the history at the end. */
  #moveDrag(e, ids, onEnd = null) {
    if (this.#readOnly) return;
    const sx = e.clientX, sy = e.clientY;
    const start = new Map(ids.map(i => [i, { ...this.#schema.block(i) }]).filter(([, b]) => b.id));
    let moved = false;
    const move = ev => {
      const dx = (ev.clientX - sx) / this.#view.zoom, dy = (ev.clientY - sy) / this.#view.zoom;
      if (!moved && Math.hypot(dx, dy) < 3) return;
      moved = true;
      for (const [i, b] of start) {
        const blk = this.#schema.block(i);
        if (!blk) continue;
        blk.x = ev.altKey ? b.x + dx : snap(b.x + dx);
        blk.y = ev.altKey ? b.y + dy : snap(b.y + dy);
        const entry = this.#blocks.get(i);
        if (entry) { entry.el.style.left = `${blk.x}px`; entry.el.style.top = `${blk.y}px`; }
      }
      this.#layoutGroups();
      this.#drawLinks();
    };
    const end = ev => {
      removeEventListener('pointermove', move);
      removeEventListener('pointerup', end);
      if (!moved) return;
      const positions = {};
      for (const [i, b] of start) {
        const blk = this.#schema.block(i);
        if (!blk) continue;
        positions[i] = [blk.x, blk.y];
        blk.x = b.x; blk.y = b.y;   // back as they were: place() records the move in the history
      }
      this.#schema.place(positions);
      onEnd?.(ev);
    };
    addEventListener('pointermove', move);
    addEventListener('pointerup', end);
  }

  #blockDrag(e, id) {
    if (e.shiftKey) { this.#sel.has(id) ? this.#sel.delete(id) : this.#sel.add(id); this.#selectionChanged(); return; }
    if (!this.#sel.has(id)) this.select([id]);
    // Blocks in no group dropped inside an open group go into it
    this.#moveDrag(e, this.#movingIds(), ev => {
      const free = [...this.#sel].filter(i => !this.#schema.groupOf(i));
      if (!free.length) return;
      const target = this.#groupUnder(ev, free);
      if (target) this.#schema.addToGroup(target, free);
    });
  }

  /** The open group under the pointer, not counting the frames of the blocks being dragged. */
  #groupUnder(ev) {
    const at = this.toWorld(ev.clientX, ev.clientY);
    return this.groupAt(at);
  }

  #groupDrag(e, id) {
    if (e.shiftKey) { this.#selGroups.has(id) ? this.#selGroups.delete(id) : this.#selGroups.add(id); this.#selectionChanged(); return; }
    if (!this.#selGroups.has(id)) this.select([], [], { groups: [id] });
    this.#moveDrag(e, this.#movingIds());
  }

  // ---- links made with Ctrl + clicks

  /**
   * A port clicked with Ctrl (Cmd) held: the first one starts, the next ones (of the other side,
   * that can be linked to it) are added or, clicked again, left out. Releasing Ctrl makes the links.
   */
  #pickPort(el, e) {
    const at = { bid: el.dataset.bid, side: el.dataset.side, port: el.dataset.port };
    const same = (p, q) => p.bid === q.bid && p.side === q.side && p.port === q.port;
    const pick = this.#pick;
    if (!pick) {
      const ns = 'http://www.w3.org/2000/svg';
      const rubber = document.createElementNS(ns, 'path');
      rubber.setAttribute('class', `lgc-link temp t-${el.dataset.type ?? 'any'}`);
      const move = ev => {
        const a = this.#portAt(at.bid, at.side, at.port);
        if (!a) return;
        const p = this.toWorld(ev.clientX, ev.clientY);
        rubber.setAttribute('d', at.side === 'out' ? curve(a, p) : curve({ ...p, dir: 1 }, a));
      };
      const up = ev => { if (ev.key === 'Control' || ev.key === 'Meta') this.#endPick(true); };
      const blur = () => this.#endPick(false);
      addEventListener('pointermove', move);
      addEventListener('keyup', up, true);
      addEventListener('blur', blur);
      this.#pick = { first: at, picked: [], rubber, off: () => { removeEventListener('pointermove', move); removeEventListener('keyup', up, true); removeEventListener('blur', blur); } };
      this.el.classList.add('lgc-picking');
      move(e);
      this.#drawLinks();
      return;
    }
    if (same(pick.first, at)) { this.#endPick(false); return; }
    const i = pick.picked.findIndex(p => same(p, at));
    if (i >= 0) pick.picked.splice(i, 1);
    else if (at.side !== pick.first.side && this.#schema.canLink(...this.#pickPair(pick.first, at))) pick.picked.push(at);
    this.#drawLinks();
  }

  /** [from, to] of a link between the first port picked and another one. */
  #pickPair(first, other) {
    const f = [first.bid, first.port], o = [other.bid, other.port];
    return first.side === 'out' ? [f, o] : [o, f];
  }

  /** The ports picked (marked) and the links that releasing Ctrl will make (dashed). */
  #drawPick() {
    for (const el of this.el.querySelectorAll('.lgc-p.picked')) el.classList.remove('picked', 'first');
    const pick = this.#pick;
    if (!pick) return;
    const ns = 'http://www.w3.org/2000/svg';
    const first = this.#portEl(pick.first.bid, pick.first.side, pick.first.port);
    first?.classList.add('picked', 'first');
    for (const p of pick.picked) {
      const el = this.#portEl(p.bid, p.side, p.port);
      el?.classList.add('picked');
      const [from, to] = this.#pickPair(pick.first, p);
      const a = this.#portAt(from[0], 'out', from[1]), b = this.#portAt(to[0], 'in', to[1]);
      if (!a || !b) continue;
      const path = document.createElementNS(ns, 'path');
      path.setAttribute('d', curve(a, b));
      path.setAttribute('class', `lgc-link temp t-${this.#portEl(from[0], 'out', from[1])?.dataset.type ?? 'any'}`);
      this.#svg.append(path);
    }
    this.#svg.append(pick.rubber);
  }

  /** Ctrl released (make = true): the links from the first port to the others; Esc: nothing. */
  #endPick(make) {
    const pick = this.#pick;
    if (!pick) return;
    pick.off();
    pick.rubber.remove();
    this.#pick = null;
    this.el.classList.remove('lgc-picking');
    if (make && pick.picked.length) this.#schema.connectMany(pick.picked.map(p => this.#pickPair(pick.first, p)));
    this.#drawLinks();
  }

  /** Dragging a link: from an output; from a linked input it takes its last link away. */
  #linkDrag(e, portEl) {
    const side = portEl.dataset.side;
    const id = portEl.dataset.bid;
    let from;
    let removing = null;
    if (side === 'out') from = [id, portEl.dataset.port];
    else {
      const links = this.#schema.data.links.filter(l => l.to[0] === id && l.to[1] === portEl.dataset.port);
      if (!links.length) return;
      removing = links.at(-1);
      from = removing.from;
    }
    const a = this.#portAt(from[0], 'out', from[1]);
    if (!a) return;
    const temp = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    temp.setAttribute('class', `lgc-link temp t-${this.#portEl(from[0], 'out', from[1])?.dataset.type ?? 'any'}`);
    temp.setAttribute('d', curve(a, this.toWorld(e.clientX, e.clientY)));
    this.#temp = temp;
    this.#svg.append(temp);   // seen while dragging, from the first move
    if (removing) { this.#schema.data.links = this.#schema.data.links.filter(l => l !== removing); this.#drawLinks(); }
    this.el.classList.add('lgc-linking');
    const targetOf = ev => {
      const over = document.elementFromPoint(ev.clientX, ev.clientY)?.closest?.('.lgc-p.in');
      return over && this.el.contains(over) ? over : null;
    };
    const move = ev => {
      const p = this.toWorld(ev.clientX, ev.clientY);
      temp.setAttribute('d', curve(a, p));
      for (const t of this.el.querySelectorAll('.lgc-p.target')) t.classList.remove('target');
      const over = targetOf(ev);
      if (over && this.#schema.canLink(from, [over.dataset.bid, over.dataset.port])) over.classList.add('target');
    };
    const end = ev => {
      removeEventListener('pointermove', move);
      removeEventListener('pointerup', end);
      this.#temp = null;
      temp.remove();
      this.el.classList.remove('lgc-linking');
      for (const t of this.el.querySelectorAll('.lgc-p.target')) t.classList.remove('target');
      const over = targetOf(ev);
      const target = over ? [over.dataset.bid, over.dataset.port] : null;
      if (removing) {
        // put it back as it was, then record what happened as one step
        this.#schema.data.links.push(removing);
        if (target && !(target[0] === removing.to[0] && target[1] === removing.to[1])) {
          if (!this.#schema.relink(removing, target)) this.#drawLinks();
        } else if (!target) this.#schema.disconnect([removing]);
        else this.#drawLinks();
        return;
      }
      if (target && target[0]) this.#schema.connect(from, target);
      else this.emit('linkDrop', { from, world: this.toWorld(ev.clientX, ev.clientY), clientX: ev.clientX, clientY: ev.clientY });
      this.#drawLinks();
    };
    addEventListener('pointermove', move);
    addEventListener('pointerup', end);
  }
}

/** A port's row: its dot, its name, its value (inputs). `bid`: the block (or group) the port is of. */
function portRow(p, side, bid, port, linked) {
  return h('div', {
    class: `lgc-p ${side} t-${p.type}${p.added ? ' added' : ''}${p.error ? ' error' : ''}${linked ? ' on' : ''}${p.error && !linked ? ' dim' : ''}`,
    dataset: { port, side, type: p.type, bid, vkey: `${bid}.${port}` },
  }, h('i', { class: 'lgc-dot' }), p.label ? h('span', {}, p.label) : null, h('em', { class: 'lgc-v' }));
}

const snap = v => Math.round(v / (GRID / 2)) * (GRID / 2);

/** A link from an output to an input: it leaves `a` and reaches `b` on their sides (`dir`: 1 right, -1 left; default out right, in left). */
function curve(a, b) {
  const dx = Math.max(40, Math.abs(b.x - a.x) / 2);
  const da = a.dir ?? 1, db = b.dir ?? -1;
  return `M${a.x} ${a.y} C${a.x + dx * da} ${a.y}, ${b.x + dx * db} ${b.y}, ${b.x} ${b.y}`;
}

/** The point at `t` (0 → a, 1 → b) of the curve that curve() draws. */
function bezier(a, b, t) {
  const dx = Math.max(40, Math.abs(b.x - a.x) / 2);
  const p1 = { x: a.x + dx * (a.dir ?? 1), y: a.y }, p2 = { x: b.x + dx * (b.dir ?? -1), y: b.y };
  const u = 1 - t;
  return {
    x: u * u * u * a.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * b.x,
    y: u * u * u * a.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * b.y,
  };
}

/** A short line under a block's title: its main settings. */
function summary(b, def, lang) {
  const parts = [];
  for (const c of def.config ?? []) {
    if (parts.length >= 2) break;
    const v = b.config?.[c.key];
    if (v === undefined || v === '' || c.type === 'checkbox') continue;
    if (c.when && Object.entries(c.when).some(([k, want]) => (Array.isArray(want) ? !want.includes(b.config?.[k]) : b.config?.[k] !== want))) continue;
    parts.push(typeof v === 'object' ? JSON.stringify(v) : String(v));
  }
  const s = parts.join(' · ');
  return s.length > 34 ? `${s.slice(0, 33)}…` : s;
}
