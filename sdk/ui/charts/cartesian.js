/**
 * The cartesian plane of the SDK charts (kind 'cartesian'): points (x, y) on one, two or four
 * quadrants with the origin 0, a maximum per axis (−max … +max), a locked or automatic scale, zoom,
 * and a style per series. Axes, grid and labels are SVG (ctx.g); points and lines go on a canvas
 * (ctx.layer()), which keeps thousands of points and the zoom smooth.
 *
 * Options (besides the common ones):
 *   quadrants  '4' (all, default) | '1' (I) | '12' (I and II: y ≥ 0) | '14' (I and IV: x ≥ 0) |
 *              'auto' (the smallest of these that holds every point)
 *   locked     true: the axes go to maxX / maxY, points beyond go out of the plot;
 *              false (default): the axes fit the points, in round steps (1, 2, 5 × 10^n)
 *   maxX, maxY the maximum of each axis (10); with the scale not locked, the size of an empty chart
 *   square     the same scale on both axes (a circle stays a circle)
 *   xLabel, yLabel, xUnit, unit (y)   the names and units of the axes
 *   grid       (true)   outMarks: a little triangle on the edge where a point went out (false)
 *   zoom       (true) mouse wheel, drag, Shift+drag, double click, + − 0 (charts.js does it)
 *   styles     a style per series: [style, …] by index or { <name>: style }:
 *     points (true), size (3), line 'none' | 'straight' (default) | 'smooth', width (2),
 *     order 'arrival' (default) | 'x', color (a CSS colour, else the palette's),
 *     paint 'uniform' (default) | 'value' | 'position', from, to (the gradient's colours),
 *     on 'points' | 'line' | 'both' (default),
 *     paint 'value':    by 'dist' (from the origin, default) | 'x' | 'y' (absolute) | 'z' | 'age',
 *                       gradMax (empty: the largest of the series)
 *     paint 'position': shape 'circle' (from 0, default) | 'hAxes' | 'vAxes' (from the axes) |
 *                       'hEdges' | 'vEdges' (from edge to edge), background (show it faintly)
 * The gradient of 'position' belongs to the axes (their full range, not the zoomed view): a point
 * keeps its colour when zoomed.
 */
import { niceTicks, logTicks, formatLog, axisScale, decimalsOf, formatNumber, withUnit, textWidth } from './scale.js';
import { finite, toNumber, safeColor } from './data.js';
import { nonPositiveText } from './kinds.js';

export const QUADRANTS = Object.freeze(['4', '1', '12', '14', 'auto']);
const LINES = new Set(['none', 'straight', 'smooth']);
const PAINTS = new Set(['uniform', 'value', 'position']);
const BYS = new Set(['dist', 'x', 'y', 'z', 'age']);
const SHAPES = new Set(['circle', 'hAxes', 'vAxes', 'hEdges', 'vEdges']);
const ONS = new Set(['points', 'line', 'both']);
const DEFAULT_FROM = '#2a78d6', DEFAULT_TO = '#e34948';
const LIMIT = 1e7;   // pixels: far points are drawn at most this far (the canvas does not like huge numbers)

/** A style for a series, every field checked (anything wrong becomes the default). */
export function cartesianStyle(raw) {
  const r = raw && typeof raw === 'object' ? raw : {};
  const num = (v, d, lo, hi) => { const n = toNumber(v); return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d; };
  const gm = toNumber(r.gradMax);
  return {
    points: r.points !== false,
    size: num(r.size, 3, 1, 12),
    line: LINES.has(r.line) ? r.line : 'straight',
    width: num(r.width, 2, 0.5, 12),
    order: r.order === 'x' ? 'x' : 'arrival',
    color: safeColor(r.color) ?? null,
    paint: PAINTS.has(r.paint) ? r.paint : 'uniform',
    from: safeColor(r.from) ?? DEFAULT_FROM,
    to: safeColor(r.to) ?? DEFAULT_TO,
    on: ONS.has(r.on) ? r.on : 'both',
    by: BYS.has(r.by) ? r.by : 'dist',
    gradMax: Number.isFinite(gm) && gm > 0 ? gm : null,
    shape: SHAPES.has(r.shape) ? r.shape : 'circle',
    background: r.background === true,
  };
}

/** The «nice» number at or above v: 1, 2, 5 × 10^n. */
export function niceCeil(v) {
  if (!(v > 0) || !Number.isFinite(v)) return 1;
  const pow = 10 ** Math.floor(Math.log10(v));
  const f = v / pow;
  return (f <= 1 + 1e-9 ? 1 : f <= 2 + 1e-9 ? 2 : f <= 5 + 1e-9 ? 5 : 10) * pow;
}

/** The quadrants 'auto' stands for, from the signs of the points. */
export function autoQuadrants(points) {
  let negX = false, negY = false;
  for (const p of points) { if (p.x < 0) negX = true; if (p.y < 0) negY = true; }
  return negX && negY ? '4' : negX ? '12' : negY ? '14' : '1';
}

/**
 * The full range of the axes (no zoom): { x0, x1, y0, y1, quadrants }. points: the finite ones of
 * the visible series. With square, pw/ph (plot size in px) widen one axis to the same scale.
 */
export function fullRange(points, opts, pw = 0, ph = 0, xs = LINEAR, ys = LINEAR) {
  let q = QUADRANTS.includes(String(opts.quadrants)) ? String(opts.quadrants) : '4';
  if (q === 'auto') q = autoQuadrants(points);
  // a logarithmic axis has no 0 and no negative side: only its positive half is shown
  const negX = !xs.log && (q === '4' || q === '12'), negY = !ys.log && (q === '4' || q === '14');
  if (xs.log || ys.log) q = negX ? '12' : negY ? '14' : '1';
  const setX = toNumber(opts.maxX), setY = toNumber(opts.maxY);
  let mx = setX > 0 ? setX : 10, my = setY > 0 ? setY : 10;
  if (!opts.locked) {
    // the points the quadrants show decide the scale; the others stay out
    let ax = 0, ay = 0, any = false;
    for (const p of points) {
      if ((!negX && p.x < 0) || (!negY && p.y < 0)) continue;
      any = true;
      ax = Math.max(ax, Math.abs(p.x)); ay = Math.max(ay, Math.abs(p.y));
    }
    if (any) { mx = niceCeil(ax); my = niceCeil(ay); }
  }
  const square = opts.square && !xs.log && !ys.log;
  if (square && !opts.locked) mx = my = Math.max(mx, my);
  const [x0, x1] = xs.log ? logRange(points, 'x', setX, toNumber(opts.minX), opts.locked) : [negX ? -mx : 0, mx];
  const [y0, y1] = ys.log ? logRange(points, 'y', setY, toNumber(opts.minY), opts.locked) : [negY ? -my : 0, my];
  const r = { x0, x1, y0, y1, quadrants: q };
  return square && pw > 0 && ph > 0 ? squared(r, pw, ph, true) : r;
}

const LINEAR = axisScale(false);

/**
 * A logarithmic axis in axis units [log10(lo), log10(hi)]: locked from the minimum (empty: three
 * decades under the maximum) to the maximum; otherwise the whole decades around the points.
 */
function logRange(points, key, set, setMin, locked) {
  let hi = set > 0 ? set : 10, lo = setMin > 0 && setMin < hi ? setMin : hi / 1000;
  if (!locked) {
    let a = Infinity, b = -Infinity;
    for (const p of points) { const v = p[key]; if (v > 0) { if (v < a) a = v; if (v > b) b = v; } }
    if (a <= b) {
      lo = 10 ** Math.floor(Math.log10(a) + 1e-9);
      hi = 10 ** Math.ceil(Math.log10(b) - 1e-9);
      if (hi <= lo) hi = lo * 10;
    }
  }
  return [Math.log10(lo), Math.log10(hi)];
}

/** One unit is as long on x as on y: the axis with fewer px per unit gets wider. */
export function squared(r, pw, ph, anchored) {
  const u = Math.max((r.x1 - r.x0) / pw, (r.y1 - r.y0) / ph);
  const fit = (lo, hi, span) => {
    if (anchored && lo === 0) return [0, span];
    if (anchored && hi === 0) return [-span, 0];
    const c = (lo + hi) / 2;
    return [c - span / 2, c + span / 2];
  };
  const [x0, x1] = fit(r.x0, r.x1, u * pw);
  const [y0, y1] = fit(r.y0, r.y1, u * ph);
  return { ...r, x0, x1, y0, y1 };
}

/** Where 0 … 1 of a gradient a point is: value (data) or position (axes) gradients. */
export function gradientT(st, p, i, n, full, vmax) {
  let t;
  if (st.paint === 'position') {
    const ax = full.x1 || 1, ay = full.y1 || 1;
    switch (st.shape) {
      case 'hAxes': t = Math.abs(p.x) / ax; break;
      case 'vAxes': t = Math.abs(p.y) / ay; break;
      case 'hEdges': t = (p.x - full.x0) / ((full.x1 - full.x0) || 1); break;
      case 'vEdges': t = (p.y - full.y0) / ((full.y1 - full.y0) || 1); break;
      default: t = Math.hypot(p.x / ax, p.y / ay);
    }
  } else if (st.by === 'age') t = n > 1 ? i / (n - 1) : 1;
  else t = valueOf(st.by, p) / (vmax || 1);
  return Number.isFinite(t) ? Math.max(0, Math.min(1, t)) : 0;
}

function valueOf(by, p) {
  if (by === 'x') return Math.abs(p.x);
  if (by === 'y') return Math.abs(p.y);
  if (by === 'z') return finite(p.z) ? Math.max(0, p.z) : 0;
  return Math.hypot(p.x, p.y);
}

/** rgb() of a CSS colour as numbers [r, g, b] (the colour must be resolved by the browser first). */
function rgbOf(css) {
  const m = /rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/.exec(css ?? '');
  if (m) return [Number(m[1]), Number(m[2]), Number(m[3])];
  const hx = /^#([0-9a-f]{6})$/i.exec(css ?? '');
  if (hx) return [0, 2, 4].map(k => parseInt(hx[1].slice(k, k + 2), 16));
  return [136, 136, 136];
}
const mixer = (a, b) => { const A = rgbOf(a), B = rgbOf(b); return t => `rgb(${A.map((v, k) => Math.round(v + (B[k] - v) * t)).join(',')})`; };

/** Bézier control points of a centripetal Catmull-Rom segment p1 → p2 (pixels). */
function catmull(p0, p1, p2, p3) {
  const d = (a, b) => Math.sqrt(Math.hypot(b[0] - a[0], b[1] - a[1]));
  const d1 = d(p0, p1), d2 = d(p1, p2), d3 = d(p2, p3);
  const c = (k) => {
    if (k === 1) {
      if (d1 < 1e-6 || d2 < 1e-6) return p1;
      const a = d1 * d1, b = d2 * d2, den = 3 * d1 * (d1 + d2);
      return [0, 1].map(j => (a * p2[j] - b * p0[j] + (2 * a + 3 * d1 * d2 + b) * p1[j]) / den);
    }
    if (d3 < 1e-6 || d2 < 1e-6) return p2;
    const a = d3 * d3, b = d2 * d2, den = 3 * d3 * (d3 + d2);
    return [0, 1].map(j => (a * p1[j] - b * p3[j] + (2 * a + 3 * d3 * d2 + b) * p2[j]) / den);
  };
  return [c(1), c(2)];
}
const bez = (a, b, c, d, t) => { const u = 1 - t; return [0, 1].map(j => u * u * u * a[j] + 3 * u * u * t * b[j] + 3 * u * t * t * c[j] + t * t * t * d[j]); };

export function cartesian(ctx) {
  const { g, w, h, opts, series, font } = ctx;
  const S = (tag, attrs, parent) => ctx.svg(tag, attrs, parent);
  // scales: linear, or logarithmic (xScale / yScale 'log'): ranges, views and zoom work in axis
  // units (log10 of the value), the points and the ticks keep their values
  const xs = axisScale(opts.xScale === 'log'), ys = axisScale(opts.yScale === 'log');
  let dropped = 0;
  const styled = series.map(se => {
    const st = cartesianStyle(ctx.styleOf(se));
    const color = st.color ?? se.color;
    // arrival order (the points of a chart of this kind are never sorted), x order for a function
    const pts = se.points.map((p, i) => ({ x: p.x, y: p.y, z: p.z, i, se }));
    const ok = pts.filter(p => finite(p.x) && finite(p.y));
    const placed = ok.filter(p => xs.ok(p.x) && ys.ok(p.y));
    dropped += ok.length - placed.length;
    return { se, st, color, pts, ok: placed };
  });
  const all = styled.flatMap(s => s.ok);
  const logLabels = opts.logLabels === 'pow' ? 'pow' : 'si';
  /** The ticks of an axis between a and b (axis units): { ticks, minor (values), pos(v), text(v), step }. */
  const ticksOf = (sc, a, b, count, dec) => {
    if (sc.log) {
      const lt = logTicks(10 ** a, 10 ** b, count, { fixedMin: 10 ** a, fixedMax: 10 ** b });
      return { ticks: lt.ticks, minor: lt.minor, pos: sc.f, text: v => formatLog(v, ctx.lang, logLabels), step: lt.step };
    }
    const nt = niceTicks(a, b, count, { fixedMin: a, fixedMax: b });
    const d = dec ?? decimalsOf(nt.step);
    return { ticks: nt.ticks, minor: [], pos: v => v, text: v => formatNumber(v, ctx.lang, d), step: nt.step };
  };

  // ---------------------------------------------------------------- scale and layout
  const xDec = Number.isInteger(ctx.decimals) ? ctx.decimals : null;
  const right = 18, top = 18;
  const probe = fullRange(all, opts, 0, 0, xs, ys);
  // margins depend on where the axes cross, which depends on the margins: two passes are enough
  let left = 12, bottom = 10, full = probe, range = probe, pw = 0, ph = 0, yt, xt;
  for (let pass = 0; pass < 2; pass++) {
    pw = Math.max(20, w - left - right); ph = Math.max(20, h - top - bottom);
    full = fullRange(all, opts, pw, ph, xs, ys);
    const square = opts.square && !xs.log && !ys.log;
    range = ctx.view ? (square ? squared(ctx.view, pw, ph, false) : ctx.view) : full;
    yt = ticksOf(ys, range.y0, range.y1, Math.max(2, Math.min(10, Math.floor(ph / 38))));
    xt = ticksOf(xs, range.x0, range.x1, Math.max(2, Math.min(12, Math.floor(pw / 70))));
    const labelW = Math.ceil(Math.max(0, ...yt.ticks.map(v => textWidth(yt.text(v), font))));
    const ox = xs.log ? 0 : range.x0 < 0 && range.x1 > 0 ? (0 - range.x0) / (range.x1 - range.x0) * pw : range.x0 >= 0 ? 0 : pw;
    left = Math.max(12, labelW + 14 - ox);
    const oy = ys.log ? ph : range.y0 < 0 && range.y1 > 0 ? (range.y1 - 0) / (range.y1 - range.y0) * ph : range.y0 >= 0 ? ph : 0;
    bottom = Math.max(10, 24 - (ph - oy));
  }
  const L = left, T = top, R = L + pw, B = T + ph;
  // sx, sy: axis units → px;  X, Y: values → px
  const sx = x => L + (x - range.x0) / ((range.x1 - range.x0) || 1) * pw;
  const sy = y => B - (y - range.y0) / ((range.y1 - range.y0) || 1) * ph;
  const X = v => sx(xs.f(v)), Y = v => sy(ys.f(v));
  const cx = x => Math.max(-LIMIT, Math.min(LIMIT, X(x))), cy = y => Math.max(-LIMIT, Math.min(LIMIT, Y(y)));
  const crisp = v => Math.round(v) + 0.5;
  // the whole range in values (gradients on the position are tied to it)
  const fullV = { x0: xs.inv(full.x0), x1: xs.inv(full.x1), y0: ys.inv(full.y0), y1: ys.inv(full.y1) };

  // ---------------------------------------------------------------- grid, axes, labels (SVG)
  // where the y axis stands (x = 0, else an edge; a log x has no 0: the left edge), and the x axis
  const axX = xs.log ? L : range.x0 <= 0 && range.x1 >= 0 ? sx(0) : range.x0 > 0 ? L : R;
  const axY = ys.log ? B : range.y0 <= 0 && range.y1 >= 0 ? sy(0) : range.y0 > 0 ? B : T;
  const zeroX = !xs.log && axX === sx(0), zeroY = !ys.log && axY === sy(0);
  if (opts.grid !== false) {
    const grid = S('g', { class: 'grid' }, g);
    for (const v of xt.minor) S('line', { class: 'minor', x1: crisp(X(v)), x2: crisp(X(v)), y1: T, y2: B }, grid);
    for (const v of yt.minor) S('line', { class: 'minor', x1: L, x2: R, y1: crisp(Y(v)), y2: crisp(Y(v)) }, grid);
    for (const v of xt.ticks) if (v !== 0 || !zeroX) S('line', { x1: crisp(X(v)), x2: crisp(X(v)), y1: T, y2: B }, grid);
    for (const v of yt.ticks) if (v !== 0 || !zeroY) S('line', { x1: L, x2: R, y1: crisp(Y(v)), y2: crisp(Y(v)) }, grid);
    S('rect', { x: L + 0.5, y: T + 0.5, width: Math.max(0, pw - 1), height: Math.max(0, ph - 1) }, grid).setAttribute('fill', 'none');
  }
  const axes = S('g', { class: 'axes' }, g);
  S('line', { class: 'base', x1: L, x2: R + 8, y1: crisp(axY), y2: crisp(axY) }, axes);
  S('line', { class: 'base', x1: crisp(axX), x2: crisp(axX), y1: B, y2: T - 8 }, axes);
  S('path', { class: 'arrow', d: `M${R + 12} ${crisp(axY)} l-7 -3.5 v7 z` }, axes);
  S('path', { class: 'arrow', d: `M${crisp(axX)} ${T - 12} l-3.5 7 h7 z` }, axes);
  const xl = S('g', { class: 'xl' }, g), yl = S('g', { class: 'yl' }, g);
  const origin = zeroX && zeroY;
  let lastRight = -Infinity;
  const xLabelY = Math.min(axY + 14, B + 15);
  for (const v of xt.ticks) {
    if (v === 0 && origin) continue;
    const x = X(v), text = xt.text(v), tw = textWidth(text, font);
    if (x - tw / 2 < lastRight + 6 || x + tw / 2 > R + 10) continue;
    S('line', { class: 'base', x1: crisp(x), x2: crisp(x), y1: axY - 3, y2: axY + 3 }, axes);
    S('text', { x, y: xLabelY, 'text-anchor': 'middle', text }, xl);
    lastRight = x + tw / 2;
  }
  for (const v of yt.ticks) {
    if (v === 0 && origin) continue;
    const y = Y(v);
    S('line', { class: 'base', x1: axX - 3, x2: axX + 3, y1: crisp(y), y2: crisp(y) }, axes);
    S('text', { x: axX - 6, y, 'text-anchor': 'end', dy: '0.32em', text: yt.text(v) }, yl);
  }
  if (dropped) S('text', { class: 'note', x: R, y: 8, 'text-anchor': 'end', dy: '0.32em', text: nonPositiveText(ctx, dropped) }, g);
  if (origin) S('text', { x: axX - 5, y: axY + 13, 'text-anchor': 'end', text: '0' }, xl);
  const xName = [opts.xLabel, opts.xUnit ? `(${opts.xUnit})` : ''].filter(Boolean).join(' ');
  const yName = [opts.yLabel, opts.unit ? `(${opts.unit})` : ''].filter(Boolean).join(' ');
  if (xName) S('text', { class: 'al', x: R - 2, y: axY > T + 16 ? axY - 7 : axY + 26, 'text-anchor': 'end', text: xName }, g);
  if (yName) S('text', { class: 'al', x: axX + 8, y: T - 4, 'text-anchor': 'start', text: yName }, g);

  // ---------------------------------------------------------------- the marks (canvas)
  const c = ctx.layer();
  const color = css => ctx.resolve(css);
  // the edges the marks may reach: a locked scale cuts exactly at the axes' ends
  const maxSize = Math.max(0, ...styled.map(s => (s.st.points ? s.st.size : 0)));
  const pad = opts.locked || ctx.view ? 0 : maxSize + 2;
  c.save();
  c.beginPath();
  c.rect(L - pad, T - pad, pw + pad * 2, ph + pad * 2);
  c.clip();

  // a position gradient shown faintly behind: the first series that asks for it
  const bg = xs.log || ys.log ? null : styled.find(s => s.st.paint === 'position' && s.st.background);
  if (bg) {
    const f = color(bg.st.from), t = color(bg.st.to);
    c.globalAlpha = 0.18;
    c.fillStyle = fieldPaint(c, bg.st.shape, f, t, full, sx, sy);
    if (bg.st.shape === 'circle') {
      // an ellipse through the two maxima: drawn in a space scaled to it
      const rx = Math.abs(sx(full.x1) - sx(0)) || 1, ry = Math.abs(sy(0) - sy(full.y1)) || 1;
      c.save();
      c.translate(sx(0), sy(0));
      c.scale(rx, ry);
      const gr = c.createRadialGradient(0, 0, 0, 0, 0, 1);
      gr.addColorStop(0, f); gr.addColorStop(1, t);
      c.fillStyle = gr;
      c.fillRect((L - sx(0)) / rx, (T - sy(0)) / ry, pw / rx, ph / ry);
      c.restore();
    } else c.fillRect(L, T, pw, ph);
    c.globalAlpha = 1;
  }

  const hits = [];
  for (const s of styled) {
    const { st } = s;
    const base = color(s.color);
    const n = s.pts.length;
    const vmax = st.paint === 'value' && st.by !== 'age' ? (st.gradMax ?? Math.max(0, ...s.ok.map(p => valueOf(st.by, p)))) : 0;
    const mix = st.paint === 'uniform' ? null : mixer(color(st.from), color(st.to));
    const tOf = p => gradientT(st, p, p.i, n, fullV, vmax);
    const lineGrad = mix && st.on !== 'points';
    const pointGrad = mix && st.on !== 'line';
    // the line: runs of valid points, broken by the invalid ones
    if (st.line !== 'none') {
      const ordered = st.order === 'x' ? [...s.pts].sort((a, b) => (finite(a.x) ? a.x : Infinity) - (finite(b.x) ? b.x : Infinity)) : s.pts;
      const runs = [];
      let run = [];
      for (const p of ordered) {
        if (finite(p.x) && finite(p.y)) run.push(p);
        else if (run.length) { runs.push(run); run = []; }
      }
      if (run.length) runs.push(run);
      c.lineWidth = st.width; c.lineJoin = 'round'; c.lineCap = 'round';
      if (s.se.dash) c.setLineDash([6, 3]); else c.setLineDash([]);
      for (const r of runs) {
        if (r.length < 2) continue;
        const px = r.map(p => [cx(p.x), cy(p.y)]);
        const segs = [];   // [a, c1, c2, b] in px, p of a and b
        for (let k = 0; k < r.length - 1; k++) {
          const a = px[k], b = px[k + 1];
          if (st.line === 'smooth') { const [c1, c2] = catmull(px[k - 1] ?? a, a, b, px[k + 2] ?? b); segs.push([a, c1, c2, b, r[k], r[k + 1]]); }
          else segs.push([a, a, b, b, r[k], r[k + 1]]);
        }
        if (!lineGrad) {
          c.strokeStyle = base;
          c.beginPath();
          c.moveTo(px[0][0], px[0][1]);
          for (const [, c1, c2, b] of segs) { if (st.line === 'smooth') c.bezierCurveTo(c1[0], c1[1], c2[0], c2[1], b[0], b[1]); else c.lineTo(b[0], b[1]); }
          c.stroke();
          continue;
        }
        // a gradient along the line: short pieces, each with its colour
        for (const [a, c1, c2, b, pa, pb] of segs) {
          const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
          const m = Math.max(1, Math.min(64, Math.ceil(len / 6)));
          const ta = tOf(pa), tb = tOf(pb);
          let prev = a;
          for (let j = 1; j <= m; j++) {
            const u = j / m;
            const q = st.line === 'smooth' ? bez(a, c1, c2, b, u) : [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
            let tt;
            if (st.paint === 'position') {
              const mid = [(prev[0] + q[0]) / 2, (prev[1] + q[1]) / 2];
              tt = gradientT(st, { x: xs.inv(range.x0 + (mid[0] - L) / pw * (range.x1 - range.x0)), y: ys.inv(range.y1 - (mid[1] - T) / ph * (range.y1 - range.y0)) }, 0, 1, fullV, 0);
            } else tt = ta + (tb - ta) * (u - 0.5 / m);
            c.strokeStyle = mix(tt);
            c.beginPath();
            c.moveTo(prev[0], prev[1]);
            c.lineTo(q[0], q[1]);
            c.stroke();
            prev = q;
          }
        }
      }
      c.setLineDash([]);
    }
    // the points
    for (const p of s.ok) {
      const x = cx(p.x), y = cy(p.y);
      const inside = x >= L - pad && x <= R + pad && y >= T - pad && y <= B + pad;
      if (inside) hits.push({ p, s, x, y });
      if (!st.points || !inside) continue;
      c.fillStyle = pointGrad ? mix(tOf(p)) : base;
      c.beginPath();
      c.arc(x, y, st.size, 0, Math.PI * 2);
      c.fill();
      c.lineWidth = 1;
      c.strokeStyle = ctx.resolve('var(--lui-chart-gap)');
      c.stroke();
    }
  }
  c.restore();

  // points that went out: a little triangle on the edge, towards them
  if (opts.outMarks) {
    for (const s of styled) {
      const seen = new Set();
      // out means at or past the maximum: a gradient's end colour
      c.fillStyle = color(s.st.paint === 'uniform' ? s.color : s.st.to);
      for (const p of s.ok) {
        const x = X(p.x), y = Y(p.y);
        if (x >= L && x <= R && y >= T && y <= B) continue;
        const ex = Math.max(L + 4, Math.min(R - 4, x)), ey = Math.max(T + 4, Math.min(B - 4, y));
        const key = `${Math.round(ex / 10)}:${Math.round(ey / 10)}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const ang = Math.atan2(y - ey, x - ex);
        c.save();
        c.translate(ex, ey);
        c.rotate(ang);
        c.beginPath(); c.moveTo(5, 0); c.lineTo(-3, -4.5); c.lineTo(-3, 4.5); c.closePath(); c.fill();
        c.restore();
      }
    }
  }

  // ---------------------------------------------------------------- tooltip, pick, keyboard
  hits.sort((a, b) => a.p.x - b.p.x || a.p.y - b.p.y);
  const xText = v => withUnit(formatNumber(v, ctx.lang, xDec), opts.xUnit ?? '');
  const empty = !all.length;
  if (empty) S('text', { x: (L + R) / 2, y: (T + B) / 2, class: 'empty', 'text-anchor': 'middle', dy: '0.32em', text: ctx.t('empty') }, g);
  return {
    size: hits.length,
    empty,
    range: { x0: range.x0, x1: range.x1, y0: range.y0, y1: range.y1 },
    full: { x0: full.x0, x1: full.x1, y0: full.y0, y1: full.y1 },
    plot: { l: L, t: T, r: R, b: B },
    // range, full and the zoomed view are in axis units: log10 of the value on a logarithmic axis
    logX: xs.log, logY: ys.log,
    at: i => {
      const { p, s, x, y } = hits[i];
      const st = s.st;
      const dot = st.paint !== 'uniform' && st.on !== 'line'
        ? mixer(color(st.from), color(st.to))(gradientT(st, p, p.i, s.pts.length, fullV, st.paint === 'value' && st.by !== 'age' ? (st.gradMax ?? Math.max(0, ...s.ok.map(q => valueOf(st.by, q)))) : 0))
        : color(s.color);
      return {
        x, y, dots: [{ x, y, color: dot, r: st.size + 3 }], title: s.se.name || ctx.t('point'),
        rows: [{ name: 'x', value: xText(p.x) }, { name: 'y', value: ctx.fmt(p.y) }, ...(finite(p.z) ? [{ name: 'z', value: formatNumber(p.z, ctx.lang, xDec) }] : [])],
        pick: { series: s.se.name, x: p.x, y: p.y, ...(finite(p.z) && { z: p.z }), index: i },
      };
    },
    hit(mx, my) {
      let best = -1, bd = 24 * 24;
      hits.forEach((it, i) => { const d = (it.x - mx) ** 2 + (it.y - my) ** 2; if (d < bd) { bd = d; best = i; } });
      return best;
    },
  };
}

/** The canvas paint of a linear position gradient (the circle is drawn apart, as an ellipse). */
function fieldPaint(c, shape, from, to, full, sx, sy) {
  let gr;
  if (shape === 'hAxes') { gr = c.createLinearGradient(sx(-full.x1), 0, sx(full.x1), 0); gr.addColorStop(0, to); gr.addColorStop(0.5, from); gr.addColorStop(1, to); return gr; }
  if (shape === 'vAxes') { gr = c.createLinearGradient(0, sy(-full.y1), 0, sy(full.y1)); gr.addColorStop(0, to); gr.addColorStop(0.5, from); gr.addColorStop(1, to); return gr; }
  if (shape === 'hEdges') gr = c.createLinearGradient(sx(full.x0), 0, sx(full.x1), 0);
  else if (shape === 'vEdges') gr = c.createLinearGradient(0, sy(full.y0), 0, sy(full.y1));
  else return from;
  gr.addColorStop(0, from); gr.addColorStop(1, to);
  return gr;
}
cartesian.canvas = true;
cartesian.zoom = true;
