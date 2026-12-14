/**
 * Data on a grid for the SDK charts that draw a quantity of two variables (3D surfaces and bars,
 * waterfall, contours, colour maps, vector fields): the shapes accepted, the limits, the level
 * lines (marching squares) and a bilinear lookup.
 *
 *   grid    { x: [n], y: [m], z: [m rows][n] }   row j is y[j], column i is x[i] (as the heat map
 *           and the spectrogram); also a bare matrix z (the indices are the axes: 1…n, 1…m), { z },
 *           { rows, cols, values | z } (names of the rows and columns: the bar chart), and an
 *           optional c: [m][n] (the colour comes from c instead of z)
 *   field   { x: [n], y: [m], u: [m][n], v: [m][n] } on a grid, or a list of arrows
 *           [{ x, y, u, v }] / { x: [], y: [], u: [], v: [] } of the same length (scattered)
 *   points  [{ x, y, z }], [[x, y, z]] or { x: [], y: [], z: [] }
 * A JSON text of any of them works too. Values that are not finite numbers become NaN (a hole).
 */
import { isPlain, toNumber, safeColor } from './data.js';

export const json = v => { if (typeof v === 'string') { try { return JSON.parse(v); } catch { return null; } } return v; };
const nums = a => (Array.isArray(a) ? a.map(toNumber) : []);
const isMatrix = v => Array.isArray(v) && v.length > 0 && v.every(Array.isArray);
const row = (r, n) => { const out = new Array(n); for (let i = 0; i < n; i++) { const v = toNumber(r?.[i]); out[i] = Number.isFinite(v) ? v : NaN; } return out; };
const names = v => (Array.isArray(v) ? v.map(x => String(x ?? '')) : typeof v === 'string' && v.trim() ? v.split(',').map(x => x.trim()) : null);
const seq = n => Array.from({ length: n }, (_, i) => i + 1);

/**
 * The series of a chart that takes data of its own kind: one item, a list of items (each maybe
 * { name, color, data }) or an object name → item. classify(value) → the data, or null when the
 * value is not an item. [{ name, color, data }]
 */
export function itemsOf(input, classify) {
  const v = json(input);
  if (v === null || v === undefined || v === '') return [];
  const meta = o => ({ name: isPlain(o) && o.name !== null && o.name !== undefined ? String(o.name) : '', color: isPlain(o) ? safeColor(o.color) : null });
  const one = classify(v);
  if (one) return [{ ...meta(v), data: one }];
  if (Array.isArray(v)) {
    return v.flatMap(it => {
      const d = json(it), c = classify(d) ?? (isPlain(d) && 'data' in d ? classify(json(d.data)) : null);
      return c ? [{ ...meta(d), data: c }] : [];
    });
  }
  if (isPlain(v)) return Object.entries(v).flatMap(([name, d]) => { const c = classify(json(d)); return c ? [{ name, color: null, data: c }] : []; });
  return [];
}

/** Most nodes a grid may have (each side), and in all. Beyond: it is resampled (see limitGrid). */
export const GRID_MAX = 1000;

/**
 * A grid from the accepted shapes, or null. x and y grow (a falling axis is turned round with its
 * rows or columns); ragged rows are cut or padded with NaN to the length of x.
 */
export function gridOf(raw) {
  const v = json(raw);
  let x, y, z, c = null, rowNames = null, colNames = null;
  if (isMatrix(v)) z = v;
  else if (isPlain(v)) {
    z = v.z ?? v.values;
    if (!isMatrix(z)) return null;
    x = v.x ?? null; y = v.y ?? null;
    rowNames = names(v.rows); colNames = names(v.cols);
    if (isMatrix(v.c)) c = v.c;
  } else return null;
  const m = z.length, n = Math.max(...z.map(r => r.length));
  if (!m || !n) return null;
  x = Array.isArray(x) && x.length === n ? nums(x) : seq(n);
  y = Array.isArray(y) && y.length === m ? nums(y) : seq(m);
  if (!x.every(Number.isFinite) || !y.every(Number.isFinite)) return null;
  let zz = z.map(r => row(r, n)), cc = c && c.length === m ? c.map(r => row(r, n)) : null;
  if (n > 1 && x[0] > x[n - 1]) { x = [...x].reverse(); zz = zz.map(r => [...r].reverse()); cc = cc?.map(r => [...r].reverse()) ?? null; if (colNames) colNames = [...colNames].reverse(); }
  if (m > 1 && y[0] > y[m - 1]) { y = [...y].reverse(); zz = [...zz].reverse(); cc = cc ? [...cc].reverse() : null; if (rowNames) rowNames = [...rowNames].reverse(); }
  return { x, y, z: zz, c: cc, rowNames: rowNames?.length === m ? rowNames : null, colNames: colNames?.length === n ? colNames : null };
}

/**
 * A grid with at most `max` nodes per side: every k-th row and column (the last ones kept), so a
 * huge grid draws in time. { grid, reduced } — reduced is true when something was left out.
 */
export function limitGrid(g, max = GRID_MAX) {
  const m = g.y.length, n = g.x.length;
  if (m <= max && n <= max) return { grid: g, reduced: false };
  const pick = (len) => { const k = Math.ceil(len / max), out = []; for (let i = 0; i < len; i += k) out.push(i); if (out[out.length - 1] !== len - 1) out.push(len - 1); return out; };
  const ri = pick(m), ci = pick(n);
  const sub = mat => mat && ri.map(j => ci.map(i => mat[j][i]));
  return { grid: { ...g, x: ci.map(i => g.x[i]), y: ri.map(j => g.y[j]), z: sub(g.z), c: sub(g.c), rowNames: g.rowNames && ri.map(j => g.rowNames[j]), colNames: g.colNames && ci.map(i => g.colNames[i]) }, reduced: true };
}

/** A field: { grid: true, x, y, u, v } on a grid, or { grid: false, pts: [{ x, y, u, v }] }; or null. */
export function fieldOf(raw) {
  const v = json(raw);
  if (isPlain(v) && isMatrix(v.u) && isMatrix(v.v)) {
    const m = v.u.length, n = Math.max(...v.u.map(r => r.length));
    if (!m || !n || v.v.length !== m) return null;
    let x = Array.isArray(v.x) && v.x.length === n ? nums(v.x) : seq(n), y = Array.isArray(v.y) && v.y.length === m ? nums(v.y) : seq(m);
    if (!x.every(Number.isFinite) || !y.every(Number.isFinite)) return null;
    let u = v.u.map(r => row(r, n)), w = v.v.map(r => row(r, n));
    if (n > 1 && x[0] > x[n - 1]) { x = [...x].reverse(); u = u.map(r => [...r].reverse()); w = w.map(r => [...r].reverse()); }
    if (m > 1 && y[0] > y[m - 1]) { y = [...y].reverse(); u = [...u].reverse(); w = [...w].reverse(); }
    return { grid: true, x, y, u, v: w };
  }
  let pts = null;
  if (isPlain(v) && Array.isArray(v.x) && Array.isArray(v.u) && Array.isArray(v.v) && Array.isArray(v.y)) {
    const k = Math.min(v.x.length, v.y.length, v.u.length, v.v.length);
    pts = Array.from({ length: k }, (_, i) => ({ x: toNumber(v.x[i]), y: toNumber(v.y[i]), u: toNumber(v.u[i]), v: toNumber(v.v[i]) }));
  } else if (Array.isArray(v) && v.length && v.every(p => isPlain(p) && 'u' in p && 'v' in p)) {
    pts = v.map(p => ({ x: toNumber(p.x), y: toNumber(p.y), u: toNumber(p.u), v: toNumber(p.v) }));
  }
  if (!pts) return null;
  pts = pts.filter(p => [p.x, p.y, p.u, p.v].every(Number.isFinite));
  return pts.length ? { grid: false, pts } : null;
}

/** Points in space [{ x, y, z }] from the accepted shapes (bad ones dropped), or null. */
export function points3Of(raw) {
  const v = json(raw);
  let out = null;
  if (isPlain(v) && Array.isArray(v.x) && Array.isArray(v.y) && Array.isArray(v.z) && !isMatrix(v.z)) {
    const k = Math.min(v.x.length, v.y.length, v.z.length);
    out = Array.from({ length: k }, (_, i) => ({ x: toNumber(v.x[i]), y: toNumber(v.y[i]), z: toNumber(v.z[i]) }));
  } else if (Array.isArray(v) && v.length && v.every(p => (isPlain(p) && 'z' in p) || (Array.isArray(p) && p.length === 3))) {
    out = v.map(p => (Array.isArray(p) ? { x: toNumber(p[0]), y: toNumber(p[1]), z: toNumber(p[2]) } : { x: toNumber(p.x), y: toNumber(p.y), z: toNumber(p.z) }));
  } else if (isPlain(v) && 'z' in v && 'x' in v && 'y' in v && !Array.isArray(v.z)) out = [{ x: toNumber(v.x), y: toNumber(v.y), z: toNumber(v.z) }];
  if (!out) return null;
  return out.filter(p => Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.z));
}

/** The smallest and largest finite values of matrices: [lo, hi], or null when there is none. */
export function extentOf(...mats) {
  let lo = Infinity, hi = -Infinity;
  for (const m of mats) if (m) for (const r of m) for (const v of r) if (Number.isFinite(v)) { if (v < lo) lo = v; if (v > hi) hi = v; }
  return lo <= hi ? [lo, hi] : null;
}

/**
 * The segments of the level line z = level on a grid (marching squares; a saddle cell is split by
 * the value at its centre). Cells with a hole draw nothing. [[x0, y0, x1, y1], …] in data units.
 */
export function levelSegments(g, level) {
  const { x, y, z } = g, out = [];
  for (let j = 0; j + 1 < y.length; j++) {
    const r0 = z[j], r1 = z[j + 1];
    for (let i = 0; i + 1 < x.length; i++) {
      const a = r0[i], b = r0[i + 1], c = r1[i + 1], d = r1[i];
      if (!(Number.isFinite(a) && Number.isFinite(b) && Number.isFinite(c) && Number.isFinite(d))) continue;
      const k = (a >= level ? 1 : 0) | (b >= level ? 2 : 0) | (c >= level ? 4 : 0) | (d >= level ? 8 : 0);
      if (k === 0 || k === 15) continue;
      const x0 = x[i], x1 = x[i + 1], y0 = y[j], y1 = y[j + 1];
      const at = (p, q, va, vb) => { const t = (level - va) / (vb - va); return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; };
      const B = () => at([x0, y0], [x1, y0], a, b), R = () => at([x1, y0], [x1, y1], b, c), T = () => at([x1, y1], [x0, y1], c, d), Lf = () => at([x0, y1], [x0, y0], d, a);
      const seg = (p, q) => out.push([p[0], p[1], q[0], q[1]]);
      switch (k) {
        case 1: case 14: seg(Lf(), B()); break;
        case 2: case 13: seg(B(), R()); break;
        case 3: case 12: seg(Lf(), R()); break;
        case 4: case 11: seg(R(), T()); break;
        case 6: case 9: seg(B(), T()); break;
        case 7: case 8: seg(Lf(), T()); break;
        case 5: case 10: {
          const centre = (a + b + c + d) / 4 >= level;
          if ((k === 5) === centre) { seg(Lf(), T()); seg(B(), R()); } else { seg(Lf(), B()); seg(R(), T()); }
          break;
        }
        default: break;
      }
    }
  }
  return out;
}

/** The levels of a contour: a list given (sorted, inside lo…hi), or `count` round values in (lo, hi). */
export function levelsOf(spec, lo, hi, niceTicks) {
  if (Array.isArray(spec)) return [...new Set(spec.map(toNumber).filter(Number.isFinite))].sort((p, q) => p - q);
  const n = Math.max(1, Math.min(60, Math.round(toNumber(spec)) || 10));
  if (!(hi > lo)) return [lo];
  const nt = niceTicks(lo, hi, n + 1);
  const inside = nt.ticks.filter(v => v > lo && v < hi);
  return inside.length ? inside : [(lo + hi) / 2];
}

/** The index of the cell of a growing list that holds v (−1 outside, the edges by half a step). */
export function cellIndex(list, v) {
  const n = list.length;
  if (!n || !Number.isFinite(v)) return -1;
  if (n === 1) return 0;
  const lo = list[0] - (list[1] - list[0]) / 2, hi = list[n - 1] + (list[n - 1] - list[n - 2]) / 2;
  if (v < lo || v > hi) return -1;
  let a = 0, b = n - 1;
  while (a < b) { const mid = (a + b) >> 1; if (list[mid] < v) a = mid + 1; else b = mid; }
  return a > 0 && Math.abs(list[a - 1] - v) <= Math.abs(list[a] - v) ? a - 1 : a;
}

/** Bilinear value of a matrix at (vx, vy) on a grid, NaN outside or near a hole. */
export function bilinear(xs, ys, mat, vx, vy) {
  const n = xs.length, m = ys.length;
  if (n < 2 || m < 2 || vx < xs[0] || vx > xs[n - 1] || vy < ys[0] || vy > ys[m - 1]) return NaN;
  let i = 0, j = 0, a = 0, b = n - 1;
  while (b - a > 1) { const mid = (a + b) >> 1; if (xs[mid] <= vx) a = mid; else b = mid; }
  i = a; a = 0; b = m - 1;
  while (b - a > 1) { const mid = (a + b) >> 1; if (ys[mid] <= vy) a = mid; else b = mid; }
  j = a;
  const tx = (vx - xs[i]) / ((xs[i + 1] - xs[i]) || 1), ty = (vy - ys[j]) / ((ys[j + 1] - ys[j]) || 1);
  const p = mat[j][i], q = mat[j][i + 1], r = mat[j + 1][i + 1], s2 = mat[j + 1][i];
  return (p * (1 - tx) + q * tx) * (1 - ty) + (s2 * (1 - tx) + r * tx) * ty;
}
