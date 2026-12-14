/**
 * The 3D kinds of the SDK charts, on the canvas of charts.js with the view of charts/view3d.js:
 *
 *   surface3d  a quantity of two variables z = f(x, y) on a grid (MATLAB surf, mesh, surfc):
 *              faces coloured by height, a wire net, or both; level lines on the floor; light;
 *              points { x, y, z } shown over it (the measures a surface was made from)
 *   bar3d      a table of numbers as bars (bar3): colour by height, along the bar, or by row
 *   line3d     paths in space (plot3, scatter3): one per series, points added one at a time
 *   waterfall  curves one behind the other (spectra over time): the shape of the spectrogram
 *
 * Data (charts/grids.js): a grid { x, y, z } or a matrix; points [{ x, y, z }] or
 * { x: [], y: [], z: [] }; several named series as a list or an object name → data.
 * Options: colormap (viridis, the others of colormaps.js), colorbar (true), min, max (z: the
 * axis and the colours), xLabel, yLabel, zLabel, xUnit, yUnit, unit (z), decimals, grid (true),
 * boxHeight (0.75: the height of the box against its side), view { az, el, zoom } (the first view;
 * charts.js turns it with the mouse, the wheel, the arrows and + − 0; rotate: false keeps it);
 *   surface3d: faces ('both' | 'filled' | 'wire'), contour (false: level lines on the floor),
 *     levels (10 or a list), light (false)
 *   bar3d: barColor ('height' | 'gradient' | 'row'), barWidth (0.8), barValues (false)
 *   line3d: colorBy ('series' | 'time' | 'z'), markers (false), shadow (true), equal (false: the
 *     same scale on x, y and z), maxPoints (per series)
 *   waterfall: lineColor ('value' | 'slice' | 'uniform'), slices (60: kept when columns arrive)
 * A grid larger than 250 × 250 is drawn with every k-th row and column (a note says so); while
 * the view turns, a large surface is drawn coarser and whole again when it stops.
 */
import { niceTicks, formatNumber } from './scale.js';
import { finite, toNumber } from './data.js';
import { s } from './kinds.js';
import { COLORMAPS, lutOf, drawColorbar } from './colormaps.js';
import { projector, drawBox, axisRange, insidePolygon } from './view3d.js';
import { gridOf, points3Of, itemsOf, limitGrid, extentOf, levelSegments, levelsOf } from './grids.js';

const MAX_SIDE = 250;          // nodes per side drawn in 3D
const MOVING_QUADS = 5000;     // quads drawn while the view turns
const HIT_NODES = 20000;       // nodes looked at for the tooltip

const cmapOf = o => (COLORMAPS.includes(o.colormap) ? o.colormap : 'viridis');
const num = (v, d) => { const n = toNumber(v); return Number.isFinite(n) ? n : d; };
const decimals = ctx => (ctx.decimals ?? null);
const fmtv = (ctx, v) => (finite(v) ? formatNumber(Number(v.toPrecision(6)), ctx.lang, decimals(ctx)) : '—');
const unitText = (text, unit) => (unit ? `${text} ${unit}` : text);

function empty(ctx) {
  s('text', { x: ctx.w / 2, y: ctx.h / 2, class: 'empty', 'text-anchor': 'middle', dy: '0.32em', text: ctx.t('empty') }, ctx.g);
  ctx.layer();
  return { size: 0 };
}

function lookOf(ctx) {
  return {
    ink: ctx.resolve('var(--lui-chart-label)'), grid: ctx.resolve('var(--lui-chart-grid)'), axis: ctx.resolve('var(--lui-chart-axis)'),
    pane: ctx.resolve('color-mix(in srgb, var(--lui-chart-grid) 40%, var(--lui-chart-bg))'), bg: ctx.resolve('var(--lui-chart-bg)'),
    font: ctx.font, lang: ctx.lang, gridLines: ctx.opts.grid !== false,
  };
}

/** A note at the top left of the drawing (a grid drawn coarser). */
function note(g2, lk, text) {
  g2.save(); g2.font = lk.font; g2.fillStyle = lk.ink; g2.textAlign = 'left'; g2.textBaseline = 'top'; g2.fillText(text, 6, 4); g2.restore();
}

const boxHeightOf = o => Math.max(0.2, Math.min(2, num(o.boxHeight, 0.75)));
const rgbOf = (lut, t, k = 1) => { const i = Math.round(Math.max(0, Math.min(1, Number.isFinite(t) ? t : 0)) * 255) * 3; return `rgb(${Math.round(lut[i] * k)},${Math.round(lut[i + 1] * k)},${Math.round(lut[i + 2] * k)})`; };
const rangeOf = (lo, hi, opts) => {
  const mn = toNumber(opts.min), mx = toNumber(opts.max);
  return axisRange(Number.isFinite(mn) ? mn : lo, Number.isFinite(mx) ? mx : hi);
};
const extend = (r, v) => { if (Number.isFinite(v)) { if (v < r[0]) r[0] = v; if (v > r[1]) r[1] = v; } };

/** The nearest of the screen nodes [px, py, depth, …] within 12 px; among close ones the front one. */
function nearestNode(nodes, mx, my) {
  let best = null, bd = 144;
  for (const nd of nodes) {
    const d = (nd[0] - mx) ** 2 + (nd[1] - my) ** 2;
    if (d < bd - 9 || (d < bd + 9 && best && nd[2] < best[2])) { if (d < bd) bd = d; best = nd; }
  }
  return best;
}

// ---------------------------------------------------------------- surface3d
const classifySurface = v => { const g = gridOf(v); if (g) return { type: 'grid', ...g }; const p = points3Of(v); return p?.length ? { type: 'points', pts: p } : null; };
const parseSurface = input => itemsOf(input, classifySurface);

function surface3d(ctx) {
  const { opts } = ctx;
  const grids = [], clouds = [];
  let reduced = false;
  for (const se of ctx.series) {
    if (!se.data) continue;
    if (se.data.type === 'grid') { const lim = limitGrid(se.data, MAX_SIDE); reduced ||= lim.reduced; grids.push({ se, g: lim.grid }); } else clouds.push(se);
  }
  if (!grids.length && !clouds.length) return empty(ctx);
  const g2 = ctx.layer(), lk = lookOf(ctx);
  const xr = [Infinity, -Infinity], yr = [Infinity, -Infinity], zr = [Infinity, -Infinity];
  let byC = false;
  for (const { g } of grids) {
    extend(xr, g.x[0]); extend(xr, g.x[g.x.length - 1]); extend(yr, g.y[0]); extend(yr, g.y[g.y.length - 1]);
    const e = extentOf(g.z); if (e) { extend(zr, e[0]); extend(zr, e[1]); }
    if (g.c) byC = true;
  }
  for (const se of clouds) for (const p of se.data.pts) { extend(xr, p.x); extend(yr, p.y); extend(zr, p.z); }
  const [x0, x1] = axisRange(xr[0], xr[1]), [y0, y1] = axisRange(yr[0], yr[1]), [z0, z1] = rangeOf(zr[0], zr[1], opts);
  // the colours: z (or c, when a grid gives one) between the ends of the z axis
  let [c0, c1] = [z0, z1];
  if (byC) { const e = extentOf(...grids.map(x => x.g.c)); if (e) [c0, c1] = axisRange(e[0], e[1]); }
  const cmap = cmapOf(opts), lut = lutOf(cmap);
  const bar = opts.colorbar !== false;
  const pr = projector(ctx, { right: bar ? 74 : 14, zh: boxHeightOf(opts) });
  const box = drawBox(g2, pr, {
    x: { min: x0, max: x1, label: opts.xLabel ?? 'x', unit: opts.xUnit }, y: { min: y0, max: y1, label: opts.yLabel ?? 'y', unit: opts.yUnit },
    z: { min: z0, max: z1, label: opts.zLabel ?? 'z', unit: opts.unit },
  }, lk);
  const ct = v => (v - c0) / (c1 - c0);

  // level lines on the floor
  if (opts.contour === true) {
    const levels = levelsOf(opts.levels ?? 10, z0, z1, niceTicks);
    g2.lineWidth = 1.2;
    for (const { g } of grids) for (const lv of levels) {
      g2.strokeStyle = rgbOf(lut, (lv - z0) / (z1 - z0));
      g2.beginPath();
      for (const [ax, ay, bx, by] of levelSegments(g, lv)) {
        const A = pr.P(box.X(ax), box.Y(ay), -pr.zh), B = pr.P(box.X(bx), box.Y(by), -pr.zh);
        g2.moveTo(A[0], A[1]); g2.lineTo(B[0], B[1]);
      }
      g2.stroke();
    }
  }

  // the quads of every grid, and the points, far to near
  const faces = ['filled', 'wire', 'both'].includes(opts.faces) ? opts.faces : 'both';
  const light = opts.light === true;
  const L = [0.35, -0.55, 0.76];
  const items = [], nodes = [];
  const total = grids.reduce((a, { g }) => a + (g.x.length - 1) * (g.y.length - 1), 0);
  const step = ctx.rot?.moving && total > MOVING_QUADS ? Math.ceil(Math.sqrt(total / MOVING_QUADS)) : 1;
  let maxSide = 1;
  for (const { se, g } of grids) {
    const n = g.x.length, m = g.y.length;
    maxSide = Math.max(maxSide, n / step, m / step);
    const BX = g.x.map(box.X), BY = g.y.map(box.Y);
    const BZ = g.z.map(r => r.map(v => (Number.isFinite(v) ? box.Z(Math.max(z0, Math.min(z1, v))) : NaN)));
    const scr = BZ.map((r, j) => r.map((bz, i) => (Number.isFinite(bz) ? pr.P(BX[i], BY[j], bz) : null)));
    const every = Math.max(1, Math.ceil(Math.sqrt(n * m / HIT_NODES)));
    if (step === 1) for (let j = 0; j < m; j += every) for (let i = 0; i < n; i += every) { const q = scr[j][i]; if (q) nodes.push([q[0], q[1], q[2], g.x[i], g.y[j], g.z[j][i], se]); }
    const col = g.c ?? g.z;
    for (let j = 0; j < m - 1; j += step) {
      const j2 = Math.min(m - 1, j + step);
      for (let i = 0; i < n - 1; i += step) {
        const i2 = Math.min(n - 1, i + step);
        const a = scr[j][i], b = scr[j][i2], c = scr[j2][i2], d = scr[j2][i];
        if (!a || !b || !c || !d) continue;
        const cv = (col[j][i] + col[j][i2] + col[j2][i2] + col[j2][i]) / 4;
        let k = 1;
        if (light) {
          const ux = BX[i2] - BX[i], uz1 = BZ[j][i2] - BZ[j][i], vy = BY[j2] - BY[j], vz1 = BZ[j2][i] - BZ[j][i];
          // normal of the quad: (−uz·vy, −ux·vz, ux·vy) for u = (ux, 0, uz), v = (0, vy, vz)
          const nx = -uz1 * vy, ny = -ux * vz1, nz = ux * vy, nl = Math.hypot(nx, ny, nz) || 1;
          k = 0.5 + 0.55 * Math.abs((nx * L[0] + ny * L[1] + nz * L[2]) / nl);
        }
        items.push({ d: (a[2] + b[2] + c[2] + d[2]) / 4, p: [a, b, c, d], t: Number.isFinite(cv) ? ct(cv) : 0, k });
      }
    }
  }
  const dotFill = new Map();
  for (const se of clouds) {
    const color = ctx.resolve(se.color);
    dotFill.set(se, color);
    for (const p of se.data.pts) {
      const q = pr.P(box.X(p.x), box.Y(p.y), box.Z(Math.max(z0, Math.min(z1, p.z))));
      items.push({ d: q[2] - 0.01, dot: q, color });
      nodes.push([q[0], q[1], q[2], p.x, p.y, p.z, se]);
    }
  }
  items.sort((a, b) => b.d - a.d);
  const edgeAlpha = Math.max(0.12, Math.min(0.55, 0.55 * 45 / maxSide));
  for (const it of items) {
    if (it.dot) {
      g2.beginPath(); g2.arc(it.dot[0], it.dot[1], 3, 0, 2 * Math.PI);
      g2.fillStyle = it.color; g2.fill(); g2.lineWidth = 1; g2.strokeStyle = lk.bg; g2.stroke();
      continue;
    }
    const [a, b, c, d] = it.p;
    g2.beginPath(); g2.moveTo(a[0], a[1]); g2.lineTo(b[0], b[1]); g2.lineTo(c[0], c[1]); g2.lineTo(d[0], d[1]); g2.closePath();
    if (faces === 'wire') {
      g2.fillStyle = lk.bg; g2.fill();
      g2.strokeStyle = rgbOf(lut, it.t); g2.lineWidth = 1; g2.stroke();
    } else {
      const fill = rgbOf(lut, it.t, it.k);
      g2.fillStyle = fill; g2.fill();
      if (faces === 'both') { g2.strokeStyle = `rgba(0,0,0,${edgeAlpha})`; g2.lineWidth = 0.6; } else { g2.strokeStyle = fill; g2.lineWidth = 0.6; }
      g2.stroke();
    }
  }
  if (bar && grids.length) drawColorbar(g2, { x: ctx.w - 60, y: Math.max(26, pr.cy - pr.s * 1.2), h: Math.min(ctx.h - 60, pr.s * 2.4), lo: c0, hi: c1, name: cmap, label: byC ? '' : (opts.unit || opts.zLabel || ''), ink: lk.ink, font: ctx.font, fmt: v => formatNumber(v, ctx.lang) });
  if (reduced) note(g2, lk, ctx.t('reduced'));
  return {
    size: 0,
    hit(mx, my) {
      const nd = nearestNode(nodes, mx, my);
      if (!nd) return -1;
      const [px, py, , x, y, z, se] = nd;
      return {
        x: px, y: py, dots: [{ x: px, y: py, color: dotFill.get(se) ?? lk.ink }], title: se.name || '',
        rows: [{ name: opts.xLabel || 'x', value: unitText(fmtv(ctx, x), opts.xUnit) }, { name: opts.yLabel || 'y', value: unitText(fmtv(ctx, y), opts.yUnit) }, { name: opts.zLabel || 'z', value: unitText(fmtv(ctx, z), opts.unit) }],
        pick: { x, y, z, series: se.name },
      };
    },
  };
}

/** The table of the 3D kinds: one grid as a matrix (rows y, columns x), else a row per point. */
function table3d(model, opts, t) {
  const list = model.series.filter(se => se.data);
  const grids = list.filter(se => se.data.type === 'grid');
  if (grids.length === 1 && list.length === 1) {
    const g = grids[0].data;
    const cols = g.colNames ?? g.x, rows = g.rowNames ?? g.y;
    return { head: [`${opts.yLabel || 'y'} \\ ${opts.xLabel || 'x'}`, ...cols.map(String)], rows: g.z.map((r, j) => [rows[j], ...r.map(v => (Number.isFinite(v) ? v : null))]), types: [g.rowNames ? 'text' : 'num', ...cols.map(() => 'num')] };
  }
  const rows = [];
  for (const se of list) {
    if (se.data.type === 'grid') { const g = se.data; g.y.forEach((y, j) => g.x.forEach((x, i) => rows.push([se.name, x, y, Number.isFinite(g.z[j][i]) ? g.z[j][i] : null]))); } else for (const p of se.data.pts) rows.push([se.name, p.x, p.y, p.z]);
  }
  return { head: [t('series'), opts.xLabel || 'x', opts.yLabel || 'y', opts.zLabel || 'z'], rows, types: ['text', 'num', 'num', 'num'] };
}

// ---------------------------------------------------------------- bar3d
const classifyBars = v => { const g = gridOf(v); return g ? { type: 'grid', ...g } : null; };
const parseBars = input => itemsOf(input, classifyBars).slice(0, 1);

function bar3d(ctx) {
  const { opts } = ctx;
  const se = ctx.series.find(x => x.data?.type === 'grid');
  if (!se) return empty(ctx);
  const lim = limitGrid(se.data, 60), g = lim.grid;
  const n = g.x.length, m = g.y.length;
  const g2 = ctx.layer(), lk = lookOf(ctx);
  const e = extentOf(g.z) ?? [0, 1];
  const nt = niceTicks(Math.min(0, e[0]), Math.max(0, e[1]), 5);
  const [z0, z1] = rangeOf(nt.min, nt.max, opts);
  const mode = ['height', 'gradient', 'row'].includes(opts.barColor) ? opts.barColor : 'height';
  const cmap = cmapOf(opts), lut = lutOf(cmap);
  const bar = opts.colorbar !== false && mode !== 'row';
  const pr = projector(ctx, { right: bar ? 74 : 14, zh: boxHeightOf(opts) });
  const colText = g.colNames ?? g.x.map(v => formatNumber(v, ctx.lang)), rowText = g.rowNames ?? g.y.map(v => formatNumber(v, ctx.lang));
  const box = drawBox(g2, pr, {
    x: { min: 0.5, max: n + 0.5, label: opts.xLabel ?? '', unit: opts.xUnit, ticks: colText.map((text, i) => ({ v: i + 1, text })) },
    y: { min: 0.5, max: m + 0.5, label: opts.yLabel ?? '', unit: opts.yUnit, ticks: rowText.map((text, j) => ({ v: j + 1, text })) },
    z: { min: z0, max: z1, label: opts.zLabel ?? '', unit: opts.unit },
  }, lk);
  const half = Math.max(0.05, Math.min(0.5, num(opts.barWidth, 0.8) / 2));
  const base = Math.max(z0, Math.min(z1, 0));
  const ct = v => (v - z0) / (z1 - z0);
  const rowColor = j => ctx.resolve(ctx.colorOf(j));
  const bars = [];
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
    const v = g.z[j][i];
    if (!Number.isFinite(v)) continue;
    const xa = box.X(i + 1 - half), xb = box.X(i + 1 + half), ya = box.Y(j + 1 - half), yb = box.Y(j + 1 + half);
    const za = box.Z(base), zb = box.Z(Math.max(z0, Math.min(z1, v)));
    bars.push({ i, j, v, xa, xb, ya, yb, lo: Math.min(za, zb), hi: Math.max(za, zb), d: pr.P((xa + xb) / 2, (ya + yb) / 2, (za + zb) / 2)[2] });
  }
  bars.sort((a, b) => b.d - a.d);
  const drawn = [];
  for (const b of bars) {
    const sides = [
      { n: [0, -1, 0], pts: [[b.xa, b.ya, b.lo], [b.xb, b.ya, b.lo], [b.xb, b.ya, b.hi], [b.xa, b.ya, b.hi]], k: 0.86 },
      { n: [0, 1, 0], pts: [[b.xa, b.yb, b.lo], [b.xb, b.yb, b.lo], [b.xb, b.yb, b.hi], [b.xa, b.yb, b.hi]], k: 0.86 },
      { n: [-1, 0, 0], pts: [[b.xa, b.ya, b.lo], [b.xa, b.yb, b.lo], [b.xa, b.yb, b.hi], [b.xa, b.ya, b.hi]], k: 0.7 },
      { n: [1, 0, 0], pts: [[b.xb, b.ya, b.lo], [b.xb, b.yb, b.lo], [b.xb, b.yb, b.hi], [b.xb, b.ya, b.hi]], k: 0.7 },
      { n: [0, 0, 1], pts: [[b.xa, b.ya, b.hi], [b.xb, b.ya, b.hi], [b.xb, b.yb, b.hi], [b.xa, b.yb, b.hi]], k: 1, top: true },
    ].filter(f => pr.facing(...f.n));
    const polys = [];
    for (const f of sides) {
      const p = f.pts.map(q => pr.P(...q));
      g2.beginPath(); p.forEach((q, k) => (k ? g2.lineTo(q[0], q[1]) : g2.moveTo(q[0], q[1]))); g2.closePath();
      if (mode === 'row') {
        g2.fillStyle = shade(rowColor(b.j), f.k);
      } else if (mode === 'gradient' && !f.top) {
        const lowEnd = pr.P(f.pts[0][0], f.pts[0][1], b.lo), highEnd = pr.P(f.pts[0][0], f.pts[0][1], b.hi);
        const gr = g2.createLinearGradient(lowEnd[0], lowEnd[1], highEnd[0], highEnd[1]);
        const vLo = b.v >= base ? base : b.v, vHi = b.v >= base ? b.v : base;
        for (let k = 0; k <= 4; k++) gr.addColorStop(k / 4, rgbOf(lut, ct(vLo + (vHi - vLo) * k / 4), f.k));
        g2.fillStyle = gr;
      } else g2.fillStyle = rgbOf(lut, ct(b.v), f.k);
      g2.fill();
      g2.strokeStyle = 'rgba(0,0,0,0.35)'; g2.lineWidth = 0.6; g2.stroke();
      polys.push(p.map(q => [q[0], q[1]]));
    }
    drawn.push({ b, polys });
  }
  if (opts.barValues === true) {
    g2.save(); g2.font = ctx.font; g2.fillStyle = lk.ink; g2.textAlign = 'center'; g2.textBaseline = 'bottom';
    for (const { b } of drawn) { const q = pr.P((b.xa + b.xb) / 2, (b.ya + b.yb) / 2, b.hi); g2.fillText(fmtv(ctx, b.v), q[0], q[1] - 3); }
    g2.restore();
  }
  if (bar) drawColorbar(g2, { x: ctx.w - 60, y: Math.max(26, pr.cy - pr.s * 1.2), h: Math.min(ctx.h - 60, pr.s * 2.4), lo: z0, hi: z1, name: cmap, label: opts.unit || opts.zLabel || '', ink: lk.ink, font: ctx.font, fmt: v => formatNumber(v, ctx.lang) });
  if (lim.reduced) note(g2, lk, ctx.t('reduced'));
  return {
    size: 0,
    hit(mx, my) {
      for (let k = drawn.length - 1; k >= 0; k--) {
        const { b, polys } = drawn[k];
        if (!polys.some(p => insidePolygon(p, mx, my))) continue;
        const top = pr.P((b.xa + b.xb) / 2, (b.ya + b.yb) / 2, b.hi);
        return {
          x: top[0], y: top[1], dots: [{ x: top[0], y: top[1], color: mode === 'row' ? rowColor(b.j) : rgbOf(lut, ct(b.v)) }],
          title: `${rowText[b.j]} · ${colText[b.i]}`, rows: [{ name: opts.zLabel || ctx.t('value'), value: unitText(fmtv(ctx, b.v), opts.unit) }],
          pick: { row: b.j, col: b.i, rowName: rowText[b.j], colName: colText[b.i], value: b.v },
        };
      }
      return -1;
    },
  };
}

/** A CSS colour (rgb()) darkened by k. */
function shade(css, k) {
  const m = /rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)/.exec(css);
  return m ? `rgb(${Math.round(m[1] * k)},${Math.round(m[2] * k)},${Math.round(m[3] * k)})` : css;
}

// ---------------------------------------------------------------- line3d
const classifyLine = v => { const p = points3Of(v); return p ? { type: 'points', pts: p } : null; };
const parseLine = input => itemsOf(input, classifyLine);
const keepOf = opts => Math.max(1, Math.round(toNumber(opts.maxPoints)) || 1000);

/** Points at the end of a series (index or name; a new series when there is none). */
function appendLine(model, point, opts, key) {
  const pts = points3Of(point);
  if (!pts?.length) return;
  let se = typeof key === 'string' && !/^\d+$/.test(key) ? model.series.find(x => x.name === key) : model.series[Math.max(0, Number(key) || 0)];
  if (!se) {
    const i = model.series.length, name = typeof key === 'string' && !/^\d+$/.test(key) ? key : '';
    se = { index: i, key: `${i}:${name}`, name, color: null, points: [], data: { type: 'points', pts: [] } };
    model.series.push(se);
  }
  if (!se.data) se.data = { type: 'points', pts: [] };
  se.data.pts.push(...pts);
  const keep = keepOf(opts);
  if (se.data.pts.length > keep) se.data.pts.splice(0, se.data.pts.length - keep);
}

function line3d(ctx) {
  const { opts } = ctx;
  const list = ctx.series.filter(se => se.data?.pts?.length);
  if (!list.length) return empty(ctx);
  const g2 = ctx.layer(), lk = lookOf(ctx);
  const xr = [Infinity, -Infinity], yr = [Infinity, -Infinity], zr = [Infinity, -Infinity];
  for (const se of list) for (const p of se.data.pts) { extend(xr, p.x); extend(yr, p.y); extend(zr, p.z); }
  let [x0, x1] = axisRange(xr[0], xr[1]), [y0, y1] = axisRange(yr[0], yr[1]), [z0, z1] = rangeOf(zr[0], zr[1], opts);
  if (opts.equal === true) {
    const half = Math.max(x1 - x0, y1 - y0, z1 - z0) / 2, mx = (x0 + x1) / 2, my = (y0 + y1) / 2, mz = (z0 + z1) / 2;
    [x0, x1, y0, y1, z0, z1] = [mx - half, mx + half, my - half, my + half, mz - half, mz + half];
  }
  const colorBy = ['series', 'time', 'z'].includes(opts.colorBy) ? opts.colorBy : 'series';
  const cmap = cmapOf(opts), lut = lutOf(cmap);
  const bar = colorBy !== 'series' && opts.colorbar !== false;
  const pr = projector(ctx, { right: bar ? 74 : 14, zh: opts.equal === true ? 1 : boxHeightOf(opts) });
  const box = drawBox(g2, pr, {
    x: { min: x0, max: x1, label: opts.xLabel ?? 'x', unit: opts.xUnit }, y: { min: y0, max: y1, label: opts.yLabel ?? 'y', unit: opts.yUnit },
    z: { min: z0, max: z1, label: opts.zLabel ?? 'z', unit: opts.unit },
  }, lk);
  const clampZ = v => Math.max(z0, Math.min(z1, v));
  const nodes = [];
  g2.lineJoin = 'round'; g2.lineCap = 'round';
  if (opts.shadow !== false) {
    g2.strokeStyle = lk.axis; g2.globalAlpha = 0.35; g2.lineWidth = 1.2;
    for (const se of list) {
      g2.beginPath();
      se.data.pts.forEach((p, k) => { const q = pr.P(box.X(p.x), box.Y(p.y), -pr.zh); if (k) g2.lineTo(q[0], q[1]); else g2.moveTo(q[0], q[1]); });
      g2.stroke();
    }
    g2.globalAlpha = 1;
  }
  const every = Math.max(1, Math.ceil(list.reduce((a, se) => a + se.data.pts.length, 0) / HIT_NODES));
  for (const se of list) {
    const pts = se.data.pts, color = ctx.resolve(se.color), np = pts.length;
    const scr = pts.map(p => pr.P(box.X(p.x), box.Y(p.y), box.Z(clampZ(p.z))));
    const tOf = k => (colorBy === 'time' ? (np > 1 ? k / (np - 1) : 1) : (pts[k].z - z0) / (z1 - z0));
    g2.lineWidth = 1.8;
    if (colorBy === 'series') {
      g2.strokeStyle = color; g2.beginPath();
      scr.forEach((q, k) => (k ? g2.lineTo(q[0], q[1]) : g2.moveTo(q[0], q[1])));
      g2.stroke();
    } else {
      for (let k = 1; k < np; k++) { g2.strokeStyle = rgbOf(lut, tOf(k)); g2.beginPath(); g2.moveTo(scr[k - 1][0], scr[k - 1][1]); g2.lineTo(scr[k][0], scr[k][1]); g2.stroke(); }
    }
    if (opts.markers === true || np === 1) {
      const mark = Math.max(1, Math.ceil(np / 400));
      for (let k = 0; k < np; k += mark) { g2.beginPath(); g2.arc(scr[k][0], scr[k][1], 2.5, 0, 2 * Math.PI); g2.fillStyle = colorBy === 'series' ? color : rgbOf(lut, tOf(k)); g2.fill(); }
    }
    for (let k = 0; k < np; k += every) nodes.push([scr[k][0], scr[k][1], scr[k][2], pts[k].x, pts[k].y, pts[k].z, se, colorBy === 'series' ? color : rgbOf(lut, tOf(k))]);
  }
  if (bar) {
    const isTime = colorBy === 'time';
    drawColorbar(g2, { x: ctx.w - 60, y: Math.max(26, pr.cy - pr.s * 1.2), h: Math.min(ctx.h - 60, pr.s * 2.4), lo: isTime ? 0 : z0, hi: isTime ? 100 : z1, name: cmap, label: isTime ? `${ctx.t('time')} %` : (opts.unit || opts.zLabel || ''), ink: lk.ink, font: ctx.font, fmt: v => formatNumber(v, ctx.lang) });
  }
  return {
    size: 0,
    hit(mx, my) {
      const nd = nearestNode(nodes, mx, my);
      if (!nd) return -1;
      const [px, py, , x, y, z, se, color] = nd;
      return {
        x: px, y: py, dots: [{ x: px, y: py, color }], title: se.name || '',
        rows: [{ name: opts.xLabel || 'x', value: unitText(fmtv(ctx, x), opts.xUnit) }, { name: opts.yLabel || 'y', value: unitText(fmtv(ctx, y), opts.yUnit) }, { name: opts.zLabel || 'z', value: unitText(fmtv(ctx, z), opts.unit) }],
        pick: { x, y, z, series: se.name },
      };
    },
  };
}

// ---------------------------------------------------------------- waterfall
const parseWaterfall = input => itemsOf(input, classifyBars).slice(0, 1);

/** Columns at the end (real time): the oldest beyond `slices` go. */
function appendWaterfall(model, point, opts) {
  const g = gridOf(point);
  if (!g) return;
  let se = model.series[0];
  if (!se) { se = { index: 0, key: '0:', name: '', color: null, points: [], data: null }; model.series.push(se); }
  const d = se.data;
  if (!d || d.y.length !== g.y.length) { se.data = { type: 'grid', ...g, z: g.z.map(r => [...r]), x: [...g.x] }; } else {
    for (let i = 0; i < g.x.length; i++) {
      if (d.x.length && g.x[i] <= d.x[d.x.length - 1]) continue;
      d.x.push(g.x[i]);
      d.z.forEach((r, j) => r.push(g.z[j][i]));
    }
  }
  const keep = Math.max(2, Math.min(1000, Math.round(num(opts.slices, 60))));
  const dd = se.data, cut = dd.x.length - keep;
  if (cut > 0) { dd.x.splice(0, cut); dd.z.forEach(r => r.splice(0, cut)); }
}

function waterfall(ctx) {
  const { opts } = ctx;
  const se = ctx.series.find(x => x.data?.type === 'grid');
  if (!se) return empty(ctx);
  // slices: the columns (x), each a curve along y; at most 200 slices, 1000 points a curve
  const lim = limitGrid(se.data, 1000), g0 = lim.grid;
  const sliceStep = Math.ceil(g0.x.length / 200);
  const cols = []; for (let i = 0; i < g0.x.length; i += sliceStep) cols.push(i);
  if (cols[cols.length - 1] !== g0.x.length - 1) cols.push(g0.x.length - 1);
  const g2 = ctx.layer(), lk = lookOf(ctx);
  const e = extentOf(g0.z) ?? [0, 1];
  const [z0, z1] = rangeOf(e[0], e[1], opts);
  const [a0, a1] = axisRange(g0.y[0], g0.y[g0.y.length - 1]), [b0, b1] = axisRange(g0.x[0], g0.x[g0.x.length - 1]);
  const lineColor = ['value', 'slice', 'uniform'].includes(opts.lineColor) ? opts.lineColor : 'value';
  const cmap = cmapOf(opts), lut = lutOf(cmap);
  const bar = lineColor !== 'uniform' && opts.colorbar !== false;
  const pr = projector(ctx, { right: bar ? 74 : 14, zh: boxHeightOf(opts) });
  const box = drawBox(g2, pr, {
    x: { min: a0, max: a1, label: opts.yLabel ?? '', unit: opts.yUnit }, y: { min: b0, max: b1, label: opts.xLabel ?? '', unit: opts.xUnit },
    z: { min: z0, max: z1, label: opts.zLabel ?? '', unit: opts.unit },
  }, lk);
  const color = ctx.resolve(se.color);
  const ct = v => (v - z0) / (z1 - z0);
  const order = cols.map(i => ({ i, d: pr.P(0, box.Y(g0.x[i]), 0)[2] })).sort((p, q) => q.d - p.d);
  const nodes = [];
  const every = Math.max(1, Math.ceil(cols.length * g0.y.length / HIT_NODES));
  g2.lineJoin = 'round';
  for (const { i } of order) {
    const Yb = box.Y(g0.x[i]);
    const scr = g0.y.map((yv, j) => { const v = g0.z[j][i]; return Number.isFinite(v) ? pr.P(box.X(yv), Yb, box.Z(Math.max(z0, Math.min(z1, v)))) : null; });
    // the curve with the floor under it, filled with the background: what is behind is hidden
    const first = scr.findIndex(Boolean), last = scr.length - 1 - [...scr].reverse().findIndex(Boolean);
    if (first < 0) continue;
    const fa = pr.P(box.X(g0.y[last]), Yb, -pr.zh), fb = pr.P(box.X(g0.y[first]), Yb, -pr.zh);
    g2.beginPath();
    for (let j = first; j <= last; j++) { const q = scr[j]; if (q) { if (j === first) g2.moveTo(q[0], q[1]); else g2.lineTo(q[0], q[1]); } }
    g2.lineTo(fa[0], fa[1]); g2.lineTo(fb[0], fb[1]); g2.closePath();
    g2.fillStyle = lk.bg; g2.globalAlpha = 0.94; g2.fill(); g2.globalAlpha = 1;
    g2.lineWidth = 1.3;
    if (lineColor === 'value') {
      for (let j = first + 1; j <= last; j++) { const p = scr[j - 1], q = scr[j]; if (!p || !q) continue; g2.strokeStyle = rgbOf(lut, ct((g0.z[j - 1][i] + g0.z[j][i]) / 2)); g2.beginPath(); g2.moveTo(p[0], p[1]); g2.lineTo(q[0], q[1]); g2.stroke(); }
    } else {
      g2.strokeStyle = lineColor === 'slice' ? rgbOf(lut, cols.length > 1 ? cols.indexOf(i) / (cols.length - 1) : 1) : color;
      g2.beginPath(); let open = false;
      for (const q of scr) { if (!q) { open = false; continue; } if (open) g2.lineTo(q[0], q[1]); else g2.moveTo(q[0], q[1]); open = true; }
      g2.stroke();
    }
    for (let j = 0; j < scr.length; j += every) if (scr[j]) nodes.push([scr[j][0], scr[j][1], scr[j][2], g0.x[i], g0.y[j], g0.z[j][i]]);
  }
  if (bar) {
    const bySlice = lineColor === 'slice';
    drawColorbar(g2, { x: ctx.w - 60, y: Math.max(26, pr.cy - pr.s * 1.2), h: Math.min(ctx.h - 60, pr.s * 2.4), lo: bySlice ? b0 : z0, hi: bySlice ? b1 : z1, name: cmap, label: bySlice ? (opts.xUnit || opts.xLabel || '') : (opts.unit || opts.zLabel || ''), ink: lk.ink, font: ctx.font, fmt: v => formatNumber(v, ctx.lang) });
  }
  if (lim.reduced || sliceStep > 1) note(g2, lk, ctx.t('reduced'));
  return {
    size: 0,
    hit(mx, my) {
      const nd = nearestNode(nodes, mx, my);
      if (!nd) return -1;
      const [px, py, , x, y, z] = nd;
      return {
        x: px, y: py, dots: [{ x: px, y: py, color: lineColor === 'uniform' ? color : rgbOf(lut, ct(z)) }], title: unitText(fmtv(ctx, x), opts.xUnit),
        rows: [{ name: opts.yLabel || 'y', value: unitText(fmtv(ctx, y), opts.yUnit) }, { name: opts.zLabel || ctx.t('value'), value: unitText(fmtv(ctx, z), opts.unit) }],
        pick: { x, y, z },
      };
    },
  };
}

/** The table of a grid: a row per x (a slice), a column per y. */
function tableWaterfall(model, opts, t) {
  const d = model.series[0]?.data;
  if (!d?.x?.length) return { head: [opts.xLabel || 'x'], rows: [], types: ['num'] };
  return { head: [opts.xLabel || 'x', ...d.y.map(String)], rows: d.x.map((x, i) => [x, ...d.z.map(r => (Number.isFinite(r[i]) ? r[i] : null))]), types: ['num', ...d.y.map(() => 'num')] };
}

const k3 = (fn, parse, table, extra = {}) => Object.assign(fn, { parse, table, canvas: true, payload: true, rotate: true, ...extra });

export const PLOT3D_KINDS = {
  surface3d: k3(surface3d, parseSurface, table3d),
  bar3d: k3(bar3d, parseBars, table3d),
  line3d: k3(line3d, parseLine, table3d, { append: appendLine }),
  waterfall: k3(waterfall, parseWaterfall, tableWaterfall, { append: appendWaterfall }),
};
