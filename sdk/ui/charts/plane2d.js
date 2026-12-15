/**
 * A framed 2D plot for the scientific kinds of the SDK charts (control.js, spectrogram.js,
 * stats.js): a box with a linear or logarithmic axis on each side, ticks, grid (major and minor),
 * names of the axes, a clip path for the marks, and the zoomed view of charts.js.
 *
 *   const f = frame(ctx, { x: { min, max, log, label, unit, step }, y: { … }, square, zoom });
 *   f.X(v), f.Y(v): value → px (NaN where a log axis has no place);  f.fromX(px), f.fromY(px)
 *   f.marks: an SVG group clipped to the box;  f.layout(extra): the range/full/plot charts.js zooms
 *
 * Axis: min, max (the whole range, values), log (true: log10 scale, only values > 0), label, unit,
 *   k (an SI prefix: the labels are v / k, unit is then the prefixed one),
 * step (force the tick step: 45 for degrees…), fmt(v) (the text of a tick), ticks (false: none),
 * tickAt(a, b, count) (the ticks of an axis of its own, in axis units: the mel scale),
 * top/bottom/left/right: where the box sits (panels of Bode stack two frames).
 * The view (ctx.view, axis units: log10 on a log axis) zooms both axes, or x only (zoom: 'x').
 * square: one unit is as long on x as on y (pole-zero maps, Nyquist): the wider axis grows.
 */
import { niceTicks, logTicks, formatLog, formatNumber, decimalsOf, textWidth } from './scale.js';
import { s } from './kinds.js';

const crisp = v => Math.round(v) + 0.5;
let clips = 0;

/** Ticks of a linear axis with a forced step (degrees: 45, 90…). */
function stepTicks(a, b, step) {
  const out = [];
  for (let k = Math.ceil(a / step - 1e-9); k * step <= b + step * 1e-9 && out.length < 400; k++) out.push(Number((k * step).toPrecision(12)));
  return out;
}

/** A step of degrees for a span: 15, 30, 45, 90, 180 or 360. */
export function degreeStep(span, count) {
  const raw = Math.abs(span) / Math.max(1, count);
  return [15, 30, 45, 90, 180, 360, 720].find(s2 => s2 >= raw) ?? 1440;
}

/** The ticks of an axis between a and b (axis units): { ticks, minor, text(v) }. */
function ticksOf(ctx, ax, a, b, count) {
  if (ax.ticks === false) return { ticks: [], minor: [], text: () => '' };
  // an axis of its own (the mel scale of the spectrogram): its ticks in axis units
  if (typeof ax.tickAt === 'function') return { ticks: ax.tickAt(a, b, count), minor: [], text: ax.fmt ?? (v => formatNumber(v, ctx.lang)) };
  if (ax.log) {
    const lt = logTicks(10 ** a, 10 ** b, count, { fixedMin: 10 ** a, fixedMax: 10 ** b });
    return { ticks: lt.ticks, minor: lt.minor, text: ax.fmt ?? (v => formatLog(v, ctx.lang, ctx.opts.logLabels === 'pow' ? 'pow' : 'si')) };
  }
  if (ax.step === 'deg' || ax.step > 0) {
    const st = ax.step === 'deg' ? degreeStep(b - a, count) : ax.step;
    return { ticks: stepTicks(a, b, st), minor: [], text: ax.fmt ?? (v => formatNumber(v, ctx.lang, decimalsOf(st))) };
  }
  const nt = niceTicks(a, b, count, { fixedMin: a, fixedMax: b });
  // k: an SI prefix of the axis (options.prefix): labels in the prefixed unit
  const k = ax.k > 0 ? ax.k : 1;
  const d = decimalsOf(nt.step / k);
  return { ticks: nt.ticks, minor: [], text: ax.fmt ?? (v => formatNumber(v / k, ctx.lang, d)) };
}

const f = (log, v) => (log ? Math.log10(v) : v);
const inv = (log, u) => (log ? 10 ** u : u);

/** The whole range of an axis in axis units, safe (min < max, > 0 on a log axis). */
function unitsOf(ax) {
  let lo = ax.min, hi = ax.max;
  if (ax.log) {
    if (!(hi > 0) || !Number.isFinite(hi)) hi = 10;
    if (!(lo > 0) || !Number.isFinite(lo) || lo >= hi) lo = hi / 1000;
  } else {
    if (!Number.isFinite(lo) || !Number.isFinite(hi)) { lo = 0; hi = 1; }
    if (lo === hi) { const d = Math.abs(lo) * 0.1 || 1; lo -= d; hi += d; }
    if (lo > hi) [lo, hi] = [hi, lo];
  }
  return [f(ax.log, lo), f(ax.log, hi)];
}

export function frame(ctx, { x, y, square = false, zoom = 'xy', top = null, bottom = null, left = null, right = 14, xLabels = true, title = null, y0: band0 = 0, y1: band1 = ctx.h }) {
  const { g, w, font } = ctx;
  let [fx0, fx1] = unitsOf(x), [fy0, fy1] = unitsOf(y);
  const T = band0 + (top ?? (y.label || y.unit ? 22 : 10));
  const Bm = bottom ?? (xLabels ? (x.label || x.unit ? 38 : 24) : 8);
  // the left margin fits the widest label of the y axis (two passes: the ticks depend on the view)
  const ph = Math.max(20, band1 - T - Bm);
  let range, L, R, pw;
  const viewOf = (fr) => {
    const v = ctx.view;
    if (!v || !zoom) return fr;
    return zoom === 'x' ? { ...fr, x0: v.x0, x1: v.x1 } : { x0: v.x0, x1: v.x1, y0: v.y0, y1: v.y1 };
  };
  let full = { x0: fx0, x1: fx1, y0: fy0, y1: fy1 };
  let yt;
  L = left ?? 40;
  for (let pass = 0; pass < 2; pass++) {
    R = w - right;
    pw = Math.max(20, R - L);
    if (square && !x.log && !y.log) full = squareOf({ x0: fx0, x1: fx1, y0: fy0, y1: fy1 }, pw, ph);
    range = viewOf(full);
    if (square && ctx.view && zoom === 'xy') range = squareOf(range, pw, ph);
    yt = ticksOf(ctx, y, range.y0, range.y1, Math.max(2, Math.min(10, Math.floor(ph / 34))));
    if (left === null) L = Math.ceil(Math.max(0, ...yt.ticks.map(v => textWidth(yt.text(v), font)))) + 12;
  }
  // linked charts line up their boxes (ctx.align: the widest margins of the group, charts.js)
  const natural = { l: L, r: right };
  if (ctx.align) { L = Math.max(L, ctx.align.l); R = w - Math.max(right, ctx.align.r); pw = Math.max(20, R - L); }
  const B = T + ph;
  const sx = u => L + (u - range.x0) / ((range.x1 - range.x0) || 1) * pw;
  const sy = u => B - (u - range.y0) / ((range.y1 - range.y0) || 1) * ph;
  const X = v => (x.log && !(v > 0) ? NaN : sx(f(x.log, v)));
  const Y = v => (y.log && !(v > 0) ? NaN : sy(f(y.log, v)));
  const fromX = px => inv(x.log, range.x0 + (px - L) / (pw || 1) * (range.x1 - range.x0));
  const fromY = py => inv(y.log, range.y1 - (py - T) / (ph || 1) * (range.y1 - range.y0));
  const xt = ticksOf(ctx, x, range.x0, range.x1, Math.max(2, Math.min(12, Math.floor(pw / 70))));

  // grid, box, labels
  const grid = s('g', { class: 'grid' }, g);
  if (ctx.opts.grid !== false) {
    for (const v of xt.minor) s('line', { class: 'minor', x1: crisp(X(v)), x2: crisp(X(v)), y1: T, y2: B }, grid);
    for (const v of yt.minor) s('line', { class: 'minor', x1: L, x2: R, y1: crisp(Y(v)), y2: crisp(Y(v)) }, grid);
    for (const v of xt.ticks) s('line', { x1: crisp(X(v)), x2: crisp(X(v)), y1: T, y2: B }, grid);
    for (const v of yt.ticks) s('line', { x1: L, x2: R, y1: crisp(Y(v)), y2: crisp(Y(v)) }, grid);
  }
  s('rect', { class: 'frame', x: crisp(L) - 0.5, y: crisp(T) - 0.5, width: Math.max(0, pw), height: Math.max(0, ph) }, g);
  const yl = s('g', { class: 'yl' }, g);
  for (const v of yt.ticks) s('text', { x: L - 6, y: Y(v), 'text-anchor': 'end', dy: '0.32em', text: yt.text(v) }, yl);
  if (xLabels) {
    const xl = s('g', { class: 'xl' }, g);
    let lastRight = -Infinity;
    for (const v of xt.ticks) {
      const px = X(v), text = xt.text(v), tw = textWidth(text, font);
      if (px - tw / 2 < lastRight + 6 || px + tw / 2 > w) continue;
      s('text', { x: px, y: B + 14, 'text-anchor': 'middle', text }, xl);
      lastRight = px + tw / 2;
    }
    const xName = [x.label, x.unit ? `(${x.unit})` : ''].filter(Boolean).join(' ');
    if (xName) s('text', { class: 'al', x: (L + R) / 2, y: B + 30, 'text-anchor': 'middle', text: xName }, g);
  }
  const yName = [y.label, y.unit ? `(${y.unit})` : ''].filter(Boolean).join(' ');
  if (yName) s('text', { class: 'al', x: L, y: T - 7, 'text-anchor': 'start', text: yName }, g);
  if (title) s('text', { class: 'note', x: R, y: T - 7, 'text-anchor': 'end', text: title }, g);

  const id = `${ctx.clipId}p${++clips}`;
  s('rect', { x: L, y: T, width: Math.max(0, pw), height: Math.max(0, ph) }, s('clipPath', { id }, s('defs', {}, g)));
  const marks = s('g', { 'clip-path': `url(#${id})` }, g);
  return {
    L, T, R, B, pw, ph, X, Y, fromX, fromY, marks, range, full, xTicks: xt, yTicks: yt,
    /** Whether a px point is inside the box. */
    inside: (px, py) => px >= L - 1 && px <= R + 1 && py >= T - 1 && py <= B + 1,
    /** The fields charts.js needs to zoom (merged into the layout of the kind). */
    zoomLayout: () => ({ range: { ...range }, full: { ...full }, plot: { l: L, t: T, r: R, b: B }, logX: !!x.log, logY: !!y.log, natural }),
  };
}

/** The left margin that fits the labels of several y axes (panels that share x line up). */
export function leftMargin(ctx, axes, ph = 200) {
  let m = 0;
  for (const ax of axes) {
    const [a, b] = unitsOf(ax);
    const t = ticksOf(ctx, ax, a, b, Math.max(2, Math.min(10, Math.floor(ph / 34))));
    for (const v of t.ticks) m = Math.max(m, textWidth(t.text(v), ctx.font));
  }
  return Math.ceil(m) + 12;
}

/** One unit as long on x as on y: the axis with fewer px per unit grows around its centre. */
export function squareOf(r, pw, ph) {
  const u = Math.max((r.x1 - r.x0) / pw, (r.y1 - r.y0) / ph);
  const cx = (r.x0 + r.x1) / 2, cy = (r.y0 + r.y1) / 2;
  return { x0: cx - u * pw / 2, x1: cx + u * pw / 2, y0: cy - u * ph / 2, y1: cy + u * ph / 2 };
}

/** An SVG path through points [[px, py], …], broken where a point is not finite. */
export function pathThrough(pts) {
  let d = '', open = false;
  for (const [a, b] of pts) {
    if (!Number.isFinite(a) || !Number.isFinite(b)) { open = false; continue; }
    // far points are pulled in: SVG does not like huge numbers
    const pa = Math.max(-1e6, Math.min(1e6, a)), pb = Math.max(-1e6, Math.min(1e6, b));
    d += `${open ? 'L' : 'M'}${pa.toFixed(1)} ${pb.toFixed(1)}`;
    open = true;
  }
  return d;
}

/** The nearest of a list of px points [{ x, y, … }] to (mx, my) within r px: its index, or -1. */
export function nearestPoint(list, mx, my, r = 24) {
  let best = -1, bd = r * r;
  list.forEach((it, i) => { const d = (it.x - mx) ** 2 + (it.y - my) ** 2; if (d < bd) { bd = d; best = i; } });
  return best;
}
