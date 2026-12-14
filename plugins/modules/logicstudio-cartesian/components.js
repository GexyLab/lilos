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
];
