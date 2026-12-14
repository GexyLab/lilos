/**
 * The 3D view of the SDK charts (surface3d, bar3d, line3d, waterfall: charts/plot3d.js), drawn on
 * a canvas 2D with its own orthographic projection: no WebGL, no library. The data lives in a box
 * X, Y ∈ [−1, 1], Z ∈ [−zh, zh]; the three walls at the back get a grid, the near edges the ticks.
 *
 *   const pr = projector(ctx, { right, zh });    pr.P(X, Y, Z) → [px, py, depth] (bigger = farther)
 *   const box = drawBox(g2, pr, { x, y, z }, look);   box.X(v), box.Y(v), box.Z(v): value → box units
 *
 * The view { az, el, zoom } comes from charts.js (ctx.rot): az turns round the vertical axis
 * (degrees, −37.5 as MATLAB), el lifts the eye (0 … 90: from the side … from above), zoom 0.5 … 4.
 * charts.js turns it with the mouse (drag), the wheel, the arrows and + − 0.
 * The size of the box does not change while it turns: it fits the sphere round the box.
 */
import { niceTicks, decimalsOf, formatNumber, textWidth } from './scale.js';

export const VIEW3D = Object.freeze({ az: -37.5, el: 30, zoom: 1 });
const RAD = Math.PI / 180;

/** A view { az, el, zoom } from options (anything wrong becomes the default). */
export function view3dOf(v) {
  const n = (x, d) => (typeof x === 'number' && Number.isFinite(x) ? x : d);
  const az = n(Number(v?.az), VIEW3D.az), el = n(Number(v?.el), VIEW3D.el), zoom = n(Number(v?.zoom), 1);
  return { az: ((az + 180) % 360 + 360) % 360 - 180, el: Math.max(0, Math.min(90, el)), zoom: Math.max(0.5, Math.min(4, zoom)) };
}

/** The projection for a drawing of ctx.w × ctx.h, with `right` px kept for a colour bar. */
export function projector(ctx, { right = 14, left = 14, top = 10, bottom = 10, zh = 0.75 } = {}) {
  const rot = ctx.rot ?? VIEW3D;
  const a = rot.az * RAD, e = rot.el * RAD, ca = Math.cos(a), sa = Math.sin(a), ce = Math.cos(e), se = Math.sin(e);
  const aw = Math.max(40, ctx.w - left - right), ah = Math.max(40, ctx.h - top - bottom);
  // the box's square is at most 2√2 wide whatever az; its height on the screen depends on el only:
  // the size stays while the box turns round; the labels round it need about 30 px a side
  const s = Math.max(10, Math.min((aw - 64) / (2 * Math.SQRT2), (ah - 56) / (2 * zh * ce + 2 * Math.SQRT2 * se))) * (rot.zoom ?? 1);
  const cx = left + aw / 2, cy = top + ah / 2;
  return {
    s, cx, cy, zh, az: rot.az, el: rot.el, sa, ca, se, ce,
    P(X, Y, Z) {
      const xr = X * ca - Y * sa, yr = X * sa + Y * ca;
      return [cx + xr * s, cy - (yr * se + Z * ce) * s, yr * ce - Z * se];
    },
    /** Whether a direction (nx, ny, nz) in box units points to the eye. */
    facing(nx, ny, nz) { return (nx * sa + ny * ca) * ce - nz * se < 0; },
  };
}

/** The ticks of an axis: given ones [{ v, text }], or round values with the decimals of the step. */
function ticksOf(ax, lang, count) {
  if (Array.isArray(ax.ticks)) return ax.ticks;
  const nt = niceTicks(ax.min, ax.max, count, { fixedMin: ax.min, fixedMax: ax.max });
  const d = decimalsOf(nt.step);
  return nt.ticks.map(v => ({ v, text: ax.fmt ? ax.fmt(v) : formatNumber(v, lang, d) }));
}

/** min < max for an axis (an empty or flat range gets some room). */
export function axisRange(lo, hi) {
  if (!Number.isFinite(lo) || !Number.isFinite(hi)) return [0, 1];
  if (lo === hi) { const d = Math.abs(lo) * 0.1 || 1; return [lo - d, hi + d]; }
  return lo < hi ? [lo, hi] : [hi, lo];
}

/**
 * The walls, grid, ticks and names of the box. axes: { x, y, z } each { min, max, label, unit,
 * ticks?: [{ v, text }], fmt? }; look: { ink, grid, axis, pane, font, lang, gridLines }.
 * Returns the mappings value → box units.
 */
export function drawBox(g, pr, axes, look) {
  const { zh } = pr;
  const X = v => -1 + 2 * (v - axes.x.min) / (axes.x.max - axes.x.min);
  const Y = v => -1 + 2 * (v - axes.y.min) / (axes.y.max - axes.y.min);
  const Z = v => -zh + 2 * zh * (v - axes.z.min) / (axes.z.max - axes.z.min);
  const fx = pr.sa > 0 ? 1 : -1, fy = pr.ca > 0 ? 1 : -1;   // the far walls
  const poly = pts => { g.beginPath(); pts.forEach((p, i) => { const q = pr.P(...p); if (i) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }); g.closePath(); };
  const line = (p, q) => { const A = pr.P(...p), B = pr.P(...q); g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]); };
  g.save();
  g.lineWidth = 1;
  // walls
  g.fillStyle = look.pane;
  g.strokeStyle = look.axis;
  for (const w of [[[-1, -1, -zh], [1, -1, -zh], [1, 1, -zh], [-1, 1, -zh]], [[fx, -1, -zh], [fx, 1, -zh], [fx, 1, zh], [fx, -1, zh]], [[-1, fy, -zh], [1, fy, -zh], [1, fy, zh], [-1, fy, zh]]]) {
    poly(w); g.fill(); g.stroke();
  }
  const lang = look.lang ?? 'en';
  const px = Math.max(60, pr.s * 2);
  const tx = ticksOf(axes.x, lang, Math.max(2, Math.min(8, Math.floor(px / 50)))), ty = ticksOf(axes.y, lang, Math.max(2, Math.min(8, Math.floor(px / 50)))), tz = ticksOf(axes.z, lang, Math.max(2, Math.min(8, Math.floor(px * zh / 30))));
  // grid on the walls
  if (look.gridLines !== false) {
    g.strokeStyle = look.grid;
    g.beginPath();
    for (const { v } of tx) { const a = X(v); line([a, -1, -zh], [a, 1, -zh]); line([a, fy, -zh], [a, fy, zh]); }
    for (const { v } of ty) { const b = Y(v); line([-1, b, -zh], [1, b, -zh]); line([fx, b, -zh], [fx, b, zh]); }
    for (const { v } of tz) { const c = Z(v); line([fx, -1, c], [fx, 1, c]); line([-1, fy, c], [1, fy, c]); }
    g.stroke();
  }
  // ticks and names on the near edges
  g.fillStyle = look.ink;
  g.font = look.font;
  g.textBaseline = 'middle';
  g.textAlign = 'center';
  const nx = -fx, ny = -fy;
  const label = (p, text, dx = 0, dy = 0, align = 'center') => { const q = pr.P(...p); g.textAlign = align; g.fillText(text, q[0] + dx, q[1] + dy); };
  // a label sits out of the box along the edge's outer side, a little lower
  // labels too close to the one before, or to a label of the other floor axis (the front corner), are left out
  const taken = [];
  const skipDense = (list, at, shared = true) => {
    let last = null;
    return list.filter(t => {
      const q = at(t.v), room = textWidth(t.text, look.font) * 0.6 + 10;
      if (last && Math.hypot(q[0] - last[0], q[1] - last[1]) < room) return false;
      if (shared && taken.some(o => Math.abs(q[0] - o.q[0]) < (room + o.room) / 2 && Math.abs(q[1] - o.q[1]) < 14)) return false;
      last = q; return true;
    }).map(t => { if (shared) taken.push({ q: at(t.v), room: textWidth(t.text, look.font) * 0.6 + 10 }); return t; });
  };
  for (const t of skipDense(tx, v => pr.P(X(v), ny * 1.14, -zh))) label([X(t.v), ny * 1.14, -zh], t.text, 0, 5);
  for (const t of skipDense(ty, v => pr.P(nx * 1.14, Y(v), -zh))) label([nx * 1.14, Y(t.v), -zh], t.text, 0, 5);
  const c1 = [fx, ny], c2 = [nx, fy];
  const corner = pr.P(c1[0], c1[1], 0)[0] <= pr.P(c2[0], c2[1], 0)[0] ? c1 : c2;
  for (const t of skipDense(tz, v => pr.P(corner[0], corner[1], Z(v)), false)) label([corner[0], corner[1], Z(t.v)], t.text, -7, 0, 'right');
  const name = ax => [ax.label, ax.unit ? `(${ax.unit})` : ''].filter(Boolean).join(' ');
  if (name(axes.x)) label([0, ny * 1.42, -zh], name(axes.x), 0, 10);
  if (name(axes.y)) label([nx * 1.42, 0, -zh], name(axes.y), 0, 10);
  if (name(axes.z)) { const q = pr.P(corner[0], corner[1], zh); g.textAlign = 'center'; g.fillText(name(axes.z), q[0], q[1] - 14); }
  g.restore();
  return { X, Y, Z, fx, fy };
}

/** Whether (px, py) is inside a polygon of screen points [[x, y], …]. */
export function insidePolygon(pts, px, py) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if ((yi > py) !== (yj > py) && px < (xj - xi) * (py - yi) / ((yj - yi) || 1e-12) + xi) inside = !inside;
  }
  return inside;
}
