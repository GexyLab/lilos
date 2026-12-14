/**
 * Interpolation in two variables: on a grid (interp2) and from scattered points to a grid
 * (griddata: Delaunay triangulation by Bowyer–Watson, nearest point, biharmonic «v4»). Pure
 * functions on numbers and arrays. A hole in a grid is NaN here; the blocks send it as null.
 */
import { interpolator, segmentOf } from './numeric.js';

const asNum = v => (typeof v === 'number' ? v : v === null || v === undefined || v === '' ? NaN : Number(String(v).replace(',', '.')));
const isMatrix = v => Array.isArray(v) && v.length > 0 && v.every(r => Array.isArray(r));

/** Most nodes a grid may have on a side, and in all. */
export const GRID_SIDE = 1000;
export const GRID_CELLS = 250_000;

/**
 * A grid { x, y, z } (z[j][i] at (x[i], y[j])) from { x, y, z } or a bare matrix (x = 1…n, y = 1…m);
 * x and y must grow (falling axes are turned round with their rows or columns). Throws when it is
 * not a grid.
 */
export function gridOf(v) {
  let x, y, z;
  if (typeof v === 'string') { try { v = JSON.parse(v); } catch { /* not JSON */ } }
  if (isMatrix(v)) z = v;
  else if (v && typeof v === 'object' && isMatrix(v.z ?? v.values)) { z = v.z ?? v.values; x = v.x; y = v.y; } else throw new Error('Serve una griglia { x, y, z } o una matrice');
  const m = z.length, n = Math.max(...z.map(r => r.length));
  if (m > GRID_SIDE || n > GRID_SIDE) throw new Error(`Griglia troppo grande: al massimo ${GRID_SIDE} × ${GRID_SIDE}`);
  x = Array.isArray(x) ? x.map(asNum) : Array.from({ length: n }, (_, i) => i + 1);
  y = Array.isArray(y) ? y.map(asNum) : Array.from({ length: m }, (_, j) => j + 1);
  if (x.length !== n || y.length !== m) throw new Error(`La griglia non torna: ${n} valori di x e ${m} di y, ma z è ${m} × ${n}`);
  if (!x.every(Number.isFinite) || !y.every(Number.isFinite)) throw new Error('Le x e le y della griglia devono essere numeri');
  let zz = z.map(r => Array.from({ length: n }, (_, i) => { const t = asNum(r[i]); return Number.isFinite(t) ? t : NaN; }));
  if (n > 1 && x[0] > x[n - 1]) { x = [...x].reverse(); zz = zz.map(r => [...r].reverse()); }
  if (m > 1 && y[0] > y[m - 1]) { y = [...y].reverse(); zz = [...zz].reverse(); }
  for (let i = 1; i < n; i++) if (!(x[i] > x[i - 1])) throw new Error('Le x della griglia devono crescere, senza ripetizioni');
  for (let j = 1; j < m; j++) if (!(y[j] > y[j - 1])) throw new Error('Le y della griglia devono crescere, senza ripetizioni');
  return { x, y, z: zz };
}

/** n values from a to b. */
export const linspace = (a, b, n) => (n === 1 ? [a] : Array.from({ length: n }, (_, i) => (i === n - 1 ? b : a + (b - a) * i / (n - 1))));

/** The axis refined k times: k − 1 values between two nodes. */
export const refine = (axis, k) => axis.flatMap((v, i) => (i === axis.length - 1 ? [v] : Array.from({ length: k }, (_, s) => v + (axis[i + 1] - v) * s / k)));

/**
 * Values of a grid at (xq[i], yq[j]) → z[j][i] (NaN outside the grid or next to a hole):
 *   linear (bilinear), nearest, cubic (a not-a-knot spline along x, then along y: no holes allowed).
 */
export function interp2(g, xq, yq, method) {
  const { x, y, z } = g, n = x.length, m = y.length;
  const inX = v => v >= x[0] && v <= x[n - 1], inY = v => v >= y[0] && v <= y[m - 1];
  if (method === 'cubic') {
    if (n < 2 || m < 2) throw new Error('La griglia deve avere almeno 2 righe e 2 colonne');
    if (z.some(r => r.some(v => !Number.isFinite(v)))) throw new Error('La griglia ha dei buchi: il metodo cubico non li accetta (usa lineare o più vicino)');
    const kind = k => (k >= 3 ? 'notaknot' : 'linear');
    // along x on every row, then along y on every new column
    const rows = z.map(r => { const f = interpolator(x, r, kind(n)); return xq.map(v => (inX(v) ? f(v) : NaN)); });
    const out = yq.map(() => new Array(xq.length));
    for (let i = 0; i < xq.length; i++) {
      const col = rows.map(r => r[i]);
      if (!Number.isFinite(col[0])) { for (let j = 0; j < yq.length; j++) out[j][i] = NaN; continue; }
      const f = interpolator(y, col, kind(m));
      for (let j = 0; j < yq.length; j++) out[j][i] = inY(yq[j]) ? f(yq[j]) : NaN;
    }
    return out;
  }
  const near = (axis, v) => { if (axis.length === 1) return 0; const i = segmentOf(axis, v); return v - axis[i] < axis[i + 1] - v ? i : i + 1; };
  return yq.map(vy => xq.map(vx => {
    if (!inX(vx) || !inY(vy)) return NaN;
    if (method === 'nearest') return z[near(y, vy)][near(x, vx)];
    const i = n > 1 ? segmentOf(x, vx) : 0, j = m > 1 ? segmentOf(y, vy) : 0;
    const tx = n > 1 ? (vx - x[i]) / (x[i + 1] - x[i]) : 0, ty = m > 1 ? (vy - y[j]) / (y[j + 1] - y[j]) : 0;
    const at = (jj, ii) => z[Math.min(jj, m - 1)][Math.min(ii, n - 1)];
    const a = at(j, i), b = tx ? at(j, i + 1) : 0, c = ty ? at(j + 1, i) : 0, d = tx && ty ? at(j + 1, i + 1) : 0;
    return a * (1 - tx) * (1 - ty) + b * tx * (1 - ty) + c * (1 - tx) * ty + d * tx * ty;
  }));
}

// ---- scattered points

/** The points with the same (x, y) merged (their mean z), without holes. */
export function mergePoints(xs, ys, zs) {
  const map = new Map();
  for (let i = 0; i < xs.length; i++) {
    if (!Number.isFinite(xs[i]) || !Number.isFinite(ys[i]) || !Number.isFinite(zs[i])) continue;
    const k = `${xs[i]},${ys[i]}`, e = map.get(k);
    if (e) { e.z += zs[i]; e.k++; } else map.set(k, { x: xs[i], y: ys[i], z: zs[i], k: 1 });
  }
  return [...map.values()].map(p => ({ x: p.x, y: p.y, z: p.z / p.k }));
}

/**
 * The Delaunay triangles of points [{ x, y }] (Bowyer–Watson on coordinates scaled to a unit box):
 * a list of [a, b, c] indexes, anticlockwise. Empty when the points are all on one line.
 */
export function delaunay(pts) {
  const n = pts.length;
  if (n < 3) return [];
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const p of pts) { if (p.x < x0) x0 = p.x; if (p.x > x1) x1 = p.x; if (p.y < y0) y0 = p.y; if (p.y > y1) y1 = p.y; }
  const s = Math.max(x1 - x0, y1 - y0) || 1;
  const P = pts.map(p => [(p.x - x0) / s, (p.y - y0) / s]);
  P.push([-10, -10], [11, -10], [0.5, 20]);   // the super triangle
  const circ = (a, b, c) => {
    const [ax, ay] = P[a], [bx, by] = P[b], [cx, cy] = P[c];
    const d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
    if (Math.abs(d) < 1e-18) return { x: 0, y: 0, r2: Infinity };
    const a2 = ax * ax + ay * ay, b2 = bx * bx + by * by, c2 = cx * cx + cy * cy;
    const ux = (a2 * (by - cy) + b2 * (cy - ay) + c2 * (ay - by)) / d, uy = (a2 * (cx - bx) + b2 * (ax - cx) + c2 * (bx - ax)) / d;
    return { x: ux, y: uy, r2: (ax - ux) ** 2 + (ay - uy) ** 2 };
  };
  let tris = [{ v: [n, n + 1, n + 2], c: circ(n, n + 1, n + 2) }];
  // inserted in a scattered order (sorted by x): fewer long thin triangles on the way
  const order = P.slice(0, n).map((_, i) => i).sort((i, j) => P[i][0] - P[j][0] || P[i][1] - P[j][1]);
  for (const i of order) {
    const [px, py] = P[i], bad = [], keep = [];
    for (const t of tris) ((px - t.c.x) ** 2 + (py - t.c.y) ** 2 < t.c.r2 * (1 + 1e-12) ? bad : keep).push(t);
    const edges = new Map();
    for (const t of bad) for (let k = 0; k < 3; k++) {
      const a = t.v[k], b = t.v[(k + 1) % 3], key = a < b ? `${a},${b}` : `${b},${a}`;
      if (edges.has(key)) edges.delete(key); else edges.set(key, [a, b]);
    }
    for (const [a, b] of edges.values()) keep.push({ v: [a, b, i], c: circ(a, b, i) });
    tris = keep;
  }
  const out = [];
  for (const t of tris) {
    if (t.v.some(k => k >= n)) continue;
    const [a, b, c] = t.v;
    const area = (P[b][0] - P[a][0]) * (P[c][1] - P[a][1]) - (P[c][0] - P[a][0]) * (P[b][1] - P[a][1]);
    if (Math.abs(area) < 1e-14) continue;
    out.push(area > 0 ? [a, b, c] : [a, c, b]);
  }
  return out;
}

/**
 * Scattered points to a grid: values at (xs[i], ys[j]) → z[j][i].
 *   method   linear (on the Delaunay triangles) | nearest | v4 (biharmonic spline, smooth; ≤ 500 points)
 *   outside  'empty' (NaN outside the convex hull of the points, as MATLAB) | 'nearest' (the nearest point's value)
 * { z, triangles }: the values and the number of Delaunay triangles.
 */
export function griddata(pts, xs, ys, method, outside = 'empty') {
  const n = pts.length;
  if (n < 3) throw new Error('Servono almeno 3 punti diversi');
  const tris = delaunay(pts);
  if (!tris.length) throw new Error('I punti sono tutti su una linea: non fanno una superficie');
  const nx = xs.length, ny = ys.length;
  const out = ys.map(() => new Array(nx).fill(NaN));
  const inHull = ys.map(() => new Array(nx).fill(false));
  // each triangle paints the nodes of the grid inside it (linear: the plane through its corners)
  const sx0 = xs[0], sx1 = xs[nx - 1], sy0 = ys[0], sy1 = ys[ny - 1];
  const idx = (axis, v, up) => { const i = axis.length > 1 ? segmentOf(axis, v) : 0; return up ? Math.min(axis.length - 1, i + 1) : i; };
  for (const [a, b, c] of tris) {
    const A = pts[a], B = pts[b], C = pts[c];
    const lx = Math.min(A.x, B.x, C.x), hx = Math.max(A.x, B.x, C.x), ly = Math.min(A.y, B.y, C.y), hy = Math.max(A.y, B.y, C.y);
    if (hx < sx0 || lx > sx1 || hy < sy0 || ly > sy1) continue;
    const i0 = idx(xs, Math.max(lx, sx0), false), i1 = idx(xs, Math.min(hx, sx1), true), j0 = idx(ys, Math.max(ly, sy0), false), j1 = idx(ys, Math.min(hy, sy1), true);
    const det = (B.y - C.y) * (A.x - C.x) + (C.x - B.x) * (A.y - C.y);
    const tol = -1e-9;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const qx = xs[i], qy = ys[j];
      const l1 = ((B.y - C.y) * (qx - C.x) + (C.x - B.x) * (qy - C.y)) / det, l2 = ((C.y - A.y) * (qx - C.x) + (A.x - C.x) * (qy - C.y)) / det, l3 = 1 - l1 - l2;
      if (l1 < tol || l2 < tol || l3 < tol) continue;
      inHull[j][i] = true;
      if (method === 'linear') out[j][i] = l1 * A.z + l2 * B.z + l3 * C.z;
    }
  }
  const nearestZ = (qx, qy) => { let best = Infinity, z = NaN; for (const p of pts) { const d = (p.x - qx) ** 2 + (p.y - qy) ** 2; if (d < best) { best = d; z = p.z; } } return z; };
  let v4 = null;
  if (method === 'v4') {
    if (n > 500) throw new Error(`Il metodo biarmonico accetta al massimo 500 punti (ne sono arrivati ${n}): usa il lineare`);
    // Green's function of the biharmonic operator, g(r) = r² (ln r − 1), on coordinates scaled to a unit box
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const p of pts) { if (p.x < x0) x0 = p.x; if (p.x > x1) x1 = p.x; if (p.y < y0) y0 = p.y; if (p.y > y1) y1 = p.y; }
    const s = Math.max(x1 - x0, y1 - y0) || 1;
    const P = pts.map(p => [(p.x - x0) / s, (p.y - y0) / s]);
    const g = r2 => (r2 > 0 ? r2 * (0.5 * Math.log(r2) - 1) : 0);
    const G = P.map(p => P.map(q => g((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2)));
    const w = solveDense(G, pts.map(p => p.z));
    v4 = (qx, qy) => { const ux = (qx - x0) / s, uy = (qy - y0) / s; let sum = 0; for (let k = 0; k < n; k++) sum += w[k] * g((ux - P[k][0]) ** 2 + (uy - P[k][1]) ** 2); return sum; };
  }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    if (!inHull[j][i]) { if (outside === 'nearest') out[j][i] = nearestZ(xs[i], ys[j]); continue; }
    if (method === 'nearest') out[j][i] = nearestZ(xs[i], ys[j]);
    else if (method === 'v4') out[j][i] = v4(xs[i], ys[j]);
  }
  return { z: out, triangles: tris.length };
}

/** A x = b by Gaussian elimination with partial pivoting (A square, copied). */
export function solveDense(A, b) {
  const n = b.length, M = A.map((r, i) => [...r, b[i]]);
  for (let k = 0; k < n; k++) {
    let p = k; for (let i = k + 1; i < n; i++) if (Math.abs(M[i][k]) > Math.abs(M[p][k])) p = i;
    if (Math.abs(M[p][k]) < 1e-300) throw new Error('Il sistema non ha una sola soluzione (punti ripetuti?)');
    [M[k], M[p]] = [M[p], M[k]];
    for (let i = k + 1; i < n; i++) { const f = M[i][k] / M[k][k]; if (f) for (let j = k; j <= n; j++) M[i][j] -= f * M[k][j]; }
  }
  const x = new Array(n);
  for (let i = n - 1; i >= 0; i--) { let s = M[i][n]; for (let j = i + 1; j < n; j++) s -= M[i][j] * x[j]; x[i] = s / M[i][i]; }
  return x;
}
