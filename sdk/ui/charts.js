/**
 * Charts for every app, drawn in SVG (no dependencies).
 *
 *   const ch = chart(el, { kind: 'line', series: [{ name: 'Nord', data: [3, 5, 4] }], options: { title: 'Pioggia', unit: 'mm' } });
 *   ch.append(0, { x: 3, y: 6 });        // or ch.append('Nord', 6): a point at the end (live: now)
 *   ch.update(newSeries); ch.setSeries('Nord', points); ch.clear(); ch.destroy();
 *   const png = await ch.toPNG(); const csv = ch.toCSV();   // Blobs
 *
 * kind: line, area, column, bar, pie, scatter, histogram, live, step, heatmap, radar, spark, cartesian,
 *   bode, nyquist, nichols, pzmap, rlocus, timeresp, spectrogram, stem, errorbar, box,
 *   surface3d, bar3d, line3d, waterfall, contour, colormap, vector, streamlines, polar (CHART_KINDS).
 * The control kinds (charts/control.js) take payloads instead of points: a frequency response
 *   { w | f, db | mag, phase }, roots { poles, zeros, Ts }, a root locus { branches, gains } or a
 *   time response { t, y }; one, a list or an object name → payload.
 * series: see charts/data.js for the shapes accepted (a list of numbers, of {x, y}, of series
 *   { name, data, color }, an object name → values, rows of a table, a JSON text). heatmap takes a
 *   matrix (array of arrays) or { rows, cols, values }.
 * options:
 *   title, lang (default <html lang>), height (px of the drawing; 'auto' = fill el), legend (true),
 *   tools (true: table view, PNG, CSV buttons), unit, decimals, min, max, maxPoints (1000 per series),
 *   colors ('standard' | 'blue' | [css colours]), xLabel, time (x is a time),
 *   area: stacked (false | 'stacked' | 'percent');  column, bar: stacked;  bar: sort ('none'|'asc'|'desc');
 *   pie: donut;  histogram: bins ('auto' | number), binWidth;  live, step: window (seconds), paused;
 *   heatmap: rows, cols (labels);  texts: { key: text } to replace lilOS's texts (lilos:sdk.charts);
 *   cartesian: quadrants, locked, maxX, maxY, square, xLabel, yLabel, xUnit, grid, outMarks, zoom,
 *     styles (a style per series), xScale, yScale, minX, minY — see charts/cartesian.js;
 *   log axes: xScale / yScale 'log' (line, scatter: x and y; area, column, bar, histogram: the
 *     values; cartesian), logLabels ('si': 1k 10k | 'pow': 10³); values ≤ 0 are left out, with a note;
 *   control kinds: see charts/control.js;  spectrogram: see charts/spectrogram.js;
 *   stem, errorbar, box: see charts/stats.js;
 *   surface3d, bar3d, line3d, waterfall: see charts/plot3d.js (grids { x, y, z }, points { x, y, z });
 *     view { az, el, zoom } (the first view), rotate (true), onView(view) after a turn;
 *   contour, colormap, vector, streamlines: see charts/fields.js;  polar: see charts/polar.js;
 *   value axes (line, area not stacked, scatter, live, stem; SDK 0.52.0): axis 1 is yName, unit,
 *     min, max, yScale, decimals; axes [{ name, unit, min, max, scale, decimals }] adds axes 2-4
 *     (2 inside right, 3 outer left, 4 outer right); a series goes on its own { axis: n } or on
 *     seriesAxes { name | index: n }; alignTicks (true: the other axes take axis 1's divisions);
 *     layout ('overlaid' | 'stacked': a panel per axis, line and live) — see charts/axes.js;
 *   zoom (true), link (a name: the charts of the same page part with that name share the x view,
 *     the hover cursor and their margins; time only with time), cursors (click: A, then B; Esc:
 *     none), onViewX({ min, max } | null), onCursor({ cursor, x, values }), onDiff({ a, b, dx, dy });
 *   onPick(point): a click (or Enter) on a point, bar, slice, cell…
 *   auto ('off' | 'once' | 'follow'; SDK 0.56.0, D118): the chart reads its data and chooses min,
 *     max, decimals, the SI prefix, the log scales, the value axes, the time shown, the points kept,
 *     the classes, the colour range (line, area, column, bar, scatter, histogram, live, step,
 *     heatmap, radar, spark, stem, errorbar, box) — see charts/auto.js; its choices go over the
 *     options given (which stay as they are), a zoom stops it until the whole view; pointsLimit
 *     (the most points kept it may choose, 100000); onAuto(info) when its choices change; the
 *     «Auto» button among the tools pauses it; ch.auto is the last info;
 *   prefix (false): a linear value axis in an SI unit (V, A, W, Hz, Ω, Pa, B…) writes its labels and
 *     tooltips with a prefix (0,8 mV, 101,3 kPa); the table and the CSV keep the values as they are;
 * cartesian draws its points on a canvas over the SVG and zooms (wheel, drag, Shift+drag, double
 * click, two fingers, + − 0); ch.resetView() goes back to the whole view. The control kinds and the
 * fields zoom the same way (bode: the frequency only). The 3D kinds turn instead: drag, arrows,
 * wheel and + − for the zoom, double click or 0 for the first view; ch.view3d is { az, el, zoom }.
 * line, area, scatter, live, stem and step zoom too: wheel and drag the x, Shift+drag x and y, the
 * wheel over a value axis that axis only; ch.viewX / ch.setViewX({ min, max } | null) and
 * ch.cursors / ch.setCursors([a, b]) read and set the x view and the cursors. The colours are the CSS variables --lui-chart-1…8 of .lui-chart
 * (sdk/styles/charts.css, light and dark), always in the same order: a series keeps its colour when
 * others are hidden.
 */
import { h } from '../core/dom.js';
import { locale } from '../core/locale.js';
import { icon } from './icons.js';
import { KINDS, slicesOf, s } from './charts/kinds.js';
import { toSeries, toGrid, pointOf, ISO_DATE, finite, toNumber, safeColor } from './charts/data.js';
import { formatNumber, withUnit, siPrefix } from './charts/scale.js';
import { tableOf, cellText, csvOf, pngOf } from './charts/export.js';
import { cartesianStyle } from './charts/cartesian.js';
import { view3dOf } from './charts/view3d.js';
import { axisOfSeries, axisSpec } from './charts/axes.js';
import { autoConfig, AUTO_KINDS } from './charts/auto.js';

export const CHART_KINDS = Object.freeze(Object.keys(KINDS));

// lilOS's text tables: English here, the other languages from the language packs
const { t: chartText } = locale.define('lilos:sdk.charts', {
  en: { strings: {
    table: 'Show as a table', chart: 'Show as a chart', png: 'Save as PNG', csv: 'Save as CSV', empty: 'No data', other: 'Other',
    series: 'Series', value: 'Value', count: 'Count', share: 'Share', name: 'Name', from: 'From', to: 'To', time: 'Time',
    category: 'Category', axis: 'Axis', point: 'Point', total: 'total', on: 'on', off: 'off', more: 'Only the first {n} rows are shown.',
    hidden: 'hidden', summarySeries: '{n} series', summaryPoints: '{n} points', summaryRange: 'values from {a} to {b}',
    keys: 'Arrows: move between the values. Enter: choose.',
    line: 'Line chart', area: 'Area chart', column: 'Column chart', bar: 'Bar chart', pie: 'Pie chart', scatter: 'Scatter chart',
    histogram: 'Histogram', live: 'Real-time chart', step: 'States over time', heatmap: 'Heat map', radar: 'Radar chart', spark: 'Sparkline',
    cartesian: 'Cartesian chart', whole: 'Whole view', zoomed: 'Zoom ×{n}', keysZoom: '+ and −: zoom. 0: whole view.',
    nonPositive: '{n} values ≤ 0 not shown', nonPositiveOne: 'One value ≤ 0 not shown',
    bode: 'Bode diagram', nyquist: 'Nyquist diagram', nichols: 'Nichols chart', pzmap: 'Pole-zero map', rlocus: 'Root locus',
    timeresp: 'Time response', magnitude: 'Magnitude', phase: 'Phase', frequency: 'Frequency', gain: 'Gain', real: 'Real',
    imaginary: 'Imaginary', pole: 'Pole', zero: 'Zero', damping: 'Damping', natFreq: 'Natural frequency',
    closedLoop: 'Closed loop', output: 'Output', rise: 'Rise', peak: 'Peak', settling: 'Settling',
    gainMargin: 'Gain margin', phaseMargin: 'Phase margin',
    spectrogram: 'Spectrogram', amplitude: 'Amplitude',
    stem: 'Stem chart', errorbar: 'Error bars', box: 'Box plot', min: 'Minimum', max: 'Maximum', q1: 'First quartile',
    median: 'Median', q3: 'Third quartile', mean: 'Mean', outliers: 'Outliers',
    surface3d: '3D surface', bar3d: '3D bars', line3d: '3D line', waterfall: 'Waterfall', contour: 'Contour plot',
    colormap: 'Colour map', vector: 'Vector field', streamlines: 'Field lines', polar: 'Polar chart',
    keysRotate: 'Drag or arrows: turn. + and −: zoom. 0: first view.', reduced: 'Many points: some rows and columns are left out',
    level: 'Level', angle: 'Angle', beamwidth: '−3 dB width', sidelobe: 'Highest side lobe',
    difference: 'Difference', keysCursors: 'Click: cursor A, then B. Esc: no cursors.', keysAxis: 'Wheel over an axis: zoom that axis.',
    autoOn: 'Automatic configuration: on (click to pause it)', autoPaused: 'Automatic configuration: paused (click to resume it)',
    autoWindow: 'time shown {s} s', autoPeriod: 'period {s} s',
  } },
});

const TIME_KINDS = new Set(['live', 'step']);
// the kinds whose table has a column per series (the unit of each series's axis in its head)
const AXIS_TABLE_KINDS = new Set(['line', 'area', 'live']);
// linked charts (options.link): within a Logic Studio window (.lui), else the page; name → members
const LINKS = new WeakMap();
const linkScope = el => el.closest('.lui, [data-chart-links]') ?? el.ownerDocument.documentElement;
const CAT_KINDS = new Set(['column', 'bar', 'radar', 'pie']);
const BLUE = 6;
let counter = 0;

export function chart(el, { kind = 'line', series = [], options = {} } = {}) {
  if (!KINDS[kind]) throw new Error(`chart: unknown kind ${kind}`);
  const spark = kind === 'spark';
  // base: the options given; opts: those in use (base, and over it the automatic configuration's)
  const base = {
    title: '', lang: document.documentElement.lang || 'en', height: spark ? 28 : 200, legend: !spark, tools: !spark,
    unit: '', decimals: null, min: null, max: null, maxPoints: 1000, colors: 'standard', window: kind === 'live' ? 60 : 0,
    paused: false, stacked: false, donut: false, sort: 'none', bins: 'auto', texts: {}, onPick: null,
    auto: 'off', prefix: false, pointsLimit: 100000,
    ...options,
  };
  let opts = { ...base };
  const id = `lch${++counter}`;
  const t = (key, vars) => {
    if (!opts.texts?.[key]) return chartText(key, vars);
    let out = opts.texts[key];
    for (const [k, v] of Object.entries(vars ?? {})) out = out.replace(`{${k}}`, v);
    return out;
  };

  // ---------------------------------------------------------------- the elements
  const root = h('div', { class: `lui-chart lui-chart-${kind}`, tabindex: '0', role: 'figure' });
  const title = h('div', { class: 'lui-chart-title' });
  const tools = h('div', { class: 'lui-chart-tools' });
  const head = h('div', { class: 'lui-chart-head' }, title, tools);
  const legend = h('div', { class: 'lui-chart-legend', role: 'group' });
  const plot = h('div', { class: 'lui-chart-plot' });
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'lui-chart-svg');
  svg.setAttribute('aria-hidden', 'true');
  const tip = h('div', { class: 'lui-chart-tip', hidden: true });
  const live = h('div', { class: 'lui-chart-sr', 'aria-live': 'polite' });
  const tableWrap = h('div', { class: 'lui-chart-tablewrap', hidden: true });
  // kinds with many marks draw them on a canvas over the SVG (the SVG keeps axes, labels, events)
  const canvas = KINDS[kind].canvas ? h('canvas', { class: 'lui-chart-canvas', 'aria-hidden': 'true' }) : null;
  const zoomBadge = KINDS[kind].zoom ? h('div', { class: 'lui-chart-zoom', hidden: true }) : null;
  const zoomRect = KINDS[kind].zoom ? h('div', { class: 'lui-chart-zrect', hidden: true }) : null;
  // the fixed cursors A and B (options.cursors): the difference between them
  const diffBox = KINDS[kind].zoom ? h('div', { class: 'lui-chart-diff', hidden: true }) : null;
  plot.append(...[svg, canvas, zoomRect, zoomBadge, diffBox, tip].filter(Boolean));
  root.append(head, legend, plot, tableWrap, live);
  el.append(root);

  const tableBtn = toolButton('grid', () => setTableView(!tableOn));
  const pngBtn = toolButton('image', async () => save(await handle.toPNG(), 'png'));
  const csvBtn = toolButton('download', () => save(handle.toCSV(), 'csv'));
  // «Auto» (options.auto): pauses and resumes the automatic configuration
  const autoBtn = h('button', { type: 'button', class: 'lui-chart-tool lui-chart-autobtn', hidden: true }, 'Auto');
  autoBtn.addEventListener('click', e => { e.stopPropagation(); autoPaused = !autoPaused; autoAt = 0; request(); });
  tools.append(autoBtn, tableBtn, pngBtn, csvBtn);

  function toolButton(name, fn) {
    const b = h('button', { type: 'button', class: 'lui-chart-tool' }, icon(name));
    b.addEventListener('click', e => { e.stopPropagation(); fn(); });
    return b;
  }

  function save(blob, ext) {
    const a = h('a', { href: URL.createObjectURL(blob), download: `${(opts.title || t(kind)).replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'chart'}.${ext}` });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  // ---------------------------------------------------------------- the data
  const model = { series: [], xType: 'num', categories: [], catIndex: new Map(), grid: null };
  // kinds that take payloads (control kinds): they parse their data and make their table
  const payload = typeof KINDS[kind].parse === 'function';
  const tableNow = () => (KINDS[kind].table ? KINDS[kind].table(model, opts, t) : tableOf(kind, model, opts, t));
  const hidden = new Set();
  let tableOn = false, layout = null, frame = 0, destroyed = false, focus = -1, pointer = null, wasConnected = false;
  let view = null;   // the zoomed part (cartesian): { x0, x1, y0, y1 } in data units, null = the whole view
  // the 3D kinds: the view that turns { az, el, zoom }, and whether it is turning now
  const rotates = !!KINDS[kind].rotate;
  let rot = rotates ? view3dOf(opts.view) : null, turning = false;

  const colorOf = i => {
    const c = opts.colors;
    if (Array.isArray(c) && c.length) return safeColor(c[i % c.length]) ?? `var(--lui-chart-${(i % 8) + 1})`;
    if (c === 'blue') return `var(--lui-chart-b${(i % BLUE) + 1})`;
    return `var(--lui-chart-${(i % 8) + 1})`;
  };

  function xTypeOf(list) {
    if (kind === 'cartesian') return 'num';
    if (TIME_KINDS.has(kind) || opts.time) return 'time';
    if (CAT_KINDS.has(kind)) return 'cat';
    if (kind === 'histogram') return 'num';
    let text = false, date = false;
    for (const se of list) for (const p of se.points) {
      if (p.x instanceof Date) date = true;
      else if (typeof p.x === 'string') { if (ISO_DATE.test(p.x.trim())) date = true; else if (!Number.isFinite(Number(p.x))) text = true; }
    }
    return text ? 'cat' : date ? 'time' : 'num';
  }

  function fixX(p, se) {
    if (model.xType === 'time') {
      p.x = p.x instanceof Date ? p.x.getTime() : typeof p.x === 'string' ? (ISO_DATE.test(p.x.trim()) ? Date.parse(p.x) : Number(p.x)) : Number(p.x);
    } else if (model.xType === 'cat') {
      p.x = p.x instanceof Date ? p.x.toISOString() : String(p.x);
      if (!model.catIndex.has(p.x)) { model.catIndex.set(p.x, model.categories.length); model.categories.push(p.x); }
    } else p.x = kind === 'cartesian' ? toNumber(p.x) : Number(p.x);
    if (kind !== 'step' && typeof p.y !== 'number' && p.y !== null) { const n = toNumber(p.y); p.y = Number.isFinite(n) ? n : null; }
    return p;
  }

  const decimals = () => { const d = opts.decimals === null || opts.decimals === '' || opts.decimals === undefined ? NaN : toNumber(opts.decimals); return Number.isInteger(d) && d >= 0 ? Math.min(10, d) : null; };
  const sorted = () => model.xType !== 'cat' && kind !== 'scatter' && kind !== 'histogram' && kind !== 'cartesian';
  /** The style of a series (cartesian): options.styles by index or by name. */
  const styleOf = se => (Array.isArray(opts.styles) ? opts.styles[se.index] : opts.styles && typeof opts.styles === 'object' ? opts.styles[se.name] : null) ?? {};
  const maxPoints = () => Math.max(1, Math.round(toNumber(opts.maxPoints)) || 1000);

  function makeSeries(name, i, color = null) {
    return { index: i, key: `${i}:${name}`, name: name || (kind === 'pie' ? '' : `${t('series')} ${i + 1}`), color, points: [] };
  }

  /** Series of a kind that takes payloads (control kinds): { …, data: payload, points: [] }. */
  function payloadSeries(input) {
    // [{ name, data: null }, …]: series waiting for their payload (in this order, with their colours)
    if (Array.isArray(input) && input.length && input.every(x => x && typeof x === 'object' && 'name' in x && (x.data === null || x.data === undefined) && Object.keys(x).every(k => ['name', 'data', 'color'].includes(k)))) {
      return input.map((r, i) => ({ ...makeSeries(String(r.name ?? ''), i, safeColor(r.color)), data: null }));
    }
    const list = KINDS[kind].parse(input);
    return list.map((r, i) => ({ ...makeSeries(r.name, i, r.color), name: r.name || (list.length > 1 ? `${t('series')} ${i + 1}` : ''), data: r.data, ...(r.axis && { axis: r.axis }) }));
  }

  function build(input) {
    model.categories = []; model.catIndex = new Map(); model.grid = null;
    if (payload) { model.series = payloadSeries(input); model.xType = 'num'; return; }
    if (kind === 'heatmap') { model.grid = toGrid(input, listOf(opts.rows), listOf(opts.cols)); model.series = []; return; }
    const raw = toSeries(input);
    const now = Date.now();
    model.series = raw.map((r, i) => {
      const se = makeSeries(r.name, i, r.color);
      if (r.axis) se.axis = r.axis;
      if (raw.length === 1 && !r.name) se.name = '';
      se.points = r.data.map(pointOf);
      return se;
    });
    model.xType = xTypeOf(model.series);
    for (const se of model.series) {
      // numbers without times in a time chart: one a second, up to now
      if (model.xType === 'time') se.points.forEach((p, i) => { if (p.auto) p.x = now - (se.points.length - 1 - i) * 1000; });
      se.points.forEach(p => fixX(p, se));
      if (sorted()) se.points.sort((a, b) => a.x - b.x);
      if (se.points.length > maxPoints()) se.points.splice(0, se.points.length - maxPoints());
    }
  }

  const listOf = v => (Array.isArray(v) ? v : typeof v === 'string' && v.trim() ? v.split(',').map(x => x.trim()) : null);

  function seriesFor(key) {
    if (typeof key === 'string' && !/^\d+$/.test(key)) {
      let se = model.series.find(x => x.name === key);
      if (!se) { se = makeSeries(key, model.series.length); model.series.push(se); }
      return se;
    }
    const i = Math.max(0, Number(key) || 0);
    while (model.series.length <= i) model.series.push(makeSeries('', model.series.length));
    return model.series[i];
  }

  // ---------------------------------------------------------------- the automatic configuration (options.auto, D118)
  const auto = AUTO_KINDS.has(kind) ? autoConfig(kind) : null;
  let overlay = {}, autoInfo = null, autoAt = 0, autoPaused = false, autoTimer = 0, autoSig = '';
  const autoOn = () => !!auto && (base.auto === 'once' || base.auto === 'follow');
  /** opts again from base and the automatic choices; the timer when the time shown changed. */
  function applyOptions() {
    const win = opts.window;
    opts = autoOn() ? { ...base, ...overlay } : { ...base };
    if (opts.window !== win) startTimer();
  }
  /** The automatic choices for the data now (at most every 250 ms, never during a zoom). */
  function refreshAuto() {
    if (!autoOn() || autoPaused || view) return;
    const now = Date.now();
    if (now - autoAt < 250) { clearTimeout(autoTimer); autoTimer = setTimeout(request, 250 - (now - autoAt)); return; }
    autoAt = now;
    const r = auto.compute({ model, base, now, height: plotHeight(), limit: Math.max(10, Math.round(toNumber(base.pointsLimit)) || 100000) });
    if (!r) return;
    clearTimeout(autoTimer);
    // a range waiting to shrink: a drawing then, even with no new data
    if (r.wake > 0) autoTimer = setTimeout(request, r.wake + 20);
    if (JSON.stringify(r.overlay) !== JSON.stringify(overlay)) {
      if (view?.axes && JSON.stringify(r.overlay.axes ?? null) !== JSON.stringify(overlay.axes ?? null)) view = null;
      overlay = r.overlay;
      applyOptions();
    }
    const sig = JSON.stringify(r.info);
    if (sig !== autoSig) {
      autoSig = sig;
      autoInfo = { ...r.info, paused: false };
      if (typeof base.onAuto === 'function') { try { base.onAuto(autoInfo); } catch (err) { console.error('chart onAuto', err); } }
    }
  }
  /** The tooltip of «Auto»: on or paused, and what it chose. */
  function autoTitle() {
    if (autoPaused) return t('autoPaused');
    const v = autoInfo?.values ?? {};
    const parts = [];
    if (finite(v.min) && finite(v.max)) {
      const pre = v.prefix ? siPrefix(opts.unit, v.min, v.max) : null, k = pre?.k ?? 1;
      parts.push(`${formatNumber(v.min / k, opts.lang)} – ${withUnit(formatNumber(v.max / k, opts.lang), pre?.unit ?? opts.unit)}`);
    }
    if (finite(v.window)) parts.push(t('autoWindow', { s: formatNumber(v.window, opts.lang) }));
    if (finite(autoInfo?.period)) parts.push(t('autoPeriod', { s: formatNumber(autoInfo.period, opts.lang) }));
    return [t('autoOn'), ...parts].join(' · ');
  }

  // ---------------------------------------------------------------- drawing
  const request = () => { if (!frame && !destroyed) frame = requestAnimationFrame(draw); };

  function plotHeight() {
    const hh = toNumber(opts.height);
    if (hh > 0) return hh;
    return Math.max(60, plot.clientHeight);
  }

  function visibleSeries() {
    return model.series.filter(se => !hidden.has(se.key)).map(se => ({ ...se, color: se.color || colorOf(se.index), dash: opts.colors === 'standard' && se.index >= 8 }));
  }

  function draw() {
    frame = 0;
    if (destroyed) return;
    refreshAuto();
    autoBtn.hidden = !autoOn();
    if (!autoBtn.hidden) {
      autoBtn.title = autoTitle();
      autoBtn.setAttribute('aria-label', autoBtn.title);
      autoBtn.setAttribute('aria-pressed', String(!autoPaused));
    }
    title.textContent = opts.title || '';
    head.hidden = !opts.title && !opts.tools;
    tools.hidden = !opts.tools;
    tableBtn.title = t(tableOn ? 'chart' : 'table');
    tableBtn.setAttribute('aria-label', tableBtn.title);
    tableBtn.replaceChildren(icon(tableOn ? 'chart' : 'grid'));
    tableBtn.setAttribute('aria-pressed', String(tableOn));
    pngBtn.title = t('png');
    pngBtn.setAttribute('aria-label', pngBtn.title);
    csvBtn.title = t('csv');
    csvBtn.setAttribute('aria-label', csvBtn.title);
    drawLegend();
    root.setAttribute('aria-label', summary());
    root.setAttribute('aria-description', turnable() ? t('keysRotate') : zoomable() ? [t('keys'), t('keysZoom'), layout?.axisAt ? t('keysAxis') : '', opts.cursors ? t('keysCursors') : ''].filter(Boolean).join(' ') : t('keys'));
    if (tableOn) drawTable();
    const height = plotHeight();
    if (toNumber(opts.height) > 0) plot.style.height = `${height}px`;
    root.classList.toggle('lui-chart-fill', !(toNumber(opts.height) > 0));
    const w = Math.floor(plot.clientWidth);
    if (w < 10 || tableOn) return;
    svg.setAttribute('width', w);
    svg.setAttribute('height', height);
    svg.setAttribute('viewBox', `0 0 ${w} ${height}`);
    svg.replaceChildren();
    // the wheel and one-finger drags belong to the chart only when it zooms
    svg.style.touchAction = zoomable() || turnable() ? 'none' : '';
    svg.classList.toggle('lui-chart-zoomable', zoomable());
    svg.classList.toggle('lui-chart-turnable', turnable());
    const g = s('g', {}, svg);
    const cs = getComputedStyle(root);
    const colors = new Map();
    const ctx = {
      g, w, h: height, kind, opts, lang: opts.lang, t, model, series: visibleSeries(), hidden, clipId: id, colorOf,
      font: `${cs.getPropertyValue('--lui-chart-font-size').trim() || '10.5px'} ${cs.fontFamily}`,
      // valueScale: the SI prefix the value axis chose (options.prefix), set by the kind as it draws
      valueScale: null,
      fmt: v => (ctx.valueScale && typeof v === 'number' ? withUnit(formatNumber(v / ctx.valueScale.k, opts.lang, decimals()), ctx.valueScale.unit) : withUnit(formatNumber(v, opts.lang, decimals()), opts.unit)),
      decimals: decimals(), svg: s, styleOf, view: zoomable() ? view : null, align: linkedMargins(),
      rot: rot ? { ...rot, moving: turning } : null,
      /** A CSS colour as the browser computes it (for the canvas), cached for this drawing. */
      resolve: c => (colors.has(c) ? colors.get(c) : colors.set(c, resolveColor(c)).get(c)),
      /** The canvas over the drawing, as big as it, cleared: its 2D context. */
      layer() {
        const dpr = window.devicePixelRatio || 1;
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(height * dpr);
        canvas.style.width = `${w}px`;
        canvas.style.height = `${height}px`;
        const c2 = canvas.getContext('2d');
        c2.setTransform(dpr, 0, 0, dpr, 0, 0);
        c2.clearRect(0, 0, w, height);
        return c2;
      },
    };
    try { layout = KINDS[kind](ctx) ?? { size: 0 }; } catch (err) { layout = { size: 0 }; console.error('chart', err); }
    drawZoomBadge();
    drawCursors();
    joinLink();
    // a box that needs other margins makes its linked charts draw again, lined up
    const nat = layout.natural ?? null;
    if (JSON.stringify(nat) !== JSON.stringify(member.natural)) { member.natural = nat; tellLinked(m => m.redraw()); }
    s('g', { class: 'overlay' }, svg);
    if (pointer) showAt(hitAt(pointer.x, pointer.y));
    else if (focus >= 0 && focus < layout.size) showAt(layout.at(focus));
    else hideTip();
  }

  function legendItems() {
    if (!opts.legend || kind === 'heatmap' || kind === 'spark') return [];
    if (kind === 'pie') return slicesOf(model, t).map(sl => ({ key: sl.key, name: sl.name, color: sl.other ? 'var(--lui-chart-other)' : colorOf(sl.index) }));
    if (kind === 'cartesian') {
      // a series with a gradient shows it as a bar; its colour (PNG) is the gradient's end
      return model.series.map(se => {
        const st = cartesianStyle(styleOf(se));
        const color = st.color ?? se.color ?? colorOf(se.index);
        return st.paint === 'uniform' ? { key: se.key, name: se.name, color } : { key: se.key, name: se.name, color: st.to, swatch: `linear-gradient(90deg, ${st.from}, ${st.to})` };
      });
    }
    return model.series.map(se => ({ key: se.key, name: se.name, color: se.color || colorOf(se.index) }));
  }

  function drawLegend() {
    const items = legendItems();
    legend.hidden = items.length < 2;
    legend.setAttribute('aria-label', t('series'));
    legend.replaceChildren(...(items.length < 2 ? [] : items.map(it => {
      const off = hidden.has(it.key);
      const b = h('button', { type: 'button', class: `lui-chart-key${off ? ' off' : ''}`, 'aria-pressed': String(!off) }, h('i', { class: it.swatch ? 'grad' : null, style: `background:${it.swatch ?? it.color}` }), it.name || '—');
      b.addEventListener('click', e => {
        e.stopPropagation();
        if (hidden.has(it.key)) hidden.delete(it.key); else hidden.add(it.key);
        focus = -1;
        request();
      });
      return b;
    })));
  }

  function summary() {
    const parts = [opts.title, t(kind)].filter(Boolean);
    if (kind === 'heatmap') {
      const g = model.grid;
      if (g) parts.push(`${g.rows.length} × ${g.cols.length}`);
    } else if (payload) {
      const n = model.series.length;
      if (n > 1) parts.push(`${t('summarySeries', { n })} (${model.series.map(se => se.name).join(', ')})`);
      else if (!n) parts.push(t('empty'));
    } else {
      const n = model.series.length;
      if (n > 1) parts.push(`${t('summarySeries', { n })} (${model.series.map(se => se.name).join(', ')})`);
      const ys = model.series.flatMap(se => se.points.map(p => p.y)).filter(finite);
      parts.push(t('summaryPoints', { n: model.series.reduce((a, se) => a + se.points.length, 0) }));
      if (ys.length) parts.push(t('summaryRange', { a: withUnit(formatNumber(Math.min(...ys), opts.lang), opts.unit), b: withUnit(formatNumber(Math.max(...ys), opts.lang), opts.unit) }));
    }
    return parts.join(', ');
  }

  function drawTable() {
    const tb = tableNow();
    const LIMIT = 500;
    const unitOfColumn = i => (AXIS_TABLE_KINDS.has(kind) && model.series[i - 1] && tb.head.length === model.series.length + 1 ? axisSpec(opts, axisOfSeries(model.series[i - 1], opts)).unit : opts.unit);
    const unitHead = (hd, i) => (i > 0 && unitOfColumn(i) && tb.types[i] === 'num' && kind !== 'histogram' && !payload ? `${hd} (${unitOfColumn(i)})` : hd);
    const table = h('table', { class: 'lui-chart-table' },
      opts.title ? h('caption', {}, opts.title) : null,
      h('thead', {}, h('tr', {}, ...tb.head.map((hd, i) => h('th', { scope: 'col', class: i > 0 && (tb.types[i] === 'num' || tb.types[i] === 'pct') ? 'n' : null }, unitHead(hd, i))))),
      h('tbody', {}, ...tb.rows.slice(0, LIMIT).map(r => h('tr', {}, ...r.map((v, i) => h(i === 0 ? 'th' : 'td', i === 0 ? { scope: 'row' } : { class: tb.types[i] === 'num' || tb.types[i] === 'pct' ? 'n' : '' }, cellText(v, tb.types[i], opts.lang, opts, t)))))));
    tableWrap.replaceChildren(...[table, tb.rows.length > LIMIT ? h('p', { class: 'lui-chart-more' }, t('more', { n: LIMIT })) : null].filter(Boolean));
    if (!toNumber(opts.height)) return;
    tableWrap.style.maxHeight = `${Math.max(120, plotHeight())}px`;
  }

  function setTableView(on) {
    tableOn = !!on;
    plot.hidden = tableOn;
    tableWrap.hidden = !tableOn;
    hideTip();
    if (!tableOn) tableWrap.replaceChildren();
    draw();
  }

  // ---------------------------------------------------------------- tooltip, pick, keyboard
  function hitAt(mx, my) {
    if (!layout?.size && !layout?.hit) return null;
    const r = layout.hit?.(mx, my);
    if (r === undefined || r === null || r === -1) return null;
    return typeof r === 'number' ? (r >= 0 && r < layout.size ? layout.at(r) : null) : r;
  }

  function hideTip() {
    tip.hidden = true;
    svg.querySelector('.overlay')?.replaceChildren();
    svg.querySelectorAll('.lui-chart-hl').forEach(e => e.classList.remove('lui-chart-hl'));
  }

  function showAt(target) {
    hideTip();
    if (!target) return;
    const ov = svg.querySelector('.overlay');
    if (ov) {
      const gd = target.guide;
      if (gd && gd.x !== undefined) s('line', { class: 'guide', x1: Math.round(gd.x) + 0.5, x2: Math.round(gd.x) + 0.5, y1: gd.y0, y2: gd.y1 }, ov);
      else if (gd) s('line', { class: 'guide', x1: gd.x1, y1: gd.y1, x2: gd.x2, y2: gd.y2 }, ov);
      if (target.band) s('rect', { class: target.band.outline ? 'cellmark' : 'band', x: target.band.x, y: target.band.y, width: target.band.w, height: target.band.h, rx: target.band.outline ? 3 : 0 }, ov);
      for (const d of target.dots ?? []) s('circle', { class: 'hdot', cx: d.x, cy: d.y, r: d.r ?? 4, style: `fill:${d.color}` }, ov);
    }
    target.mark?.classList.add('lui-chart-hl');
    tip.replaceChildren(...[
      target.title ? h('b', {}, target.title) : null,
      ...(target.rows ?? []).map(r => h('div', { class: 'r' }, r.color ? h('i', { style: `background:${r.color}` }) : h('span', { class: 'sp' }), h('span', { class: 'n' }, r.name ?? ''), h('span', { class: 'v' }, r.value ?? ''))),
    ].filter(Boolean));
    tip.hidden = false;
    const pw = plot.clientWidth, ph = plot.clientHeight, tw = tip.offsetWidth, th = tip.offsetHeight;
    let left = target.x + 14;
    if (left + tw > pw - 4) left = target.x - tw - 14;
    if (left < 4) left = Math.max(4, Math.min(pw - tw - 4, target.x - tw / 2));
    const top = Math.max(4, Math.min(ph - th - 4, target.y - th / 2));
    tip.style.left = `${left}px`;
    tip.style.top = `${top}px`;
  }

  function announce(target) {
    if (!target) return;
    live.textContent = [target.title, ...(target.rows ?? []).map(r => `${r.name ?? ''} ${r.value ?? ''}`.trim())].filter(Boolean).join(', ');
  }

  function pick(target, markEl) {
    if (!target || typeof opts.onPick !== 'function') return;
    const p = { ...target.pick };
    if (markEl?.dataset?.series !== undefined && kind !== 'pie') {
      p.series = markEl.dataset.series;
      const v = Number(markEl.dataset.value);
      if (Number.isFinite(v)) p.y = v;
    } else if (target.dots?.length > 1 && pointer && !p.series) {
      const d = target.dots.reduce((a, b) => (Math.abs(b.y - pointer.y) < Math.abs(a.y - pointer.y) ? b : a));
      p.series = d.name; p.y = d.v;
    }
    try { opts.onPick(p); } catch (err) { console.error('chart onPick', err); }
  }

  const local = e => { const r = svg.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  svg.addEventListener('pointermove', e => {
    pointer = local(e);
    if (drag || spin) return;
    showAt(hitAt(pointer.x, pointer.y));
    remote = false;
    tellLinked(m => m.cursor(xAtPx(pointer.x)));
  });
  svg.addEventListener('pointerleave', () => { pointer = null; if (focus < 0) hideTip(); tellLinked(m => m.cursor(null)); });
  svg.addEventListener('click', e => {
    if (dragged) { dragged = false; return; }   // the end of a drag, not a click
    const p = local(e);
    if (opts.cursors && inPlot(p.x, p.y)) placeCursor(xAtPx(p.x));
    pick(hitAt(p.x, p.y), e.target.closest?.('[data-series]'));
  });

  // ---------------------------------------------------------------- zoom (cartesian)
  // wheel: around the pointer; drag: moves; Shift+drag: a rectangle; double click: whole view;
  // two fingers: pinch; keys + − 0. The view is in data units: new points do not move it.
  function zoomable() { return !!KINDS[kind].zoom && opts.zoom !== false && !layout?.noZoom; }
  // zoom 'x' (bode, step, stacked panels): only the x axis zooms and moves, y stays whole;
  // 'xr' (line, area, live, scatter): the wheel and a drag move x only, a rectangle both
  const zoomMode = () => layout?.zoomMode ?? KINDS[kind].zoom;
  const xOnly = () => zoomMode() === 'x';
  const keepY = () => zoomMode() === 'xr';
  // the axes zoomed apart (the wheel over one of them) stay when x moves
  const withAxes = v => (v && view?.axes ? { ...v, axes: view.axes } : v);
  const span = r => ({ x: r.x1 - r.x0, y: r.y1 - r.y0 });
  const dataAt = (px, py) => {
    const { range: r, plot: pl } = layout;
    return { x: r.x0 + (px - pl.l) / ((pl.r - pl.l) || 1) * (r.x1 - r.x0), y: r.y1 - (py - pl.t) / ((pl.b - pl.t) || 1) * (r.y1 - r.y0) };
  };
  /** origin: 'user' (tells onViewX and the linked charts), 'input' (only the linked), 'link' (nobody). */
  function setView(v, origin = 'user') {
    if (v && xOnly() && layout?.full) v = { ...v, y0: layout.full.y0, y1: layout.full.y1 };
    if (v && layout?.full) {
      const fr = layout.full, f = span(fr), s2 = span(v), e = 1e-9 * (f.x + f.y);
      const apart = v.axes && Object.keys(v.axes).length;
      // a view holding all of the whole one is the whole view; not closer than a millionth of it,
      // not further than a thousand times
      if (!apart && v.x0 <= fr.x0 + e && v.x1 >= fr.x1 - e && v.y0 <= fr.y0 + e && v.y1 >= fr.y1 - e) v = null;
      else if (!(s2.x > f.x * 1e-6 && s2.y > f.y * 1e-6 && s2.x < f.x * 1e3 && s2.y < f.y * 1e3) || ![v.x0, v.x1, v.y0, v.y1].every(Number.isFinite)) return;
    }
    const before = viewX();
    view = v;
    focus = -1;
    request();
    const after = viewX();
    if (origin === 'link' || sameX(before, after)) return;
    if (origin === 'user' && typeof opts.onViewX === 'function') { try { opts.onViewX(after); } catch (err) { console.error('chart onViewX', err); } }
    tellLinked(m => m.viewX(after));
  }
  function zoomAt(px, py, factor) {
    if (!layout?.range) return;
    const d = dataAt(px, py), r = layout.range;
    const y = keepY() ? { y0: r.y0, y1: r.y1 } : { y0: d.y - (d.y - r.y0) * factor, y1: d.y + (r.y1 - d.y) * factor };
    setView(withAxes({ x0: d.x - (d.x - r.x0) * factor, x1: d.x + (r.x1 - d.x) * factor, ...y }));
  }
  function panBy(dx, dy) {
    if (!layout?.range) return;
    const r = layout.range, pl = layout.plot;
    const ux = (r.x1 - r.x0) / ((pl.r - pl.l) || 1), uy = keepY() ? 0 : (r.y1 - r.y0) / ((pl.b - pl.t) || 1);
    setView(withAxes({ x0: r.x0 - dx * ux, x1: r.x1 - dx * ux, y0: r.y0 + dy * uy, y1: r.y1 + dy * uy }));
  }
  /** The wheel over a value axis: that axis alone zooms around the pointer (axes.js). */
  function zoomAxis(n, py, factor) {
    const part = layout?.axisPart?.(n, py);
    if (!part || !layout.full) return;
    let y0 = part.at - (part.at - part.y0) * factor, y1 = part.at + (part.y1 - part.at) * factor;
    const axes = { ...(view?.axes ?? {}) };
    if (y1 - y0 >= 1 - 1e-9) { y0 = 0; y1 = 1; }
    if (y0 === 0 && y1 === 1) delete axes[n];
    else if (y1 - y0 < 1e-6) return;
    else axes[n] = { y0, y1 };
    const base = view ?? { ...layout.full };
    setView({ x0: base.x0, x1: base.x1, y0: base.y0, y1: base.y1, ...(Object.keys(axes).length && { axes }) });
  }

  // ---------------------------------------------------------------- x in values (links, inputs, cursors)
  // layout.range and plot are in axis units (log10 on a log x); these give values and px
  const xLog = () => !!layout?.logX;
  function xAtPx(px) {
    if (layout?.xOf) return layout.xOf(px);
    const r = layout?.range, pl = layout?.plot;
    if (!r || !pl) return null;
    const u = r.x0 + (px - pl.l) / ((pl.r - pl.l) || 1) * (r.x1 - r.x0);
    return xLog() ? 10 ** u : u;
  }
  function pxAtX(x) {
    if (layout?.pxOf) return layout.pxOf(x);
    const r = layout?.range, pl = layout?.plot;
    if (!r || !pl || !finite(x) || (xLog() && !(x > 0))) return NaN;
    const u = xLog() ? Math.log10(x) : x;
    return pl.l + (u - r.x0) / ((r.x1 - r.x0) || 1) * (pl.r - pl.l);
  }
  const inPlot = (px, py) => !!layout?.plot && px >= layout.plot.l && px <= layout.plot.r && py >= layout.plot.t && py <= layout.plot.b;
  const isTime = () => model.xType === 'time';
  /** The x in view in values { min, max } (times as ISO texts), or null for the whole view. */
  function viewX() {
    if (!view || !layout?.range) return null;
    const a = xLog() ? 10 ** view.x0 : view.x0, b = xLog() ? 10 ** view.x1 : view.x1;
    return isTime() ? { min: new Date(a).toISOString(), max: new Date(b).toISOString() } : { min: a, max: b };
  }
  const sameX = (a, b) => (a === null || b === null ? a === b : a.min === b.min && a.max === b.max);
  const valueOfX = v => (typeof v === 'string' && !Number.isFinite(Number(v)) ? Date.parse(v) : v instanceof Date ? v.getTime() : toNumber(v));
  /** Shows an x range { min, max } of values (null: the whole view); y stays as it is. */
  function showX(r, origin) {
    if (!zoomable() || !layout?.full) return;
    if (!r) { if (view) setView(view.axes ? { ...layout.full, axes: view.axes } : null, origin); return; }
    let a = valueOfX(r.min), b = valueOfX(r.max);
    if (!finite(a) || !finite(b) || a === b) return;
    if (a > b) [a, b] = [b, a];
    if (xLog()) { if (!(a > 0 && b > 0)) return; a = Math.log10(a); b = Math.log10(b); }
    const base = view ?? layout.full;
    setView({ x0: a, x1: b, y0: base.y0, y1: base.y1, ...(view?.axes && { axes: view.axes }) }, origin);
  }

  // ---------------------------------------------------------------- linked charts (options.link)
  // charts with the same name in the same window (or page) and the same kind of x (numbers or
  // times) share the view of x, the cursor and the fixed cursors A and B
  let linked = null, remote = false;
  const member = {
    get xType() { return model.xType === 'time' ? 'time' : 'num'; },
    viewX: r => showX(r, 'link'),
    cursor(x) {
      if (pointer) return;
      if (x === null || !finite(x)) { if (remote) { remote = false; if (focus < 0) hideTip(); } return; }
      const px = pxAtX(x), pl = layout?.plot;
      if (!Number.isFinite(px) || !pl || px < pl.l - 1 || px > pl.r + 1) { if (remote) hideTip(); return; }
      remote = true;
      showAt(hitAt(px, (pl.t + pl.b) / 2) ?? nearestByX(px));
    },
    marks(list) { marks = [...list]; request(); },
    alive: () => root.isConnected && !destroyed,
    redraw: () => request(),
    natural: null,
  };
  /** The widest margins { l, r } of the linked charts (this one too), or null when not linked. */
  function linkedMargins() {
    if (!linked) return null;
    let l = 0, r = 0, any = false;
    for (const m of LINKS.get(linked.scope)?.get(linked.name) ?? []) {
      if (!m.natural || m.xType !== member.xType || !m.alive()) continue;
      l = Math.max(l, m.natural.l); r = Math.max(r, m.natural.r); any = true;
    }
    return any ? { l, r } : null;
  }
  /** The target whose x is nearest to px (kinds whose hit looks for the nearest point in 2D). */
  function nearestByX(px) {
    let best = null, bd = 12;
    for (let i = 0; i < (layout?.size ?? 0) && i < 20000; i++) { const tg = layout.at(i), d = Math.abs(tg.x - px); if (d < bd) { bd = d; best = tg; } }
    return best;
  }
  function joinLink() {
    const name = typeof opts.link === 'string' ? opts.link.trim() : '';
    const want = name && root.isConnected && zoomable() ? { scope: linkScope(root), name } : null;
    if (linked && (!want || linked.scope !== want.scope || linked.name !== want.name)) { LINKS.get(linked.scope)?.get(linked.name)?.delete(member); linked = null; }
    if (!want || linked) return;
    let names = LINKS.get(want.scope);
    if (!names) LINKS.set(want.scope, names = new Map());
    if (!names.has(name)) names.set(name, new Set());
    names.get(name).add(member);
    linked = want;
  }
  function tellLinked(fn) {
    if (!linked) return;
    const set = LINKS.get(linked.scope)?.get(linked.name);
    for (const m of [...(set ?? [])]) {
      if (m === member) continue;
      if (!m.alive()) { set.delete(m); continue; }
      if (m.xType === member.xType) { try { fn(m); } catch (err) { console.error('chart link', err); } }
    }
  }

  // ---------------------------------------------------------------- fixed cursors A and B (options.cursors)
  let marks = [];
  const valuesAt = x => {
    if (layout?.valuesAt) return layout.valuesAt(x);
    const px = pxAtX(x), pl = layout?.plot, tg = Number.isFinite(px) && pl ? (hitAt(px, (pl.t + pl.b) / 2) ?? nearestByX(px)) : null;
    return tg?.pick?.values ?? (tg?.pick && 'y' in tg.pick ? { [tg.pick.series || t('value')]: tg.pick.y } : {});
  };
  const xOut = x => (isTime() ? new Date(x).toISOString() : x);
  function placeCursor(x) {
    if (!finite(x)) return;
    marks = marks.length >= 2 ? [x] : [...marks, x];
    const name = marks.length === 1 ? 'A' : 'B';
    if (typeof opts.onCursor === 'function') { try { opts.onCursor({ cursor: name, x: xOut(x), values: valuesAt(x) }); } catch (err) { console.error('chart onCursor', err); } }
    if (marks.length === 2 && typeof opts.onDiff === 'function') { try { opts.onDiff(difference()); } catch (err) { console.error('chart onDiff', err); } }
    tellLinked(m => m.marks(marks));
    request();
  }
  function clearCursors() { if (!marks.length) return; marks = []; tellLinked(m => m.marks(marks)); request(); }
  /** { a, b, dx, dy: { series: Δy } } between A and B (dx in seconds on a time axis). */
  function difference() {
    const [a, b] = marks, va = valuesAt(a), vb = valuesAt(b), dy = {};
    for (const k of Object.keys(vb)) if (finite(va[k]) && finite(vb[k])) dy[k] = vb[k] - va[k];
    return { a: xOut(a), b: xOut(b), dx: isTime() ? (b - a) / 1000 : b - a, dy };
  }
  function drawCursors() {
    if (!diffBox) return;
    const pl = layout?.plot;
    const shown = marks.map((x, k) => ({ name: k ? 'B' : 'A', px: pxAtX(x) })).filter(m => pl && Number.isFinite(m.px) && m.px >= pl.l - 1 && m.px <= pl.r + 1);
    if (shown.length) {
      const gc = s('g', { class: 'cursors' }, svg);
      for (const m of shown) {
        s('line', { class: 'fixed', x1: Math.round(m.px) + 0.5, x2: Math.round(m.px) + 0.5, y1: pl.t, y2: pl.b }, gc);
        s('text', { class: 'fixedname', x: m.px + 4, y: pl.t + 10, text: m.name }, gc);
      }
    }
    diffBox.hidden = marks.length !== 2 || !opts.cursors;
    if (diffBox.hidden) return;
    // inside the plot box, never over the labels of the value axes
    if (pl) { diffBox.style.left = `${Math.round(pl.l) + 6}px`; diffBox.style.top = `${Math.round(pl.t) + 4}px`; }
    const d = difference(), num = v => formatNumber(v, opts.lang, Math.abs(v) < 1 ? 4 : 3);
    const rows = [h('b', {}, t('difference'))];
    rows.push(h('div', {}, `Δx ${num(d.dx)}${isTime() ? ' s' : ''}${d.dx ? ` · 1/Δx ${num(1 / d.dx)}${isTime() ? ' Hz' : ''}` : ''}`));
    for (const [k, v] of Object.entries(d.dy)) rows.push(h('div', {}, `Δ ${k} ${v >= 0 ? '+' : ''}${num(v)}`));
    diffBox.replaceChildren(...rows);
  }
  function drawZoomBadge() {
    if (!zoomBadge) return;
    zoomBadge.hidden = !(zoomable() && view && layout?.full);
    if (zoomBadge.hidden) return;
    const n = span(layout.full).x / (span(layout.range).x || 1);
    const back = h('button', { type: 'button', class: 'lui-chart-zoomback' }, icon('fit'), t('whole'));
    back.addEventListener('click', e => { e.stopPropagation(); setView(null); });
    zoomBadge.replaceChildren(h('span', {}, t('zoomed', { n: formatNumber(n, opts.lang, n < 10 ? 1 : 0) })), back);
  }
  let drag = null, dragged = false;
  const touches = new Map();
  svg.addEventListener('wheel', e => {
    if (!zoomable() || tableOn || !layout?.range) return;
    e.preventDefault();
    const p = local(e), factor = Math.exp(Math.max(-1, Math.min(1, e.deltaY * (e.deltaMode === 1 ? 0.05 : 0.0015))));
    const axis = layout.axisAt?.(p.x, p.y);
    if (axis) zoomAxis(axis, p.y, factor);
    else zoomAt(p.x, p.y, factor);
  }, { passive: false });
  svg.addEventListener('pointerdown', e => {
    if (!zoomable() || tableOn || !layout?.range || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const p = local(e);
    touches.set(e.pointerId, p);
    svg.setPointerCapture?.(e.pointerId);
    drag = { start: p, last: p, rect: e.shiftKey && e.pointerType === 'mouse', moved: false, pinch: touches.size === 2 ? pinchOf() : null };
  });
  const pinchOf = () => { const [a, b] = [...touches.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, m: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } }; };
  svg.addEventListener('pointermove', e => {
    if (!drag || !touches.has(e.pointerId)) return;
    const p = local(e);
    touches.set(e.pointerId, p);
    if (touches.size === 2) {
      const now = pinchOf(), before = drag.pinch ?? now;
      zoomAt(now.m.x, now.m.y, before.d / now.d);
      panBy(now.m.x - before.m.x, keepY() ? 0 : now.m.y - before.m.y);
      drag.pinch = now;
      drag.moved = true;
      return;
    }
    if (!drag.moved && Math.hypot(p.x - drag.start.x, p.y - drag.start.y) < 4) return;
    drag.moved = true;
    hideTip();
    if (drag.rect) {
      const x = Math.min(p.x, drag.start.x), y = Math.min(p.y, drag.start.y);
      zoomRect.hidden = false;
      zoomRect.style.cssText = `left:${x}px;top:${y}px;width:${Math.abs(p.x - drag.start.x)}px;height:${Math.abs(p.y - drag.start.y)}px`;
    } else {
      panBy(p.x - drag.last.x, p.y - drag.last.y);
      svg.classList.add('lui-chart-panning');
    }
    drag.last = p;
  });
  const endDrag = e => {
    touches.delete(e.pointerId);
    if (!drag) return;
    if (drag.rect && drag.moved) {
      const p = local(e), a = dataAt(drag.start.x, drag.start.y), b = dataAt(p.x, p.y);
      if (Math.abs(p.x - drag.start.x) > 5 && Math.abs(p.y - drag.start.y) > 5) setView({ x0: Math.min(a.x, b.x), x1: Math.max(a.x, b.x), y0: Math.min(a.y, b.y), y1: Math.max(a.y, b.y) });
    }
    zoomRect.hidden = true;
    svg.classList.remove('lui-chart-panning');
    dragged = drag.moved;
    drag = touches.size ? { ...drag, pinch: null, last: [...touches.values()][0] } : null;
  };
  svg.addEventListener('pointerup', endDrag);
  svg.addEventListener('pointercancel', endDrag);
  svg.addEventListener('dblclick', e => { if (zoomable() && view) { e.preventDefault(); setView(null); } });

  // ---------------------------------------------------------------- turn (3D kinds)
  // drag: turns (az, el); wheel and two fingers: zoom; double click: the first view
  function turnable() { return rotates && opts.rotate !== false; }
  const firstView = () => view3dOf(opts.view);
  function setRot(r, done = true) {
    rot = view3dOf(r);
    if (done && typeof opts.onView === 'function') { try { opts.onView({ az: rot.az, el: rot.el, zoom: rot.zoom }); } catch (err) { console.error('chart onView', err); } }
    request();
  }
  let spin = null;
  svg.addEventListener('pointerdown', e => {
    if (!turnable() || tableOn || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const p = local(e);
    touches.set(e.pointerId, p);
    try { svg.setPointerCapture?.(e.pointerId); } catch { /* a pointer that is already gone */ }
    spin = { last: p, start: p, moved: false, pinch: touches.size === 2 ? pinchOf() : null };
  });
  svg.addEventListener('pointermove', e => {
    if (!spin || !touches.has(e.pointerId)) return;
    const p = local(e);
    touches.set(e.pointerId, p);
    if (touches.size === 2) {
      const now = pinchOf(), before = spin.pinch ?? now;
      spin.pinch = now; spin.moved = true; turning = true;
      setRot({ ...rot, zoom: rot.zoom * now.d / before.d }, false);
      return;
    }
    if (!spin.moved && Math.hypot(p.x - spin.start.x, p.y - spin.start.y) < 3) return;
    spin.moved = true; turning = true;
    hideTip();
    svg.classList.add('lui-chart-panning');
    setRot({ ...rot, az: rot.az - (p.x - spin.last.x) * 0.5, el: rot.el + (p.y - spin.last.y) * 0.5 }, false);
    spin.last = p;
  });
  const endSpin = e => {
    touches.delete(e.pointerId);
    if (!spin) return;
    const moved = spin.moved;
    spin = touches.size ? { ...spin, pinch: null, last: [...touches.values()][0] } : null;
    if (spin) return;
    svg.classList.remove('lui-chart-panning');
    turning = false;
    if (moved) { dragged = true; setRot(rot); }
  };
  svg.addEventListener('pointerup', endSpin);
  svg.addEventListener('pointercancel', endSpin);
  svg.addEventListener('wheel', e => {
    if (!turnable() || tableOn) return;
    e.preventDefault();
    setRot({ ...rot, zoom: rot.zoom * Math.exp(-Math.max(-1, Math.min(1, e.deltaY * (e.deltaMode === 1 ? 0.05 : 0.0015)))) });
  }, { passive: false });
  svg.addEventListener('dblclick', e => { if (turnable()) { e.preventDefault(); setRot(firstView()); } });

  root.addEventListener('keydown', e => {
    if (e.target === root && !tableOn && turnable() && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const step = e.shiftKey ? 15 : 5;
      const turn = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }[e.key];
      if (turn) { e.preventDefault(); setRot({ ...rot, az: rot.az + turn[0], el: rot.el + turn[1] }); return; }
      if (['+', '=', '-', '_', '0'].includes(e.key)) { e.preventDefault(); setRot(e.key === '0' ? firstView() : { ...rot, zoom: rot.zoom * (e.key === '+' || e.key === '=' ? 1.25 : 0.8) }); return; }
    }
    if (e.target === root && !tableOn && zoomable() && layout?.range && ['+', '=', '-', '_', '0'].includes(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      const pl = layout.plot;
      if (e.key === '0') setView(null);
      else zoomAt((pl.l + pl.r) / 2, (pl.t + pl.b) / 2, e.key === '+' || e.key === '=' ? 1 / 1.4 : 1.4);
      return;
    }
    if (e.target === root && e.key === 'Escape' && marks.length && focus < 0) { e.preventDefault(); clearCursors(); return; }
    if (e.target !== root || tableOn || !layout?.size) return;
    const n = layout.size;
    let i = focus;
    const nav = layout.nav?.(Math.max(0, i), e.key);
    if (nav !== null && nav !== undefined) i = nav;
    else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') i = i < 0 ? 0 : i + 1;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') i = i < 0 ? n - 1 : i - 1;
    else if (e.key === 'Home') i = 0;
    else if (e.key === 'End') i = n - 1;
    else if ((e.key === 'Enter' || e.key === ' ') && focus >= 0) { e.preventDefault(); pick(layout.at(focus)); return; }
    else if (e.key === 'Escape' && focus >= 0) { focus = -1; hideTip(); return; }
    else return;
    e.preventDefault();
    focus = Math.max(0, Math.min(n - 1, i));
    const target = layout.at(focus);
    pointer = null;
    showAt(target);
    announce(target);
  });
  root.addEventListener('blur', () => { if (focus >= 0) { focus = -1; if (!pointer) hideTip(); } });

  // ---------------------------------------------------------------- sizes, time
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => request()) : null;
  ro?.observe(plot);
  let timer = 0;
  function startTimer() {
    clearInterval(timer);
    timer = 0;
    const win = toNumber(opts.window);
    if (opts.paused || !(kind === 'live' || (kind === 'step' && win > 0))) return;
    // a short time shown (options.auto: 0,1 s) scrolls smoothly: down to a frame
    const every = Math.max(16, Math.min(1000, (win || 60) * 1000 / Math.max(200, plot.clientWidth || 600)));
    timer = setInterval(() => {
      if (!root.isConnected) { if (wasConnected) handle.destroy(); return; }
      wasConnected = true;
      if (!document.hidden && !tableOn) request();
    }, every);
  }

  function prune(se) {
    if (se.points.length > maxPoints()) se.points.splice(0, se.points.length - maxPoints());
    const win = toNumber(opts.window);
    if (TIME_KINDS.has(kind) && win > 0 && !opts.paused) {
      // keep one point before the window: the line (or the state) comes in from the left edge
      const start = Date.now() - win * 1000;
      let k = 0;
      while (k + 1 < se.points.length && se.points[k + 1].x < start) k++;
      if (k > 0) se.points.splice(0, k);
    }
  }

  // ---------------------------------------------------------------- the handle
  const handle = {
    el: root,
    kind,
    /** New data (the same shapes chart() takes). Hidden series stay hidden. */
    update(input) { build(input); focus = -1; request(); },
    // the control kinds take whole payloads: append and setSeries replace one series' payload
    /** A point at the end of a series (index, or name: a new series if there is none). */
    append(key, point) {
      if (kind === 'heatmap') return;
      // a kind that grows by itself (spectrogram: columns at the right), else a new payload
      if (KINDS[kind].append) { KINDS[kind].append(model, point, opts, key); request(); return; }
      if (payload) { handle.setSeries(key, point); return; }
      const se = seriesFor(key ?? 0);
      const p = pointOf(point, se.points.length);
      if (p.auto) {
        const last = se.points[se.points.length - 1];
        p.x = model.xType === 'time' ? Date.now() : model.xType === 'cat' ? String(model.categories.length + 1) : last ? Number(last.x) + 1 : 0;
      }
      if (model.series.length === 1 && !se.points.length && !model.categories.length && model.xType === 'num' && typeof p.x === 'string' && !Number.isFinite(Number(p.x))) {
        model.xType = xTypeOf([{ points: [p] }]);
      }
      fixX(p, se);
      if (auto) auto.observe(se.index, p.x, p.y);
      const pts = se.points;
      if (sorted() && pts.length && p.x < pts[pts.length - 1].x) pts.splice(pts.findIndex(q => q.x > p.x), 0, p);
      else pts.push(p);
      prune(se);
      request();
    },
    /** The points of one series (index, or name: a new series if there is none) replaced by `points`. */
    setSeries(key, points = []) {
      if (kind === 'heatmap') return;
      if (payload) {
        const se = seriesFor(key ?? 0), got = KINDS[kind].parse(points)[0];
        se.data = got?.data ?? null;
        if (got?.color) se.color = got.color;
        focus = -1;
        request();
        return;
      }
      const se = seriesFor(key ?? 0);
      se.points = [];
      for (const raw of Array.isArray(points) ? points : []) {
        const p = pointOf(raw, se.points.length);
        if (p.auto) p.x = model.xType === 'time' ? Date.now() : se.points.length;
        se.points.push(fixX(p, se));
      }
      if (sorted()) se.points.sort((a, b) => a.x - b.x);
      prune(se);
      focus = -1;
      request();
    },
    /** Empties the chart (the series stay, without points). */
    clear() {
      for (const se of model.series) { se.points = []; if (payload) se.data = null; }
      model.categories = []; model.catIndex = new Map();
      if (model.grid) model.grid = { rows: [], cols: [], values: [] };
      // the automatic configuration learns again
      if (auto) { auto.reset(); overlay = {}; autoSig = ''; autoAt = 0; applyOptions(); }
      focus = -1;
      request();
    },
    /** Changes options (title, unit, min, max, window…). */
    setOptions(o) {
      const rebuild = ['rows', 'cols', 'time'].some(k => k in o);
      // another scale or unit makes the zoomed view (in axis units) meaningless
      if (['xScale', 'yScale', 'freqScale', 'freqUnit', 'magnitude', 'phaseUnit', 'panels', 'quadrants', 'layout'].some(k => k in o && o[k] !== opts[k])) view = null;
    if ('axes' in o && JSON.stringify(o.axes ?? null) !== JSON.stringify(opts.axes ?? null) && view?.axes) view = null;
    if ('cursors' in o && !o.cursors) marks = [];
      Object.assign(base, o);
      // the automatic configuration turned off (or to another mode): its choices go, it learns again
      if ('auto' in o && auto) { auto.reset(); overlay = {}; autoSig = ''; autoAt = 0; autoInfo = null; }
      applyOptions();
      if (rotates && 'view' in o) rot = view3dOf(o.view);
      if (rebuild && kind === 'heatmap' && model.grid) model.grid = toGrid({ values: model.grid.values }, listOf(opts.rows), listOf(opts.cols));
      startTimer();
      request();
    },
    /** Draws again for a new size (a ResizeObserver does it by itself). */
    resize() { if (frame) cancelAnimationFrame(frame); frame = 0; draw(); },
    /** Back to the whole view after a zoom. */
    resetView() { setView(null, 'input'); },
    /** The x in view { min, max } (times as ISO texts; a log x in values), or null: the whole view. */
    get viewX() { return viewX(); },
    /** Shows the x range { min, max } (numbers, ISO times or Dates), or the whole x with null; the linked charts follow. */
    setViewX(r) { showX(r && typeof r === 'object' ? r : null, 'input'); },
    /** The fixed cursors A and B (x values; times as ISO texts). */
    get cursors() { return marks.map(xOut); },
    /** Places the fixed cursors: [] removes them, [a] or [a, b] (values). */
    setCursors(list) { marks = (Array.isArray(list) ? list : []).slice(0, 2).map(valueOfX).filter(finite); tellLinked(m => m.marks(marks)); request(); },
    /** The zoomed part { x0, x1, y0, y1 } in values (cartesian, control kinds), or null for the whole view. */
    get view() {
      if (!view) return null;
      const lx = !!layout?.logX, ly = !!layout?.logY;
      return { x0: lx ? 10 ** view.x0 : view.x0, x1: lx ? 10 ** view.x1 : view.x1, y0: ly ? 10 ** view.y0 : view.y0, y1: ly ? 10 ** view.y1 : view.y1 };
    },
    /** The last choices of the automatic configuration (options.auto): { mode, values, period, rate, levels, logBlocked, limited, learning, paused } or null. */
    get auto() { return autoOn() && autoInfo ? { ...autoInfo, paused: autoPaused, values: { ...autoInfo.values } } : null; },
    /** The view of a 3D kind { az, el, zoom } (null for the other kinds). */
    get view3d() { return rot ? { ...rot } : null; },
    /** Turns a 3D kind to a view { az, el, zoom } (missing fields: the first view's). */
    setView3d(v) { if (rotates) setRot({ ...firstView(), ...(v ?? {}) }); },
    /** Shows the data as an HTML table instead of the chart (or back). */
    tableView(on = !tableOn) { setTableView(on); },
    /** The data as a table: { head, rows, types }. */
    table() { return tableNow(); },
    /** The data as a CSV file (Blob). */
    toCSV() { return new Blob(['﻿', csvOf(tableNow())], { type: 'text/csv;charset=utf-8' }); },
    /** The chart as a PNG image (Promise of a Blob). */
    toPNG(scale = 2) {
      const cs = getComputedStyle(root);
      const bg = cs.getPropertyValue('--lui-chart-bg').trim() || '#fff';
      const legendList = legendItems().length >= 2 ? legendItems().map(it => ({ ...it, color: resolveColor(it.color), off: hidden.has(it.key) })) : [];
      return pngOf(svg, { background: resolveColor(bg), ink: cs.color, dim: resolveColor('var(--lui-chart-axis)'), font: cs.fontFamily, title: opts.title, legend: legendList, scale, layers: canvas ? [canvas] : [] });
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      if (linked) LINKS.get(linked.scope)?.get(linked.name)?.delete(member);
      ro?.disconnect();
      clearInterval(timer);
      clearTimeout(autoTimer);
      if (frame) cancelAnimationFrame(frame);
      root.remove();
    },
  };

  /** A CSS colour (var(), color-mix()) as the browser computes it, for the canvas. */
  function resolveColor(c) {
    const probe = h('i', { style: `color:${c};display:none` });
    root.append(probe);
    const v = getComputedStyle(probe).color;
    probe.remove();
    return v || '#888';
  }

  build(series);
  startTimer();
  if (root.isConnected) { wasConnected = true; draw(); } else request();
  return handle;
}

