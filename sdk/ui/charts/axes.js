/**
 * Value axes for the SDK charts with a numeric or time x: up to four y axes in one box, or one
 * panel per axis stacked over a common x (options.layout 'stacked'), and the zoom of the x and of
 * every axis. Used by line, area (not stacked), live, scatter and stem (kinds.js, stats.js).
 *
 * Axes: 1 inside left, 2 inside right, 3 outside left, 4 outside right. Axis 1 is set by the
 * options of every chart (unit, min, max, yScale, decimals, and yName); the others by
 * options.axes = [{ name, unit, min, max, scale: 'linear' | 'log', decimals }, …] (axes 2, 3, 4).
 * A series goes on the axis of its data ({ name, data, axis }) or of options.seriesAxes
 * ({ name: n } or [n, …] by index); else on axis 1. Only the axes that hold a series are drawn.
 * The grid is the first axis's; the ticks of the others are aligned to it (the same number of
 * divisions, round ends) unless options.alignTicks is false, an axis is logarithmic or has a
 * minimum or maximum written. An axis with one series takes its colour.
 *
 * The view (ctx.view, from charts.js): { x0, x1 } in x units (log10 on a log x), { y0, y1 } the
 * part of every y axis as fractions of its whole range (0…1), axes: { n: { y0, y1 } } one axis
 * zoomed apart (the wheel over it).
 */
import { niceTicks, logTicks, decimalsOf, timeTicks, formatNumber, formatTime, textWidth, fitText, nearest, withUnit } from './scale.js';
import { finite, toNumber } from './data.js';
import { s, xLabels, valueTicks, mapper, unmapper, nonPositiveNote, xTitle } from './kinds.js';

const crisp = v => Math.round(v) + 0.5;
const STEPS = [1, 2, 2.5, 5, 10];
const MAX_AXES = 4;
let clips = 0;

/** The axis (1…4) of a series: its own, options.seriesAxes by name or index, else 1. */
export function axisOfSeries(se, opts) {
  const own = toNumber(se.axis);
  if (Number.isInteger(own) && own >= 1 && own <= MAX_AXES) return own;
  const map = opts.seriesAxes;
  const n = toNumber(Array.isArray(map) ? map[se.index] : map && typeof map === 'object' ? map[se.name] : NaN);
  return Number.isInteger(n) && n >= 1 && n <= MAX_AXES ? n : 1;
}

/** The settings of axis n: { n, name, unit, min, max, log, decimals }. */
export function axisSpec(opts, n, decimals = null) {
  if (n === 1) return { n, name: String(opts.yName ?? ''), unit: String(opts.unit ?? ''), min: toNumber(opts.min), max: toNumber(opts.max), log: opts.yScale === 'log', decimals };
  const a = (Array.isArray(opts.axes) ? opts.axes[n - 2] : null) ?? {};
  const d = toNumber(a.decimals);
  return { n, name: String(a.name ?? ''), unit: String(a.unit ?? ''), min: toNumber(a.min), max: toNumber(a.max), log: a.scale === 'log', decimals: Number.isInteger(d) && d >= 0 ? Math.min(10, d) : null };
}

/** Whether a chart of this data uses more than the one axis of before, or the stacked panels. */
export function needsAxes(ctx) {
  const used = new Set(ctx.model.series.map(se => axisOfSeries(se, ctx.opts)));
  return used.size > 1 || !used.has(1) || ctx.opts.layout === 'stacked';
}

/** A tick step a little larger than `step` (1, 2, 2.5, 5 × 10ⁿ). */
function nextStep(step) {
  const p = 10 ** Math.floor(Math.log10(step) + 1e-9), f = Math.round(step / p * 100) / 100;
  const i = STEPS.findIndex(v => v > f + 1e-9);
  return (i < 0 ? 2 : STEPS[i]) * p;
}

/** Ticks with exactly n divisions, round, covering [lo, hi]: aligned to another axis's grid. */
function alignedTicks(ctx, lo, hi, n, pre = null) {
  if (!(hi > lo)) { const d = Math.abs(lo) * 0.1 || 1; lo -= d; hi += d; }
  let step = niceTicks(lo, hi, n).step, a = 0;
  for (let k = 0; k < 60; k++) {
    a = Math.floor(lo / step + 1e-9) * step;
    if (a + n * step >= hi - step * 1e-9) break;
    step = nextStep(step);
  }
  const dec = decimalsOf(step);
  const ticks = Array.from({ length: n + 1 }, (_, k) => Number((a + k * step).toFixed(Math.min(15, dec + 2))));
  const k = pre?.k ?? 1;
  return { min: a, max: a + n * step, step, ticks, minor: [], log: false, labels: ticks.map(v => formatNumber(v / k, ctx.lang, decimalsOf(step / k))), ...(pre && { k: pre.k, unit: pre.unit }) };
}

/** A part [f0, f1] (fractions) of a range [lo, hi], in log space on a log axis. */
function partOf(lo, hi, f0, f1, log) {
  if (log) { const a = Math.log10(lo), b = Math.log10(hi); return [10 ** (a + f0 * (b - a)), 10 ** (a + f1 * (b - a))]; }
  return [lo + f0 * (hi - lo), lo + f1 * (hi - lo)];
}

/**
 * Draws the box (or the panels), the axes and the marks of a chart with a numeric or time x.
 *   mode: 'line' | 'area' | 'live' | 'scatter' | 'stem'
 *   x: { type: 'num' | 'time', min, max, log }  the whole x range (values)
 *   list: [{ se, points: [{ x, y }] }]           the visible series, points sorted by x (not scatter)
 *   base: the value stems grow from (axis 1; the others from 0)
 * → the layout charts.js uses: size, at, hit, range, full, plot, axisAt, valuesAt, xOf, pxOf.
 */
export function drawAxes(ctx, { mode, x, list, base = 0, dropped = 0 }) {
  const { g, w, h, opts, font, model } = ctx;
  const stacked = opts.layout === 'stacked' && (mode === 'line' || mode === 'live');
  // the axes that hold a series (hidden ones too: the layout does not jump when one is hidden)
  const used = [...new Set(model.series.map(se => axisOfSeries(se, opts)))].sort((a, b) => a - b);
  if (!used.length) used.push(1);
  const multi = used.length > 1 || used[0] !== 1;
  const specs = new Map(used.map(n => [n, axisSpec(opts, n, n === 1 ? ctx.decimals : null)]));
  const onAxis = n => list.filter(it => axisOfSeries(it.se, opts) === n);
  const v = ctx.view;

  // ---- x: the whole range and the part in view (axis units: log10 on a log axis)
  const xu = u => (x.log ? Math.log10(u) : u), xv = u => (x.log ? 10 ** u : u);
  const full = { x0: xu(x.min), x1: xu(x.max), y0: 0, y1: 1 };
  const range = v ? { x0: v.x0, x1: v.x1, y0: stacked ? 0 : v.y0, y1: stacked ? 1 : v.y1 } : { ...full };
  const vx0 = xv(range.x0), vx1 = xv(range.x1);

  // ---- y: per axis, the whole range of its values, then the part in view
  // one axis: its name and unit above it, as always; several (or panels): beside each axis, turned
  const titleOf = sp => [sp.name, sp.unit && sp.name ? `(${sp.unit})` : sp.unit].filter(Boolean).join(' ');
  const turned = multi || stacked;
  const panelCount = stacked ? used.length : 1;
  const top0 = !turned && titleOf(specs.get(used[0])) ? 20 : 10;
  const bottom = 24, gap = stacked ? 18 : 0;
  const panelH = Math.max(16, (h - bottom - top0 - gap * (panelCount - 1)) / panelCount);
  const panels = new Map();
  used.forEach((n, k) => { const t = top0 + (stacked ? k * (panelH + gap) : 0); panels.set(n, { t, b: t + panelH }); });

  const axes = new Map();
  let firstTicks = null;
  for (const n of used) {
    const sp = specs.get(n), pn = panels.get(n);
    let lo = Infinity, hi = -Infinity;
    for (const it of onAxis(n)) for (const p of it.points) {
      if (!finite(p.y) || (sp.log && !(p.y > 0)) || !finite(p.x) || p.x < x.min || p.x > x.max) continue;
      if (p.y < lo) lo = p.y; if (p.y > hi) hi = p.y;
    }
    if (!finite(lo)) { lo = sp.log ? 1 : 0; hi = sp.log ? 10 : 1; }
    const zero = mode === 'area' || mode === 'stem';
    const b0 = n === 1 ? base : 0;
    if (zero && !sp.log) { lo = Math.min(lo, b0); hi = Math.max(hi, b0); }
    if (mode === 'scatter') { if (sp.log) { lo /= 1.15; hi *= 1.15; } else { const d = (hi - lo) * 0.04 || 1; lo -= d; hi += d; } }
    if (mode === 'stem' && !sp.log) { const d = (hi - lo) * 0.06 || 1; if (lo < b0) lo -= d; if (hi > b0) hi += d; }
    const count = Math.max(2, Math.min(8, Math.floor((pn.b - pn.t) / 34)));
    const own = v?.axes?.[n];
    const part = own ?? (stacked || !v ? null : { y0: v.y0, y1: v.y1 });
    let yt;
    // the whole range: round ends (or the written ones)
    const whole = valueTicks(ctx, lo, hi, count, { log: sp.log, fixedMin: sp.min, fixedMax: sp.max, room: zero, unit: sp.unit });
    // an SI prefix (options.prefix): the whole axis's, also for a zoomed part of it
    const pre = whole.k ? { k: whole.k, unit: whole.unit } : null;
    if (part && (part.y0 !== 0 || part.y1 !== 1)) {
      const [a, b] = partOf(whole.min, whole.max, part.y0, part.y1, sp.log);
      yt = valueTicks(ctx, a, b, count, { log: sp.log, fixedMin: a, fixedMax: b, prefix: pre });
    } else if (!stacked && firstTicks && opts.alignTicks !== false && !sp.log && !firstTicks.log && !finite(sp.min) && !finite(sp.max) && !part) {
      yt = alignedTicks(ctx, lo, hi, Math.max(1, Math.round((firstTicks.max - firstTicks.min) / (firstTicks.step || 1))), pre);
    } else yt = whole;
    const shown = pre ? { ...sp, unit: pre.unit, k: pre.k } : sp;
    if (n === 1) ctx.valueScale = pre;
    if (!firstTicks) firstTicks = yt;
    // the fractions of the whole range this axis shows (for the zoom of one axis)
    const frac = part ?? { y0: 0, y1: 1 };
    axes.set(n, { n, sp: shown, yt, whole, frac, sy: mapper(yt, pn.b, pn.t), fromY: unmapper(yt, pn.b, pn.t), t: pn.t, b: pn.b, color: null, width: 0 });
  }
  // an axis holding one series (of the visible ones) takes its colour, when there are several axes
  for (const ax of axes.values()) {
    const mine = onAxis(ax.n);
    if ((multi || stacked) && mine.length === 1) ax.color = mine[0].se.color;
  }

  // ---- the widths of the axes, their places (1, 3 on the left; 2, 4 on the right)
  for (const ax of axes.values()) ax.width = Math.ceil(Math.max(0, ...ax.yt.labels.map(l => textWidth(l, font)))) + 14 + (turned && titleOf(ax.sp) ? 16 : 0);
  const leftAxes = stacked ? used : used.filter(n => n % 2 === 1);
  const rightAxes = stacked ? [] : used.filter(n => n % 2 === 0);
  const leftW = stacked ? Math.max(...used.map(n => axes.get(n).width)) : leftAxes.reduce((a, n) => a + axes.get(n).width, 0);
  const rightW = rightAxes.reduce((a, n) => a + axes.get(n).width, 0);
  // linked charts line up their boxes (ctx.align: the widest margins of the group, charts.js)
  const natural = { l: Math.max(stacked || leftAxes.length ? 0 : 14, leftW), r: Math.max(14, rightW) };
  const x0 = Math.max(natural.l, ctx.align?.l ?? 0), x1 = w - Math.max(natural.r, ctx.align?.r ?? 0);
  let at = x0;
  for (const n of (stacked ? [] : leftAxes)) { axes.get(n).pos = at; axes.get(n).side = 'left'; at -= axes.get(n).width; }
  if (stacked) for (const n of used) { axes.get(n).pos = x0; axes.get(n).side = 'left'; }
  at = x1;
  for (const n of rightAxes) { axes.get(n).pos = at; axes.get(n).side = 'right'; at += axes.get(n).width; }
  const yTop = Math.min(...[...axes.values()].map(a => a.t)), yBottom = Math.max(...[...axes.values()].map(a => a.b));

  // ---- x scale and labels
  const sx = u => x0 + (xu(u) - range.x0) / ((range.x1 - range.x0) || 1) * (x1 - x0);
  const fromX = px => xv(range.x0 + (px - x0) / ((x1 - x0) || 1) * (range.x1 - range.x0));
  const grid = s('g', { class: 'grid' }, g);
  const n = Math.max(3, Math.floor((x1 - x0) / 80));
  const xTicks = [];
  if (x.type === 'time') {
    const tt = timeTicks(vx0, vx1, n);
    xLabels(ctx, tt.ticks.map(t => ({ x: sx(t), text: formatTime(t, ctx.lang, tt.step) })), yBottom + 16, 0, w);
  } else if (x.log) {
    const lt = valueTicks(ctx, vx0, vx1, Math.max(3, Math.floor((x1 - x0) / 70)), { log: true, fixedMin: vx0, fixedMax: vx1 });
    for (const u of lt.minor) xTicks.push({ u, minor: true });
    lt.ticks.forEach(u => xTicks.push({ u }));
    xLabels(ctx, lt.ticks.map((u, i) => ({ x: sx(u), text: lt.labels[i] })), yBottom + 16, 0, w);
  } else {
    const nt = niceTicks(vx0, vx1, n);
    const d = decimalsOf(nt.step);
    xLabels(ctx, nt.ticks.filter(u => u >= vx0 - 1e-9 && u <= vx1 + 1e-9).map(u => ({ x: sx(u), text: formatNumber(u, ctx.lang, d) })), yBottom + 16, 0, w);
  }

  // ---- grid, axes, labels: per panel (stacked) or once
  const gridAxes = stacked ? used : [used[0]];
  for (const gn of gridAxes) {
    const ax = axes.get(gn);
    for (const u of ax.yt.minor) s('line', { class: 'minor', x1: x0, x2: x1, y1: crisp(ax.sy(u)), y2: crisp(ax.sy(u)) }, grid);
    ax.yt.ticks.forEach(u => { if (u !== ax.yt.min) s('line', { x1: x0, x2: x1, y1: crisp(ax.sy(u)), y2: crisp(ax.sy(u)) }, grid); });
    for (const { u, minor } of xTicks) if (u > vx0 && u < vx1) s('line', { class: minor ? 'minor' : null, x1: crisp(sx(u)), x2: crisp(sx(u)), y1: ax.t, y2: ax.b }, grid);
    s('line', { class: 'base', x1: x0, x2: x1, y1: crisp(ax.b), y2: crisp(ax.b) }, g);
    const zero = !ax.yt.log && ax.yt.min < 0 && ax.yt.max > 0 ? ax.sy(0) : null;
    if (zero !== null) s('line', { class: 'zero', x1: x0, x2: x1, y1: crisp(zero), y2: crisp(zero) }, g);
  }
  for (const ax of axes.values()) {
    const left = ax.side === 'left';
    const style = ax.color ? `fill:${ax.color}` : null;
    const yl = s('g', { class: 'yl' }, g);
    ax.yt.ticks.forEach((u, i) => s('text', { x: ax.pos + (left ? -8 : 8), y: crisp(ax.sy(u)), 'text-anchor': left ? 'end' : 'start', dy: '0.32em', text: ax.yt.labels[i], style }, yl));
    if (multi || stacked) s('line', { class: 'base', x1: crisp(ax.pos), x2: crisp(ax.pos), y1: ax.t, y2: ax.b, style: ax.color ? `stroke:${ax.color}` : null }, g);
    const label = titleOf(ax.sp);
    if (label && !turned) s('text', { x: ax.pos - 8, y: ax.t - 11, class: 'unit', 'text-anchor': 'end', text: label }, g);
    else if (label) {
      // turned, at the outer edge of the axis's column (in a panel: of the left column)
      const ex = left ? (stacked ? 9 : ax.pos - ax.width + 9) : ax.pos + ax.width - 9, my = (ax.t + ax.b) / 2;
      s('text', { x: ex, y: my, class: 'unit', 'text-anchor': 'middle', dy: '0.32em', transform: `rotate(-90 ${ex.toFixed(1)} ${my.toFixed(1)})`, text: fitText(label, ax.b - ax.t, font), style }, g);
    }
  }

  // ---- the marks, clipped to their panel
  const clipOf = ax => {
    const id = `${ctx.clipId}a${++clips}`;
    s('rect', { x: x0 - (mode === 'live' ? 0 : 6), y: ax.t - 6, width: Math.max(0, x1 - x0 + (mode === 'live' ? 6 : 12)), height: Math.max(0, ax.b - ax.t + 12) }, s('clipPath', { id }, s('defs', {}, g)));
    return s('g', { 'clip-path': `url(#${id})` }, g);
  };
  const groups = new Map(used.map(n2 => [n2, stacked || n2 === used[0] ? clipOf(axes.get(n2)) : null]));
  const groupOf = n2 => groups.get(n2) ?? groups.get(used[0]);
  const style = se => `stroke:${se.color};${se.dash ? 'stroke-dasharray:6 3;' : ''}`;
  const hits = [];
  for (const it of list) {
    const ax = axes.get(axisOfSeries(it.se, opts)), marks = groupOf(ax.n), se = it.se;
    const X = p => sx(p.x), Y = p => ax.sy(p.y);
    const ok = p => finite(p.y) && finite(p.x) && Number.isFinite(X(p)) && Number.isFinite(Y(p));
    const baseY = ax.yt.log || ax.yt.min >= (ax.n === 1 ? base : 0) ? ax.b : ax.yt.max <= (ax.n === 1 ? base : 0) ? ax.t : ax.sy(ax.n === 1 ? base : 0);
    if (mode === 'scatter') {
      for (const p of it.points) if (ok(p)) { const cx = X(p), cy = Y(p); s('circle', { class: 'pt', cx, cy, r: 4, style: `fill:${se.color}`, 'data-series': se.name, 'data-value': String(p.y) }, marks); hits.push({ cx, cy, se, p, ax }); }
      continue;
    }
    if (mode === 'stem') {
      for (const p of it.points) if (ok(p)) { const cx = X(p), cy = Y(p); s('line', { class: 'stalk', x1: cx, x2: cx, y1: baseY, y2: cy, style: `stroke:${se.color}` }, marks); s('circle', { class: 'dot', cx, cy, r: 3.5, style: `fill:${se.color}` }, marks); }
      continue;
    }
    let d = '', open = false, run = [];
    let area = '';
    const flush = () => { if (run.length) area += `M${run[0][0].toFixed(1)} ${baseY.toFixed(1)}${run.map(([a, b]) => `L${a.toFixed(1)} ${b.toFixed(1)}`).join('')}L${run[run.length - 1][0].toFixed(1)} ${baseY.toFixed(1)}Z`; run = []; };
    for (const p of it.points) {
      if (!ok(p)) { open = false; flush(); continue; }
      const a = Math.max(-1e6, Math.min(1e6, X(p))), b = Math.max(-1e6, Math.min(1e6, Y(p)));
      d += `${open ? 'L' : 'M'}${a.toFixed(1)} ${b.toFixed(1)}`;
      open = true;
      run.push([a, b]);
    }
    flush();
    if (mode === 'area') s('path', { class: 'fill', d: area, style: `fill:${se.color}` }, marks);
    s('path', { class: 'line', d, style: style(se) }, marks);
    const inView = it.points.filter(p => p.x >= vx0 && p.x <= vx1);
    if (mode === 'line' && inView.length && inView.length * 14 < x1 - x0) for (const p of inView) if (ok(p)) s('circle', { class: 'dot', cx: X(p), cy: Y(p), r: 3, style: `fill:${se.color}` }, marks);
  }
  nonPositiveNote(ctx, dropped, x1, Math.max(6, yTop - 4));

  // ---- tooltips: a vertical cursor (values of every series at that x) or the nearest point
  const fmtOf = ax => val => withUnit(formatNumber(val / (ax.sp.k ?? 1), ctx.lang, ax.sp.decimals), ax.sp.unit);
  const span = vx1 - vx0;
  const xs = mode === 'scatter' ? [] : [...new Set(list.flatMap(it => it.points.filter(p => finite(p.y) && p.x >= vx0 && p.x <= vx1).map(p => p.x)))].sort((a, b) => a - b);
  const sampleAt = (it, xv2, within = 3) => {
    const i = nearest(it.points, xv2, p => p.x);
    const p = it.points[i];
    return p && finite(p.y) && (within === Infinity || Math.abs(sx(p.x) - sx(xv2)) <= within) ? p : null;
  };
  const cursorAt = i => {
    const xv2 = xs[i], cx = sx(xv2);
    const rows = [], dots = [], values = {};
    for (const it of list) {
      const p = sampleAt(it, xv2);
      if (!p) continue;
      const ax = axes.get(axisOfSeries(it.se, opts)), y = ax.sy(p.y);
      if (!Number.isFinite(y)) continue;
      rows.push({ color: it.se.color, name: it.se.name, value: fmtOf(ax)(p.y) });
      dots.push({ x: cx, y, color: it.se.color, name: it.se.name, v: p.y });
      values[it.se.name || ctx.t('value')] = p.y;
    }
    return {
      x: cx, y: dots.length ? Math.min(...dots.map(d => d.y)) : (yTop + yBottom) / 2, guide: { x: cx, y0: yTop, y1: yBottom }, dots,
      title: xTitle(ctx, xv2, mode === 'live' ? span : 0), rows,
      pick: { x: xv2, ...(x.type === 'time' && { time: new Date(xv2).toISOString() }), values, index: i },
    };
  };
  const pointAt = i => {
    const { cx, cy, se, p, ax } = hits[i];
    const xt = x.type === 'time' ? formatTime(p.x, ctx.lang, 1000, true) : formatNumber(p.x, ctx.lang);
    return { x: cx, y: cy, dots: [{ x: cx, y: cy, color: se.color, r: 6 }], title: se.name || ctx.t('point'), rows: [{ name: 'x', value: xt }, { name: 'y', value: fmtOf(ax)(p.y) }], pick: { series: se.name, x: p.x, y: p.y, ...(p.label && { label: p.label }), index: i } };
  };
  const axisBands = [...axes.values()].map(ax => (ax.side === 'left' ? { n: ax.n, a: ax.pos - ax.width, b: ax.pos, t: ax.t, bt: ax.b } : { n: ax.n, a: ax.pos, b: ax.pos + ax.width, t: ax.t, bt: ax.b }));
  return {
    size: mode === 'scatter' ? hits.length : xs.length,
    at: mode === 'scatter' ? pointAt : cursorAt,
    hit(mx, my) {
      if (mode === 'scatter') {
        let best = -1, bd = 24 * 24;
        hits.forEach((it, i) => { const dd = (it.cx - mx) ** 2 + (it.cy - my) ** 2; if (dd < bd) { bd = dd; best = i; } });
        return best;
      }
      if (mx < x0 - 12 || mx > x1 + 12 || !xs.length) return -1;
      const u = fromX(mx);
      return x.log ? nearest(xs, Math.log10(Math.max(u, 1e-300)), q => Math.log10(q)) : nearest(xs, u);
    },
    // the zoom (charts.js): x and the fractions of y; the wheel over an axis zooms that axis
    range: { ...range }, full: { ...full }, plot: { l: x0, t: yTop, r: x1, b: yBottom }, logX: !!x.log, natural,
    zoomMode: stacked ? 'x' : 'xr',
    axisAt(mx, my) { const b = axisBands.find(q => mx >= q.a && mx <= q.b && my >= q.t && my <= q.bt); return b ? b.n : null; },
    /** The part of axis n in view { y0, y1 } and the fraction of its whole range at py. */
    axisPart(n2, py) { const ax = axes.get(n2); if (!ax) return null; const f = (ax.b - py) / ((ax.b - ax.t) || 1); return { ...ax.frac, at: ax.frac.y0 + f * (ax.frac.y1 - ax.frac.y0) }; },
    /** The value of every series nearest to an x (the fixed cursors A and B). */
    valuesAt(xv2) { const out = {}; for (const it of list) { const p = sampleAt(it, xv2, Infinity); if (p) out[it.se.name || ctx.t('value')] = p.y; } return out; },
    /** x value ↔ px, for the linked cursors. */
    pxOf: u => sx(u), xOf: px => fromX(px),
    /** The unit of every series's axis (the table, the CSV). */
    unitOf: se => specs.get(axisOfSeries(se, opts))?.unit ?? '',
  };
}
