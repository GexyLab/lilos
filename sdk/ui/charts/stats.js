/**
 * Statistical and discrete kinds of the SDK charts: stem (discrete signals, impulse responses),
 * errorbar (measures with their uncertainty) and box (the distribution of groups of values).
 *
 *   stem      series of points [{ x, y }] or [y…] (x = index): a stalk from the base to each value
 *   errorbar  series of points { x, y, err } (± err), { x, y, errLow, errHigh } or { x, y, lo, hi }
 *             (absolute ends); x may be a category (text)
 *   box       groups of values: { A: [...], B: [...] }, [{ name, data: [...] }], [numbers] (one box),
 *             or computed boxes [{ name, min, q1, median, q3, max, outliers? }]
 * Options (besides the common ones): stem: base (0); errorbar: line (false: join the points), caps
 * (true); box: whisker (1.5: Tukey's fences in IQR, 0: min and max), mean (false: a mark at the
 * mean), points (false: every value beside its box). All take yScale 'log' (values ≤ 0 left out).
 */
import { formatNumber, niceTicks, siPrefix } from './scale.js';
import { finite, isPlain, toNumber, safeColor, axisField } from './data.js';
import { s, positiveExtent, nonPositiveText } from './kinds.js';
import { frame, pathThrough, nearestPoint } from './plane2d.js';
import { drawAxes, needsAxes } from './axes.js';

const json = v => { if (typeof v === 'string') { try { return JSON.parse(v); } catch { return null; } } return v; };

/** Series [{ name, color, data: [raw] }] from a list of values, a list of series or an object name → list. */
function seriesList(v) {
  v = json(v);
  if (v === null || v === undefined || v === '') return [];
  if (Array.isArray(v)) {
    if (v.length && v.every(x => isPlain(x) && Array.isArray(x.data))) return v.map(x => ({ name: String(x.name ?? ''), color: safeColor(x.color), ...axisField(x), data: x.data }));
    return [{ name: '', color: null, data: v }];
  }
  if (isPlain(v)) {
    if (Array.isArray(v.data)) return [{ name: String(v.name ?? ''), color: safeColor(v.color), ...axisField(v), data: v.data }];
    return Object.entries(v).filter(([, d]) => Array.isArray(d)).map(([name, data]) => ({ name, color: null, data }));
  }
  return [];
}

const pointOf = (p, i) => {
  if (typeof p === 'number' || typeof p === 'string') return { x: i, y: toNumber(p) };
  if (Array.isArray(p)) return { x: p.length > 1 ? p[0] : i, y: toNumber(p.length > 1 ? p[1] : p[0]), e: toNumber(p[2]) };
  if (isPlain(p)) return { ...p, x: p.x ?? p.t ?? p.name ?? p.label ?? i, y: toNumber(p.y ?? p.value ?? p.mean) };
  return { x: i, y: NaN };
};

/**
 * The x of the points: numbers, or categories (in order of arrival) at 0…n−1. Returns the axis and
 * the series with their points copied, x made a number (the model's data stays as it came).
 */
function xAxisOf(series) {
  const all = series.flatMap(se => se.data.map(p => p.x));
  const cat = all.some(x => typeof x === 'string' && !Number.isFinite(Number(x)));
  const cats = [];
  if (cat) for (const x of all) if (!cats.includes(String(x))) cats.push(String(x));
  const xOf = x => (cat ? cats.indexOf(String(x)) : toNumber(x));
  return { cat, cats, list: series.map(se => ({ ...se, data: se.data.map(p => ({ ...p, x: xOf(p.x) })) })) };
}

const empty = ctx => { s('text', { x: ctx.w / 2, y: ctx.h / 2, class: 'empty', 'text-anchor': 'middle', dy: '0.32em', text: ctx.t('empty') }, ctx.g); return { size: 0 }; };
// with an SI prefix on the value axis (options.prefix) the values are written in the prefixed unit
const fmt = (ctx, v) => (finite(v) ? formatNumber(Number((v / (ctx.valueScale?.k ?? 1)).toPrecision(6)), ctx.lang, ctx.decimals) : '—');
const unitOf = ctx => ctx.opts.unit || '';
/** The value axis: [lo, hi] with room, log or linear. */
function valueAxis(ctx, values, base = null) {
  const log = ctx.opts.yScale === 'log';
  if (log) {
    const [a, b] = positiveExtent(values);
    const lo = toNumber(ctx.opts.min), hi = toNumber(ctx.opts.max);   // Minimum and Maximum count when > 0
    return { min: lo > 0 ? lo : finite(a) ? a / 1.3 : 1, max: hi > 0 ? hi : finite(b) ? b * 1.3 : 10, log: true, unit: unitOf(ctx) };
  }
  const v = values.filter(finite).concat(base === null ? [] : [base]);
  if (!v.length) return { min: 0, max: 1, unit: unitOf(ctx) };
  let lo = Math.min(...v), hi = Math.max(...v);
  const pad = (hi - lo) * 0.06 || Math.abs(hi) * 0.1 || 1;
  if (base === null || lo < base) lo -= pad;
  if (base === null || hi > base) hi += pad;
  const nt = niceTicks(lo, hi, 5);
  const out = { min: nt.min, max: nt.max, unit: unitOf(ctx), ...(finite(toNumber(ctx.opts.min)) && { min: toNumber(ctx.opts.min) }), ...(finite(toNumber(ctx.opts.max)) && { max: toNumber(ctx.opts.max) }) };
  // an SI prefix (options.prefix): the frame writes the labels in it, the tooltips too (fmt)
  const pre = ctx.opts.prefix ? siPrefix(out.unit, out.min, out.max) : null;
  ctx.valueScale = pre;
  return pre ? { ...out, unit: pre.unit, k: pre.k } : out;
}
/** The x axis: numbers with room, or categories at 0…n−1 with their names. */
function xAxis(ctx, ax, xs) {
  if (ax.cat) return { min: -0.6, max: ax.cats.length - 0.4, label: ctx.opts.xLabel || '', tickAt: (a, b) => ax.cats.map((_, i) => i).filter(i => i >= a && i <= b), fmt: i => ax.cats[Math.round(i)] ?? '' };
  const v = xs.filter(finite);
  if (!v.length) return { min: 0, max: 1, label: ctx.opts.xLabel || '' };
  const lo = Math.min(...v), hi = Math.max(...v), pad = (hi - lo) * 0.04 || 0.5;
  return { min: lo - pad, max: hi + pad, label: ctx.opts.xLabel || '' };
}
const note = (ctx, f, n) => { if (n > 0) s('text', { class: 'note', x: f.R, y: f.T - 7, 'text-anchor': 'end', text: nonPositiveText(ctx, n) }, ctx.g); };

// ---------------------------------------------------------------- stem
const parseStem = input => seriesList(input).map(se => ({ ...se, data: se.data.map(pointOf).filter(p => finite(toNumber(p.x)) || typeof p.x === 'string') }));

function stem(ctx) {
  if (!ctx.series.some(se => se.data?.length)) return empty(ctx);
  const ax = xAxisOf(ctx.series.filter(se => se.data?.length)), list = ax.list;
  const base = toNumber(ctx.opts.base) || 0;
  // several value axes (numbers on x): the frame of axes.js, with its zoom
  if (!ax.cat && needsAxes(ctx)) {
    const pts = list.map(se => ({ se, points: se.data.filter(p => finite(p.x) && finite(p.y)).sort((a, b) => a.x - b.x) }));
    const xs = pts.flatMap(it => it.points.map(p => p.x));
    if (!xs.length) return empty(ctx);
    const lo = Math.min(...xs), hi = Math.max(...xs), pad = (hi - lo) * 0.04 || 0.5;
    return drawAxes(ctx, { mode: 'stem', x: { type: 'num', min: lo - pad, max: hi + pad, log: false }, list: pts, base });
  }
  const ys = list.flatMap(se => se.data.map(p => p.y));
  const yAx = valueAxis(ctx, ys, ctx.opts.yScale === 'log' ? null : base);
  const f = frame(ctx, { x: xAxis(ctx, ax, list.flatMap(se => se.data.map(p => p.x))), y: yAx });
  const by = yAx.log ? f.B : f.Y(base);
  if (!yAx.log) s('line', { class: 'zero', x1: f.L, x2: f.R, y1: by, y2: by }, f.marks);
  const hits = [];
  let dropped = 0;
  list.forEach((se, k) => {
    // several series side by side around the same x
    const off = list.length > 1 ? (k - (list.length - 1) / 2) * 6 : 0;
    for (const p of se.data) {
      const x = f.X(p.x) + off, y = f.Y(p.y);
      if (!finite(y)) { if (finite(p.y)) dropped++; continue; }
      s('line', { class: 'stalk', x1: x, x2: x, y1: by, y2: y, style: `stroke:${se.color}` }, f.marks);
      s('circle', { class: 'dot', cx: x, cy: y, r: 3.5, style: `fill:${se.color}` }, f.marks);
      hits.push({ x, y, se, p });
    }
  });
  note(ctx, f, dropped);
  return {
    ...f.zoomLayout(), size: hits.length,
    at: i => { const { x, y, se, p } = hits[i]; return { x, y, dots: [{ x, y, color: se.color }], title: ax.cat ? ax.cats[p.x] : `x = ${fmt(ctx, p.x)}`, rows: [{ color: se.color, name: se.name || ctx.t('value'), value: fmt(ctx, p.y) }], pick: { series: se.name, x: ax.cat ? ax.cats[p.x] : p.x, y: p.y } }; },
    hit: (mx, my) => nearestPoint(hits, mx, my, 16),
  };
}

// ---------------------------------------------------------------- error bars
function parseErrors(input) {
  return seriesList(input).map(se => ({
    ...se,
    data: se.data.map(pointOf).map(p => {
      const e = toNumber(p.err ?? p.error ?? p.e), el = toNumber(p.errLow ?? p.errMinus), eh = toNumber(p.errHigh ?? p.errPlus);
      const lo = finite(toNumber(p.lo ?? p.yMin)) ? toNumber(p.lo ?? p.yMin) : finite(el) ? p.y - el : finite(e) ? p.y - Math.abs(e) : p.y;
      const hi = finite(toNumber(p.hi ?? p.yMax)) ? toNumber(p.hi ?? p.yMax) : finite(eh) ? p.y + eh : finite(e) ? p.y + Math.abs(e) : p.y;
      return { x: p.x, y: p.y, lo: Math.min(lo, hi), hi: Math.max(lo, hi) };
    }),
  }));
}

function errorbar(ctx) {
  if (!ctx.series.some(se => se.data?.length)) return empty(ctx);
  const ax = xAxisOf(ctx.series.filter(se => se.data?.length)), list = ax.list;
  const yAx = valueAxis(ctx, list.flatMap(se => se.data.flatMap(p => [p.lo, p.hi, p.y])));
  const f = frame(ctx, { x: xAxis(ctx, ax, list.flatMap(se => se.data.map(p => p.x))), y: yAx });
  const hits = [];
  let dropped = 0;
  list.forEach((se, k) => {
    const off = list.length > 1 ? (k - (list.length - 1) / 2) * 8 : 0;
    const pts = [...se.data].sort((a, b) => a.x - b.x);
    if (ctx.opts.line) s('path', { class: 'line', d: pathThrough(pts.map(p => [f.X(p.x) + off, f.Y(p.y)])), style: `stroke:${se.color};stroke-width:1.5` }, f.marks);
    for (const p of pts) {
      const x = f.X(p.x) + off, y = f.Y(p.y);
      if (!finite(y)) { if (finite(p.y)) dropped++; continue; }
      const y0 = finite(f.Y(p.lo)) ? f.Y(p.lo) : f.B, y1 = f.Y(p.hi);
      s('line', { class: 'whisker', x1: x, x2: x, y1: y0, y2: y1, style: `stroke:${se.color}` }, f.marks);
      if (ctx.opts.caps !== false) for (const yy of [y0, y1]) s('line', { class: 'whisker', x1: x - 5, x2: x + 5, y1: yy, y2: yy, style: `stroke:${se.color}` }, f.marks);
      s('circle', { class: 'dot', cx: x, cy: y, r: 3.5, style: `fill:${se.color}` }, f.marks);
      hits.push({ x, y, se, p });
    }
  });
  note(ctx, f, dropped);
  return {
    ...f.zoomLayout(), size: hits.length,
    at: i => {
      const { x, y, se, p } = hits[i];
      return { x, y, dots: [{ x, y, color: se.color }], title: ax.cat ? ax.cats[p.x] : `x = ${fmt(ctx, p.x)}`,
        rows: [{ color: se.color, name: se.name || ctx.t('value'), value: fmt(ctx, p.y) }, { name: ctx.t('from'), value: fmt(ctx, p.lo) }, { name: ctx.t('to'), value: fmt(ctx, p.hi) }],
        pick: { series: se.name, x: ax.cat ? ax.cats[p.x] : p.x, y: p.y, lo: p.lo, hi: p.hi } };
    },
    hit: (mx, my) => nearestPoint(hits, mx, my, 16),
  };
}

// ---------------------------------------------------------------- box plots
/** Quantile q of sorted values (linear between the closest ranks, as numpy and Excel do). */
export function quantile(sorted, q) {
  if (!sorted.length) return NaN;
  const pos = (sorted.length - 1) * q, i = Math.floor(pos), f = pos - i;
  return i + 1 < sorted.length ? sorted[i] + (sorted[i + 1] - sorted[i]) * f : sorted[i];
}

/** The box of a list of values: min, q1, median, q3, max (the whiskers' ends), outliers, mean, n. */
export function boxOf(values, whisker = 1.5) {
  const v = values.map(toNumber).filter(finite).sort((a, b) => a - b);
  if (!v.length) return null;
  const q1 = quantile(v, 0.25), median = quantile(v, 0.5), q3 = quantile(v, 0.75), iqr = q3 - q1;
  const lo = whisker > 0 ? q1 - whisker * iqr : -Infinity, hi = whisker > 0 ? q3 + whisker * iqr : Infinity;
  const inside = v.filter(x => x >= lo && x <= hi);
  return { min: inside[0] ?? v[0], q1, median, q3, max: inside[inside.length - 1] ?? v[v.length - 1], outliers: v.filter(x => x < lo || x > hi), mean: v.reduce((a, b) => a + b, 0) / v.length, n: v.length, values: v };
}

function parseBoxes(input) {
  let v = json(input);
  if (v === null || v === undefined || v === '') return [];
  // computed boxes
  if (Array.isArray(v) && v.length && v.every(b => isPlain(b) && finite(toNumber(b.median)))) {
    return v.map((b, i) => ({ name: String(b.name ?? i + 1), color: safeColor(b.color), data: { stats: { min: toNumber(b.min), q1: toNumber(b.q1), median: toNumber(b.median), q3: toNumber(b.q3), max: toNumber(b.max), outliers: Array.isArray(b.outliers) ? b.outliers.map(toNumber).filter(finite) : [], mean: toNumber(b.mean), n: toNumber(b.n) } } }));
  }
  if (Array.isArray(v) && v.every(x => !isPlain(x) || !Array.isArray(x.data))) v = [{ name: '', data: v }];
  return seriesList(v).map(se => ({ ...se, data: { values: se.data } }));
}

function box(ctx) {
  const whisker = finite(toNumber(ctx.opts.whisker)) ? toNumber(ctx.opts.whisker) : 1.5;
  const list = ctx.series.map(se => ({ se, b: se.data?.stats ?? (se.data?.values ? boxOf(se.data.values, whisker) : null) })).filter(x => x.b);
  if (!list.length) return empty(ctx);
  const log = ctx.opts.yScale === 'log';
  const all = list.flatMap(({ b }) => [b.min, b.max, b.q1, b.q3, ...(b.outliers ?? [])]);
  const yAx = valueAxis(ctx, all);
  const cats = list.map(({ se }, i) => se.name || String(i + 1));
  const f = frame(ctx, { x: { min: -0.6, max: list.length - 0.4, label: ctx.opts.xLabel || '', tickAt: (a, b) => cats.map((_, i) => i).filter(i => i >= a && i <= b), fmt: i => cats[Math.round(i)] ?? '' }, y: yAx });
  const bw = Math.min(60, f.pw / list.length * 0.5);
  const hits = [];
  let dropped = 0;
  list.forEach(({ se, b }, i) => {
    const cx = f.X(i), c = se.color;
    const Y = v => (finite(f.Y(v)) ? f.Y(v) : (log ? f.B : NaN));
    if (log && [b.min, b.q1, b.median, b.q3, b.max].some(v => !(v > 0))) dropped++;
    s('line', { class: 'whisker', x1: cx, x2: cx, y1: Y(b.min), y2: Y(b.q1), style: `stroke:${c}` }, f.marks);
    s('line', { class: 'whisker', x1: cx, x2: cx, y1: Y(b.q3), y2: Y(b.max), style: `stroke:${c}` }, f.marks);
    for (const v of [b.min, b.max]) s('line', { class: 'whisker', x1: cx - bw / 4, x2: cx + bw / 4, y1: Y(v), y2: Y(v), style: `stroke:${c}` }, f.marks);
    const top = Y(b.q3), bottom = Y(b.q1);
    s('rect', { class: 'boxr', x: cx - bw / 2, y: Math.min(top, bottom), width: bw, height: Math.abs(bottom - top), style: `stroke:${c};fill:${c}` }, f.marks);
    s('line', { class: 'median', x1: cx - bw / 2, x2: cx + bw / 2, y1: Y(b.median), y2: Y(b.median), style: `stroke:${c}` }, f.marks);
    if (ctx.opts.mean && finite(b.mean)) s('path', { class: 'meanmark', d: `M${cx} ${Y(b.mean) - 4}l4 4l-4 4l-4 -4z`, style: `fill:${c}` }, f.marks);
    for (const o of b.outliers ?? []) { const oy = f.Y(o); if (finite(oy)) s('circle', { class: 'outlier', cx, cy: oy, r: 3, style: `stroke:${c}` }, f.marks); }
    if (ctx.opts.points && b.values) b.values.forEach((v, k) => { const py = f.Y(v); if (finite(py)) s('circle', { class: 'jitter', cx: cx + bw / 2 + 6 + ((k * 7) % 9), cy: py, r: 2, style: `fill:${c}` }, f.marks); });
    hits.push({ x: cx, y: Y(b.median), se, b, i });
  });
  note(ctx, f, dropped);
  return {
    ...f.zoomLayout(), size: hits.length,
    at: k => {
      const { x, y, se, b, i } = hits[k];
      return {
        x, y, band: { x: x - bw / 2 - 3, y: f.T, w: bw + 6, h: f.ph }, title: cats[i],
        rows: [['max', b.max], ['q3', b.q3], ['median', b.median], ['q1', b.q1], ['min', b.min], ...(finite(b.mean) ? [['mean', b.mean]] : []), ...(finite(b.n) ? [['count', b.n]] : [])].map(([key, v]) => ({ name: ctx.t(key), value: key === 'count' ? String(v) : fmt(ctx, v) }))
          .concat(b.outliers?.length ? [{ name: ctx.t('outliers'), value: String(b.outliers.length) }] : []),
        pick: { series: se.name, min: b.min, q1: b.q1, median: b.median, q3: b.q3, max: b.max, mean: b.mean, outliers: b.outliers ?? [], n: b.n },
      };
    },
    hit(mx) { if (!list.length) return -1; const i = Math.round(f.fromX(mx)); return i >= 0 && i < hits.length && Math.abs(f.X(i) - mx) <= bw / 2 + 8 ? i : -1; },
  };
}

// ---------------------------------------------------------------- tables
const nameOf = (t, se, i, n) => se.name || (n > 1 ? `${t('series')} ${i + 1}` : t('value'));
const TABLES = {
  stem: (m, o, t) => ({ head: [t('series'), o.xLabel || 'x', t('value')], rows: m.series.flatMap((se, i) => (se.data ?? []).map(p => [nameOf(t, se, i, m.series.length), p.x, p.y])), types: ['text', 'text', 'num'] }),
  errorbar: (m, o, t) => ({ head: [t('series'), o.xLabel || 'x', t('value'), t('from'), t('to')], rows: m.series.flatMap((se, i) => (se.data ?? []).map(p => [nameOf(t, se, i, m.series.length), p.x, p.y, p.lo, p.hi])), types: ['text', 'text', 'num', 'num', 'num'] }),
  box: (m, o, t) => {
    const w = finite(toNumber(o.whisker)) ? toNumber(o.whisker) : 1.5;
    return {
      head: [t('series'), t('min'), t('q1'), t('median'), t('q3'), t('max'), t('mean'), t('count'), t('outliers')],
      rows: m.series.map((se, i) => { const b = se.data?.stats ?? (se.data?.values ? boxOf(se.data.values, w) : null); return b ? [se.name || String(i + 1), b.min, b.q1, b.median, b.q3, b.max, b.mean, b.n, (b.outliers ?? []).length] : null; }).filter(Boolean),
      types: ['text', 'num', 'num', 'num', 'num', 'num', 'num', 'num', 'num'],
    };
  },
};

const kind = (fn, parse, name) => Object.assign(fn, { parse, table: TABLES[name], zoom: 'xy', payload: true });
export const STATS_KINDS = {
  stem: kind(stem, parseStem, 'stem'),
  errorbar: kind(errorbar, parseErrors, 'errorbar'),
  box: kind(box, parseBoxes, 'box'),
};
