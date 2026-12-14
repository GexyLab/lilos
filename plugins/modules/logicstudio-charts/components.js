/**
 * The chart Componenti UI of Logic Studio. The browser loads this file (served by the engine) in
 * lilOS and in the IDE; the kernel imports it only to read the definitions. It imports nothing:
 * the drawing is the SDK's chart library (sdk/ui/charts.js), which render(el, c) finds in
 * c.host.charts (when where the window is gives its own) or c.charts.
 *
 * Ports, seen from the schema: inputs are what a schema sets, outputs what the user does.
 * Every component also has the inputs enabled and visible. In the editor of windows (c.design)
 * each chart shows made-up data, so that one sees what it will look like.
 *
 * Lines, Areas, Scatter, Real time and Stems can have up to 4 value axes (D109, SDK 0.52.0); the
 * charts with a numeric or time x link their x by a name, have the cursors A and B and the hidden
 * ports «x view» (in and out), «cursor» and «difference». An older SDK ignores those options.
 */

const L = (en, it) => ({ en, it });
const COMMON = [{ name: 'enabled', type: 'bool', label: L('enabled', 'abilitato') }, { name: 'visible', type: 'bool', label: L('visible', 'visibile') }];
const P = (key, type, en, it, extra = {}) => ({ key, type, label: L(en, it), ...extra });
const O = (value, en, it) => ({ value, label: L(en, it) });
const num = v => (typeof v === 'number' ? v : v === null || v === undefined || v === '' ? NaN : Number(String(v).replace(',', '.')));

// ---------------------------------------------------------------- ports and props shared by the charts
const DATA = { name: 'data', type: 'any', label: L('data (list or object)', 'dati (lista o oggetto)') };
const ADD = { name: 'add', type: 'any', label: L('add point', 'aggiungi punto') };
const CLEAR = { name: 'clear', type: 'pulse', label: L('clear', 'pulisci') };
const PICKED = { name: 'picked', type: 'object', label: L('picked point', 'punto scelto') };

const titleProp = P('label', 'text', 'Title', 'Titolo', { default: '', translate: true });
const heightProp = (d = 200) => P('height', 'number', 'Height (px)', 'Altezza (px)', { default: d, min: 20, max: 2000 });
const legendProp = P('legend', 'checkbox', 'Legend', 'Legenda', { default: true });
const unitProp = P('unit', 'text', 'Unit', 'Unità', { default: '' });
const decimalsProp = P('decimals', 'number', 'Decimals', 'Decimali', { min: 0, max: 10 });
const minProp = P('min', 'number', 'Minimum (empty: automatic)', 'Minimo (vuoto: automatico)');
const maxProp = P('max', 'number', 'Maximum (empty: automatic)', 'Massimo (vuoto: automatico)');
const maxPointsProp = P('maxPoints', 'number', 'Points kept per series', 'Punti tenuti per serie', { default: 1000, min: 10, max: 100000 });
const colorsProp = P('colors', 'select', 'Colours', 'Colori', { default: 'standard', options: ['standard', 'blue'] });
const toolsProp = P('tools', 'checkbox', 'Table view, PNG and CSV buttons', 'Pulsanti vista tabella, PNG e CSV', { default: true });

const BASE = [titleProp, heightProp(), legendProp, unitProp, decimalsProp, minProp, maxProp, maxPointsProp, colorsProp, toolsProp];

// log axes (SDK 0.50.0 / lilOS 1.66.0; an older SDK draws them linear): values ≤ 0 are left out
const SCALES = [O('linear', 'Linear', 'Lineare'), O('log', 'Logarithmic', 'Logaritmica')];
const xScaleProp = P('xScale', 'select', 'Scale of the x axis (numbers)', 'Scala dell\'asse x (numeri)', { default: 'linear', options: SCALES });
const yScaleProp = P('yScale', 'select', 'Scale of the values', 'Scala dei valori', { default: 'linear', options: SCALES });
const logLabelsProp = P('logLabels', 'select', 'Labels of the log axes', 'Etichette degli assi logaritmici', { default: 'si', options: [O('si', 'Prefixes (1k, 10k)', 'Prefissi (1k, 10k)'), O('pow', 'Powers (10³)', 'Potenze (10³)')] });
const LOG_XY = [xScaleProp, yScaleProp, logLabelsProp];
const LOG_Y = [yScaleProp, logLabelsProp];
// LogicUI names the wrapper of a component lui-<last part of the type>: for charts.box that is
// lui-box, the class of the containers (display: flex, and in the editor the dashed outline and
// the drop target of a container). The Box plot is not a container: it drops the class.
// ---------------------------------------------------------------- several value axes, linked x, cursors (D109, SDK 0.52.0)
// Axis 1 is the props above (name, unit, min, max, scale, decimals): projects saved before keep
// their look. Axes 2-4 have props of their own, shown only when «Value axes» asks for them; a
// series picks its axis with the setting of its port, or with { axis: n } in the data.
const AXIS_COUNT = ['1', '2', '3', '4'];
const axesProp = P('axes', 'select', 'Value axes', 'Assi dei valori', { default: '1', options: [O('1', '1', '1'), O('2', '2 (one on the right)', '2 (uno a destra)'), O('3', '3 (two on the left)', '3 (due a sinistra)'), O('4', '4 (two each side)', '4 (due per lato)')] });
const yNameProp = P('yName', 'text', 'Name of the values axis', 'Nome dell\'asse dei valori', { default: '', translate: true });
const SIDE = { 2: L('right', 'destra'), 3: L('outer left', 'sinistra esterno'), 4: L('outer right', 'destra esterno') };
const axisProps = n => {
  const when = { axes: AXIS_COUNT.slice(n - 1) };
  const AP = (key, type, en, it, extra = {}) => P(`axis${n}${key}`, type, `Axis ${n} (${SIDE[n].en}) · ${en}`, `Asse ${n} (${SIDE[n].it}) · ${it}`, { ...extra, when });
  return [
    AP('Name', 'text', 'name', 'nome', { default: '', translate: true }),
    AP('Unit', 'text', 'unit', 'unità', { default: '' }),
    AP('Min', 'number', 'minimum (empty: automatic)', 'minimo (vuoto: automatico)'),
    AP('Max', 'number', 'maximum (empty: automatic)', 'massimo (vuoto: automatico)'),
    AP('Scale', 'select', 'scale', 'scala', { default: 'linear', options: SCALES }),
    AP('Decimals', 'number', 'decimals', 'decimali', { min: 0, max: 10 }),
  ];
};
const alignProp = P('alignTicks', 'checkbox', 'Line up the ticks of the axes', 'Allinea le tacche degli assi', { default: true, when: { axes: ['2', '3', '4'] } });
const layoutProp = P('layout', 'select', 'Layout of the axes', 'Disposizione degli assi', { default: 'overlaid', options: [O('overlaid', 'Overlaid', 'Sovrapposti'), O('stacked', 'Stacked panels, one per axis', 'Pannelli impilati, uno per asse')], when: { axes: ['2', '3', '4'] } });
const zoomProp = P('zoom', 'checkbox', 'Zoom with the mouse', 'Zoom con il mouse', { default: true });
const linkProp = P('link', 'text', 'Link the x with (a name shared by the charts)', 'Collega la x con (un nome comune ai grafici)', { default: '' });
const cursorsProp = P('cursors', 'checkbox', 'Cursors A and B (click on the chart)', 'Cursori A e B (clic sul grafico)', { default: false });
/** The value axes: axis 1 is the base props, then the count, the extra axes and their options. */
const AXES = (layout = false) => [yNameProp, axesProp, alignProp, ...(layout ? [layoutProp] : []), ...axisProps(2), ...axisProps(3), ...axisProps(4)];
/** Zoom, linked x and cursors: every chart with a numeric or time x. */
const XTOOLS = (zoom = true) => [...(zoom ? [zoomProp] : []), linkProp, cursorsProp];
/** The setting of a series port: its value axis. */
const AXIS_OF_PORT = [P('axis', 'select', 'Value axis', 'Asse dei valori', { default: '1', options: AXIS_COUNT })];

// the ports of the linked x and the cursors (hidden in the block until linked)
const VIEW_IN = { name: 'viewX', type: 'object', label: L('x view {min, max} (null: whole)', 'vista x {min, max} (null: intera)'), hidden: true };
const XPORTS_OUT = [
  { name: 'viewX', type: 'object', label: L('x view {min, max}', 'vista x {min, max}'), hidden: true },
  { name: 'cursor', type: 'object', label: L('cursor {cursor, x, values}', 'cursore {cursor, x, values}'), hidden: true },
  { name: 'difference', type: 'object', label: L('difference A–B {dx, dy}', 'differenza A–B {dx, dy}'), hidden: true },
];

/** The options of the extra axes, the linked x and the cursors from the props. */
function axesOptions(c) {
  const p = c.props, o = {};
  const count = AXIS_COUNT.includes(String(p.axes)) ? Number(p.axes) : 1;
  if (p.yName) o.yName = c.t(p.yName);
  if (count > 1) {
    o.axes = [];
    for (let n = 2; n <= count; n++) {
      const a = { name: p[`axis${n}Name`] ? c.t(p[`axis${n}Name`]) : '', unit: p[`axis${n}Unit`] ?? '' };
      if (Number.isFinite(num(p[`axis${n}Min`]))) a.min = num(p[`axis${n}Min`]);
      if (Number.isFinite(num(p[`axis${n}Max`]))) a.max = num(p[`axis${n}Max`]);
      if (p[`axis${n}Scale`] === 'log') a.scale = 'log';
      if (Number.isInteger(num(p[`axis${n}Decimals`]))) a.decimals = num(p[`axis${n}Decimals`]);
      o.axes.push(a);
    }
    if (p.alignTicks === false) o.alignTicks = false;
    if (p.layout === 'stacked') o.layout = 'stacked';
  }
  // the series of the added ports: the axis of each port's setting (one above the count: axis 1)
  const ports = c.added?.inputs ?? [];
  const map = {};
  for (const port of ports) { const n = Number(port.props?.axis); if (Number.isInteger(n) && n > 1 && n <= count) map[port.name] = n; }
  if (Object.keys(map).length) o.seriesAxes = map;
  return o;
}
function xToolsOptions(c) {
  const p = c.props, o = {};
  if (p.zoom === false) o.zoom = false;
  if (!c.design) {
    if (typeof p.link === 'string' && p.link.trim()) o.link = p.link.trim();
    if (p.cursors === true) o.cursors = true;
    o.onViewX = v => c.send('viewX', v);
    o.onCursor = v => c.send('cursor', v);
    o.onDiff = v => c.send('difference', v);
  }
  return o;
}
/** The input «x view»: a range shows it (the linked charts follow), null the whole x. */
function bindView(c, ch) {
  if (!ch || c.design) return ch;
  c.on('viewX', v => { if (typeof ch.setViewX === 'function') ch.setViewX(v && typeof v === 'object' ? v : null); });
  return ch;
}

const boxWrap = el => { el.classList.remove('lui-box'); el.classList.add('lui-boxplot'); return el; };

function def(type, icon, label, spec, render) {
  return {
    type, version: 1, category: 'charts', icon, label,
    inputs: [...(spec.inputs ?? []), ...COMMON], outputs: spec.outputs ?? [], props: spec.props ?? [],
    ...(spec.grow && { grow: spec.grow }),
    render,
  };
}

/** The options of the SDK chart from the props. */
function optionsOf(c, extra = {}) {
  const p = c.props;
  const o = {
    lang: c.lang, title: p.label ? c.t(p.label) : '', height: num(p.height) > 0 ? num(p.height) : 200,
    legend: p.legend !== false, tools: p.tools !== false && !c.design, unit: p.unit ?? '', colors: p.colors === 'blue' ? 'blue' : 'standard',
    maxPoints: Math.min(num(c.host?.chartPoints) > 0 ? num(c.host.chartPoints) : Infinity, num(p.maxPoints) > 0 ? num(p.maxPoints) : 1000),
    onPick: point => c.send('picked', point),
  };
  if (Number.isInteger(num(p.decimals))) o.decimals = num(p.decimals);
  if (Number.isFinite(num(p.min))) o.min = num(p.min);
  if (Number.isFinite(num(p.max))) o.max = num(p.max);
  if (p.xScale === 'log') o.xScale = 'log';
  if (p.yScale === 'log') o.yScale = 'log';
  if (p.logLabels === 'pow') o.logLabels = 'pow';
  return { ...o, ...extra };
}

/** Draws the chart into el with the library of the SDK. */
function mount(el, c, kind, extra, preview) {
  el.classList.add('lui-chartc', `lui-chartc-${kind}`);
  const lib = c.host?.charts ?? c.charts;
  if (!lib?.chart) { el.append(c.h('div', { class: 'lui-missing' }, c.icon('warning'), 'charts')); return null; }
  return lib.chart(el, { kind, series: c.design ? preview() : [], options: optionsOf(c, { ...extra, ...(c.design && { paused: true }) }) });
}

/** mount() for the kinds of SDK 0.50.0 (lilOS 1.66.0): an older SDK does not know them, a message instead. */
function mountNew(el, c, kind, extra, preview) {
  try { return mount(el, c, kind, extra, preview); } catch {
    el.append(c.h('div', { class: 'lui-missing' }, c.icon('warning'), String(c.lang).startsWith('it') ? 'Serve lilOS 1.66.0 o successivo' : 'Needs lilOS 1.66.0 or later'));
    return null;
  }
}
/** «dati» replaces everything, «pulisci» empties. */
function bindNew(c, ch) {
  if (!ch || c.design) return;
  c.on('data', v => ch.update(v));
  c.on('clear', () => ch.clear());
}

/**
 * A value on «add point»: a number (a point at the end of the first series), [x, y], { x, y, series },
 * or { <series>: value, … } (one point per series, at the same x).
 */
function addTo(ch, v) {
  if (v === null || v === undefined || v === '') return;
  if (typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean' || Array.isArray(v)) { ch.append(0, v); return; }
  if (typeof v !== 'object') return;
  if (['y', 'value', 'v'].some(k => v[k] !== undefined)) { ch.append(v.series ?? 0, v); return; }
  const x = v.x ?? v.t ?? v.time;
  for (const [name, y] of Object.entries(v)) if (!['x', 't', 'time'].includes(name)) ch.append(name, x === undefined ? { y } : { x, y });
}

/**
 * The added ports of Linee: a series each, named as its port, in the order of the ports. A number
 * is a point at the moment it arrives in the window (the x axis is then the time); [x, y] or
 * { x, y } put it at that x.
 */
function bindSeries(c, ch) {
  const ports = c.added?.inputs ?? [];
  if (!ch || c.design || !ports.length) return;
  ch.update(ports.map(p => ({ name: p.name, data: [] })));
  ports.forEach(p => c.on(p.id, v => {
    if (v === null || v === undefined || v === '') return;
    if (Array.isArray(v) || (typeof v === 'object' && ['x', 't', 'time'].some(k => v[k] !== undefined))) { ch.append(p.name, v); return; }
    const y = typeof v === 'object' ? num(v.y ?? v.value ?? v.v) : num(v);
    if (Number.isFinite(y)) ch.append(p.name, { x: Date.now(), y });
  }));
}

/** The usual inputs: data, add point, clear. */
function bindData(c, ch, { add = true } = {}) {
  if (!ch || c.design) return;
  c.on('data', v => ch.update(v));
  if (add) c.on('add', v => addTo(ch, v));
  c.on('clear', () => ch.clear());
}

// ---------------------------------------------------------------- made-up data for the editor
const MONTHS = L(['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], ['Gen', 'Feb', 'Mar', 'Apr', 'Mag', 'Giu', 'Lug', 'Ago', 'Set', 'Ott', 'Nov', 'Dic']);
const word = (c, en, it) => (String(c.lang).startsWith('it') ? it : en);
const months = c => (String(c.lang).startsWith('it') ? MONTHS.it : MONTHS.en);
const wave = (n, f, a, b, ph = 0) => Array.from({ length: n }, (_, i) => Math.round((b + a * Math.sin(i * f + ph) + ((i * 7) % 5) * a * 0.08) * 10) / 10);
const zones = c => [word(c, 'North', 'Nord'), word(c, 'South', 'Sud'), word(c, 'East', 'Est'), word(c, 'West', 'Ovest')];
/** Names of the added ports, or two made-up ones. */
const addedNames = (c, en, it) => ((c.added?.inputs ?? []).length ? c.added.inputs.map(p => p.name) : [word(c, en[0], it[0]), word(c, en[1], it[1])]);

const PREVIEW = {
  line: c => {
    // with series ports: their names, on the time axis
    if ((c.added?.inputs ?? []).length) return PREVIEW.live(c).map(se => ({ ...se, data: se.data.filter((_, i) => i % 6 === 0) }));
    const m = months(c).slice(0, 8); const [n, s] = zones(c); return [{ name: n, data: wave(8, 0.8, 4, 12).map((y, i) => ({ x: m[i], y })) }, { name: s, data: wave(8, 0.8, 3, 17, 1.4).map((y, i) => ({ x: m[i], y })) }]; },
  area: c => { const m = months(c).slice(0, 8); return [{ name: word(c, 'Water', 'Acqua'), data: wave(8, 0.7, 3, 8).map((y, i) => ({ x: m[i], y })) }, { name: word(c, 'Fertiliser', 'Concime'), data: wave(8, 0.7, 2, 4, 2).map((y, i) => ({ x: m[i], y })) }]; },
  column: c => { const z = zones(c); return [{ name: '2025', data: z.map((x, i) => ({ x, y: [12, 9, 14, 7][i] })) }, { name: '2026', data: z.map((x, i) => ({ x, y: [15, 11, 13, 10][i] })) }]; },
  bar: c => zones(c).slice(0, 3).map((x, i) => ({ x, y: [42, 31, 18][i] })),
  pie: c => ({ [word(c, 'Water', 'Acqua')]: 45, [word(c, 'Fertiliser', 'Concime')]: 25, [word(c, 'Energy', 'Energia')]: 18, [word(c, 'Other', 'Altro')]: 12 }),
  scatter: () => Array.from({ length: 30 }, (_, i) => ({ x: 10 + ((i * 37) % 23), y: Math.round((20 + ((i * 37) % 23) * 1.4 + ((i * 13) % 9) - 4) * 10) / 10 })),
  histogram: () => Array.from({ length: 120 }, (_, i) => Math.round((20 + 4 * Math.sin(i * 1.7) + 3 * Math.cos(i * 0.9) + ((i * 7) % 11) / 4) * 10) / 10),
  live: c => { const now = Date.now(); return addedNames(c, ['temperature', 'humidity'], ['temperatura', 'umidità']).map((name, k) => ({ name, data: wave(60, 0.18, 3 + k, 20 + k * 25, k).map((y, i) => ({ x: now - (59 - i) * 1000, y })) })); },
  step: c => {
    const now = Date.now(), win = 300000;
    return addedNames(c, ['pump', 'door'], ['pompa', 'porta']).map((name, k) => ({ name, data: Array.from({ length: 7 }, (_, i) => ({ x: now - win + i * win / 7 + k * 15000, y: (i + k) % 2 === 0 })) }));
  },
  heatmap: c => { const days = word(c, ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], ['Lun', 'Mar', 'Mer', 'Gio', 'Ven']); return { rows: days, cols: ['8', '10', '12', '14', '16', '18'], values: days.map((_, r) => wave(6, 0.9, 6, 12, r)) }; },
  radar: c => { const ax = word(c, ['Speed', 'Cost', 'Quality', 'Safety', 'Comfort'], ['Velocità', 'Costo', 'Qualità', 'Sicurezza', 'Comfort']); return [{ name: 'A', data: ax.map((x, i) => ({ x, y: [8, 5, 7, 9, 6][i] })) }, { name: 'B', data: ax.map((x, i) => ({ x, y: [6, 8, 6, 7, 8][i] })) }]; },
  spark: () => wave(30, 0.4, 1.5, 21),
  stem: () => Array.from({ length: 16 }, (_, i) => ({ x: i, y: Math.round(Math.exp(-i / 5) * Math.cos(i * 0.9) * 100) / 100 })),
  errorbar: c => months(c).slice(0, 6).map((x, i) => ({ x, y: [12, 15, 14, 18, 21, 19][i], err: [1.5, 2, 1.2, 2.5, 1.8, 2.2][i] })),
  box: c => Object.fromEntries(zones(c).slice(0, 3).map((name, k) => [name, Array.from({ length: 40 }, (_, i) => Math.round((20 + k * 4 + 6 * Math.sin(i * 1.7 + k) + 3 * Math.cos(i * 0.9) + (i === 7 ? 14 : 0)) * 10) / 10)])),
  spectrogram: () => {
    // a made-up voice: three «words» of harmonics of a gliding pitch, shaped by formants, and its signal
    const T = 2, fs = 8000, nx = 120, ny = 128, words = [[0.15, 0.6], [0.8, 1.2], [1.35, 1.85]];
    const voiced = t => words.some(([a, b]) => t >= a && t <= b);
    const pitch = t => 110 + 40 * Math.sin(t * 3);
    const formants = (t, f) => [700 + 200 * Math.sin(t * 5), 1200 + 500 * Math.cos(t * 4), 2600].reduce((a, F) => a + Math.exp(-(((f - F) / 180) ** 2)), 0.05);
    const x = Array.from({ length: nx }, (_, i) => Math.round((i + 0.5) * T / nx * 1000) / 1000);
    const y = Array.from({ length: ny }, (_, j) => Math.round(j * 4000 / (ny - 1)));
    const z = y.map(f => x.map(t => {
      if (!voiced(t)) return -85 + ((f * 7 + t * 1000) % 9);
      const h = f / pitch(t), near = Math.abs(h - Math.round(h));
      return Math.round((-70 + 55 * Math.exp(-((near / 0.12) ** 2)) * Math.min(1, formants(t, f)) + 10 * Math.log10(formants(t, f))) * 10) / 10;
    }));
    let ph = 0;
    const samples = Array.from({ length: T * fs }, (_, k) => {
      const t = k / fs;
      ph += 2 * Math.PI * pitch(t) / fs;
      if (!voiced(t)) return Math.round(0.01 * Math.sin(k * 12.9898) * 1000) / 1000;
      return Math.round((0.5 * Math.sin(ph) + 0.3 * Math.sin(2 * ph) + 0.15 * Math.sin(5 * ph)) * 1000) / 1000;
    });
    return { x, y, z, signal: { fs, t0: 0, samples } };
  },
};

// ---------------------------------------------------------------- the charts
export const components = [
  def('charts.line', 'chart', L('Lines', 'Linee'), {
    inputs: [DATA, ADD, CLEAR, VIEW_IN], outputs: [PICKED, ...XPORTS_OUT], props: [...BASE, ...LOG_XY, ...AXES(true), ...XTOOLS()],
    grow: { inputs: { type: 'any', name: 'user', max: 8, label: L('series', 'serie'), props: AXIS_OF_PORT } },
  }, (el, c) => {
    // with series ports the x axis is the time: their numbers arrive «now»
    const ch = mount(el, c, 'line', { ...((c.added?.inputs ?? []).length && { time: true }), ...axesOptions(c), ...xToolsOptions(c) }, () => PREVIEW.line(c));
    bindData(c, bindView(c, ch));
    bindSeries(c, ch);
  }),

  def('charts.area', 'chart', L('Areas', 'Aree'), {
    inputs: [DATA, ADD, CLEAR, VIEW_IN], outputs: [PICKED, ...XPORTS_OUT],
    props: [...BASE, P('stacked', 'select', 'Stacking', 'Impilate', { default: 'none', options: ['none', 'stacked', 'percent'] }), ...LOG_Y,
      ...AXES().map(q => (q.key === 'axes' ? { ...q, enabledWhen: { stacked: 'none' } } : q)), ...XTOOLS()],
  }, (el, c) => {
    const stacked = c.props.stacked === 'stacked' || c.props.stacked === 'percent' ? c.props.stacked : false;
    // stacked areas share one axis: the extra axes only when they are not stacked
    bindData(c, bindView(c, mount(el, c, 'area', { stacked, ...(!stacked && axesOptions(c)), ...xToolsOptions(c) }, () => PREVIEW.area(c))));
  }),

  def('charts.column', 'cols', L('Columns', 'Colonne'), {
    inputs: [DATA, ADD, CLEAR], outputs: [{ ...PICKED, label: L('picked column', 'colonna scelta') }],
    props: [...BASE, P('stacked', 'checkbox', 'Stacked', 'Impilate', { default: false }), ...LOG_Y],
  }, (el, c) => bindData(c, mount(el, c, 'column', { stacked: !!c.props.stacked }, () => PREVIEW.column(c)))),

  def('charts.bar', 'rows', L('Bars', 'Barre'), {
    inputs: [DATA, ADD, CLEAR], outputs: [{ ...PICKED, label: L('picked bar', 'barra scelta') }],
    props: [...BASE, P('stacked', 'checkbox', 'Stacked', 'Impilate', { default: false }), P('sort', 'select', 'Order', 'Ordine', { default: 'none', options: ['none', 'asc', 'desc'] }), ...LOG_Y],
  }, (el, c) => bindData(c, mount(el, c, 'bar', { stacked: !!c.props.stacked, sort: c.props.sort }, () => PREVIEW.bar(c)))),

  def('charts.pie', 'gauge', L('Pie · Donut', 'Torta · Ciambella'), {
    inputs: [{ name: 'data', type: 'any', label: L('data (name → value)', 'dati (nome → valore)') }], outputs: [{ ...PICKED, label: L('picked slice', 'fetta scelta') }],
    props: [titleProp, heightProp(), legendProp, unitProp, decimalsProp, colorsProp, toolsProp, P('donut', 'checkbox', 'Donut', 'Ciambella', { default: false })],
  }, (el, c) => {
    const ch = mount(el, c, 'pie', { donut: !!c.props.donut }, () => PREVIEW.pie(c));
    if (ch && !c.design) c.on('data', v => ch.update(v));
  }),

  def('charts.scatter', 'grid', L('Scatter', 'Dispersione'), {
    inputs: [{ name: 'data', type: 'any', label: L('points {x, y}', 'punti {x, y}') }, ADD, CLEAR, VIEW_IN], outputs: [PICKED, ...XPORTS_OUT], props: [...BASE, ...LOG_XY, ...AXES(), ...XTOOLS()],
  }, (el, c) => bindData(c, bindView(c, mount(el, c, 'scatter', { ...axesOptions(c), ...xToolsOptions(c) }, () => PREVIEW.scatter(c))))),

  def('charts.histogram', 'cols', L('Histogram', 'Istogramma'), {
    inputs: [{ name: 'values', type: 'list', label: L('values', 'valori') }, { name: 'add', type: 'number', label: L('add value', 'aggiungi valore') }, CLEAR],
    outputs: [{ ...PICKED, label: L('picked class', 'classe scelta') }],
    props: [titleProp, heightProp(), legendProp, unitProp, decimalsProp, maxPointsProp, colorsProp, toolsProp,
      P('bins', 'number', 'Classes (0: automatic)', 'Classi (0: automatiche)', { default: 0, min: 0, max: 200 }),
      P('binWidth', 'number', 'Width of a class (empty: from the classes)', 'Larghezza di una classe (vuoto: dalle classi)'), ...LOG_Y],
  }, (el, c) => {
    const ch = mount(el, c, 'histogram', { bins: num(c.props.bins) > 0 ? num(c.props.bins) : 'auto', ...(num(c.props.binWidth) > 0 && { binWidth: num(c.props.binWidth) }) }, () => PREVIEW.histogram(c));
    if (!ch || c.design) return;
    c.on('values', v => ch.update(Array.isArray(v) ? v : []));
    c.on('add', v => { const n = num(v); if (Number.isFinite(n)) ch.append(0, n); });
    c.on('clear', () => ch.clear());
  }),

  def('charts.live', 'clock', L('Real time', 'Tempo reale'), {
    inputs: [CLEAR, VIEW_IN], outputs: [PICKED, ...XPORTS_OUT],
    grow: { inputs: { type: 'number', name: 'user', max: 8, label: L('series', 'serie'), props: AXIS_OF_PORT } },
    props: [titleProp, heightProp(), legendProp, unitProp, decimalsProp, minProp, maxProp, maxPointsProp, colorsProp, toolsProp,
      P('window', 'number', 'Time shown (seconds)', 'Tempo mostrato (secondi)', { default: 60, min: 1, max: 86400 }), ...LOG_Y, ...AXES(true), ...XTOOLS()],
  }, (el, c) => {
    const ports = c.added?.inputs ?? [];
    const ch = bindView(c, mount(el, c, 'live', { window: num(c.props.window) > 0 ? num(c.props.window) : 60, ...axesOptions(c), ...xToolsOptions(c) }, () => PREVIEW.live(c)));
    if (!ch || c.design) return;
    ch.update(ports.map(p => ({ name: p.name, data: [] })));
    ports.forEach((p, i) => c.on(p.id, v => { const n = num(v); if (Number.isFinite(n)) ch.append(i, { x: Date.now(), y: n }); }));
    c.on('clear', () => ch.clear());
  }),

  def('charts.step', 'toggle', L('Steps', 'Gradini'), {
    inputs: [CLEAR, VIEW_IN], outputs: [PICKED, ...XPORTS_OUT],
    grow: { inputs: { type: 'any', name: 'user', max: 8, label: L('state', 'stato') } },
    props: [titleProp, heightProp(), legendProp, maxPointsProp, colorsProp, toolsProp,
      P('window', 'number', 'Time shown (seconds, 0: all)', 'Tempo mostrato (secondi, 0: tutto)', { default: 300, min: 0, max: 604800 }), ...XTOOLS()],
  }, (el, c) => {
    const ports = c.added?.inputs ?? [];
    const ch = bindView(c, mount(el, c, 'step', { window: num(c.props.window) >= 0 ? num(c.props.window) : 300, ...xToolsOptions(c) }, () => PREVIEW.step(c)));
    if (!ch || c.design) return;
    ch.update(ports.map(p => ({ name: p.name, data: [] })));
    ports.forEach((p, i) => c.on(p.id, v => {
      if (v === undefined) return;
      const state = v !== null && typeof v === 'object' ? JSON.stringify(v) : v;
      ch.append(i, { x: Date.now(), y: state });
    }));
    c.on('clear', () => ch.clear());
  }),

  def('charts.heatmap', 'matrix', L('Heat map', 'Mappa di calore'), {
    inputs: [{ name: 'grid', type: 'matrix', label: L('grid', 'griglia') }], outputs: [{ ...PICKED, label: L('picked cell', 'cella scelta') }],
    props: [titleProp, heightProp(), unitProp, decimalsProp, minProp, maxProp, toolsProp,
      P('rows', 'text', 'Names of the rows (comma separated)', 'Nomi delle righe (separati da virgola)', { default: '', translate: true }),
      P('cols', 'text', 'Names of the columns (comma separated)', 'Nomi delle colonne (separati da virgola)', { default: '', translate: true })],
  }, (el, c) => {
    const list = v => (v ? String(c.t(v)).split(',').map(x => x.trim()) : null);
    const ch = mount(el, c, 'heatmap', { rows: list(c.props.rows), cols: list(c.props.cols) }, () => PREVIEW.heatmap(c));
    if (ch && !c.design) c.on('grid', v => ch.update(v));
  }),

  def('charts.spectrogram', 'wave', L('Spectrogram', 'Spettrogramma'), {
    inputs: [
      { name: 'spectrogram', type: 'object', label: L('spectrogram (Spectrogram STFT)', 'spettrogramma (Spettrogramma STFT)') },
      { name: 'signal', type: 'any', label: L('signal (the waveform above)', 'segnale (la forma d\'onda sopra)') }, CLEAR,
      { name: 'whole', type: 'pulse', label: L('whole view', 'vista intera'), hidden: true }, VIEW_IN,
    ],
    outputs: [{ ...PICKED, label: L('picked point (time, frequency, dB)', 'punto scelto (tempo, frequenza, dB)') }, ...XPORTS_OUT],
    props: [titleProp, heightProp(320), toolsProp,
      P('freqScale', 'select', 'Frequency scale', 'Scala delle frequenze', { default: 'linear', options: [O('linear', 'Linear', 'Lineare'), O('log', 'Logarithmic', 'Logaritmica'), O('mel', 'Mel (as we hear)', 'Mel (come sentiamo)')] }),
      P('range', 'number', 'Range shown (dB under the maximum)', 'Intervallo mostrato (dB sotto il massimo)', { default: 80, min: 10, max: 300 }),
      P('max', 'number', 'Maximum (dB, empty: automatic)', 'Massimo (dB, vuoto: automatico)'),
      P('colormap', 'select', 'Colours', 'Colori', { default: 'magma', options: [O('magma', 'Magma', 'Magma'), O('viridis', 'Viridis', 'Viridis'), O('cividis', 'Cividis', 'Cividis'), O('turbo', 'Turbo', 'Turbo'), O('coolwarm', 'Cool–warm', 'Freddo–caldo'), O('hot', 'Hot', 'Caldo'), O('gray', 'Grey', 'Grigio')] }),
      P('colorbar', 'checkbox', 'Colour bar', 'Barra dei colori', { default: true }),
      P('waveform', 'checkbox', 'Waveform above (when the signal is linked)', 'Forma d\'onda sopra (quando il segnale è collegato)', { default: true }),
      P('fmin', 'number', 'Lowest frequency (Hz, empty: all)', 'Frequenza più bassa (Hz, vuoto: tutte)', { min: 0 }),
      P('fmax', 'number', 'Highest frequency (Hz, empty: all)', 'Frequenza più alta (Hz, vuoto: tutte)', { min: 0 }),
      P('live', 'checkbox', 'Real time: new columns at the right, scrolling', 'Tempo reale: le colonne nuove a destra, a scorrimento', { default: false }),
      P('window', 'number', 'Time shown in real time (s)', 'Tempo mostrato in tempo reale (s)', { default: 10, min: 0.1, max: 3600, enabledWhen: { live: true } }),
      P('zoom', 'checkbox', 'Zoom with the mouse', 'Zoom con il mouse', { default: true }), ...XTOOLS(false)],
  }, (el, c) => {
    const p = c.props;
    const extra = {
      freqScale: ['log', 'mel'].includes(p.freqScale) ? p.freqScale : 'linear', range: num(p.range) > 0 ? num(p.range) : 80,
      colormap: p.colormap ?? 'magma', colorbar: p.colorbar !== false, waveform: p.waveform !== false, live: p.live === true && !c.design,
      window: num(p.window) > 0 ? num(p.window) : 10, zoom: p.zoom !== false && !c.design,
      ...(Number.isFinite(num(p.max)) && { max: num(p.max) }), ...(num(p.fmin) >= 0 && { fmin: num(p.fmin) }), ...(num(p.fmax) > 0 && { fmax: num(p.fmax) }),
      ...xToolsOptions(c), zoom: p.zoom !== false && !c.design,
    };
    let ch;
    try { ch = mount(el, c, 'spectrogram', extra, () => PREVIEW.spectrogram(c)); } catch { ch = null; }
    if (!ch) {
      // an older lilOS: its SDK has no spectrogram (mount throws «unknown kind»)
      if (!el.querySelector('.lui-missing')) el.append(c.h('div', { class: 'lui-missing' }, c.icon('warning'), String(c.lang).startsWith('it') ? 'Serve lilOS 1.66.0 o successivo' : 'Needs lilOS 1.66.0 or later'));
      return;
    }
    if (c.design) return;
    // whole mode: the last spectrogram with the last signal; real time: both grow at the right
    let grid = null, signal = null;
    const live = extra.live;
    c.on('spectrogram', v => { if (v === null || v === undefined) return; if (live) ch.append(0, v); else { grid = v; ch.update({ ...(typeof v === 'string' ? JSON.parse(v) : v), signal }); } });
    c.on('signal', v => {
      if (v === null || v === undefined) return;
      const sg = Array.isArray(v) ? { fs: 1000, t0: 0, samples: v } : v;
      if (live) ch.append(0, sg); else { signal = sg; ch.update(grid ? { ...(typeof grid === 'string' ? JSON.parse(grid) : grid), signal } : sg); }
    });
    c.on('clear', () => { grid = null; signal = null; ch.update(null); });
    c.on('whole', () => ch.resetView());
    bindView(c, ch);
  }),

  def('charts.stem', 'chart', L('Stems', 'Steli'), {
    inputs: [{ name: 'data', type: 'any', label: L('values or points {x, y}', 'valori o punti {x, y}') }, CLEAR, VIEW_IN], outputs: [PICKED, ...XPORTS_OUT],
    props: [titleProp, heightProp(), legendProp, unitProp, decimalsProp, minProp, maxProp, colorsProp, toolsProp, ...LOG_Y,
      P('base', 'number', 'Base of the stems', 'Base degli steli', { default: 0 }),
      P('xLabel', 'text', 'Name of the x axis', 'Nome dell\'asse x', { default: '', translate: true }), ...AXES(), ...XTOOLS()],
  }, (el, c) => bindNew(c, bindView(c, mountNew(el, c, 'stem', { base: num(c.props.base) || 0, xLabel: c.props.xLabel ? c.t(c.props.xLabel) : '', ...axesOptions(c), ...xToolsOptions(c) }, () => PREVIEW.stem(c))))),

  def('charts.errorbar', 'chart', L('Error bars', 'Barre d\'errore'), {
    inputs: [{ name: 'data', type: 'any', label: L('points {x, y, err}', 'punti {x, y, err}') }, CLEAR, VIEW_IN], outputs: [PICKED, ...XPORTS_OUT],
    props: [titleProp, heightProp(), legendProp, unitProp, decimalsProp, minProp, maxProp, colorsProp, toolsProp, ...LOG_Y,
      P('line', 'checkbox', 'Join the points', 'Unisci i punti', { default: false }),
      P('caps', 'checkbox', 'Caps at the ends', 'Trattini alle estremità', { default: true }),
      P('xLabel', 'text', 'Name of the x axis', 'Nome dell\'asse x', { default: '', translate: true }), ...XTOOLS()],
  }, (el, c) => bindNew(c, bindView(c, mountNew(el, c, 'errorbar', { line: c.props.line === true, caps: c.props.caps !== false, xLabel: c.props.xLabel ? c.t(c.props.xLabel) : '', ...xToolsOptions(c) }, () => PREVIEW.errorbar(c))))),

  def('charts.box', 'cols', L('Box plot', 'Scatola (box plot)'), {
    inputs: [{ name: 'data', type: 'any', label: L('groups of values (name → list)', 'gruppi di valori (nome → lista)') }, CLEAR], outputs: [{ ...PICKED, label: L('picked box', 'scatola scelta') }],
    props: [titleProp, heightProp(240), legendProp, unitProp, decimalsProp, minProp, maxProp, colorsProp, toolsProp, ...LOG_Y,
      P('whisker', 'number', 'Whiskers (IQR, 0: min and max)', 'Baffi (IQR, 0: minimo e massimo)', { default: 1.5, min: 0, max: 10 }),
      P('mean', 'checkbox', 'Mark the mean', 'Segna la media', { default: false }),
      P('points', 'checkbox', 'Show every value', 'Mostra ogni valore', { default: false })],
  }, (el, c) => bindNew(c, mountNew(boxWrap(el), c, 'box', { whisker: num(c.props.whisker) >= 0 ? num(c.props.whisker) : 1.5, mean: c.props.mean === true, points: c.props.points === true }, () => PREVIEW.box(c)))),

  def('charts.radar', 'globe', L('Radar', 'Radar'), {
    inputs: [{ name: 'data', type: 'any', label: L('data (name → value)', 'dati (nome → valore)') }], outputs: [{ ...PICKED, label: L('picked axis', 'asse scelto') }],
    props: [titleProp, heightProp(240), legendProp, unitProp, decimalsProp, minProp, maxProp, colorsProp, toolsProp],
  }, (el, c) => {
    const ch = mount(el, c, 'radar', {}, () => PREVIEW.radar(c));
    if (ch && !c.design) c.on('data', v => ch.update(v));
  }),

  def('charts.spark', 'chart', L('Sparkline', 'Mini linea'), {
    inputs: [{ name: 'value', type: 'number', label: L('value', 'valore') }, CLEAR],
    props: [titleProp, unitProp, decimalsProp, minProp, maxProp, colorsProp,
      P('points', 'number', 'Values kept', 'Valori tenuti', { default: 50, min: 2, max: 1000 }),
      P('height', 'number', 'Height (px)', 'Altezza (px)', { default: 28, min: 12, max: 200 })],
  }, (el, c) => {
    el.classList.add('lui-chartc', 'lui-chartc-spark');
    const lab = c.props.label ? c.h('span', { class: 'lui-lab' }, c.t(c.props.label)) : null;
    const val = c.h('b', {}, '—');
    if (lab) el.append(lab);
    const lib = c.host?.charts ?? c.charts;
    if (!lib?.chart) { el.append(c.h('div', { class: 'lui-missing' }, c.icon('warning'), 'charts')); return; }
    const keep = num(c.props.points) >= 2 ? num(c.props.points) : 50;
    const format = v => {
      const d = num(c.props.decimals);
      const text = new Intl.NumberFormat(c.lang, Number.isInteger(d) ? { minimumFractionDigits: d, maximumFractionDigits: d } : { maximumFractionDigits: 2 }).format(v);
      return c.props.unit ? `${text} ${c.props.unit}` : text;
    };
    const opts = optionsOf(c, { kind: 'spark', title: '', legend: false, tools: false, height: num(c.props.height) > 0 ? num(c.props.height) : 28, maxPoints: keep });
    const preview = c.design ? PREVIEW.spark(c) : [];
    const ch = lib.chart(el, { kind: 'spark', series: preview, options: opts });
    el.append(val);
    if (preview.length) val.textContent = format(preview[preview.length - 1]);
    if (c.design) return;
    c.on('value', v => { const n = num(v); if (!Number.isFinite(n)) return; ch.append(0, n); val.textContent = format(n); });
    c.on('clear', () => { ch.clear(); val.textContent = '—'; });
  }),
];
