/**
 * Numerical analysis blocks in two variables: interpolation on a grid (num.interpolate2, as MATLAB's
 * interp2) and from scattered points to a grid (num.griddata). Their grids { x, y, z } (z[j][i] at
 * (x[i], y[j]), null for a hole) go straight to the 3D surface, the contour plot and the colour map.
 */
import * as G from './grid2d.js';
import { L, intIn, real, pure, checkList } from './common.js';

const MAX_POINTS = 5000;
const tidy = v => (Number.isFinite(v) ? Number(v.toPrecision(12)) : null);
const gridOut = (x, y, z) => ({ x: x.map(tidy), y: y.map(tidy), z: z.map(r => r.map(tidy)) });

/** A number, a list of numbers, or nothing (empty text or input), from an input or a setting. */
function query(inputs, c, port) {
  let v = inputs[port] !== undefined ? inputs[port] : c.linked(port) ? undefined : c.config[port];
  if (v === undefined || v === null || (typeof v === 'string' && !v.trim())) return null;
  // a text of several numbers: separated by spaces, semicolons or «, » (a comma alone is a decimal comma)
  if (typeof v === 'string') { const parts = v.replace(/,\s+/g, ' ').trim().split(/[\s;]+/); if (parts.length > 1) v = parts; }
  if (Array.isArray(v)) {
    const list = checkList(v, `La lista delle ${port}`).map((t, i) => real(t, `${port}, elemento ${i + 1}`));
    if (!list.length) return null;
    if (list.length > G.GRID_SIDE) throw new Error(`Troppi valori di ${port}: al massimo ${G.GRID_SIDE}`);
    return list;
  }
  return real(v, port);
}

/** The scattered points from x, y, z lists, or from a list of points on x ([{ x, y, z }] or [[x, y, z]]). */
function pointsOf(inputs) {
  const xs = inputs.x;
  if (!Array.isArray(xs)) throw new Error('Servono i punti: le liste x, y e z, oppure una lista di punti { x, y, z } su x');
  let px, py, pz;
  if (xs.length && xs[0] !== null && typeof xs[0] === 'object' && inputs.y === undefined) {
    const at = (p, k, i) => Number(Array.isArray(p) ? p[i] : p?.[k]);
    px = xs.map(p => at(p, 'x', 0)); py = xs.map(p => at(p, 'y', 1)); pz = xs.map(p => at(p, 'z', 2));
  } else {
    if (!Array.isArray(inputs.y) || !Array.isArray(inputs.z)) throw new Error('Servono le liste x, y e z');
    if (xs.length !== inputs.y.length || xs.length !== inputs.z.length) throw new Error(`Le liste x, y e z devono essere lunghe uguali (${xs.length}, ${inputs.y.length}, ${inputs.z.length})`);
    const n = v => (typeof v === 'number' ? v : v === null || v === undefined || v === '' ? NaN : Number(String(v).replace(',', '.')));
    px = xs.map(n); py = inputs.y.map(n); pz = inputs.z.map(n);
  }
  if (px.length > MAX_POINTS) throw new Error(`Troppi punti (al massimo ${MAX_POINTS})`);
  // a point that is not three numbers is an error, not a point left out without a word
  const bad = px.findIndex((v, i) => !Number.isFinite(v) || !Number.isFinite(py[i]) || !Number.isFinite(pz[i]));
  if (bad >= 0) throw new Error(`Il punto ${bad + 1} non ha x, y e z numerici`);
  return G.mergePoints(px, py, pz);
}

const checkCells = (nx, ny) => { if (nx * ny > G.GRID_CELLS) throw new Error(`Griglia troppo grande: ${nx} × ${ny} nodi, al massimo ${G.GRID_CELLS}`); };

export const blocks = [
  pure({
    type: 'num.interpolate2', autostart: false, icon: 'grid', label: L('Interpolation on a grid (interp2)', 'Interpolazione su una griglia (interp2)'),
    inputs: [
      { name: 'grid', type: 'any', label: L('grid { x, y, z }', 'griglia { x, y, z }') },
      { name: 'x', type: 'any', label: L('x (number or list)', 'x (numero o lista)') },
      { name: 'y', type: 'any', label: L('y (number or list)', 'y (numero o lista)') },
    ],
    outputs: [
      { name: 'grid', type: 'object', label: L('grid (new)', 'griglia (nuova)') },
      { name: 'value', type: 'number', label: L('value at (x, y)', 'valore in (x, y)') },
    ],
    config: [
      { key: 'method', type: 'select', default: 'linear', options: [
        { value: 'linear', label: L('Linear (bilinear)', 'Lineare (bilineare)') },
        { value: 'nearest', label: L('Nearest node', 'Nodo più vicino') },
        { value: 'cubic', label: L('Cubic (bicubic spline)', 'Cubica (spline bicubica)') },
      ], label: L('Method', 'Metodo') },
      { key: 'x', type: 'text', default: '', label: L('x (when the input is not linked; empty: refine)', 'x (se l\'ingresso non è collegato; vuoto: infittisci)') },
      { key: 'y', type: 'text', default: '', label: L('y (when the input is not linked; empty: refine)', 'y (se l\'ingresso non è collegato; vuoto: infittisci)') },
      { key: 'refine', type: 'number', default: 4, min: 2, max: 10, label: L('Refine k times (without x and y)', 'Infittisci k volte (senza x e y)') },
    ],
    compute(inputs, c) {
      if (inputs.grid === undefined) throw new Error('Serve una griglia sull\'ingresso griglia');
      const g = G.gridOf(inputs.grid);
      const method = ['nearest', 'cubic'].includes(c.config.method) ? c.config.method : 'linear';
      let xq = query(inputs, c, 'x'), yq = query(inputs, c, 'y');
      const k = intIn(c.config.refine ?? 4, 2, 10, 'Infittisci');
      if (xq === null) xq = G.refine(g.x, k);
      if (yq === null) yq = G.refine(g.y, k);
      if (typeof xq === 'number' && typeof yq === 'number') {
        const v = G.interp2(g, [xq], [yq], method)[0][0];
        return { value: Number.isFinite(v) ? tidy(v) : null };
      }
      const xs = typeof xq === 'number' ? [xq] : xq, ys = typeof yq === 'number' ? [yq] : yq;
      checkCells(xs.length, ys.length);
      return { grid: gridOut(xs, ys, G.interp2(g, xs, ys, method)) };
    },
  }),

  pure({
    type: 'num.griddata', autostart: false, icon: 'grid', label: L('Scattered points to a grid (griddata)', 'Da punti sparsi a una griglia (griddata)'),
    inputs: [
      { name: 'x', type: 'list', label: L('x (or the points { x, y, z })', 'x (o i punti { x, y, z })') },
      { name: 'y', type: 'list' },
      { name: 'z', type: 'list' },
      { name: 'xq', type: 'list', label: L('x of the grid (empty: automatic)', 'x della griglia (vuoto: automatiche)'), hidden: true },
      { name: 'yq', type: 'list', label: L('y of the grid (empty: automatic)', 'y della griglia (vuoto: automatiche)'), hidden: true },
    ],
    outputs: [
      { name: 'grid', type: 'object', label: L('grid { x, y, z }', 'griglia { x, y, z }') },
      { name: 'triangles', type: 'number', label: L('triangles', 'triangoli'), hidden: true },
    ],
    config: [
      { key: 'method', type: 'select', default: 'linear', options: [
        { value: 'linear', label: L('Linear (Delaunay triangles)', 'Lineare (triangoli di Delaunay)') },
        { value: 'nearest', label: L('Nearest point', 'Punto più vicino') },
        { value: 'v4', label: L('Smooth (biharmonic spline, at most 500 points)', 'Morbida (spline biarmonica, al massimo 500 punti)') },
      ], label: L('Method', 'Metodo') },
      { key: 'outside', type: 'select', default: 'empty', options: [
        { value: 'empty', label: L('Empty (as MATLAB)', 'Vuoto (come MATLAB)') },
        { value: 'nearest', label: L('The value of the nearest point', 'Il valore del punto più vicino') },
      ], label: L('Outside the points (the convex hull)', 'Fuori dai punti (l\'involucro convesso)') },
      { key: 'nx', type: 'number', default: 50, min: 2, max: 1000, label: L('Nodes along x (automatic grid)', 'Nodi lungo x (griglia automatica)') },
      { key: 'ny', type: 'number', default: 50, min: 2, max: 1000, label: L('Nodes along y (automatic grid)', 'Nodi lungo y (griglia automatica)') },
    ],
    compute(inputs, c) {
      const pts = pointsOf(inputs);
      if (pts.length < 3) throw new Error('Servono almeno 3 punti diversi');
      const method = ['nearest', 'v4'].includes(c.config.method) ? c.config.method : 'linear';
      const outside = c.config.outside === 'nearest' ? 'nearest' : 'empty';
      const axis = (port, key, lo, hi) => {
        const given = inputs[port];
        if (given !== undefined && given !== null && !Array.isArray(given)) throw new Error(`${port}: serve una lista di numeri (vuota: griglia automatica)`);
        if (Array.isArray(given) && given.length) {
          const a = checkList(given, `La lista ${port}`).map((t, i) => real(t, `${port}, elemento ${i + 1}`));
          if (a.length > G.GRID_SIDE) throw new Error(`Troppi valori di ${port}: al massimo ${G.GRID_SIDE}`);
          for (let i = 1; i < a.length; i++) if (!(a[i] > a[i - 1])) throw new Error(`I valori di ${port} devono crescere, senza ripetizioni`);
          return a;
        }
        return G.linspace(lo, hi, intIn(c.config[key] ?? 50, 2, G.GRID_SIDE, key === 'nx' ? 'Nodi lungo x' : 'Nodi lungo y'));
      };
      const xs = axis('xq', 'nx', Math.min(...pts.map(p => p.x)), Math.max(...pts.map(p => p.x)));
      const ys = axis('yq', 'ny', Math.min(...pts.map(p => p.y)), Math.max(...pts.map(p => p.y)));
      checkCells(xs.length, ys.length);
      const { z, triangles } = G.griddata(pts, xs, ys, method, outside);
      return { grid: gridOut(xs, ys, z), triangles };
    },
  }),
];

