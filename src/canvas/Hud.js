import { h, icon, shortcuts, locale, host } from '@lilos/sdk';
import { Minimap } from './Minimap.js';

const { t } = locale.define('lilos:hud', {
  en: { strings: {
    zoomOut: 'Zoom out', zoomIn: 'Zoom in', fit: 'Show all', zoomReset: 'Zoom to 100%', help: 'Controls', withKey: '{text} ({keys})',
    fullscreen: 'Full screen', window: 'Window',
    'help.wheel': 'Wheel: zoom', 'help.move': 'Space + drag or middle button: move', 'help.select': 'Drag the background: select',
    'help.fit': '{keys}: show all',
  } },
});

/** 'Riduci (Ctrl −)', or just the text when the command has no shortcut. */
const withKey = (text, id) => (shortcuts.label(id) ? t('withKey', { text, keys: shortcuts.label(id) }) : text);

const help = () => [t('help.wheel'), t('help.move'), t('help.select'), shortcuts.label('desk.fit') && t('help.fit', { keys: shortcuts.label('desk.fit') })].filter(Boolean).join(' · ');

/**
 * Full screen or window. In the lilOS program (trusted) it is the program's setting `display`, as
 * F11 and Control Panel → Computer; elsewhere the browser's full screen of the page. Not in kiosk.
 */
function screenMode() {
  const native = () => host.native && host.trusted;
  let display = null;   // the program's mode, when it says it
  const btn = h('button', { class: 'zoom-screen', 'aria-pressed': 'false' });
  const full = () => (native() && display ? display !== 'window' : !!document.fullscreenElement);
  const show = () => {
    const on = full();
    const kiosk = display === 'kiosk';
    btn.hidden = kiosk || (!host.native && !document.fullscreenEnabled);
    btn.replaceChildren(icon(on ? 'fullscreenExit' : 'fullscreen'));
    btn.setAttribute('aria-pressed', String(on));
    const text = on ? t('window') : t('fullscreen');
    btn.setAttribute('aria-label', text);
    btn.title = host.native ? t('withKey', { text, keys: 'F11' }) : text;
  };
  btn.onclick = async () => {
    try {
      if (native()) {
        const next = full() ? 'window' : 'fullscreen';
        display = (await host.settings.set('display', next))?.display ?? next;
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
      }
    } catch { /* refused: the button keeps showing the real mode */ }
    show();
  };
  document.addEventListener('fullscreenchange', show);
  if (host.native) {
    host.on('display', mode => { display = mode; show(); });
    host.on('settings', s => { if (s?.display) { display = s.display; show(); } });
    host.settings.get().then(s => { display = s?.display ?? null; show(); }, () => {});
    host.info().then(show, () => {});   // host.trusted is known only after this
  }
  show();
  return btn;
}

/** Floating panel with the minimap and zoom controls. */
export function createHud(canvas) {
  const minimap = new Minimap(canvas);
  const pct = h('button', { class: 'zoom-pct', onclick: () => canvas.resetZoom() });
  const showZoom = ({ s }) => { pct.textContent = Math.round(s * 100) + '%'; };
  canvas.on('camera', showZoom);
  showZoom(canvas.cam);

  const zoomOut = h('button', { 'aria-label': t('zoomOut'), onclick: () => canvas.zoomBy(1 / 1.2) }, icon('minus'));
  const zoomIn = h('button', { 'aria-label': t('zoomIn'), onclick: () => canvas.zoomBy(1.2) }, icon('plus'));
  const fit = h('button', { 'aria-label': t('fit'), onclick: () => canvas.fit() }, icon('fit'));
  const screen = screenMode();
  const helpBtn = h('button', { 'aria-label': t('help') }, icon('help'));
  const titles = () => {
    zoomOut.title = withKey(t('zoomOut'), 'desk.zoomOut');
    zoomIn.title = withKey(t('zoomIn'), 'desk.zoomIn');
    fit.title = withKey(t('fit'), 'desk.fit');
    pct.title = withKey(t('zoomReset'), 'desk.zoomReset');
    helpBtn.title = help();
  };
  shortcuts.on('change', titles);
  titles();

  return h('div', { class: 'hud' }, minimap.el, h('div', { class: 'zoombar' }, zoomOut, pct, zoomIn, fit, screen, helpBtn));
}
