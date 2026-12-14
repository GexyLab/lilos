/**
 * The polar kind of the SDK charts: values by direction (an angle) as distances from the centre,
 * on the canvas of charts.js. Radiation patterns of antennas, microphone arrays, loudspeakers and
 * sonars (in dB), wind by direction, vibrations by the angle of a shaft.
 *
 * Data: { angle: [], value: [] } (also theta / r), [{ angle, value }], [[angle, value]]; several
 * named series as a list or an object name → data (sig.arrayPattern gives { angle, db }).
 * Options:
 *   angleUnit  'deg' (default) | 'rad': the unit of the angles in the data (labels are degrees)
 *   zero       'right' (default: 0° on the right, as in mathematics) | 'top' (0° up: antennas)
 *   direction  'ccw' (default: anticlockwise) | 'cw'
 *   (zero, direction and rScale left out or 'auto' follow the data: a payload { angle, db } is in
 *   dB, and it may say zero and direction itself, as sig.arrayPattern does: 'top', 'cw')
 *   span       'full' (default) | 'half' (−90° … 90° round the zero: the front of an antenna)
 *   rScale     'linear' (default) | 'db': the values are dB, the centre is the floor
 *   dbFrom     with rScale 'db': 'db' (the values are dB already) | 'amplitude' (20 log10) | 'power' (10 log10)
 *   floor      the dB at the centre (−40); rMin, rMax (linear: the centre and the edge; empty: 0 and the largest)
 *   normalize  (false) the largest value becomes 0 dB (or 1)
 *   fill (false), markers (auto: when a series has few points)
 *   beamwidth, sidelobe (false): on the first series, the width at −3 dB round the largest value
 *     and the highest lobe outside the main one (relative to it)
 */
import { niceTicks, formatNumber, decimalsOf } from './scale.js';
import { isPlain, toNumber, finite } from './data.js';
import { s } from './kinds.js';
import { itemsOf } from './grids.js';

const RAD = Math.PI / 180;

/** A series of { a, v } (a in the data's unit) from the accepted shapes, or null. */
function polarOf(v) {
  let out = null, hint = null;
  if (isPlain(v)) {
    const a = v.angle ?? v.angles ?? v.theta, r = v.value ?? v.values ?? v.db ?? v.r;
    // what the data says about how to draw it: dB values, an antenna's 0° at the top turning clockwise
    hint = {
      rScale: Array.isArray(v.db) && !Array.isArray(v.value ?? v.values) ? 'db' : undefined,
      zero: ['right', 'top'].includes(v.zero) ? v.zero : undefined,
      direction: ['ccw', 'cw'].includes(v.direction) ? v.direction : undefined,
    };
    if (Array.isArray(a) && Array.isArray(r)) { const k = Math.min(a.length, r.length); out = Array.from({ length: k }, (_, i) => ({ a: toNumber(a[i]), v: toNumber(r[i]) })); }
  } else if (Array.isArray(v) && v.length) {
    if (v.every(p => isPlain(p) && ('angle' in p || 'theta' in p))) out = v.map(p => ({ a: toNumber(p.angle ?? p.theta), v: toNumber(p.value ?? p.db ?? p.r) }));
    else if (v.every(p => Array.isArray(p) && p.length === 2 && !Array.isArray(p[0]))) out = v.map(p => ({ a: toNumber(p[0]), v: toNumber(p[1]) }));
  }
  if (!out) return null;
  out = out.filter(p => Number.isFinite(p.a) && (Number.isFinite(p.v) || p.v === -Infinity));
  return out.length ? { type: 'polar', pts: out, hint } : null;
}

/** The options with the data's hints where they are 'auto' or not given (the first series' hints). */
function withHints(opts, hint) {
  if (!hint) return opts;
  const o = { ...opts };
  for (const k of ['rScale', 'zero', 'direction']) if ((o[k] === undefined || o[k] === 'auto') && hint[k]) o[k] = hint[k];
  return o;
}
const parsePolar = input => itemsOf(input, polarOf);

function empty(ctx) {
  s('text', { x: ctx.w / 2, y: ctx.h / 2, class: 'empty', 'text-anchor': 'middle', dy: '0.32em', text: ctx.t('empty') }, ctx.g);
  ctx.layer();
  return { size: 0 };
}

/** The value as drawn: dB from linear values when asked, and normalised. */
function valuesOf(list, opts) {
  const db = opts.rScale === 'db';
  const conv = !db || opts.dbFrom === 'db' || !opts.dbFrom ? v => v : opts.dbFrom === 'power' ? v => 10 * Math.log10(Math.abs(v)) : v => 20 * Math.log10(Math.abs(v));
  // angles in degrees, in (−180, 180]; the half view keeps −90 … 90
  const deg = a => { const d = (((opts.angleUnit === 'rad' ? a / RAD : a) + 180) % 360 + 360) % 360 - 180; return d === -180 ? 180 : d; };
  const out = list.map(se => ({ se, pts: se.data.pts.map(p => ({ a: deg(p.a), v: conv(p.v), raw: p.v })).filter(p => opts.span !== 'half' || Math.abs(p.a) <= 90) }));
  if (opts.normalize === true) {
    for (const o of out) {
      let mx = -Infinity; for (const p of o.pts) if (p.v > mx && Number.isFinite(p.v)) mx = p.v;
      if (Number.isFinite(mx)) for (const p of o.pts) p.v = db ? p.v - mx : (mx ? p.v / mx : p.v);
    }
  }
  return out;
}

/**
 * −3 dB width (or 1/√2 of the peak, linear) and the highest side lobe of a series sorted by angle.
 * When the angles go all round (the gap from the last back to the first is no larger than the
 * others), the ends join: a lobe across ±180° is one lobe, not two halves.
 */
function lobes(sorted, db) {
  const pts = sorted.filter((p, i) => i === 0 || p.a !== sorted[i - 1].a);
  const n = pts.length;
  if (n < 3) return null;
  let gap = 0; for (let i = 1; i < n; i++) gap = Math.max(gap, pts[i].a - pts[i - 1].a);
  const circular = 360 - (pts[n - 1].a - pts[0].a) <= gap * 1.5 + 1e-9;
  const wrap = i => ((i % n) + n) % n;
  const at = i => pts[circular ? wrap(i) : i];
  const inside = i => circular || (i >= 0 && i < n);
  // the angle of an index, unwrapped (index −1 is the last point, 360° back)
  const ang = i => (circular ? pts[wrap(i)].a + 360 * Math.floor(i / n) : pts[i].a);
  let k = 0; for (let i = 1; i < n; i++) if (pts[i].v > pts[k].v) k = i;
  const peak = pts[k].v, cut = db ? peak - 3 : peak / Math.SQRT2;
  const edge = (dir) => {
    let i = k, steps = 0;
    while (inside(i + dir) && steps < n && at(i + dir).v >= cut) { i += dir; steps++; }
    const j = i + dir;
    if (!inside(j) || steps >= n) return null;
    const t = (at(i).v - cut) / ((at(i).v - at(j).v) || 1);
    return ang(i) + (ang(j) - ang(i)) * t;
  };
  const left = edge(-1), right = edge(1);
  // the main lobe ends at the first minimum on each side; a side lobe is the top of another lobe
  // (a local maximum) lower than the main one: a lobe as high as the main (the mirror image of a
  // linear array, a grating lobe) is a main lobe too
  let l = k; while (inside(l - 1) && k - l < n && at(l - 1).v <= at(l).v) l--;
  let r = k; while (inside(r + 1) && r - k < n && at(r + 1).v <= at(r).v) r++;
  const inMain = i => (circular ? [i - n, i, i + n].some(j => j >= l && j <= r) : i >= l && i <= r);
  const tol = db ? 0.05 : Math.abs(peak) * 0.005;
  let side = null;
  for (let i = 0; i < n; i++) {
    if (inMain(i)) continue;
    const p = pts[i], prev = inside(i - 1) ? at(i - 1).v : -Infinity, next = inside(i + 1) ? at(i + 1).v : -Infinity;
    if (!Number.isFinite(p.v) || p.v < prev || p.v < next || p.v >= peak - tol) continue;
    if (!side || p.v > side.v) side = p;
  }
  return { peak: pts[k], left, right, width: left !== null && right !== null ? right - left : null, side, rel: side ? (db ? side.v - peak : side.v / peak) : null };
}

function polar(ctx) {
  const { w, h } = ctx;
  const list = ctx.series.filter(se => se.data?.pts?.length);
  if (!list.length) return empty(ctx);
  const opts = withHints(ctx.opts, list[0].data.hint);
  const g2 = ctx.layer();
  const ink = ctx.resolve('var(--lui-chart-label)'), grid = ctx.resolve('var(--lui-chart-grid)'), axis = ctx.resolve('var(--lui-chart-axis)'), bg = ctx.resolve('var(--lui-chart-bg)');
  const db = opts.rScale === 'db';
  const data = valuesOf(list, opts);
  let vmax = -Infinity, vmin = Infinity;
  for (const o of data) for (const p of o.pts) if (Number.isFinite(p.v)) { if (p.v > vmax) vmax = p.v; if (p.v < vmin) vmin = p.v; }
  if (!Number.isFinite(vmax)) vmax = db ? 0 : 1;
  // the radius: dB from the floor to the top (rounded up to 10 dB), linear from rMin (0) to rMax
  let r0, r1;
  if (db) {
    const fl = toNumber(opts.floor);
    r1 = Number.isFinite(toNumber(opts.rMax)) ? toNumber(opts.rMax) : Math.ceil((vmax - 1e-9) / 10) * 10;
    r0 = Number.isFinite(fl) ? fl : r1 - 40;
    if (!(r0 < r1)) r0 = r1 - 40;
  } else {
    const a = toNumber(opts.rMin), b = toNumber(opts.rMax);
    r0 = Number.isFinite(a) ? a : Math.min(0, vmin);
    r1 = Number.isFinite(b) ? b : niceTicks(r0, vmax, 4).max;
    if (!(r1 > r0)) r1 = r0 + 1;
  }
  const rt = niceTicks(r0, r1, db ? Math.max(2, Math.round((r1 - r0) / 10)) : 4, { fixedMin: r0, fixedMax: r1 });
  const dec = decimalsOf(rt.step);
  // angles: φ on the screen (mathematical, radians) from θ in degrees
  const base = opts.zero === 'top' ? 90 : 0, sign = opts.direction === 'cw' ? -1 : 1;
  const half = opts.span === 'half';
  const phi = th => (base + sign * th) * RAD;
  // the place: the circle (or the half circle) as large as fits, labels round it
  const marks = (opts.beamwidth === true || opts.sidelobe === true) && list.length;
  const ext = []; for (let th = half ? -90 : -180; th <= (half ? 90 : 180); th += 5) ext.push([Math.cos(phi(th)), -Math.sin(phi(th))]);
  if (half) ext.push([0, 0]);
  const bx = [Math.min(...ext.map(p => p[0])), Math.max(...ext.map(p => p[0]))], by = [Math.min(...ext.map(p => p[1])), Math.max(...ext.map(p => p[1]))];
  const padL = 30, padR = marks ? 150 : 30, padT = 22, padB = 22;
  const R = Math.max(20, Math.min((w - padL - padR) / (bx[1] - bx[0]), (h - padT - padB) / (by[1] - by[0])));
  const cx = padL + (w - padL - padR - R * (bx[1] - bx[0])) / 2 - bx[0] * R, cy = padT + (h - padT - padB - R * (by[1] - by[0])) / 2 - by[0] * R;
  const rad = v => R * Math.max(0, Math.min(1, (v - r0) / (r1 - r0)));
  const at = (th, v) => { const r = rad(v), p = phi(th); return [cx + r * Math.cos(p), cy - r * Math.sin(p)]; };
  const th0 = half ? -90 : -180, th1 = half ? 90 : 180;
  const arc = (r) => { g2.beginPath(); for (let th = th0; th <= th1; th += 2) { const p = phi(th), x = cx + r * Math.cos(p), y = cy - r * Math.sin(p); if (th === th0) g2.moveTo(x, y); else g2.lineTo(x, y); } if (!half) g2.closePath(); };

  // grid: rings and spokes
  g2.lineWidth = 1;
  g2.fillStyle = bg;
  arc(R); if (half) { g2.lineTo(cx, cy); g2.closePath(); } g2.fill();
  g2.font = ctx.font; g2.textBaseline = 'middle';
  for (const v of rt.ticks) { arc(rad(v)); g2.strokeStyle = v === rt.ticks[rt.ticks.length - 1] ? axis : grid; if (opts.grid !== false || v === rt.ticks[rt.ticks.length - 1]) g2.stroke(); }
  const spoke = R > 140 ? 15 : 30;
  for (let th = th0; th <= th1 - (half ? 0 : spoke); th += spoke) {
    const [x, y] = at(th, r1);
    if (opts.grid !== false) { g2.beginPath(); g2.moveTo(cx, cy); g2.lineTo(x, y); g2.strokeStyle = grid; g2.stroke(); }
    const p = phi(th), lx = cx + (R + 14) * Math.cos(p), ly = cy - (R + 12) * Math.sin(p);
    g2.fillStyle = ink; g2.textAlign = Math.abs(Math.cos(p)) < 0.3 ? 'center' : Math.cos(p) > 0 ? 'left' : 'right';
    g2.fillText(`${formatNumber(th, ctx.lang)}°`, lx + (Math.cos(p) > 0.3 ? -6 : Math.cos(p) < -0.3 ? 6 : 0), ly);
  }
  // ring values along a spoke between two labelled ones
  const labelTh = half ? (sign > 0 ? 75 : -75) : 15 + spoke * Math.floor(90 / spoke);
  g2.textAlign = 'left'; g2.fillStyle = ink;
  for (const v of rt.ticks) { if (v === rt.ticks[0] && db) continue; const [x, y] = at(labelTh, v); g2.fillText(`${formatNumber(v, ctx.lang, dec)}${db ? ' dB' : ''}`, x + 3, y - 6); }

  // the series
  const nodes = [];
  data.forEach(({ se, pts }) => {
    const color = ctx.resolve(se.color);
    const sorted = [...pts].sort((p, q) => p.a - q.a);
    g2.strokeStyle = color; g2.lineWidth = 1.8; g2.lineJoin = 'round';
    g2.beginPath();
    let open = false;
    for (const p of sorted) {
      if (!Number.isFinite(p.v) && p.v !== -Infinity) { open = false; continue; }
      const [x, y] = at(p.a, p.v === -Infinity ? r0 : p.v);
      if (open) g2.lineTo(x, y); else g2.moveTo(x, y);
      open = true;
      nodes.push({ x, y, p, se, color });
    }
    const closed = !half && sorted.length > 2 && sorted[sorted.length - 1].a - sorted[0].a >= 359;
    if (closed) g2.closePath();
    if (opts.fill === true) { g2.save(); g2.globalAlpha = 0.14; g2.fillStyle = color; g2.fill(); g2.restore(); }
    g2.stroke();
    if (opts.markers === true || (opts.markers !== false && sorted.length <= 40)) for (const nd of nodes.filter(nd => nd.se === se)) { g2.beginPath(); g2.arc(nd.x, nd.y, 2.6, 0, 2 * Math.PI); g2.fillStyle = color; g2.fill(); }
  });

  // −3 dB width and side lobe of the first series
  let lobe = null;
  if (marks) {
    const pts = [...data[0].pts].filter(p => Number.isFinite(p.v)).sort((p, q) => p.a - q.a);
    lobe = lobes(half ? pts.filter(p => p.a >= -90 && p.a <= 90) : pts, db);
    const lines = [];
    const red = ctx.resolve('var(--lui-chart-8)'), orange = ctx.resolve('var(--lui-chart-2)');
    if (lobe && opts.beamwidth === true && lobe.width !== null) {
      g2.setLineDash([4, 3]); g2.strokeStyle = red; g2.lineWidth = 1.2;
      for (const a of [lobe.left, lobe.right]) { const [x, y] = at(a, r1); g2.beginPath(); g2.moveTo(cx, cy); g2.lineTo(x, y); g2.stroke(); }
      g2.setLineDash([]);
      lines.push([red, `${ctx.t('beamwidth')}: ${formatNumber(Number(lobe.width.toFixed(1)), ctx.lang)}°`]);
    }
    if (lobe?.side && opts.sidelobe === true) {
      const [x, y] = at(lobe.side.a, lobe.side.v);
      g2.beginPath(); g2.arc(x, y, 4, 0, 2 * Math.PI); g2.fillStyle = orange; g2.fill();
      lines.push([orange, `${ctx.t('sidelobe')}: ${db ? `${formatNumber(Number(lobe.rel.toFixed(1)), ctx.lang)} dB` : formatNumber(Number(lobe.rel.toFixed(3)), ctx.lang)}`], [ink, `${ctx.t('angle')}: ${formatNumber(Number(lobe.side.a.toFixed(1)), ctx.lang)}°`]);
    }
    g2.textAlign = 'left'; g2.textBaseline = 'top';
    lines.forEach(([c, text], i) => { g2.fillStyle = c; g2.fillText(text, w - padR + 18, padT + i * 16); });
  }

  return {
    size: 0,
    hit(mx, my) {
      let best = null, bd = 256;
      for (const nd of nodes) { const d = (nd.x - mx) ** 2 + (nd.y - my) ** 2; if (d < bd) { bd = d; best = nd; } }
      if (!best) return -1;
      const v = best.p.v;
      return {
        x: best.x, y: best.y, dots: [{ x: best.x, y: best.y, color: best.color }], title: best.se.name || '',
        rows: [{ name: ctx.t('angle'), value: `${formatNumber(Number(best.p.a.toPrecision(6)), ctx.lang)}°` }, { name: ctx.t('value'), value: finite(v) ? `${formatNumber(Number(v.toPrecision(6)), ctx.lang, ctx.decimals ?? null)}${db ? ' dB' : opts.unit ? ` ${opts.unit}` : ''}` : '—' }],
        pick: { angle: best.p.a, value: best.p.raw, series: best.se.name },
      };
    },
  };
}

function tablePolar(model, opts, t) {
  const rows = [];
  for (const se of model.series) if (se.data?.pts) for (const p of se.data.pts) rows.push([se.name, p.a, Number.isFinite(p.v) ? p.v : null]);
  return { head: [t('series'), `${t('angle')} (${opts.angleUnit === 'rad' ? 'rad' : '°'})`, t('value')], rows, types: ['text', 'num', 'num'] };
}

export const POLAR_KINDS = { polar: Object.assign(polar, { parse: parsePolar, table: tablePolar, canvas: true, payload: true }) };
