/**
 * The 3D charts of Logic Studio, as Componenti UI: surface, bars, lines in space, waterfall. The
 * browser loads this file (served by the engine) in lilOS and in the IDE; the kernel imports it only
 * to read the definitions. It imports nothing: the drawing is the 3D kinds of the SDK's chart library
 * (sdk/ui/charts/plot3d.js, SDK 0.51.0 / lilOS 1.67.0), which render(el, c) finds in c.host.charts
 * or c.charts. The view turns with the mouse (drag), the wheel (zoom), the arrows and + − 0.
 *
 *   Superficie 3D   grids { x, y, z } or a matrix (fn.grid, num.griddata, num.interpolate2…), and
 *                   points { x, y, z } over them (the measures)
 *   Barre 3D        a matrix or a grid: one bar per cell (rows × columns)
 *   Linea 3D        paths of points { x, y, z }: a list replaces a path, one point is added
 *   Cascata         a grid whose columns are curves one behind the other (a spectrogram: sig.spectrogram)
 * Several series (surface, line): an added input port each (grow, up to 8: the port's name is the
 * series' name), or a list on «dati».
 */

const L = (en, it) => ({ en, it });
const COMMON = [{ name: 'enabled', type: 'bool', label: L('enabled', 'abilitato') }, { name: 'visible', type: 'bool', label: L('visible', 'visibile') }];
const P = (key, type, en, it, extra = {}) => ({ key, type, label: L(en, it), ...extra });
const O = (value, en, it) => ({ value, label: L(en, it) });
const num = v => (typeof v === 'number' ? v : v === null || v === undefined || v === '' ? NaN : Number(String(v).replace(',', '.')));
const list = v => String(v ?? '').split(/[;\s]+/).map(x => num(x)).filter(Number.isFinite);

const COLORMAPS = [O('viridis', 'Viridis', 'Viridis'), O('turbo', 'Turbo', 'Turbo'), O('cividis', 'Cividis', 'Cividis'), O('magma', 'Magma', 'Magma'),
  O('coolwarm', 'Cool–warm', 'Freddo–caldo'), O('hot', 'Hot', 'Caldo'), O('gray', 'Grey', 'Grigio')];

const BASE = [
  P('label', 'text', 'Title', 'Titolo', { default: '', translate: true }),
  P('height', 'number', 'Height (px)', 'Altezza (px)', { default: 360, min: 60, max: 2000 }),
  P('legend', 'checkbox', 'Legend', 'Legenda', { default: true }),
  P('tools', 'checkbox', 'Table view, PNG and CSV buttons', 'Pulsanti vista tabella, PNG e CSV', { default: true }),
  P('colormap', 'select', 'Colours', 'Colori', { default: 'viridis', options: COLORMAPS }),
  P('colorbar', 'checkbox', 'Colour bar', 'Barra dei colori', { default: true }),
  P('min', 'number', 'Minimum z (empty: automatic)', 'Minimo z (vuoto: automatico)', {}),
  P('max', 'number', 'Maximum z (empty: automatic)', 'Massimo z (vuoto: automatico)', {}),
  P('xLabel', 'text', 'Name of the x axis', 'Nome dell\'asse x', { default: 'x', translate: true }),
  P('xUnit', 'text', 'Unit of x', 'Unità di x', { default: '' }),
  P('yLabel', 'text', 'Name of the y axis', 'Nome dell\'asse y', { default: 'y', translate: true }),
  P('yUnit', 'text', 'Unit of y', 'Unità di y', { default: '' }),
  P('zLabel', 'text', 'Name of the z axis', 'Nome dell\'asse z', { default: 'z', translate: true }),
  P('unit', 'text', 'Unit of z', 'Unità di z', { default: '' }),
  P('decimals', 'number', 'Decimals', 'Decimali', { min: 0, max: 10 }),
  P('grid', 'checkbox', 'Grid on the walls', 'Griglia sulle pareti', { default: true }),
  P('boxHeight', 'number', 'Height of the box (against its side)', 'Altezza della scatola (rispetto al lato)', { default: 0.75, min: 0.2, max: 2 }),
  P('rotate', 'checkbox', 'Turn with the mouse', 'Gira con il mouse', { default: true }),
  P('az', 'number', 'First view: azimuth (degrees)', 'Prima vista: azimut (gradi)', { default: -37.5, min: -180, max: 180 }),
  P('el', 'number', 'First view: elevation (degrees)', 'Prima vista: elevazione (gradi)', { default: 30, min: 0, max: 90 }),
];

const DATA = label => ({ name: 'data', type: 'any', label });
const CLEAR = { name: 'clear', type: 'pulse', label: L('clear', 'pulisci') };
const VIEW_IN = { name: 'view', type: 'object', label: L('view { az, el, zoom }', 'vista { az, el, zoom }'), hidden: true };
const FIRST = { name: 'whole', type: 'pulse', label: L('first view', 'prima vista'), hidden: true };
const PICKED = { name: 'picked', type: 'object', label: L('picked point', 'punto scelto') };
const VIEW_OUT = { name: 'view', type: 'object', label: L('view after a turn', 'vista dopo una rotazione'), hidden: true };

/** The options of the SDK chart from the props. */
function optionsOf(c, extra = {}) {
  const p = c.props;
  const az = num(p.az), el = num(p.el), bh = num(p.boxHeight);
  const o = {
    lang: c.lang, title: p.label ? c.t(p.label) : '', height: num(p.height) > 0 ? num(p.height) : 360,
    legend: p.legend !== false, tools: p.tools !== false && !c.design,
    colormap: p.colormap ?? 'viridis', colorbar: p.colorbar !== false,
    xLabel: p.xLabel ? c.t(p.xLabel) : '', yLabel: p.yLabel ? c.t(p.yLabel) : '', zLabel: p.zLabel ? c.t(p.zLabel) : '',
    xUnit: p.xUnit ?? '', yUnit: p.yUnit ?? '', unit: p.unit ?? '', grid: p.grid !== false,
    boxHeight: bh > 0 ? bh : 0.75, rotate: p.rotate !== false && !c.design,
    view: { az: Number.isFinite(az) ? az : -37.5, el: Number.isFinite(el) ? el : 30 },
    onPick: point => c.send('picked', point),
    onView: view => c.send('view', view),
    ...extra,
  };
  if (Number.isFinite(num(p.min))) o.min = num(p.min);
  if (Number.isFinite(num(p.max))) o.max = num(p.max);
  if (Number.isInteger(num(p.decimals))) o.decimals = num(p.decimals);
  return o;
}

/** One point { x, y, z } (to add at the end of a path), not a path? */
const isCoord = v => typeof v === 'number' || (typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v)));
// one point: { x, y, z } or [x, y, z] (three numbers, not a list of points)
const isPoint = v => v !== null && typeof v === 'object' && (Array.isArray(v) ? v.length === 3 && v.every(isCoord) : ['x', 'y', 'z'].every(k => typeof v[k] === 'number' || typeof v[k] === 'string'));
const asPoint = v => Array.isArray(v) ? { x: Number(v[0]), y: Number(v[1]), z: Number(v[2]) } : v;

/**
 * Draws the chart and binds its inputs: «dati» (all the series), one added port per series,
 * «pulisci», «vista», «prima vista». Returns the chart, or null (an older lilOS: a message instead).
 * onPort(ch, port, index, value) handles a value on an added port (default: it replaces the series).
 */
function mount(el, c, kind, extra, preview, onPort = null) {
  el.classList.add('lui-chartc', `lui-chartc-${kind}`);
  const lib = c.host?.charts ?? c.charts;
  const ports = c.added?.inputs ?? [];
  let ch;
  try {
    if (!lib?.chart) throw new Error('charts');
    ch = lib.chart(el, { kind, series: c.design ? preview(ports.map(p => p.name)) : ports.map(p => ({ name: p.name, data: null })), options: optionsOf(c, extra) });
  } catch {
    el.append(c.h('div', { class: 'lui-missing' }, c.icon('warning'), String(c.lang).startsWith('it') ? 'Serve lilOS 1.67.0 o successivo' : 'Needs lilOS 1.67.0 or later'));
    return null;
  }
  if (c.design) return ch;
  // a series by its port's name; by its place when the name is a number (the SDK reads «2» as an index)
  const key = (p, i) => (/^\d+$/.test(p.name) ? i : p.name);
  ports.forEach((p, i) => c.on(p.id, v => {
    if (v === undefined) return;
    if (onPort) onPort(ch, key(p, i), v);
    else ch.setSeries(key(p, i), v);
  }));
  c.on('data', v => ch.update(v));
  c.on('clear', () => ch.clear());
  c.on('view', v => { if (v && typeof v === 'object') ch.setView3d(v); });
  c.on('whole', () => ch.setView3d(null));
  return ch;
}

// ---------------------------------------------------------------- made-up data for the editor
const range = (n, a, b) => Array.from({ length: n }, (_, i) => a + (b - a) * i / (n - 1));
const round = v => Math.round(v * 1000) / 1000;
/** z = f(x, y) on an n × n grid over [a, b]². */
function gridPreview(f, n = 31, a = -2, b = 2) {
  const x = range(n, a, b), y = range(n, a, b);
  return { x, y, z: y.map(yy => x.map(xx => round(f(xx, yy)))) };
}
const names = (given, fallback) => (given.length ? given : fallback);
const SURFACES = [(x, y) => x * Math.exp(-x * x - y * y), (x, y) => 0.3 * Math.sin(1.5 * x) * Math.cos(1.5 * y), (x, y) => 0.1 * (x * x - y * y)];
const PREVIEW = {
  surface3d: given => names(given, ['z']).map((name, i) => ({ name, data: gridPreview(SURFACES[i % SURFACES.length]) })),
  bar3d: () => ({ rows: ['A', 'B', 'C', 'D'], cols: ['1', '2', '3', '4', '5'], z: [[3, 5, 7, 6, 4], [4, 6, 9, 8, 5], [2, 4, 6, 7, 6], [1, 2, 3, 4, 5]] }),
  line3d: (given, lang) => names(given, [String(lang).startsWith('it') ? 'traiettoria' : 'path']).map((name, k) => ({
    name, data: range(160, 0, 6 * Math.PI).map(t => ({ x: round(Math.cos(t + k)), y: round(Math.sin(t + k)), z: round(t / (6 * Math.PI) * (1 + k * 0.3)) })),
  })),
  waterfall: () => {
    // a peak that slides and fades: 30 slices (time) of 120 points (frequency)
    const x = range(30, 0, 2.9), y = range(120, 0, 1000);
    return { x, y, z: y.map(f => x.map(t => round(-60 + 50 * Math.exp(-(((f - 200 - 150 * t) / 40) ** 2)) * Math.exp(-t / 3) + 8 * Math.exp(-(((f - 700) / 25) ** 2))))) };
  },
};

// ---------------------------------------------------------------- the components
const def = (type, icon, label, spec, render) => ({
  type, version: 1, category: 'charts', icon, label,
  inputs: [...spec.inputs, CLEAR, VIEW_IN, FIRST, ...COMMON], outputs: [PICKED, VIEW_OUT], props: [...BASE, ...(spec.props ?? [])],
  ...(spec.grow && { grow: spec.grow }),
  render,
});

export const components = [
  def('p3d.surface', 'cube', L('3D surface', 'Superficie 3D'), {
    inputs: [DATA(L('surfaces and points', 'superfici e punti'))],
    grow: { inputs: { type: 'any', name: 'user', max: 8, label: L('surface or points', 'superficie o punti') } },
    props: [
      P('faces', 'select', 'Drawn as', 'Disegnata come', { default: 'both', options: [O('both', 'Faces and net', 'Facce e rete'), O('filled', 'Faces only', 'Solo facce'), O('wire', 'Net only (mesh)', 'Solo rete (mesh)')] }),
      P('light', 'checkbox', 'Light (shading by the slope)', 'Luce (ombre secondo la pendenza)', { default: false }),
      P('contour', 'checkbox', 'Level lines on the floor', 'Linee di livello sul pavimento', { default: false }),
      P('levels', 'text', 'Levels (a number of them, or the values)', 'Livelli (quanti, o i valori)', { default: '10', enabledWhen: { contour: true } })],
  }, (el, c) => {
    const p = c.props, lv = list(p.levels);
    mount(el, c, 'surface3d', {
      faces: ['filled', 'wire'].includes(p.faces) ? p.faces : 'both', light: p.light === true, contour: p.contour === true,
      levels: lv.length === 1 ? lv[0] : lv.length ? lv : 10,
    }, PREVIEW.surface3d);
  }),

  def('p3d.bars', 'chart', L('3D bars', 'Barre 3D'), {
    inputs: [DATA(L('table of numbers (matrix or grid)', 'tabella di numeri (matrice o griglia)'))],
    props: [
      P('barColor', 'select', 'Colour of the bars', 'Colore delle barre', { default: 'height', options: [O('height', 'By height', 'Secondo l\'altezza'), O('gradient', 'Gradient along the bar', 'Sfumato lungo la barra'), O('row', 'One colour per row', 'Un colore per riga')] }),
      P('barWidth', 'number', 'Width of the bars (0.1 to 1)', 'Larghezza delle barre (da 0,1 a 1)', { default: 0.8, min: 0.1, max: 1 }),
      P('barValues', 'checkbox', 'Write the values on the bars', 'Scrivi i valori sulle barre', { default: false })],
  }, (el, c) => {
    const p = c.props, bw = num(p.barWidth);
    mount(el, c, 'bar3d', {
      barColor: ['gradient', 'row'].includes(p.barColor) ? p.barColor : 'height', barWidth: bw > 0 ? Math.min(1, bw) : 0.8, barValues: p.barValues === true,
    }, () => [{ name: '', data: PREVIEW.bar3d() }]);
  }),

  def('p3d.line', 'branch', L('3D line', 'Linea 3D'), {
    inputs: [DATA(L('paths (all of them)', 'traiettorie (tutte)'))],
    grow: { inputs: { type: 'any', name: 'user', max: 8, label: L('path', 'traiettoria') } },
    props: [
      P('colorBy', 'select', 'Colour', 'Colore', { default: 'series', options: [O('series', 'One per path', 'Uno per traiettoria'), O('time', 'By time (order of the points)', 'Secondo il tempo (ordine dei punti)'), O('z', 'By height (z)', 'Secondo l\'altezza (z)')] }),
      P('markers', 'checkbox', 'Points', 'Punti', { default: false }),
      P('shadow', 'checkbox', 'Shadow on the floor', 'Ombra sul pavimento', { default: true }),
      P('equal', 'checkbox', 'Same scale on x, y and z', 'Stessa scala su x, y e z', { default: false }),
      P('maxPoints', 'number', 'Points kept per path', 'Punti tenuti per traiettoria', { default: 5000, min: 10, max: 100000 })],
  }, (el, c) => {
    const p = c.props;
    mount(el, c, 'line3d', {
      colorBy: ['time', 'z'].includes(p.colorBy) ? p.colorBy : 'series', markers: p.markers === true, shadow: p.shadow !== false, equal: p.equal === true,
      maxPoints: Math.min(num(c.host?.chartPoints) > 0 ? num(c.host.chartPoints) : Infinity, num(p.maxPoints) > 0 ? num(p.maxPoints) : 5000),
    }, given => PREVIEW.line3d(given, c.lang), (ch, key, v) => {
      // a list replaces the path, one point { x, y, z } or [x, y, z] is added at its end, null empties it
      if (v === null || v === '') ch.setSeries(key, []);
      else if (isPoint(v)) ch.append(key, asPoint(v));
      else ch.setSeries(key, v);
    });
  }),

  def('p3d.waterfall', 'wave', L('Waterfall', 'Cascata'), {
    inputs: [DATA(L('grid (a curve per column: Spectrogram)', 'griglia (una curva per colonna: Spettrogramma)')),
      { name: 'slice', type: 'any', label: L('new columns (added at the back)', 'nuove colonne (aggiunte in fondo)') }],
    props: [
      P('lineColor', 'select', 'Colour of the curves', 'Colore delle curve', { default: 'value', options: [O('value', 'By value', 'Secondo il valore'), O('slice', 'One per curve (by time)', 'Uno per curva (secondo il tempo)'), O('uniform', 'Uniform', 'Uniforme')] }),
      P('slices', 'number', 'Curves kept when columns arrive', 'Curve tenute quando arrivano colonne', { default: 60, min: 2, max: 1000 })],
  }, (el, c) => {
    const p = c.props, n = num(p.slices);
    const ch = mount(el, c, 'waterfall', {
      lineColor: ['slice', 'uniform'].includes(p.lineColor) ? p.lineColor : 'value', slices: n >= 2 ? Math.round(n) : 60,
    }, () => [{ name: '', data: PREVIEW.waterfall() }]);
    if (!ch || c.design) return;
    c.on('slice', v => { if (v !== undefined && v !== null && v !== '') ch.append(0, v); });
  }),
];
