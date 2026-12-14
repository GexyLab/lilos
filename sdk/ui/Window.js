import { h } from '../core/dom.js';
import { Emitter } from '../core/events.js';
import { icon } from './icons.js';
import { locale } from '../core/locale.js';

const { t } = locale.define('lilos:sdk.window', {
  en: { strings: { minimize: 'Minimize', maximize: 'Maximize', restore: 'Restore', close: 'Close' } },
});

const CONTROLS = [
  { name: 'minimize', glyph: 'minus' },
  { name: 'maximize', glyph: 'max' },
  { name: 'close', glyph: 'x' },
];
/** The interface scale lilOS applies (--ui-zoom on <html>; 1 where it is not set, as in an app's sandbox). */
const uiZoom = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ui-zoom')) || 1;

/** Resize handles: four sides and four corners. */
export const WINDOW_EDGES = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'];

/**
 * Window frame: title bar (icon, title, subtitle, controls), body and resize handles.
 * It only renders and reports intents; placing, dragging, resizing, focusing and closing are
 * up to the window manager that hosts it.
 *
 * Every control and every resize edge can be turned on and off on its own, at creation or later:
 *   new Window({ controls: { minimize: false }, resizable: ['e', 's', 'se'] })
 *   win.setControl('close', false); win.setResizable(false)
 *
 * A window with `focusable: false` never takes the keyboard focus: clicking it brings it forward
 * but the focus, and the active window, stay where they were (the on-screen keyboard types there).
 * `onTop: true` keeps it above the windows without it.
 *
 * A window with `modal: true` is a dialog: while it is open, the windows opened before it in its
 * group (the window manager's `group`, by default the app that opened it) cannot be used. A press on
 * one of them brings the dialog forward and makes it flash; its title bar, body and edges get
 * `inert` and a layer covers it (setBlocked, called by the window manager).
 *
 * Interface scale (Control Panel → Aspetto → Dimensione): lilOS zooms the title bar and the body with
 * the CSS variable --ui-zoom, so text and controls grow while the window keeps its size. Sizes given
 * here are at 100%: a new window starts at width × scale and height × scale (never past 90% of the
 * screen because of it), and the limits follow the scale in use. `scale: 'self'` keeps the body at
 * 100%, for an app that scales its own contents (it reads --ui-scale; the title bar still scales).
 *
 * Before closing on the user's request, the window manager asks canClose() if the window sets it
 * (e.g. to offer saving changes): return true / false, or a Promise of it.
 *
 * To be reopened later as it is (workareas save their windows), an app window sets getState():
 * it returns plain JSON data, given back to the app as `args` when the window is recreated.
 *   win.getState = () => ({ file: editor.fileId })
 * `file` (or `files`, a list, for a window with tabs) says which files it shows: a file locked again
 * (FileCrypt) closes the window, or calls win.closeFiles(ids) when the window sets it.
 *
 * A window where the user selects files and folders tells which ones, for what acts on "the
 * selection" from outside it (the shortcut of an automation):
 *   win.selection = () => [...selectedIds]
 *
 * Events (intents, emitted by the controls):
 *   'minimize' | 'maximize' | 'close'
 * Events (state):
 *   'title'     { title, subtitle }
 *   'controls'  { controls, resizable } — a control or the resize edges changed
 *   'launch'    args — the app was launched again while this window was open (see apps/launcher.js)
 *   'cover'     true | false — a messageBox now covers the window, or the last one went (since SDK
 *               0.50.1): the window manager keeps it above the on-top windows of its own app meanwhile
 *   'dismiss'   right before 'destroy', when the window closes because it was asked to (the close
 *               button, a shortcut, lilOS closing an app hidden or a file locked again): it will not
 *               come back. Not emitted when lilOS closes it to recreate it later from getState()
 *               (a workarea reduced to an icon, an app update)
 *   'destroy'   the window is gone; listeners registered with `signal` are already removed
 */
export class Window extends Emitter {
  #abort = new AbortController();
  /** Optional: () => boolean | Promise<boolean>, asked before closing on the user's request. */
  canClose = null;
  /** Optional: () => JSON data to recreate the window with (passed back to the app as args). */
  getState = null;
  #controls = { minimize: true, maximize: true, close: true };
  #edges = new Set(WINDOW_EDGES);
  #flashTimer = 0;

  constructor({
    title = '', subtitle = '', icon: glyph = 'help',
    width = 640, height = 440, minWidth = 320, minHeight = 200, maxWidth = Infinity, maxHeight = Infinity,
    controls = {}, resizable = true, focusable = true, onTop = false, modal = false, scale = 'auto',
    // Shorthands, same as controls.minimize / controls.maximize / controls.close
    minimizable, maximizable, closable,
  } = {}) {
    super();
    Object.assign(this, { glyph, minWidth, minHeight, maxWidth, maxHeight, focusable, onTop, modal: !!modal });

    this.titleText = h('span', { class: 'win-title-text' });
    this.subtitleText = h('em');
    this.controlBar = h('div', { class: 'win-controls' });
    this.titlebar = h('div', { class: 'win-titlebar' },
      h('div', { class: 'win-title' }, icon(glyph), this.titleText, this.subtitleText),
      this.controlBar);
    this.body = h('div', { class: scale === 'self' ? 'win-body win-noscale' : 'win-body', dataset: { wheel: 'native' } });
    this.edgeLayer = h('div', { class: 'win-edges', 'aria-hidden': 'true' });
    this.el = h('section', { class: 'window', dataset: { kind: 'window' }, role: 'dialog' }, this.titlebar, this.body, this.edgeLayer);
    if (this.modal) {
      this.el.classList.add('modal');
      this.el.setAttribute('aria-modal', 'true');
    }

    if (!focusable) {
      this.el.classList.add('no-focus');
      // A press on it would move the focus here (or to the page): only its own fields take it
      this.el.addEventListener('mousedown', e => {
        if (!e.target.closest('input, textarea, select, [contenteditable]')) e.preventDefault();
      });
    }

    this.titlebar.addEventListener('dblclick', e => {
      if (this.#controls.maximize && !e.target.closest('button')) this.emit('maximize');
    });

    const given = { ...controls };
    if (minimizable !== undefined) given.minimize = minimizable;
    if (maximizable !== undefined) given.maximize = maximizable;
    if (closable !== undefined) given.close = closable;
    this.#applyControls(given);
    this.#applyResizable(resizable);
    this.setTitle(title, subtitle);
    // At the interface scale, without growing past the screen because of it
    const z = uiZoom();
    const grow = (v, room) => (z > 1 ? Math.min(v * z, Math.max(v, room)) : v * z);
    this.resizeTo(grow(width, innerWidth * 0.9), grow(height, innerHeight * 0.9));
  }

  get title() { return this.titleText.textContent; }
  get subtitle() { return this.subtitleText.textContent.replace(/^ — /, ''); }

  /** Which controls are on: { minimize, maximize, close } (a copy). */
  get controls() { return { ...this.#controls }; }

  /** Resize edges that are on (empty array: not resizable). */
  get resizable() { return WINDOW_EDGES.filter(e => this.#edges.has(e)); }

  /** True while the window is in the page, visible and focused. */
  get active() {
    return this.el.isConnected && !this.el.hidden && !this.el.classList.contains('inactive');
  }

  /** Aborted on destroy: pass it to addEventListener in window content to clean up automatically. */
  get signal() { return this.#abort.signal; }

  setTitle(title, subtitle = '') {
    this.titleText.textContent = title;
    this.subtitleText.textContent = subtitle ? ` — ${subtitle}` : '';
    this.el.setAttribute('aria-label', subtitle ? `${title} — ${subtitle}` : title);
    this.emit('title', { title, subtitle });
  }

  /** Turn one control ('minimize' | 'maximize' | 'close') on or off. */
  setControl(name, enabled) {
    this.setControls({ [name]: enabled });
  }

  /** Turn several controls on or off: { minimize?, maximize?, close? }. */
  setControls(changes) {
    this.#applyControls(changes);
    this.emit('controls', { controls: this.controls, resizable: this.resizable });
  }

  /** true (all edges), false (none) or a list of edges, e.g. ['e', 's', 'se']. */
  setResizable(value) {
    this.#applyResizable(value);
    this.emit('controls', { controls: this.controls, resizable: this.resizable });
  }

  /** Position in world coordinates. */
  moveTo(x, y) {
    this.el.style.left = Math.round(x) + 'px';
    this.el.style.top = Math.round(y) + 'px';
  }

  /** Size within the window's min/max (given at 100%, so times the interface scale): { w, h }. */
  constrain(w, h) {
    const z = uiZoom();
    const clamp = (v, lo, hi) => Math.min(Math.max(v, lo * z), Math.max(lo * z, hi * z));
    return { w: clamp(w, this.minWidth, this.maxWidth), h: clamp(h, this.minHeight, this.maxHeight) };
  }

  resizeTo(w, h) {
    const size = this.constrain(w, h);
    this.el.style.width = Math.round(size.w) + 'px';
    this.el.style.height = Math.round(size.h) + 'px';
  }

  setActive(active) {
    this.el.classList.toggle('inactive', !active);
  }

  setMaximized(maximized) {
    this.el.classList.toggle('max', maximized);
    const btn = this.controlBar.querySelector('.win-maximize');
    if (btn) {
      const label = t(maximized ? 'restore' : 'maximize');
      btn.title = label;
      btn.setAttribute('aria-label', label);
    }
  }

  /**
   * A dialog (modal window) is open over this one: nothing in it can be used, a layer covers it.
   * Called by the window manager.
   */
  setBlocked(blocked) {
    blocked = !!blocked;
    if (this.el.classList.contains('blocked') === blocked) return;
    this.el.classList.toggle('blocked', blocked);
    for (const part of [this.titlebar, this.body, this.edgeLayer]) part.inert = blocked;
    // A press on it must not take the focus away from the dialog (the browser would give it to the page)
    if (blocked) this.el.append(h('div', { class: 'win-blocker', 'aria-hidden': 'true', onmousedown: e => e.preventDefault() }));
    else this.el.querySelector(':scope > .win-blocker')?.remove();
  }

  /** True while a dialog keeps this window from being used. */
  get blocked() { return this.el.classList.contains('blocked'); }

  /** A short flash of the frame: the dialog asks for attention when its blocked window is pressed. */
  flash() {
    this.el.classList.remove('flash');
    void this.el.offsetWidth;   // restart the animation
    this.el.classList.add('flash');
    clearTimeout(this.#flashTimer);
    this.#flashTimer = setTimeout(() => this.el.classList.remove('flash'), 700);
  }

  /** Removes the element and every listener tied to `signal`. Called by the window manager. */
  destroy() {
    this.#abort.abort();
    clearTimeout(this.#flashTimer);
    this.el.remove();
    this.emit('destroy');
  }

  // ---------- Internals ----------

  #applyControls(changes) {
    for (const [name, on] of Object.entries(changes)) {
      if (Object.hasOwn(this.#controls, name)) this.#controls[name] = !!on;
    }
    const maximized = this.el.classList.contains('max');
    this.controlBar.replaceChildren(...CONTROLS.filter(c => this.#controls[c.name]).map(c => {
      const label = t(c.name === 'maximize' && maximized ? 'restore' : c.name);
      return h('button', { class: `win-${c.name}`, type: 'button', title: label, 'aria-label': label, onclick: () => this.emit(c.name) }, icon(c.glyph));
    }));
  }

  #applyResizable(value) {
    const list = value === true ? WINDOW_EDGES : Array.isArray(value) ? value.filter(e => WINDOW_EDGES.includes(e)) : [];
    this.#edges = new Set(list);
    this.edgeLayer.replaceChildren(...this.resizable.map(edge => h('div', { class: `win-edge ${edge}`, dataset: { edge } })));
    this.el.classList.toggle('resizable', this.#edges.size > 0);
  }
}
