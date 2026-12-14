/**
 * The cartesian charts of Logic Studio, as Componenti UI. The browser loads this file (served by the
 * engine) in lilOS and in the IDE; the kernel imports it only to read the definitions. It imports
 * nothing: the drawing is the kind 'cartesian' of the SDK's chart library (sdk/ui/charts.js, SDK
 * 0.49.0 / lilOS 1.65.0), which render(el, c) finds in c.host.charts or c.charts.
 *
 * Piano cartesiano: points (x, y) on one, two or four quadrants, a maximum per axis, a locked or
 * automatic scale, zoom. Each stream is an added input port (grow, up to 8) with its own settings
 * (grow.inputs.props, kept on the port in the window: c.added.inputs[i].props): points, line,
 * colour (uniform, gradient on the value, gradient on the position).
 * Each axis may be logarithmic (SDK 0.50.0 / lilOS 1.66.0; an older SDK draws it linear): only
 * values > 0, on the first quadrant; with a locked scale the minimum of a log axis is minX / minY.
 *
 * Fields and polar (1.2.0; SDK 0.51.0 / lilOS 1.67.0, kinds of sdk/ui/charts/fields.js and polar.js):
 *   Curve di livello    contour of a grid { x, y, z } (lines, filled bands, labels)
 *   Mappa di colori     a colour per cell of a grid (imagesc, pcolor; order maps)
 *   Campo vettoriale    arrows of a field { x, y, u, v } (quiver), over the colours of a grid
 *   Linee di campo      the lines that follow a field (streamline), from automatic or given seeds
 *   Grafico polare      values by angle (radiation patterns in dB: sig.arrayPattern)
 * Each takes «dati» (all the series) and an added port per series (grow, up to 8).
 */

const L = (en, it) => ({ en, it });
const COMMON = [{ name: 'enabled', type: 'bool', label: L('enabled', 'abilitato') }, { name: 'visible', type: 'bool', label: L('visible', 'visibile') }];
const P = (key, type, en, it, extra = {}) => ({ key, type, label: L(en, it), ...extra });
const O = (value, en, it) => ({ value, label: L(en, it) });
const num = v => (typeof v === 'number' ? v : v === null || v === undefined || v === '' ? NaN : Number(String(v).replace(',', '.')));

// ---------------------------------------------------------------- the settings of a stream (its port)
const STREAM_PROPS = [
  P('points', 'checkbox', 'Points', 'Punti', { default: true }),
  P('size', 'number', 'Size of the points (px)', 'Dimensione dei punti (px)', { default: 3, min: 1, max: 12, when: { points: true } }),
  P('line', 'select', 'Line', 'Linea', { default: 'straight', options: [O('none', 'None', 'Nessuna'), O('straight', 'Straight', 'Dritta'), O('smooth', 'Interpolated', 'Interpolata')] }),
  P('width', 'number', 'Thickness of the line (px)', 'Spessore della linea (px)', { default: 2, min: 0.5, max: 12, when: { line: ['straight', 'smooth'] } }),
  P('order', 'select', 'Order of the line', 'Ordine della linea', { default: 'arrival', options: [O('arrival', 'As the points arrive', 'Come arrivano i punti'), O('x', 'By x', 'Per x')], when: { line: ['straight', 'smooth'] } }),
  P('paint', 'select', 'Colour', 'Colore', { default: 'uniform', options: [O('uniform', 'Uniform', 'Uniforme'), O('value', 'Gradient on the value', 'Gradiente sul valore'), O('position', 'Gradient on the position', 'Gradiente sulla posizione')] }),
  P('color', 'color', 'Colour (empty: the palette\'s)', 'Colore (vuoto: quello della tavolozza)', { default: '', when: { paint: 'uniform' } }),
  P('shape', 'select', 'Shape', 'Forma', {
    default: 'circle', when: { paint: 'position' },
    options: [O('circle', 'Circle from 0', 'Cerchio dallo 0'), O('hAxes', 'Horizontal, from the axes', 'Orizzontale dagli assi'), O('vAxes', 'Vertical, from the axes', 'Verticale dagli assi'),
      O('hEdges', 'Horizontal, edge to edge', 'Orizzontale da bordo a bordo'), O('vEdges', 'Vertical, edge to edge', 'Verticale da bordo a bordo')],
  }),
  P('by', 'select', 'Value', 'Valore', {
    default: 'dist', when: { paint: 'value' },
    options: [O('dist', 'Distance from the origin', 'Distanza dall\'origine'), O('x', '|x|', '|x|'), O('y', '|y|', '|y|'), O('z', 'z of the point', 'z del punto'), O('age', 'Age of the point', 'Età del punto')],
  }),
  P('gradMax', 'number', 'Maximum (empty: the largest)', 'Massimo (vuoto: il più grande)', { min: 0, when: { paint: 'value', by: ['dist', 'x', 'y', 'z'] } }),
  P('from', 'color', 'Colour at 0', 'Colore a 0', { default: '#2a78d6', when: { paint: ['value', 'position'] } }),
  P('to', 'color', 'Colour at the maximum', 'Colore al massimo', { default: '#e34948', when: { paint: ['value', 'position'] } }),
  P('on', 'select', 'Gradient on', 'Gradiente su', { default: 'both', when: { paint: ['value', 'position'] }, options: [O('points', 'Points', 'Punti'), O('line', 'Line', 'Linea'), O('both', 'Both', 'Entrambi')] }),
  P('background', 'checkbox', 'Show it in the background', 'Mostra sullo sfondo', { default: false, when: { paint: 'position' } }),
];

/** A stream's settings: its port's props over the defaults. */
function streamStyle(port) {
  const out = {};
  for (const p of STREAM_PROPS) if (p.default !== undefined) out[p.key] = p.default;
  if (port?.props && typeof port.props === 'object') for (const p of STREAM_PROPS) if (port.props[p.key] !== undefined && port.props[p.key] !== '') out[p.key] = port.props[p.key];
  return out;
}

// ---------------------------------------------------------------- the component
const QUADRANTS = [O('4', 'All four (I–IV)', 'Tutti e quattro (I–IV)'), O('1', 'I (x ≥ 0, y ≥ 0)', 'I (x ≥ 0, y ≥ 0)'), O('12', 'I and II (y ≥ 0)', 'I e II (y ≥ 0)'),
  O('14', 'I and IV (x ≥ 0)', 'I e IV (x ≥ 0)'), O('auto', 'Automatic (from the points)', 'Automatici (dai punti)')];

const SCALES = [O('linear', 'Linear', 'Lineare'), O('log', 'Logarithmic', 'Logaritmica')];
const LOG_LABELS = [O('si', 'Prefixes (1k, 10k)', 'Prefissi (1k, 10k)'), O('pow', 'Powers (10³)', 'Potenze (10³)')];

const PROPS = [
  P('label', 'text', 'Title', 'Titolo', { default: '', translate: true }),
  P('height', 'number', 'Height (px)', 'Altezza (px)', { default: 300, min: 60, max: 2000 }),
  P('legend', 'checkbox', 'Legend', 'Legenda', { default: true }),
  P('tools', 'checkbox', 'Table view, PNG and CSV buttons', 'Pulsanti vista tabella, PNG e CSV', { default: true }),
  P('quadrants', 'select', 'Quadrants', 'Quadranti', { default: '4', options: QUADRANTS }),
  P('locked', 'checkbox', 'Locked scale', 'Scala bloccata', { default: false }),
  P('maxX', 'number', 'Maximum x', 'Massimo x', { default: 10, min: 0, enabledWhen: { locked: true } }),
  P('maxY', 'number', 'Maximum y', 'Massimo y', { default: 10, min: 0, enabledWhen: { locked: true } }),
  P('outMarks', 'checkbox', 'Mark the points out of the scale', 'Segna i punti fuori scala', { default: false, enabledWhen: { locked: true } }),
  P('square', 'checkbox', 'Same scale on both axes (1:1)', 'Stessa scala sui due assi (1:1)', { default: false }),
  P('xScale', 'select', 'Scale of the x axis', 'Scala dell\'asse x', { default: 'linear', options: SCALES }),
  P('yScale', 'select', 'Scale of the y axis', 'Scala dell\'asse y', { default: 'linear', options: SCALES }),
  P('minX', 'number', 'Minimum x (log axis)', 'Minimo x (asse logaritmico)', { min: 0, enabledWhen: { xScale: 'log' } }),
  P('minY', 'number', 'Minimum y (log axis)', 'Minimo y (asse logaritmico)', { min: 0, enabledWhen: { yScale: 'log' } }),
  P('logLabels', 'select', 'Labels of the log axes', 'Etichette degli assi logaritmici', { default: 'si', options: LOG_LABELS }),
  P('xLabel', 'text', 'Name of the x axis', 'Nome dell\'asse x', { default: 'x', translate: true }),
  P('xUnit', 'text', 'Unit of x', 'Unità di x', { default: '' }),
  P('yLabel', 'text', 'Name of the y axis', 'Nome dell\'asse y', { default: 'y', translate: true }),
  P('unit', 'text', 'Unit of y', 'Unità di y', { default: '' }),
  P('decimals', 'number', 'Decimals', 'Decimali', { min: 0, max: 10 }),
  P('grid', 'checkbox', 'Grid', 'Griglia', { default: true }),
  P('zoom', 'checkbox', 'Zoom with the mouse', 'Zoom con il mouse', { default: true }),
  P('maxPoints', 'number', 'Points kept per stream', 'Punti tenuti per stream', { default: 1000, min: 10, max: 100000 }),
];

/** The options of the SDK chart from the props. */
function optionsOf(c, styles) {
  const p = c.props;
  const pos = v => (num(v) > 0 ? num(v) : 10);
  const o = {
    lang: c.lang, title: p.label ? c.t(p.label) : '', height: num(p.height) > 0 ? num(p.height) : 300,
    legend: p.legend !== false, tools: p.tools !== false && !c.design,
    quadrants: p.quadrants ?? '4', locked: p.locked === true, maxX: pos(p.maxX), maxY: pos(p.maxY),
    outMarks: p.locked === true && p.outMarks === true, square: p.square === true,
    xLabel: p.xLabel ? c.t(p.xLabel) : '', yLabel: p.yLabel ? c.t(p.yLabel) : '', xUnit: p.xUnit ?? '', unit: p.unit ?? '',
    grid: p.grid !== false, zoom: p.zoom !== false && !c.design, styles,
    xScale: p.xScale === 'log' ? 'log' : 'linear', yScale: p.yScale === 'log' ? 'log' : 'linear', logLabels: p.logLabels === 'pow' ? 'pow' : 'si',
    maxPoints: Math.min(num(c.host?.chartPoints) > 0 ? num(c.host.chartPoints) : Infinity, num(p.maxPoints) > 0 ? num(p.maxPoints) : 1000),
    onPick: point => c.send('picked', point),
  };
  if (Number.isInteger(num(p.decimals))) o.decimals = num(p.decimals);
  if (num(p.minX) > 0) o.minX = num(p.minX);
  if (num(p.minY) > 0) o.minY = num(p.minY);
  return o;
}

/** A list of points (to replace a stream) or one point (to add)? */
const isList = v => Array.isArray(v) && (v.length === 0 || v.every(x => Array.isArray(x) || (x !== null && typeof x === 'object')));

// ---------------------------------------------------------------- made-up data for the editor
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const SHAPES = [
  () => range(60, i => { const t = i * 0.2, r = 0.4 + t * 0.7; return [Math.round(r * Math.cos(t) * 100) / 100, Math.round(r * Math.sin(t) * 75) / 100]; }),
  () => range(80, i => { const t = i / 79 * 2 * Math.PI; return [Math.round(7 * Math.sin(3 * t + 0.8) * 100) / 100, Math.round(5 * Math.sin(2 * t) * 100) / 100]; }),
  () => range(21, i => { const x = -8 + i * 0.8; return [x, Math.round((x * x / 8 - 4) * 100) / 100]; }),
  () => range(16, i => [Math.round((-5 + ((i * 37) % 23) / 4) * 100) / 100, Math.round((-4 + ((i * 13) % 17) / 3) * 100) / 100]),
];
function preview(c) {
  const ports = c.added?.inputs ?? [];
  const names = ports.length ? ports.map(p => p.name) : [String(c.lang).startsWith('it') ? 'traiettoria' : 'path'];
  return names.map((name, k) => ({ name, data: SHAPES[k % SHAPES.length]() }));
}

// ---------------------------------------------------------------- fields and polar (1.2.0)
const list = v => String(v ?? '').split(/[;\s]+/).map(x => num(x)).filter(Number.isFinite);
const COLORMAPS = [O('viridis', 'Viridis', 'Viridis'), O('turbo', 'Turbo', 'Turbo'), O('cividis', 'Cividis', 'Cividis'), O('magma', 'Magma', 'Magma'),
  O('coolwarm', 'Cool–warm', 'Freddo–caldo'), O('hot', 'Hot', 'Caldo'), O('gray', 'Grey', 'Grigio')];
const CHART_BASE = [
  P('label', 'text', 'Title', 'Titolo', { default: '', translate: true }),
  P('height', 'number', 'Height (px)', 'Altezza (px)', { default: 320, min: 60, max: 2000 }),
  P('legend', 'checkbox', 'Legend', 'Legenda', { default: true }),
  P('tools', 'checkbox', 'Table view, PNG and CSV buttons', 'Pulsanti vista tabella, PNG e CSV', { default: true }),
];
const FIELD_BASE = [
  ...CHART_BASE,
  P('colormap', 'select', 'Colours', 'Colori', { default: 'viridis', options: COLORMAPS }),
  P('colorbar', 'checkbox', 'Colour bar', 'Barra dei colori', { default: true }),
  P('min', 'number', 'Value of the first colour (empty: the smallest)', 'Valore del primo colore (vuoto: il più piccolo)', {}),
  P('max', 'number', 'Value of the last colour (empty: the largest)', 'Valore dell\'ultimo colore (vuoto: il più grande)', {}),
  P('xLabel', 'text', 'Name of the x axis', 'Nome dell\'asse x', { default: 'x', translate: true }),
  P('xUnit', 'text', 'Unit of x', 'Unità di x', { default: '' }),
  P('yLabel', 'text', 'Name of the y axis', 'Nome dell\'asse y', { default: 'y', translate: true }),
  P('yUnit', 'text', 'Unit of y', 'Unità di y', { default: '' }),
  P('unit', 'text', 'Unit of the values', 'Unità dei valori', { default: '' }),
  P('decimals', 'number', 'Decimals', 'Decimali', { min: 0, max: 10 }),
  P('xScale', 'select', 'Scale of the x axis', 'Scala dell\'asse x', { default: 'linear', options: SCALES }),
  P('yScale', 'select', 'Scale of the y axis', 'Scala dell\'asse y', { default: 'linear', options: SCALES }),
  P('logLabels', 'select', 'Labels of the log axes', 'Etichette degli assi logaritmici', { default: 'si', options: LOG_LABELS }),
  P('square', 'checkbox', 'Same scale on both axes (1:1)', 'Stessa scala sui due assi (1:1)', { default: false }),
  P('grid', 'checkbox', 'Grid', 'Griglia', { default: false }),
  P('zoom', 'checkbox', 'Zoom with the mouse', 'Zoom con il mouse', { default: true }),
];
const ARROWS = [
  P('arrowScale', 'number', 'Length of the arrows (× automatic)', 'Lunghezza delle frecce (× automatica)', { default: 1, min: 0.1, max: 10 }),
  P('spacing', 'number', 'Space between arrows (px)', 'Spazio tra le frecce (px)', { default: 28, min: 8, max: 200 }),
  P('colorBy', 'select', 'Colour of the arrows and lines', 'Colore di frecce e linee', { default: 'auto', options: [O('auto', 'Automatic', 'Automatico'), O('uniform', 'The series\' colour', 'Quello della serie'), O('magnitude', 'By the strength (magnitude)', 'Secondo l\'intensità (modulo)')] }),
];

/** The options of a field chart from the props. */
function fieldOptions(c, extra = {}) {
  const p = c.props;
  const o = {
    lang: c.lang, title: p.label ? c.t(p.label) : '', height: num(p.height) > 0 ? num(p.height) : 320,
    legend: p.legend !== false, tools: p.tools !== false && !c.design,
    colormap: p.colormap ?? 'viridis', colorbar: p.colorbar !== false,
    xLabel: p.xLabel ? c.t(p.xLabel) : '', yLabel: p.yLabel ? c.t(p.yLabel) : '', xUnit: p.xUnit ?? '', yUnit: p.yUnit ?? '', unit: p.unit ?? '',
    xScale: p.xScale === 'log' ? 'log' : 'linear', yScale: p.yScale === 'log' ? 'log' : 'linear', logLabels: p.logLabels === 'pow' ? 'pow' : 'si',
    square: p.square === true, grid: p.grid === true, zoom: p.zoom !== false && !c.design,
    onPick: point => c.send('picked', point),
    ...extra,
  };
  if (Number.isFinite(num(p.min))) o.min = num(p.min);
  if (Number.isFinite(num(p.max))) o.max = num(p.max);
  if (Number.isInteger(num(p.decimals))) o.decimals = num(p.decimals);
  return o;
}
const arrowOptions = p => ({
  arrowScale: num(p.arrowScale) > 0 ? num(p.arrowScale) : 1, spacing: num(p.spacing) >= 8 ? num(p.spacing) : 28,
  ...(['uniform', 'magnitude'].includes(p.colorBy) && { colorBy: p.colorBy }),
});

/**
 * Draws a payload chart (fields, polar) and binds «dati», one added port per series, «pulisci»,
 * «vista intera». Returns the chart, or null (an older lilOS: a message instead).
 */
function mountPayload(el, c, kind, options, preview) {
  el.classList.add('lui-chartc', `lui-chartc-${kind}`);
  const lib = c.host?.charts ?? c.charts;
  const ports = c.added?.inputs ?? [];
  let ch;
  try {
    if (!lib?.chart) throw new Error('charts');
    ch = lib.chart(el, { kind, series: c.design ? preview(ports.map(p => p.name)) : ports.map(p => ({ name: p.name, data: null })), options });
  } catch {
    el.append(c.h('div', { class: 'lui-missing' }, c.icon('warning'), String(c.lang).startsWith('it') ? 'Serve lilOS 1.67.0 o successivo' : 'Needs lilOS 1.67.0 or later'));
    return null;
  }
  if (c.design) return ch;
  ports.forEach((p, i) => c.on(p.id, v => { if (v !== undefined) ch.setSeries(/^\d+$/.test(p.name) ? i : p.name, v === '' ? null : v); }));
  c.on('data', v => ch.update(v));
  c.on('clear', () => ch.clear());
  c.on('whole', () => ch.resetView());
  return ch;
}

// made-up data for the editor
const steps = (n, a, b) => Array.from({ length: n }, (_, i) => a + (b - a) * i / (n - 1));
const r3 = v => Math.round(v * 1000) / 1000;
/** The «peaks» landscape on [−3, 3]². */
const peaks = (x, y) => 3 * (1 - x) ** 2 * Math.exp(-(x * x) - (y + 1) ** 2) - 10 * (x / 5 - x ** 3 - y ** 5) * Math.exp(-x * x - y * y) - Math.exp(-((x + 1) ** 2) - y * y) / 3;
function previewGrid(n = 41) {
  const x = steps(n, -3, 3), y = steps(n, -3, 3);
  return { x, y, z: y.map(yy => x.map(xx => r3(peaks(xx, yy)))) };
}
/** A vortex next to a source, on a 21 × 21 grid. */
function previewField() {
  const x = steps(21, -2, 2), y = steps(21, -2, 2);
  const u = y.map(yy => x.map(xx => r3(-(yy) / (0.3 + xx * xx + yy * yy) + 0.4 * (xx - 1)))), v = y.map(yy => x.map(xx => r3(xx / (0.3 + xx * xx + yy * yy) + 0.4 * yy)));
  return { x, y, u, v };
}
/** The pattern of 8 antennas half a wavelength apart, steered 20°, in dB. */
function previewPattern(steer = 20) {
  const angle = steps(361, -180, 180), N = 8, k = Math.PI, s0 = Math.sin(steer * Math.PI / 180);
  const db = angle.map(a => {
    const psi = k * (Math.sin(a * Math.PI / 180) - s0);
    const af = Math.abs(Math.sin(N * psi / 2) / (N * Math.sin(psi / 2))) || 1;
    return r3(Math.max(-60, 20 * Math.log10(af)));
  });
  return { angle, db };
}
const named = (given, fallback, make) => (given.length ? given : [fallback]).map((name, i) => ({ name, data: make(i) }));

const PAYLOAD_INPUTS = label => [
  { name: 'data', type: 'any', label },
  { name: 'clear', type: 'pulse', label: L('clear', 'pulisci') },
  { name: 'whole', type: 'pulse', label: L('whole view', 'vista intera'), hidden: true },
  ...COMMON,
];
const PICKED = [{ name: 'picked', type: 'object', label: L('picked point', 'punto scelto') }];
const GROW = label => ({ inputs: { type: 'any', name: 'user', max: 8, label } });
const GRID_PORT = GROW(L('grid or field', 'griglia o campo'));

export const components = [
  {
    type: 'cart.plane', version: 1, category: 'charts', icon: 'grid', label: L('Cartesian plane', 'Piano cartesiano'),
    inputs: [
      { name: 'data', type: 'any', label: L('data (all the streams)', 'dati (tutti gli stream)') },
      { name: 'clear', type: 'pulse', label: L('clear', 'pulisci') },
      { name: 'locked', type: 'bool', label: L('locked scale', 'scala bloccata') },
      { name: 'maxX', type: 'number', label: L('maximum x', 'massimo x') },
      { name: 'maxY', type: 'number', label: L('maximum y', 'massimo y') },
      { name: 'whole', type: 'pulse', label: L('whole view', 'vista intera') },
      ...COMMON,
    ],
    outputs: [{ name: 'picked', type: 'object', label: L('picked point', 'punto scelto') }],
    props: PROPS,
    grow: { inputs: { type: 'any', name: 'user', max: 8, label: L('stream', 'stream'), props: STREAM_PROPS } },
    render(el, c) {
      el.classList.add('lui-chartc', 'lui-chartc-cartesian');
      const ports = c.added?.inputs ?? [];
      const lib = c.host?.charts ?? c.charts;
      // a style per stream, by the stream's name (the streams of «dati» named like a port take its style)
      const styles = {};
      for (const p of ports) styles[p.name] = streamStyle(p);
      if (!ports.length) styles[preview(c)[0].name] = streamStyle(null);
      let ch = null;
      try {
        if (!lib?.chart) throw new Error('charts');
        ch = lib.chart(el, { kind: 'cartesian', series: c.design ? preview(c) : ports.map(p => ({ name: p.name, data: [] })), options: optionsOf(c, styles) });
      } catch {
        // an older lilOS: its SDK has no cartesian chart
        el.append(c.h('div', { class: 'lui-missing' }, c.icon('warning'), String(c.lang).startsWith('it') ? 'Serve lilOS 1.65.0 o successivo' : 'Needs lilOS 1.65.0 or later'));
        return;
      }
      if (c.design) return;
      // a stream by its name; by its place when the name is a number (the SDK reads «2» as an index)
      const key = (p, i) => (/^\d+$/.test(p.name) ? i : p.name);
      ports.forEach((p, i) => c.on(p.id, v => {
        if (v === undefined || v === '') return;
        if (v === null) ch.setSeries(key(p, i), []);
        else if (isList(v)) ch.setSeries(key(p, i), v);
        else ch.append(key(p, i), v);
      }));
      c.on('data', v => ch.update(v));
      c.on('clear', () => ch.clear());
      c.on('whole', () => ch.resetView());
      c.on('locked', v => ch.setOptions({ locked: v === true, outMarks: v === true && c.props.outMarks === true }));
      c.on('maxX', v => { if (num(v) > 0) ch.setOptions({ maxX: num(v) }); });
      c.on('maxY', v => { if (num(v) > 0) ch.setOptions({ maxY: num(v) }); });
    },
  },

  {
    type: 'cart.contour', version: 1, category: 'charts', icon: 'shapes', label: L('Contour plot', 'Curve di livello'),
    inputs: PAYLOAD_INPUTS(L('grids (and fields)', 'griglie (e campi)')), outputs: PICKED, grow: GRID_PORT,
    props: [...FIELD_BASE,
      P('levels', 'text', 'Levels (a number of them, or the values)', 'Livelli (quanti, o i valori)', { default: '10' }),
      P('lines', 'checkbox', 'Lines', 'Linee', { default: true }),
      P('filled', 'checkbox', 'Filled bands (contourf)', 'Fasce piene (contourf)', { default: false }),
      P('labels', 'checkbox', 'Values on the lines', 'Valori sulle linee', { default: false })],
    render(el, c) {
      const p = c.props, lv = list(p.levels);
      mountPayload(el, c, 'contour', fieldOptions(c, {
        levels: lv.length === 1 ? lv[0] : lv.length ? lv : 10, lines: p.lines !== false, filled: p.filled === true, labels: p.labels === true,
      }), given => named(given, 'z', () => previewGrid()));
    },
  },

  {
    type: 'cart.colormap', version: 1, category: 'charts', icon: 'palette', label: L('Colour map', 'Mappa di colori'),
    inputs: PAYLOAD_INPUTS(L('grids (and fields)', 'griglie (e campi)')), outputs: PICKED, grow: GRID_PORT,
    props: [...FIELD_BASE,
      P('shading', 'select', 'Colours', 'Colori', { default: 'flat', options: [O('flat', 'One per cell', 'Uno per cella'), O('interp', 'Smooth (interpolated)', 'Sfumati (interpolati)')] })],
    render(el, c) {
      mountPayload(el, c, 'colormap', fieldOptions(c, { shading: c.props.shading === 'interp' ? 'interp' : 'flat' }), given => named(given, 'z', () => previewGrid(31)));
    },
  },

  {
    type: 'cart.vector', version: 1, category: 'charts', icon: 'arrowRight', label: L('Vector field', 'Campo vettoriale'),
    inputs: PAYLOAD_INPUTS(L('fields (and grids under them)', 'campi (e griglie sotto)')), outputs: PICKED, grow: GRID_PORT,
    props: [...FIELD_BASE, ...ARROWS,
      P('background', 'checkbox', 'Colours of the grids under the arrows', 'Colori delle griglie sotto le frecce', { default: true })],
    render(el, c) {
      const p = c.props;
      mountPayload(el, c, 'vector', fieldOptions(c, { ...arrowOptions(p), background: p.background !== false }), given => named(given, 'v', () => previewField()));
    },
  },

  {
    type: 'cart.streamlines', version: 1, category: 'charts', icon: 'wave', label: L('Field lines', 'Linee di campo'),
    inputs: [...PAYLOAD_INPUTS(L('fields (and grids under them)', 'campi (e griglie sotto)')),
      { name: 'seeds', type: 'any', label: L('seeds [{ x, y }] (where lines start)', 'semi [{ x, y }] (dove partono le linee)') }],
    outputs: PICKED, grow: GRID_PORT,
    props: [...FIELD_BASE, ...ARROWS,
      P('density', 'number', 'Density of the lines (1 to 10)', 'Densità delle linee (da 1 a 10)', { default: 5, min: 1, max: 10 }),
      P('seeds', 'text', 'Seeds (x y; x y; …, empty: automatic)', 'Semi (x y; x y; …, vuoto: automatici)', { default: '' }),
      P('background', 'checkbox', 'Colours of the grids under the lines', 'Colori delle griglie sotto le linee', { default: false })],
    render(el, c) {
      const p = c.props;
      const seedsOf = text => { const n = list(String(text ?? '').replace(/,(?=\d)/g, '.')); const out = []; for (let i = 0; i + 1 < n.length; i += 2) out.push({ x: n[i], y: n[i + 1] }); return out; };
      const given = seedsOf(p.seeds);
      const ch = mountPayload(el, c, 'streamlines', fieldOptions(c, {
        ...arrowOptions(p), density: Math.min(10, Math.max(1, num(p.density) || 5)), background: p.background === true, ...(given.length && { seeds: given }),
      }), names => named(names, 'v', () => previewField()));
      if (!ch || c.design) return;
      c.on('seeds', v => {
        let s = v;
        if (typeof s === 'string') { try { s = JSON.parse(s); } catch { s = seedsOf(s); } }
        const ok = Array.isArray(s) ? s.map(q => (Array.isArray(q) ? { x: num(q[0]), y: num(q[1]) } : { x: num(q?.x), y: num(q?.y) })).filter(q => Number.isFinite(q.x) && Number.isFinite(q.y)) : [];
        ch.setOptions({ seeds: ok.length ? ok : null });
      });
    },
  },

  {
    type: 'cart.polar', version: 1, category: 'charts', icon: 'globe', label: L('Polar chart', 'Grafico polare'),
    inputs: PAYLOAD_INPUTS(L('series { angle, value } (all)', 'serie { angle, value } (tutte)')), outputs: PICKED, grow: GROW(L('series', 'serie')),
    props: [...CHART_BASE,
      P('angleUnit', 'select', 'Angles of the data in', 'Angoli dei dati in', { default: 'deg', options: [O('deg', 'Degrees', 'Gradi'), O('rad', 'Radians', 'Radianti')] }),
      P('zero', 'select', 'Where 0° is', 'Dove sta 0°', { default: 'auto', options: [O('auto', 'From the data (else on the right)', 'Dai dati (altrimenti a destra)'), O('right', 'On the right (mathematics)', 'A destra (matematica)'), O('top', 'At the top (antennas, compass)', 'In alto (antenne, bussola)')] }),
      P('direction', 'select', 'Angles grow', 'Gli angoli crescono', { default: 'auto', options: [O('auto', 'From the data (else anticlockwise)', 'Dai dati (altrimenti antiorario)'), O('ccw', 'Anticlockwise', 'In senso antiorario'), O('cw', 'Clockwise', 'In senso orario')] }),
      P('span', 'select', 'Angles shown', 'Angoli mostrati', { default: 'full', options: [O('full', 'All round (360°)', 'Tutto il giro (360°)'), O('half', 'Front half (−90° to 90°)', 'Metà davanti (da −90° a 90°)')] }),
      P('rScale', 'select', 'Distance from the centre', 'Distanza dal centro', { default: 'auto', options: [O('auto', 'From the data (dB if the data are { angle, db })', 'Dai dati (dB se i dati sono { angle, db })'), O('linear', 'Linear (the value)', 'Lineare (il valore)'), O('db', 'Decibels', 'Decibel')] }),
      P('dbFrom', 'select', 'The values are', 'I valori sono', { default: 'db', enabledWhen: { rScale: ['db', 'auto'] }, options: [O('db', 'Already in dB', 'Già in dB'), O('amplitude', 'Amplitudes (20 log₁₀)', 'Ampiezze (20 log₁₀)'), O('power', 'Powers (10 log₁₀)', 'Potenze (10 log₁₀)')] }),
      P('floor', 'number', 'dB at the centre', 'dB al centro', { default: -40, max: 0, enabledWhen: { rScale: ['db', 'auto'] } }),
      P('rMin', 'number', 'Value at the centre (empty: 0)', 'Valore al centro (vuoto: 0)', { enabledWhen: { rScale: ['linear', 'auto'] } }),
      P('rMax', 'number', 'Value at the edge (empty: the largest)', 'Valore al bordo (vuoto: il più grande)', {}),
      P('normalize', 'checkbox', 'The largest value becomes 0 dB (or 1)', 'Il valore più grande diventa 0 dB (o 1)', { default: false }),
      P('fill', 'checkbox', 'Filled', 'Pieno', { default: false }),
      P('markers', 'select', 'Points', 'Punti', { default: 'auto', options: [O('auto', 'When there are few', 'Quando sono pochi'), O('yes', 'Always', 'Sempre'), O('no', 'Never', 'Mai')] }),
      P('beamwidth', 'checkbox', 'Show the −3 dB width of the main lobe', 'Mostra la larghezza a −3 dB del lobo principale', { default: false }),
      P('sidelobe', 'checkbox', 'Show the highest side lobe', 'Mostra il lobo laterale più alto', { default: false }),
      P('unit', 'text', 'Unit of the values', 'Unità dei valori', { default: '' }),
      P('decimals', 'number', 'Decimals', 'Decimali', { min: 0, max: 10 })],
    render(el, c) {
      const p = c.props;
      const o = {
        lang: c.lang, title: p.label ? c.t(p.label) : '', height: num(p.height) > 0 ? num(p.height) : 320,
        legend: p.legend !== false, tools: p.tools !== false && !c.design,
        // 'auto': from the data (sig.arrayPattern says dB, 0° at the top, clockwise)
        angleUnit: p.angleUnit === 'rad' ? 'rad' : 'deg', zero: ['right', 'top'].includes(p.zero) ? p.zero : 'auto', direction: ['ccw', 'cw'].includes(p.direction) ? p.direction : 'auto',
        span: p.span === 'half' ? 'half' : 'full', rScale: ['linear', 'db'].includes(p.rScale) ? p.rScale : 'auto',
        dbFrom: ['amplitude', 'power'].includes(p.dbFrom) ? p.dbFrom : 'db', floor: Number.isFinite(num(p.floor)) && num(p.floor) < 0 ? num(p.floor) : -40,
        normalize: p.normalize === true, fill: p.fill === true, beamwidth: p.beamwidth === true, sidelobe: p.sidelobe === true, unit: p.unit ?? '',
        onPick: point => c.send('picked', point),
      };
      if (p.markers === 'yes' || p.markers === 'no') o.markers = p.markers === 'yes';
      if (Number.isFinite(num(p.rMin))) o.rMin = num(p.rMin);
      if (Number.isFinite(num(p.rMax))) o.rMax = num(p.rMax);
      if (Number.isInteger(num(p.decimals))) o.decimals = num(p.decimals);
      // the preview as sig.arrayPattern gives it ({ angle, db }, antenna), or amplitudes for a linear or converted scale
      const asBlock = o.rScale === 'auto' || (o.rScale === 'db' && o.dbFrom === 'db');
      mountPayload(el, c, 'polar', o, given => named(given, asBlock ? 'dB' : 'r', i => {
        const pat = previewPattern(20 - 30 * i);
        return asBlock ? { ...pat, zero: 'top', direction: 'cw' } : { angle: pat.angle, value: pat.db.map(d => r3(10 ** (d / (o.dbFrom === 'power' && o.rScale === 'db' ? 10 : 20)))) };
      }));
    },
  },
];
