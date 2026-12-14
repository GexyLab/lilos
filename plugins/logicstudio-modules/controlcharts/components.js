/**
 * The charts of automatic control, as Componenti UI of Logic Studio: Bode, Nyquist, Nichols,
 * pole-zero map, root locus, time response. The browser loads this file (served by the engine) in
 * lilOS and in the IDE; the kernel imports it only to read the definitions. It imports nothing: the
 * drawing is the control kinds of the SDK's chart library (sdk/ui/charts/control.js, SDK 0.50.0 /
 * lilOS 1.66.0), which render(el, c) finds in c.host.charts or c.charts.
 *
 * They draw what the blocks of logicstudio-control compute (and sig.response of the signals):
 *   Bode, Nyquist, Nichols   a response { w | f, db | mag, phase }   (ctl.response, sig.response)
 *   Poli e zeri              roots { poles, zeros, Ts }              (ctl.poles)
 *   Luogo delle radici       locus { branches, gains, … }           (ctl.rlocus)
 *   Risposta nel tempo       time { t, y }                           (ctl.step, ctl.impulse, ctl.simulate…)
 * Several systems on one chart: an added input port each (grow, up to 8: the port's name is the
 * system's name), or a list on «dati».
 */

const L = (en, it) => ({ en, it });
const COMMON = [{ name: 'enabled', type: 'bool', label: L('enabled', 'abilitato') }, { name: 'visible', type: 'bool', label: L('visible', 'visibile') }];
const P = (key, type, en, it, extra = {}) => ({ key, type, label: L(en, it), ...extra });
const O = (value, en, it) => ({ value, label: L(en, it) });
const num = v => (typeof v === 'number' ? v : v === null || v === undefined || v === '' ? NaN : Number(String(v).replace(',', '.')));
const list = v => String(v ?? '').split(/[;\s]+/).map(x => num(x.replace(',', '.'))).filter(Number.isFinite);

const BASE = [
  P('label', 'text', 'Title', 'Titolo', { default: '', translate: true }),
  P('height', 'number', 'Height (px)', 'Altezza (px)', { default: 300, min: 60, max: 2000 }),
  P('legend', 'checkbox', 'Legend', 'Legenda', { default: true }),
  P('tools', 'checkbox', 'Table view, PNG and CSV buttons', 'Pulsanti vista tabella, PNG e CSV', { default: true }),
  P('grid', 'checkbox', 'Grid', 'Griglia', { default: true }),
  P('zoom', 'checkbox', 'Zoom with the mouse', 'Zoom con il mouse', { default: true }),
];
const FREQ = P('freqUnit', 'select', 'Frequency in', 'Frequenza in', { default: 'rad/s', options: [O('rad/s', 'rad/s', 'rad/s'), O('Hz', 'Hz', 'Hz')] });
const DATA = label => ({ name: 'data', type: 'any', label });
const CLEAR = { name: 'clear', type: 'pulse', label: L('clear', 'pulisci') };
const WHOLE = { name: 'whole', type: 'pulse', label: L('whole view', 'vista intera'), hidden: true };
const PICKED = { name: 'picked', type: 'object', label: L('picked point', 'punto scelto') };
// the linked x, the cursors A and B and their hidden ports (D109, SDK 0.52.0): Bode and Time response
const XTOOLS = [
  P('link', 'text', 'Link the x with (a name shared by the charts)', 'Collega la x con (un nome comune ai grafici)', { default: '' }),
  P('cursors', 'checkbox', 'Cursors A and B (click on the chart)', 'Cursori A e B (clic sul grafico)', { default: false }),
];
const VIEW_IN = { name: 'viewX', type: 'object', label: L('x view {min, max} (null: whole)', 'vista x {min, max} (null: intera)'), hidden: true };
const XPORTS_OUT = [
  { name: 'viewX', type: 'object', label: L('x view {min, max}', 'vista x {min, max}'), hidden: true },
  { name: 'cursor', type: 'object', label: L('cursor {cursor, x, values}', 'cursore {cursor, x, values}'), hidden: true },
  { name: 'difference', type: 'object', label: L('difference A–B {dx, dy}', 'differenza A–B {dx, dy}'), hidden: true },
];
/** The options of the linked x and the cursors; the input «x view» is bound by bindView. */
function xToolsOptions(c) {
  const p = c.props;
  if (c.design) return {};
  return {
    ...(typeof p.link === 'string' && p.link.trim() && { link: p.link.trim() }), ...(p.cursors === true && { cursors: true }),
    onViewX: v => c.send('viewX', v), onCursor: v => c.send('cursor', v), onDiff: v => c.send('difference', v),
  };
}
function bindView(c, ch) {
  if (ch && !c.design) c.on('viewX', v => { if (typeof ch.setViewX === 'function') ch.setViewX(v && typeof v === 'object' ? v : null); });
}
const GROW = label => ({ inputs: { type: 'object', name: 'user', max: 8, label } });

/** The options of the SDK chart from the props. */
function optionsOf(c, extra = {}) {
  const p = c.props;
  return {
    lang: c.lang, title: p.label ? c.t(p.label) : '', height: num(p.height) > 0 ? num(p.height) : 300,
    legend: p.legend !== false, tools: p.tools !== false && !c.design, grid: p.grid !== false, zoom: p.zoom !== false && !c.design,
    onPick: point => c.send('picked', point),
    ...extra,
  };
}

/**
 * Draws the chart and binds its inputs: «dati» (all the systems), one added port per system,
 * «pulisci», «vista intera». Returns the chart, or null (an older lilOS: a message instead).
 */
function mount(el, c, kind, extra, preview) {
  el.classList.add('lui-chartc', `lui-chartc-${kind}`);
  const lib = c.host?.charts ?? c.charts;
  const ports = c.added?.inputs ?? [];
  let ch;
  try {
    if (!lib?.chart) throw new Error('charts');
    ch = lib.chart(el, { kind, series: c.design ? preview(ports.map(p => p.name)) : ports.map(p => ({ name: p.name, data: null })), options: optionsOf(c, extra) });
  } catch {
    el.append(c.h('div', { class: 'lui-missing' }, c.icon('warning'), String(c.lang).startsWith('it') ? 'Serve lilOS 1.66.0 o successivo' : 'Needs lilOS 1.66.0 or later'));
    return null;
  }
  if (c.design) return ch;
  // a system by its port's name; by its place when the name is a number (the SDK reads «2» as an index)
  ports.forEach((p, i) => c.on(p.id, v => { if (v !== undefined) ch.setSeries(/^\d+$/.test(p.name) ? i : p.name, v); }));
  c.on('data', v => ch.update(v));
  c.on('clear', () => ch.clear());
  c.on('whole', () => ch.resetView());
  return ch;
}

// ---------------------------------------------------------------- made-up data for the editor
const DEG = 180 / Math.PI;
/** k / Π(s + p) on log-spaced w: the response of the editor's preview. */
function previewResponse(k, ps) {
  const w = Array.from({ length: 200 }, (_, i) => 10 ** (-2 + 4 * i / 199));
  const db = [], phase = [];
  for (const x of w) {
    let m = k, ph = 0;
    for (const p of ps) { m /= Math.hypot(x, p); ph -= Math.atan2(x, p) * DEG; }
    db.push(20 * Math.log10(m)); phase.push(ph);
  }
  return { w, db, phase };
}
const names = (given, fallback) => (given.length ? given : fallback);
const responses = given => names(given, ['G']).map((name, i) => ({ name, ...previewResponse([30, 10, 60][i % 3], [1, 2, 3]) }));
const PREVIEW = {
  bode: responses,
  nyquist: given => responses(given).slice(0, 1),
  nichols: given => responses(given).slice(0, 1),
  pzmap: given => names(given, ['G']).map((name, i) => ({ name, poles: [[-1 - i, 2], [-1 - i, -2], -4], zeros: [-0.5 - i] })),
  rlocus: () => {
    // k / (s (s + 2) (s + 4)): branches of s^3 + 6 s^2 + 8 s + k from a small Durand–Kerner
    const gains = Array.from({ length: 120 }, (_, i) => (i / 119) ** 2 * 120);
    const rows = [];
    let prev = null;
    for (const k of gains) {
      let r = [{ re: 0.1, im: 0.9 }, { re: -2.2, im: 0.3 }, { re: -4.1, im: -0.4 }];
      const f = z => { const a = [1, 6, 8, k]; let re = 0, im = 0; for (const c of a) { const t = re * z.re - im * z.im + c; im = re * z.im + im * z.re; re = t; } return { re, im }; };
      for (let it = 0; it < 200; it++) r = r.map((z, i) => { let d = { re: 1, im: 0 }; r.forEach((q, j) => { if (j !== i) { const a = z.re - q.re, b = z.im - q.im; d = { re: d.re * a - d.im * b, im: d.re * b + d.im * a }; } }); const n = f(z), dd = d.re * d.re + d.im * d.im; return { re: z.re - (n.re * d.re + n.im * d.im) / dd, im: z.im - (n.im * d.re - n.re * d.im) / dd }; });
      if (prev) { const left = [...r]; r = prev.map(p => { let bi = 0; left.forEach((q, i) => { if (Math.hypot(q.re - p.re, q.im - p.im) < Math.hypot(left[bi].re - p.re, left[bi].im - p.im)) bi = i; }); return left.splice(bi, 1)[0]; }); }
      rows.push(r); prev = r;
    }
    return { branches: [0, 1, 2].map(j => rows.map(r => r[j])), gains, poles: [0, -2, -4], zeros: [] };
  },
  timeresp: given => names(given, ['ζ 0.3', 'ζ 0.7']).map((name, i) => {
    const z = [0.3, 0.7, 0.5][i % 3], wn = 2, wd = wn * Math.sqrt(1 - z * z);
    const t = Array.from({ length: 200 }, (_, k) => k * 0.05);
    return { name, t, y: t.map(x => 1 - Math.exp(-z * wn * x) * (Math.cos(wd * x) + z * wn / wd * Math.sin(wd * x))) };
  }),
};

// ---------------------------------------------------------------- the components
const def = (type, icon, label, spec, render) => ({
  type, version: 1, category: 'charts', icon, label,
  inputs: [...spec.inputs, CLEAR, WHOLE, ...COMMON], outputs: [PICKED, ...(spec.outputs ?? [])], props: [...BASE, ...(spec.props ?? [])],
  ...(spec.grow && { grow: spec.grow }),
  render,
});

const RESPONSE_IN = DATA(L('responses (Frequency response)', 'risposte (Risposta in frequenza)'));
const SYSTEM_PORT = GROW(L('system', 'sistema'));

export const components = [
  def('ctlc.bode', 'chart', L('Bode diagram', 'Diagramma di Bode'), {
    inputs: [RESPONSE_IN, VIEW_IN], outputs: XPORTS_OUT, grow: SYSTEM_PORT,
    props: [FREQ, ...XTOOLS,
      P('magnitude', 'select', 'Magnitude in', 'Modulo in', { default: 'db', options: [O('db', 'dB', 'dB'), O('abs', 'Absolute value (log axis)', 'Valore assoluto (asse logaritmico)')] }),
      P('panels', 'select', 'Panels', 'Pannelli', { default: 'both', options: [O('both', 'Magnitude and phase', 'Modulo e fase'), O('mag', 'Magnitude only', 'Solo modulo')] }),
      P('margins', 'checkbox', 'Show the stability margins', 'Mostra i margini di stabilità', { default: true }),
      P('wrap', 'checkbox', 'Phase between −180° and 180°', 'Fase tra −180° e 180°', { default: false }),
      P('logLabels', 'select', 'Labels of the frequencies', 'Etichette delle frequenze', { default: 'si', options: [O('si', 'Prefixes (1k, 10k)', 'Prefissi (1k, 10k)'), O('pow', 'Powers (10³)', 'Potenze (10³)')] })],
  }, (el, c) => {
    const p = c.props;
    bindView(c, mount(el, c, 'bode', { freqUnit: p.freqUnit === 'Hz' ? 'Hz' : 'rad/s', magnitude: p.magnitude === 'abs' ? 'abs' : 'db', panels: p.panels === 'mag' ? 'mag' : 'both', margins: p.margins !== false, wrap: p.wrap === true, logLabels: p.logLabels === 'pow' ? 'pow' : 'si', ...xToolsOptions(c) }, PREVIEW.bode));
  }),

  def('ctlc.nyquist', 'globe', L('Nyquist diagram', 'Diagramma di Nyquist'), {
    inputs: [RESPONSE_IN], grow: SYSTEM_PORT,
    props: [FREQ,
      P('mirror', 'checkbox', 'Negative frequencies too (dashed)', 'Anche le frequenze negative (tratteggiate)', { default: true }),
      P('critical', 'checkbox', 'Mark the critical point −1', 'Segna il punto critico −1', { default: true }),
      P('mGrid', 'checkbox', 'Closed-loop gain circles (M)', 'Cerchi del guadagno ad anello chiuso (M)', { default: false }),
      P('mLevels', 'text', 'M circles (dB)', 'Cerchi M (dB)', { default: '-20 -10 -6 -4 -2 0 2 4 6 10 20', enabledWhen: { mGrid: true } })],
  }, (el, c) => {
    const p = c.props;
    mount(el, c, 'nyquist', { freqUnit: p.freqUnit === 'Hz' ? 'Hz' : 'rad/s', mirror: p.mirror !== false, critical: p.critical !== false, mGrid: p.mGrid === true, mLevels: list(p.mLevels) }, PREVIEW.nyquist);
  }),

  def('ctlc.nichols', 'grid', L('Nichols chart', 'Carta di Nichols'), {
    inputs: [RESPONSE_IN], grow: SYSTEM_PORT,
    props: [FREQ,
      P('ngrid', 'checkbox', 'Closed-loop grid (M and N)', 'Griglia ad anello chiuso (M e N)', { default: true }),
      P('mLevels', 'text', 'M contours (dB)', 'Curve M (dB)', { default: '6 3 1 0.5 0.25 0 -1 -3 -6 -12 -20 -40', enabledWhen: { ngrid: true } }),
      P('nLevels', 'text', 'N contours (degrees)', 'Curve N (gradi)', { default: '-1 -5 -10 -20 -30 -45 -60 -90 -120 -150 -180 -210 -240 -270 -300 -315 -330 -345 -350 -355 -359', enabledWhen: { ngrid: true } })],
  }, (el, c) => {
    const p = c.props;
    mount(el, c, 'nichols', { freqUnit: p.freqUnit === 'Hz' ? 'Hz' : 'rad/s', ngrid: p.ngrid !== false, mLevels: list(p.mLevels), nLevels: list(p.nLevels) }, PREVIEW.nichols);
  }),

  def('ctlc.pzmap', 'shapes', L('Pole-zero map', 'Mappa di poli e zeri'), {
    inputs: [DATA(L('poles and zeros (Poles and zeros)', 'poli e zeri (Poli e zeri)'))], grow: SYSTEM_PORT,
    props: [
      P('pzGrid', 'select', 'Grid of damping and frequency', 'Griglia di smorzamento e frequenza', { default: 'auto', options: [O('auto', 'Automatic (s or z)', 'Automatica (s o z)'), O('s', 's plane (sgrid)', 'Piano s (sgrid)'), O('z', 'z plane (zgrid)', 'Piano z (zgrid)'), O('none', 'None', 'Nessuna')] }),
      P('zetas', 'text', 'Damping lines (ζ)', 'Linee di smorzamento (ζ)', { default: '0.1 0.2 0.3 0.4 0.5 0.6 0.7 0.8 0.9' }),
      P('wns', 'text', 'Natural frequencies (rad/s, empty: automatic)', 'Frequenze naturali (rad/s, vuoto: automatiche)', { default: '' })],
  }, (el, c) => {
    const p = c.props;
    mount(el, c, 'pzmap', { pzGrid: p.pzGrid ?? 'auto', zetas: list(p.zetas), ...(list(p.wns).length && { wns: list(p.wns) }) }, PREVIEW.pzmap);
  }),

  def('ctlc.rlocus', 'branch', L('Root locus', 'Luogo delle radici'), {
    inputs: [DATA(L('locus (Root locus)', 'luogo (Luogo delle radici)')), { name: 'k', type: 'number', label: L('gain k (its poles are marked)', 'guadagno k (i suoi poli sono segnati)') }],
    outputs: [{ name: 'gain', type: 'number', label: L('picked gain k', 'guadagno k scelto') }],
    props: [
      P('pzGrid', 'select', 'Grid of damping and frequency', 'Griglia di smorzamento e frequenza', { default: 'auto', options: [O('auto', 'Automatic (s or z)', 'Automatica (s o z)'), O('s', 's plane (sgrid)', 'Piano s (sgrid)'), O('z', 'z plane (zgrid)', 'Piano z (zgrid)'), O('none', 'None', 'Nessuna')] }),
      P('zetas', 'text', 'Damping lines (ζ)', 'Linee di smorzamento (ζ)', { default: '0.1 0.2 0.3 0.4 0.5 0.6 0.7 0.8 0.9' })],
  }, (el, c) => {
    const p = c.props;
    const ch = mount(el, c, 'rlocus', {
      pzGrid: p.pzGrid ?? 'auto', zetas: list(p.zetas),
      onPick: point => { c.send('picked', point); if (Number.isFinite(point?.k)) c.send('gain', point.k); },
    }, () => PREVIEW.rlocus());
    if (!ch || c.design) return;
    c.on('k', v => { const k = num(v); ch.setOptions({ k: Number.isFinite(k) ? k : null }); });
  }),

  def('ctlc.time', 'chart', L('Time response', 'Risposta nel tempo'), {
    inputs: [DATA(L('responses (Step response…)', 'risposte (Risposta al gradino…)')), VIEW_IN], outputs: XPORTS_OUT, grow: SYSTEM_PORT,
    props: [...XTOOLS,
      P('characteristics', 'checkbox', 'Show rise, peak and settling', 'Mostra salita, picco e assestamento', { default: true }),
      P('settle', 'number', 'Settling band (% of the final value)', 'Fascia di assestamento (% del valore finale)', { default: 2, min: 0.1, max: 50, enabledWhen: { characteristics: true } })],
  }, (el, c) => {
    const p = c.props;
    bindView(c, mount(el, c, 'timeresp', { characteristics: p.characteristics !== false, settle: num(p.settle) > 0 ? num(p.settle) : 2, ...xToolsOptions(c) }, PREVIEW.timeresp));
  }),
];
