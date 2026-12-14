/**
 * The control-engineering kinds of the SDK charts: bode, nyquist, nichols, pzmap, rlocus, timeresp.
 * They draw data computed elsewhere (the Logic Studio blocks ctl.* and sig.response, or any app):
 *
 *   response  { w (rad/s) | f (Hz), db | mag, phase (degrees), margins? { gm, pm, wcg, wcp } }
 *             bode, nyquist and nichols take it; nyquist also { re, im, w }
 *   roots     { poles: [{ re, im } | [re, im] | number], zeros: […], Ts? (s, > 0: discrete) }  pzmap
 *   locus     { branches: [[{ re, im }, …], …], gains: […], poles, zeros, Ts? }               rlocus
 *   time      { t: […], y: […], Ts? (s, > 0: drawn as steps), info? { riseTime, peak, peakTime,
 *             overshoot, settlingTime, final } }                                                  timeresp
 * Each kind takes one of them, a list of them (several systems: { name, … } or { name, data }) or
 * an object name → one of them.
 *
 * Options (besides the common ones):
 *   bode: freqUnit ('rad/s' | 'Hz'), magnitude ('db' | 'abs'), phaseUnit ('deg' | 'rad'),
 *         panels ('both' | 'mag'), margins (true), wrap (false: the phase stays continuous)
 *   nyquist: mirror (true: the branch of the negative frequencies), critical (true), mGrid (false),
 *            mLevels (dB of the M circles)
 *   nichols: ngrid (true: the closed-loop grid), mLevels (dB), nLevels (degrees)
 *   pzmap, rlocus: pzGrid ('auto' | 's' | 'z' | 'none'), zetas, wns (lists), k (rlocus: the poles
 *            for this gain are marked)
 * grid: false hides the plain grid of the box, as in every kind.
 *   timeresp: characteristics (true), settle (2: the band in % of the final value)
 */
import { niceTicks, formatNumber, logTicks, textWidth } from './scale.js';
import { finite, isPlain, toNumber, safeColor } from './data.js';
import { s, positiveExtent } from './kinds.js';
import { frame, leftMargin, pathThrough, nearestPoint } from './plane2d.js';

const DEG = 180 / Math.PI;
const TAU = 2 * Math.PI;

// ---------------------------------------------------------------- the data
const json = v => { if (typeof v === 'string') { try { return JSON.parse(v); } catch { return null; } } return v; };
const nums = a => (Array.isArray(a) ? a.map(toNumber) : []);

/** Any accepted input → [{ name, color, data }] where isPayload(data). */
export function seriesOf(input, isPayload) {
  const v = json(input);
  if (v === null || v === undefined || v === '') return [];
  if (isPayload(v)) return [{ name: String(v.name ?? ''), color: safeColor(v.color), data: v }];
  if (Array.isArray(v)) {
    return v.flatMap((it, i) => {
      if (isPayload(it)) return [{ name: String(it.name ?? ''), color: safeColor(it.color), data: it }];
      if (isPlain(it) && isPayload(json(it.data))) return [{ name: String(it.name ?? ''), color: safeColor(it.color), data: json(it.data) }];
      return [];
    });
  }
  if (isPlain(v)) return Object.entries(v).filter(([, d]) => isPayload(json(d))).map(([name, d]) => ({ name, color: null, data: json(d) }));
  return [];
}

/** A complex number from { re, im }, [re, im] or a number. */
export function complexOf(v) {
  if (typeof v === 'number' || typeof v === 'string') { const n = toNumber(v); return Number.isFinite(n) ? { re: n, im: 0 } : null; }
  if (Array.isArray(v)) { const re = toNumber(v[0]), im = toNumber(v[1] ?? 0); return Number.isFinite(re) && Number.isFinite(im) ? { re, im } : null; }
  if (isPlain(v)) { const re = toNumber(v.re ?? v.real), im = toNumber(v.im ?? v.imag ?? 0); return Number.isFinite(re) && Number.isFinite(im) ? { re, im } : null; }
  return null;
}
const roots = list => (Array.isArray(list) ? list.map(complexOf).filter(Boolean) : []);

/** Phase in degrees made continuous (no jumps of 360°). */
export function unwrapDeg(ph) {
  const out = [];
  let off = 0;
  for (let i = 0; i < ph.length; i++) {
    if (!finite(ph[i])) { out.push(NaN); continue; }
    if (i && finite(ph[i - 1])) { const d = ph[i] + off - out[i - 1]; off -= 360 * Math.round(d / 360); }
    out.push(ph[i] + off);
  }
  return out;
}

const isResponse = v => isPlain(v) && (Array.isArray(v.w) || Array.isArray(v.f)) && (Array.isArray(v.db) || Array.isArray(v.mag) || (Array.isArray(v.re) && Array.isArray(v.im)));

/** A response as { w, db, phase, re, im, margins }, sorted by w, only w > 0 (a log axis). */
export function responseOf(v) {
  const w = Array.isArray(v.w) ? nums(v.w) : nums(v.f).map(f => f * TAU);
  let db, phase;
  if (Array.isArray(v.db) || Array.isArray(v.mag)) {
    db = Array.isArray(v.db) ? nums(v.db) : nums(v.mag).map(m => 20 * Math.log10(Math.abs(m)));
    phase = Array.isArray(v.phase) ? nums(v.phase) : w.map(() => NaN);
  } else {
    const re = nums(v.re), im = nums(v.im);
    db = re.map((r, i) => 20 * Math.log10(Math.hypot(r, im[i])));
    phase = unwrapDeg(re.map((r, i) => Math.atan2(im[i], r) * DEG));
  }
  const idx = w.map((_, i) => i).filter(i => w[i] > 0 && finite(w[i])).sort((a, b) => w[a] - w[b]);
  const out = { w: idx.map(i => w[i]), db: idx.map(i => db[i]), phase: idx.map(i => phase[i]) };
  out.mag = out.db.map(d => 10 ** (d / 20));
  out.re = out.mag.map((m, i) => m * Math.cos(out.phase[i] / DEG));
  out.im = out.mag.map((m, i) => m * Math.sin(out.phase[i] / DEG));
  out.margins = isPlain(v.margins) ? v.margins : marginsOf(out);
  return out;
}

/**
 * Gain and phase margins from a response: gm (dB) at wcg (phase −180° + k·360°), pm (degrees) at wcp
 * (0 dB). The most critical crossing of each; null when there is none.
 */
export function marginsOf(r) {
  const { w, db, phase } = r;
  let gm = null, wcg = null, pm = null, wcp = null;
  for (let i = 1; i < w.length; i++) {
    const p0 = phase[i - 1], p1 = phase[i];
    if (finite(p0) && finite(p1)) {
      const k = Math.floor((Math.max(p0, p1) + 180) / 360);
      const c = -180 + 360 * k;
      if ((p0 - c) * (p1 - c) <= 0 && p0 !== p1) {
        const t = (c - p0) / (p1 - p0);
        const g = -(db[i - 1] + (db[i] - db[i - 1]) * t);
        if (gm === null || Math.abs(g) < Math.abs(gm)) { gm = g; wcg = w[i - 1] * (w[i] / w[i - 1]) ** t; }
      }
    }
    if (finite(db[i - 1]) && finite(db[i]) && db[i - 1] * db[i] <= 0 && db[i - 1] !== db[i]) {
      const t = -db[i - 1] / (db[i] - db[i - 1]);
      const ph = finite(p0) && finite(p1) ? p0 + (p1 - p0) * t : NaN;
      if (finite(ph)) {
        const m = ((ph + 180) % 360 + 540) % 360 - 180;
        if (pm === null || Math.abs(m) < Math.abs(pm)) { pm = m; wcp = w[i - 1] * (w[i] / w[i - 1]) ** t; }
      }
    }
  }
  return { gm, wcg, pm, wcp };
}

// the parsers of charts.js: input → [{ name, color, data }]
const parseResponse = input => seriesOf(input, isResponse).map(se => ({ ...se, data: responseOf(se.data) })).filter(se => se.data.w.length);
const isRoots = v => isPlain(v) && (Array.isArray(v.poles) || Array.isArray(v.zeros)) && !Array.isArray(v.branches);
const parseRoots = input => seriesOf(input, isRoots).map(se => ({ ...se, data: { poles: roots(se.data.poles), zeros: roots(se.data.zeros), Ts: toNumber(se.data.Ts) > 0 ? toNumber(se.data.Ts) : 0 } }));
const isLocus = v => isPlain(v) && Array.isArray(v.branches);
const parseLocus = input => seriesOf(input, isLocus).slice(0, 1).map(se => ({
  ...se, data: { branches: se.data.branches.filter(Array.isArray).map(roots), gains: nums(se.data.gains), poles: roots(se.data.poles), zeros: roots(se.data.zeros), Ts: toNumber(se.data.Ts) > 0 ? toNumber(se.data.Ts) : 0 },
}));
const isTime = v => isPlain(v) && Array.isArray(v.t) && Array.isArray(v.y);
const parseTime = input => seriesOf(input, isTime).map(se => {
  const t = nums(se.data.t), y = nums(se.data.y);
  const idx = t.map((_, i) => i).filter(i => finite(t[i]));
  const d = { t: idx.map(i => t[i]), y: idx.map(i => y[i]), Ts: toNumber(se.data.Ts) > 0 ? toNumber(se.data.Ts) : 0 };
  d.info = { ...stepInfo(d.t, d.y), ...(isPlain(se.data.info) ? se.data.info : {}) };
  return { ...se, data: d };
});

/** Rise time (10–90 %), peak, overshoot (%), settling time (band in %), final value of a step response. */
export function stepInfo(t, y, settle = 2) {
  const n = y.length;
  if (n < 2) return {};
  const fin = y[n - 1], y0 = y[0], span = fin - y0;
  const out = { final: fin };
  if (!finite(fin) || Math.abs(span) < 1e-12) return out;
  const at = lev => { for (let i = 1; i < n; i++) if ((y[i] - y0) / span >= lev) { const a = (y[i - 1] - y0) / span, b = (y[i] - y0) / span; return t[i - 1] + (lev - a) / ((b - a) || 1) * (t[i] - t[i - 1]); } return NaN; };
  out.riseTime = at(0.9) - at(0.1);
  out.riseStart = at(0.1); out.riseEnd = at(0.9);
  let ip = 0;
  for (let i = 1; i < n; i++) if ((y[i] - y0) / span > (y[ip] - y0) / span) ip = i;
  out.peak = y[ip]; out.peakTime = t[ip];
  out.overshoot = Math.max(0, (y[ip] - fin) / span * 100);
  let is = 0;
  for (let i = n - 1; i >= 0; i--) if (Math.abs(y[i] - fin) > Math.abs(span) * settle / 100) { is = Math.min(n - 1, i + 1); break; }
  out.settlingTime = t[is] - t[0];
  return out;
}

// ---------------------------------------------------------------- common bits
const empty = ctx => { s('text', { x: ctx.w / 2, y: ctx.h / 2, class: 'empty', 'text-anchor': 'middle', dy: '0.32em', text: ctx.t('empty') }, ctx.g); return { size: 0, empty: true }; };
const fmtN = (ctx, v, d = null) => formatNumber(v, ctx.lang, d);
const sig = (ctx, v, digits = 4) => (finite(v) ? formatNumber(Number(v.toPrecision(digits)), ctx.lang) : '—');
const freqText = (ctx, w) => (ctx.opts.freqUnit === 'Hz' ? `${sig(ctx, w / TAU)} Hz` : `${sig(ctx, w)} rad/s`);
const listOpt = (v, d) => { if (Array.isArray(v)) return nums(v).filter(finite); if (typeof v === 'string' && v.trim()) return v.split(/[;,\s]+/).map(toNumber).filter(finite); return d; };
const lineAttrs = (se, extra = {}) => ({ class: 'line', style: `stroke:${se.color};${se.dash ? 'stroke-dasharray:6 3;' : ''}`, ...extra });
/** A nice [lo, hi] around values (with room), or d. */
function niceRange(values, d = [0, 1], count = 5) {
  let lo = Infinity, hi = -Infinity;
  for (const v of values) if (finite(v)) { if (v < lo) lo = v; if (v > hi) hi = v; }
  if (!(lo <= hi)) return d;
  const nt = niceTicks(lo, hi, count);
  return [nt.min, nt.max];
}
/** The index of the nearest value of a sorted list, in log distance (frequencies). */
function nearestLog(list, v) {
  let lo = 0, hi = list.length - 1;
  if (hi < 0) return -1;
  while (lo < hi) { const m = (lo + hi) >> 1; if (list[m] < v) lo = m + 1; else hi = m; }
  if (lo > 0 && Math.abs(Math.log(list[lo - 1] / v)) <= Math.abs(Math.log(list[lo] / v))) return lo - 1;
  return lo;
}
/** Grid labels that never overlap: put(x, y, text, anchor) draws one only where there is room. */
function labeler(ctx, parent) {
  const boxes = [];
  return (x, y, text, anchor = 'start') => {
    if (!finite(x) || !finite(y)) return false;
    const tw = textWidth(text, ctx.font);
    const x0 = anchor === 'end' ? x - tw : anchor === 'middle' ? x - tw / 2 : x;
    const b = { x0: x0 - 2, x1: x0 + tw + 2, y0: y - 10, y1: y + 3 };
    if (boxes.some(o => b.x0 < o.x1 && b.x1 > o.x0 && b.y0 < o.y1 && b.y1 > o.y0)) return false;
    boxes.push(b);
    s('text', { x, y, 'text-anchor': anchor, text }, parent);
    return true;
  };
}
const mark = (g, kind, x, y, color, r = 5) => {
  if (!finite(x) || !finite(y)) return;
  if (kind === 'x') s('path', { class: 'pz', d: `M${x - r} ${y - r}L${x + r} ${y + r}M${x - r} ${y + r}L${x + r} ${y - r}`, style: `stroke:${color}` }, g);
  else if (kind === 'o') s('circle', { class: 'pz', cx: x, cy: y, r: r - 0.5, style: `stroke:${color}` }, g);
  else if (kind === '+') s('path', { class: 'crit', d: `M${x - r - 1} ${y}H${x + r + 1}M${x} ${y - r - 1}V${y + r + 1}` }, g);
  else if (kind === 'sq') s('rect', { class: 'kmark', x: x - 4, y: y - 4, width: 8, height: 8, style: `fill:${color}` }, g);
};

// ---------------------------------------------------------------- Bode
function bode(ctx) {
  const { series, opts, h } = ctx;
  const list = series.filter(se => se.data?.w?.length);
  if (!list.length) return empty(ctx);
  const hz = opts.freqUnit === 'Hz';
  const xv = w => (hz ? w / TAU : w);
  const abs = opts.magnitude === 'abs', rad = opts.phaseUnit === 'rad';
  const both = opts.panels !== 'mag' && list.some(se => se.data.phase.some(finite));
  const phaseOf = se => {
    const p = se.data.phase;
    const q = opts.wrap ? p.map(v => (finite(v) ? ((v + 180) % 360 + 360) % 360 - 180 : v)) : p;
    return rad ? q.map(v => v / DEG) : q;
  };
  // the frequencies of the data, not rounded to whole decades (a response covers its own range)
  const [lo, hi] = positiveExtent(list.flatMap(se => se.data.w.map(xv)));
  const xAx = { min: lo, max: hi > lo ? hi : lo * 10, log: true, label: ctx.t('frequency'), unit: hz ? 'Hz' : 'rad/s' };
  const magVals = list.flatMap(se => (abs ? se.data.mag : se.data.db));
  let magAx;
  if (abs) { const [a, b] = positiveExtent(magVals); const l2 = logTicks(a, b); magAx = { min: l2.min, max: l2.max, log: true, label: ctx.t('magnitude') }; }
  else { const [a, b] = niceRange(magVals, [-40, 20]); magAx = { min: a, max: b, label: ctx.t('magnitude'), unit: 'dB' }; }
  const phVals = list.flatMap(phaseOf).filter(finite);
  let phAx = null;
  if (both) {
    const st = rad ? Math.PI / 4 : 45;
    let a = Math.floor(Math.min(...phVals) / st) * st, b = Math.ceil(Math.max(...phVals) / st) * st;
    if (b - a < 2 * st) { a -= st; b += st; }
    phAx = { min: a, max: b, label: ctx.t('phase'), unit: rad ? 'rad' : '°', step: rad ? null : 'deg' };
  }
  const L = leftMargin(ctx, [magAx, ...(phAx ? [phAx] : [])]);
  const split = both ? Math.round(h * 0.52) : h;
  const top = frame(ctx, { x: xAx, y: magAx, zoom: 'x', left: L, xLabels: !both, y1: split });
  const bot = both ? frame(ctx, { x: xAx, y: phAx, zoom: 'x', left: L, y0: split, top: 18 }) : null;
  // the lines
  const marginsLine = [];
  list.forEach(se => {
    const d = se.data;
    s('path', lineAttrs(se, { d: pathThrough(d.w.map((w, i) => [top.X(xv(w)), top.Y(abs ? d.mag[i] : d.db[i])])) }), top.marks);
    if (bot) {
      // a wrapped phase jumps by a turn: the line breaks there
      const ph = phaseOf(se), turn = rad ? Math.PI : 180, pts = [];
      d.w.forEach((w, i) => { if (i && Math.abs(ph[i] - ph[i - 1]) > turn) pts.push([NaN, NaN]); pts.push([bot.X(xv(w)), bot.Y(ph[i])]); });
      s('path', lineAttrs(se, { d: pathThrough(pts) }), bot.marks);
    }
    const m = d.margins;
    if (opts.margins !== false && m) marginsLine.push({ se, m });
  });
  // margins: a red segment from the curve to 0 dB (Gm) and to −180° (Pm), dashed guides across
  const ref = list.length === 1;
  for (const { se, m } of marginsLine) {
    const color = ref ? 'var(--lui-chart-8)' : se.color;
    if (finite(m.gm) && finite(m.wcg)) {
      const x = top.X(xv(m.wcg));
      const y0 = top.Y(abs ? 1 : 0), y1 = top.Y(abs ? 10 ** (-m.gm / 20) : -m.gm);
      s('line', { class: 'margin', x1: x, x2: x, y1: y0, y2: y1, style: `stroke:${color}` }, top.marks);
      if (bot) s('line', { class: 'mguide', x1: x, x2: x, y1: bot.T, y2: bot.B, style: `stroke:${color}` }, bot.marks);
    }
    if (finite(m.pm) && finite(m.wcp) && bot) {
      const x = bot.X(xv(m.wcp));
      const c = -180 + 360 * Math.round((((se.data.phase[nearestLog(se.data.w, m.wcp)] ?? -180) + 180) / 360));
      const conv = v => (rad ? v / DEG : v);
      s('line', { class: 'margin', x1: x, x2: x, y1: bot.Y(conv(opts.wrap ? -180 : c)), y2: bot.Y(conv((opts.wrap ? -180 : c) + m.pm)), style: `stroke:${color}` }, bot.marks);
      s('line', { class: 'mguide', x1: x, x2: x, y1: top.T, y2: top.B, style: `stroke:${color}` }, top.marks);
    }
  }
  // 0 dB and −180° lines
  if (!abs) s('line', { class: 'ref', x1: top.L, x2: top.R, y1: top.Y(0), y2: top.Y(0) }, top.marks);
  if (bot) for (let k = -6; k <= 6; k++) { const v = (-180 + 360 * k) / (rad ? DEG : 1); if (v >= phAx.min && v <= phAx.max) s('line', { class: 'ref', x1: bot.L, x2: bot.R, y1: bot.Y(v), y2: bot.Y(v) }, bot.marks); }
  // the margins written on top
  if (marginsLine.length && opts.margins !== false) {
    const { m } = marginsLine[0];
    const parts = [];
    if (finite(m.gm)) parts.push(`${ctx.t('gainMargin')} ${sig(ctx, m.gm, 3)} dB (${freqText(ctx, m.wcg)})`);
    if (finite(m.pm)) parts.push(`${ctx.t('phaseMargin')} ${sig(ctx, m.pm, 3)}° (${freqText(ctx, m.wcp)})`);
    if (parts.length) s('text', { class: 'note', x: top.R, y: top.T - 7, 'text-anchor': 'end', text: (list.length > 1 && marginsLine[0].se.name ? `${marginsLine[0].se.name}: ` : '') + parts.join(' · ') }, ctx.g);
  }
  // tooltip: the nearest frequency of each series to the pointer
  const first = list[0].data;
  const targetAt = wq => {
    const rows = [], dots = [];
    let x = top.X(xv(wq));
    for (const se of list) {
      const d = se.data, i = nearestLog(d.w, wq);
      if (i < 0) continue;
      x = top.X(xv(d.w[i]));
      const mv = abs ? d.mag[i] : d.db[i];
      rows.push({ color: se.color, name: se.name || ctx.t('magnitude'), value: abs ? sig(ctx, mv) : `${sig(ctx, mv, 3)} dB` });
      dots.push({ x, y: top.Y(mv), color: se.color });
      if (bot && finite(d.phase[i])) { const pv = phaseOf(se)[i]; rows.push({ name: list.length > 1 ? '' : ctx.t('phase'), value: rad ? `${sig(ctx, pv, 3)} rad` : `${sig(ctx, pv, 4)}°` }); dots.push({ x, y: bot.Y(pv), color: se.color }); }
    }
    const wi = list[0].data.w[nearestLog(list[0].data.w, wq)];
    return { x, y: dots.length ? Math.min(...dots.map(d2 => d2.y)) : top.T, guide: { x, y0: top.T, y1: (bot ?? top).B }, dots: dots.filter(d2 => finite(d2.y)), title: freqText(ctx, wi), rows, pick: { w: wi, f: wi / TAU, index: nearestLog(first.w, wq) } };
  };
  return {
    ...top.zoomLayout(),
    size: first.w.length,
    at: i => targetAt(first.w[i]),
    hit(mx, my) { if (mx < top.L - 8 || mx > top.R + 8 || my < top.T - 8 || my > (bot ?? top).B + 8) return -1; return targetAt(hz ? top.fromX(mx) * TAU : top.fromX(mx)); },
  };
}

// ---------------------------------------------------------------- Nyquist
const M_LEVELS = [-20, -10, -6, -4, -2, 0, 2, 4, 6, 10, 20];

function nyquist(ctx) {
  const { series, opts } = ctx;
  const list = series.filter(se => se.data?.w?.length);
  if (!list.length) return empty(ctx);
  // a robust range: the curve may run off to infinity near a pole on the imaginary axis
  const mags = list.flatMap(se => se.data.mag).filter(finite).sort((a, b) => a - b);
  const cap = Math.max(1.5, (mags[Math.floor(mags.length * 0.97)] ?? 1) * 1.15);
  const pts = list.flatMap(se => se.data.re.map((r, i) => [r, se.data.im[i]])).filter(([a, b]) => finite(a) && finite(b) && Math.hypot(a, b) <= cap);
  const xs = pts.map(p => p[0]).concat(opts.critical !== false ? [-1, 0] : [0]);
  const ys = pts.flatMap(p => (opts.mirror !== false ? [p[1], -p[1]] : [p[1]])).concat([0]);
  const pad = (a, b) => { const d = (b - a) * 0.08 || 0.5; return [a - d, b + d]; };
  const [x0, x1] = pad(Math.min(...xs), Math.max(...xs)), [y0, y1] = pad(Math.min(...ys), Math.max(...ys));
  const f = frame(ctx, { x: { min: x0, max: x1, label: ctx.t('real') }, y: { min: y0, max: y1, label: ctx.t('imaginary') }, square: true });
  const ax = s('g', { class: 'axes' }, f.marks);
  s('line', { class: 'zero', x1: f.L, x2: f.R, y1: f.Y(0), y2: f.Y(0) }, ax);
  s('line', { class: 'zero', x1: f.X(0), x2: f.X(0), y1: f.T, y2: f.B }, ax);
  // M circles: |G / (1 + G)| = M, centre −M²/(M²−1), radius |M/(M²−1)|; 0 dB is the line Re = −½
  if (opts.mGrid) {
    const grid = s('g', { class: 'cgrid' }, f.marks);
    const put = labeler(ctx, s('g', { class: 'gl' }, f.marks));
    // the bigger circles first: their labels win the room
    const levels = listOpt(opts.mLevels, M_LEVELS).slice().sort((a, b) => Math.abs(a) - Math.abs(b));
    for (const dbv of levels) {
      const M = 10 ** (dbv / 20);
      if (Math.abs(M - 1) < 1e-9) { s('line', { x1: f.X(-0.5), x2: f.X(-0.5), y1: f.T, y2: f.B }, grid); put(f.X(-0.5) + 3, f.T + 11, '0 dB'); continue; }
      const c = -M * M / (M * M - 1), r = Math.abs(M / (M * M - 1));
      const rx = Math.abs(f.X(c + r) - f.X(c));
      s('ellipse', { cx: f.X(c), cy: f.Y(0), rx, ry: Math.abs(f.Y(r) - f.Y(0)) }, grid);
      if (rx > 14) put(f.X(c), f.Y(r) - 3, `${fmtN(ctx, dbv)} dB`, 'middle');
    }
  }
  const hits = [];
  list.forEach(se => {
    const d = se.data;
    const pos = d.re.map((r, i) => [f.X(r), f.Y(d.im[i])]);
    // the negative frequencies, joined to the first point of the positive ones (ω → 0)
    if (opts.mirror !== false) s('path', lineAttrs(se, { d: pathThrough([...d.re.map((r, i) => [f.X(r), f.Y(-d.im[i])]).reverse(), pos[0]]), class: 'line mirror' }), f.marks);
    s('path', lineAttrs(se, { d: pathThrough(pos) }), f.marks);
    // arrows: the direction of growing ω, at a third and two thirds of the visible length
    const vis = pos.map((p, i) => ({ p, i })).filter(({ p }) => f.inside(p[0], p[1]));
    let len = 0;
    const acc = vis.map((v, k) => (k ? (len += Math.hypot(v.p[0] - vis[k - 1].p[0], v.p[1] - vis[k - 1].p[1])) : 0));
    for (const frac of [1 / 3, 2 / 3]) {
      const k = acc.findIndex(a => a >= len * frac);
      if (k <= 0 || k >= vis.length - 1) continue;
      const a = vis[k - 1].p, b = vis[k + 1].p, ang = Math.atan2(b[1] - a[1], b[0] - a[0]), [px, py] = vis[k].p;
      for (const sign of opts.mirror !== false ? [1, -1] : [1]) {
        const yy = sign === 1 ? py : f.Y(-d.im[vis[k].i]), an = sign === 1 ? ang : -ang + Math.PI;
        s('path', { class: 'arrowhead', d: `M${px} ${yy}l${-8 * Math.cos(an - 0.45)} ${-8 * Math.sin(an - 0.45)}M${px} ${yy}l${-8 * Math.cos(an + 0.45)} ${-8 * Math.sin(an + 0.45)}`, style: `stroke:${se.color}` }, f.marks);
      }
    }
    d.w.forEach((w, i) => { const [x, y] = pos[i]; if (f.inside(x, y)) hits.push({ x, y, se, i }); });
  });
  if (opts.critical !== false) mark(f.marks, '+', f.X(-1), f.Y(0));
  return {
    ...f.zoomLayout(),
    size: hits.length,
    at: k => {
      const { x, y, se, i } = hits[k], d = se.data;
      return {
        x, y, dots: [{ x, y, color: se.color }], title: freqText(ctx, d.w[i]),
        rows: [...(se.name ? [{ color: se.color, name: se.name, value: '' }] : []), { name: ctx.t('real'), value: sig(ctx, d.re[i]) }, { name: ctx.t('imaginary'), value: sig(ctx, d.im[i]) }, { name: ctx.t('magnitude'), value: `${sig(ctx, d.db[i], 3)} dB` }, { name: ctx.t('phase'), value: `${sig(ctx, d.phase[i], 4)}°` }],
        pick: { series: se.name, w: d.w[i], re: d.re[i], im: d.im[i], db: d.db[i], phase: d.phase[i], index: k },
      };
    },
    hit: (mx, my) => nearestPoint(hits, mx, my),
  };
}

// ---------------------------------------------------------------- Nichols
const NICHOLS_M = [6, 3, 1, 0.5, 0.25, 0, -1, -3, -6, -12, -20, -40];
const NICHOLS_N = [-1, -5, -10, -20, -30, -45, -60, -90, -120, -150, -180, -210, -240, -270, -300, -315, -330, -345, -350, -355, -359];

/** Open-loop G = T / (1 − T) of a closed-loop T, as Nichols coordinates [phase in (−360, 0], dB]. */
function nicholsOf(tre, tim) {
  const dre = 1 - tre, dim = -tim, dd = dre * dre + dim * dim;
  const re = (tre * dre + tim * dim) / dd, im = (tim * dre - tre * dim) / dd;
  let ph = Math.atan2(im, re) * DEG;
  if (ph > 0) ph -= 360;
  return [ph, 20 * Math.log10(Math.hypot(re, im))];
}

function nichols(ctx) {
  const { series, opts } = ctx;
  const list = series.filter(se => se.data?.w?.length && se.data.phase.some(finite));
  if (!list.length) return empty(ctx);
  const ph = list.flatMap(se => se.data.phase).filter(finite), db = list.flatMap(se => se.data.db).filter(finite);
  let x0 = Math.floor(Math.min(...ph, -180) / 90) * 90, x1 = Math.ceil(Math.max(...ph, -180) / 90) * 90;
  if (x1 - x0 < 360) { x0 = Math.min(x0, x1 - 360); }
  if (x1 > 0 && Math.max(...ph) <= 0) x1 = 0;
  const lo = Math.max(-120, Math.min(...db)), hi = Math.min(120, Math.max(...db));
  const [y0, y1] = niceRange([lo, hi, opts.ngrid !== false ? -40 : lo, opts.ngrid !== false ? 40 : hi], [-40, 40]);
  const f = frame(ctx, { x: { min: x0, max: x1, step: 'deg', label: ctx.t('phase'), unit: '°' }, y: { min: y0, max: y1, label: ctx.t('gain'), unit: 'dB' } });
  if (opts.ngrid !== false) {
    const grid = s('g', { class: 'cgrid' }, f.marks);
    const shifts = [];
    for (let k = Math.floor(f.range.x0 / 360); k <= Math.ceil(f.range.x1 / 360) + 1; k++) shifts.push(k * 360);
    const draw = (pts, cls) => { for (const sh of shifts) { const px = []; let prev = null; for (const [a, b] of pts) { if (prev !== null && Math.abs(a - prev) > 180) px.push([NaN, NaN]); px.push([f.X(a + sh), f.Y(b)]); prev = a; } s('path', { class: cls, d: pathThrough(px) }, grid); } };
    const put = labeler(ctx, s('g', { class: 'gl' }, f.marks));
    const visible = sh => shifts.filter(k => sh + k <= f.range.x1 && sh + k >= f.range.x0).pop();
    for (const mdb of listOpt(opts.mLevels, NICHOLS_M)) {
      const M = 10 ** (mdb / 20), pts = [];
      for (let k = 0; k <= 720; k++) { const a = (-179.95 + k * 359.9 / 720) / DEG; pts.push(nicholsOf(M * Math.cos(a), M * Math.sin(a))); }
      draw(pts, 'mline');
      const text = `${fmtN(ctx, mdb)} dB`;
      if (mdb > 0) {
        // a closed contour around (−180°, 0 dB): the label on its top
        const top = pts.reduce((p, q) => (q[1] > p[1] ? q : p));
        const sh = visible(top[0]);
        if (sh !== undefined && top[1] < f.range.y1) put(f.X(top[0] + sh), f.Y(top[1]) - 3, text, 'middle');
      } else {
        // an open contour: the label where it is nearest the right edge of a period, inside the box
        const cand = pts.filter(([a, b]) => b > f.range.y0 && b < f.range.y1 && a > -60 && a < -5).sort((p, q) => q[0] - p[0])[0];
        const sh = cand ? visible(cand[0]) : undefined;
        if (sh !== undefined) put(f.X(cand[0] + sh) - 3, f.Y(cand[1]) - 3, text, 'end');
      }
    }
    for (const n of listOpt(opts.nLevels, NICHOLS_N)) {
      const pts = [];
      for (let k = 0; k <= 600; k++) { const m = 10 ** (-3 + 6 * k / 600); pts.push(nicholsOf(m * Math.cos(n / DEG), m * Math.sin(n / DEG))); }
      draw(pts, 'nline');
    }
  }
  for (let k = Math.ceil((f.range.x0 + 180) / 360); (-180 + 360 * k) <= f.range.x1; k++) mark(f.marks, '+', f.X(-180 + 360 * k), f.Y(0));
  const hits = [];
  list.forEach(se => {
    const d = se.data;
    const pts = d.w.map((_, i) => [f.X(d.phase[i]), f.Y(d.db[i])]);
    s('path', lineAttrs(se, { d: pathThrough(pts) }), f.marks);
    pts.forEach(([x, y], i) => { if (f.inside(x, y)) hits.push({ x, y, se, i }); });
  });
  return {
    ...f.zoomLayout(),
    size: hits.length,
    at: k => {
      const { x, y, se, i } = hits[k], d = se.data;
      const re = d.re[i], im = d.im[i], dd = (1 + re) ** 2 + im * im;
      const cl = 10 * Math.log10((re * re + im * im) / dd);
      return {
        x, y, dots: [{ x, y, color: se.color }], title: freqText(ctx, d.w[i]),
        rows: [...(se.name ? [{ color: se.color, name: se.name, value: '' }] : []), { name: ctx.t('gain'), value: `${sig(ctx, d.db[i], 3)} dB` }, { name: ctx.t('phase'), value: `${sig(ctx, d.phase[i], 4)}°` }, { name: ctx.t('closedLoop'), value: `${sig(ctx, cl, 3)} dB` }],
        pick: { series: se.name, w: d.w[i], db: d.db[i], phase: d.phase[i], closedLoopDb: cl, index: k },
      };
    },
    hit: (mx, my) => nearestPoint(hits, mx, my),
  };
}

// ---------------------------------------------------------------- s and z grids
const ZETAS = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9];

/** The damping and natural frequency of a root (continuous; discrete through s = ln(z) / Ts). */
export function dampingOf(r, Ts = 0) {
  let re = r.re, im = r.im;
  if (Ts > 0) { const m = Math.hypot(re, im); if (!(m > 0)) return { zeta: NaN, wn: NaN }; const a = Math.atan2(im, re); re = Math.log(m) / Ts; im = a / Ts; }
  const wn = Math.hypot(re, im);
  return { zeta: wn > 0 ? -re / wn : NaN, wn };
}

function sGrid(ctx, f, opts, wnMax) {
  const grid = s('g', { class: 'cgrid' }, f.marks);
  const put = labeler(ctx, s('g', { class: 'gl' }, f.marks));
  const R = Math.max(Math.abs(f.range.x0), Math.abs(f.range.x1), Math.abs(f.range.y0), Math.abs(f.range.y1)) * 2;
  const wns = listOpt(opts.wns, null) ?? niceTicks(0, wnMax || 1, 5).ticks.filter(v => v > 0);
  for (const wn of wns) {
    s('path', { d: `M${f.X(0)} ${f.Y(wn)}A${Math.abs(f.X(wn) - f.X(0))} ${Math.abs(f.Y(wn) - f.Y(0))} 0 0 0 ${f.X(0)} ${f.Y(-wn)}` }, grid);
    put(f.X(-wn), f.Y(0) + 12, fmtN(ctx, wn), 'middle');
  }
  for (const z of listOpt(opts.zetas, ZETAS)) {
    if (!(z > 0 && z < 1)) continue;
    const a = Math.acos(z);
    for (const sgn of [1, -1]) s('line', { x1: f.X(0), y1: f.Y(0), x2: f.X(-R * z), y2: f.Y(sgn * R * Math.sin(a)) }, grid);
    // the label near the edge of the box, along the ray
    const r = Math.min(Math.abs(f.range.y1) / Math.sin(a), Math.abs(f.range.x0) / z) * 0.92;
    if (r > 0) put(f.X(-r * z) - 2, f.Y(r * Math.sin(a)) + 4, fmtN(ctx, z), 'end');
  }
}

function zGrid(ctx, f, opts) {
  const grid = s('g', { class: 'cgrid' }, f.marks);
  const put = labeler(ctx, s('g', { class: 'gl' }, f.marks));
  s('circle', { class: 'ucircle', cx: f.X(0), cy: f.Y(0), r: Math.abs(f.X(1) - f.X(0)) }, f.marks);
  const curve = pts => [pathThrough(pts.map(([a, b]) => [f.X(a), f.Y(b)])), pathThrough(pts.map(([a, b]) => [f.X(a), f.Y(-b)]))];
  // natural frequencies first (their labels sit outside the unit circle), then damping
  for (let k = 1; k <= 10; k++) {
    const wn = k * Math.PI / 10, pts = [];
    for (let j = 0; j <= 60; j++) { const z = j / 60, re = -z * wn, im = wn * Math.sqrt(1 - z * z); pts.push([Math.exp(re) * Math.cos(im), Math.exp(re) * Math.sin(im)]); }
    for (const d of curve(pts)) s('path', { d }, grid);
    put(f.X(pts[0][0] * 1.08), f.Y(pts[0][1] * 1.08), `${k === 10 ? '' : fmtN(ctx, k / 10)}π/T`, pts[0][0] < -0.1 ? 'end' : pts[0][0] > 0.1 ? 'start' : 'middle');
  }
  for (const z of listOpt(opts.zetas, ZETAS)) {
    if (!(z >= 0 && z < 1)) continue;
    const wd = Math.sqrt(1 - z * z), pts = [];
    for (let k = 0; k <= 120; k++) { const wn = k / 120 * Math.PI / wd, re = -z * wn, im = wn * wd; pts.push([Math.exp(re) * Math.cos(im), Math.exp(re) * Math.sin(im)]); }
    for (const d of curve(pts)) s('path', { d }, grid);
    // the label on the highest point of the curve
    const q = pts.reduce((p, c) => (c[1] > p[1] ? c : p));
    put(f.X(q[0]) + 2, f.Y(q[1]) - 2, fmtN(ctx, z));
  }
}

/** The frame of a complex plane around roots (with the unit circle when discrete). */
function complexFrame(ctx, all, discrete) {
  const xs = all.map(r => r.re), ys = all.map(r => r.im);
  if (discrete) xs.push(-1.1, 1.1), ys.push(-1.1, 1.1);
  xs.push(0); ys.push(0);
  let x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const span = Math.max(x1 - x0, y1 - y0, discrete ? 2.2 : 1);
  const p = span * 0.12;
  x0 -= p; x1 += p; y0 = Math.min(y0 - p, -(y1 + p)); y1 = -y0;
  return frame(ctx, { x: { min: x0, max: x1, label: ctx.t('real') }, y: { min: y0, max: y1, label: ctx.t('imaginary') }, square: true });
}

function gridKind(opts, discrete) {
  const g = opts.pzGrid === true ? 'auto' : opts.pzGrid === false ? 'none' : (opts.pzGrid ?? 'auto');
  return g === 'auto' ? (discrete ? 'z' : 's') : g;
}

// ---------------------------------------------------------------- pole-zero map
function pzmap(ctx) {
  const { series, opts } = ctx;
  const list = series.filter(se => se.data && (se.data.poles.length || se.data.zeros.length));
  if (!list.length) return empty(ctx);
  const discrete = list.some(se => se.data.Ts > 0);
  const all = list.flatMap(se => [...se.data.poles, ...se.data.zeros]);
  const f = complexFrame(ctx, all, discrete);
  const gk = gridKind(opts, discrete);
  if (gk === 's') sGrid(ctx, f, opts, Math.max(...all.map(r => Math.hypot(r.re, r.im)), 1) * 1.1);
  else if (gk === 'z') zGrid(ctx, f, opts);
  const ax = s('g', { class: 'axes' }, f.marks);
  s('line', { class: 'zero', x1: f.L, x2: f.R, y1: f.Y(0), y2: f.Y(0) }, ax);
  s('line', { class: 'zero', x1: f.X(0), x2: f.X(0), y1: f.T, y2: f.B }, ax);
  const hits = [];
  list.forEach(se => {
    for (const [kind, rs] of [['x', se.data.poles], ['o', se.data.zeros]]) for (const r of rs) {
      const x = f.X(r.re), y = f.Y(r.im);
      mark(f.marks, kind, x, y, se.color);
      if (f.inside(x, y)) hits.push({ x, y, se, r, pole: kind === 'x' });
    }
  });
  hits.sort((a, b) => a.r.re - b.r.re || b.r.im - a.r.im);
  return {
    ...f.zoomLayout(),
    size: hits.length,
    at: k => {
      const { x, y, se, r, pole } = hits[k];
      const dm = dampingOf(r, se.data.Ts);
      return {
        x, y, dots: [{ x, y, color: se.color, r: 7 }], title: `${ctx.t(pole ? 'pole' : 'zero')}${se.name ? ` · ${se.name}` : ''}`,
        rows: [{ name: ctx.t('real'), value: sig(ctx, r.re) }, { name: ctx.t('imaginary'), value: sig(ctx, r.im) }, { name: ctx.t('damping'), value: sig(ctx, dm.zeta, 3) }, { name: ctx.t('natFreq'), value: `${sig(ctx, dm.wn)} rad/s` }],
        pick: { series: se.name, type: pole ? 'pole' : 'zero', re: r.re, im: r.im, zeta: dm.zeta, wn: dm.wn, index: k },
      };
    },
    hit: (mx, my) => nearestPoint(hits, mx, my, 16),
  };
}

// ---------------------------------------------------------------- root locus
function rlocus(ctx) {
  const { series, opts } = ctx;
  const se = series.find(x => x.data?.branches?.length);
  if (!se) return empty(ctx);
  const d = se.data, discrete = d.Ts > 0;
  // the range: poles, zeros and the branches near them (a branch runs off to infinity on its asymptote)
  const base = [...d.poles, ...d.zeros];
  const scale = Math.max(1, ...base.map(r => Math.hypot(r.re, r.im)));
  const cap = discrete ? Math.max(1.5, scale * 1.2) : scale * 2.2;
  const near = d.branches.flat().filter(r => Math.hypot(r.re, r.im) <= cap);
  const f = complexFrame(ctx, [...base, ...near], discrete);
  const gk = gridKind(opts, discrete);
  if (gk === 's') sGrid(ctx, f, opts, cap);
  else if (gk === 'z') zGrid(ctx, f, opts);
  const ax = s('g', { class: 'axes' }, f.marks);
  s('line', { class: 'zero', x1: f.L, x2: f.R, y1: f.Y(0), y2: f.Y(0) }, ax);
  s('line', { class: 'zero', x1: f.X(0), x2: f.X(0), y1: f.T, y2: f.B }, ax);
  const hits = [];
  d.branches.forEach((b, j) => {
    const color = ctx.colorOf(j);
    s('path', { class: 'line', d: pathThrough(b.map(r => [f.X(r.re), f.Y(r.im)])), style: `stroke:${color}` }, f.marks);
    b.forEach((r, i) => { const x = f.X(r.re), y = f.Y(r.im); if (f.inside(x, y)) hits.push({ x, y, j, i, r }); });
  });
  for (const r of d.poles) mark(f.marks, 'x', f.X(r.re), f.Y(r.im), 'var(--text)');
  for (const r of d.zeros) mark(f.marks, 'o', f.X(r.re), f.Y(r.im), 'var(--text)');
  // the poles at the gain k of the options
  const kq = toNumber(opts.k);
  const polesAt = k => {
    const g = d.gains;
    if (!g.length) return [];
    let i = g.findIndex(v => v >= k);
    if (i < 0) i = g.length - 1;
    if (i > 0 && g[i] !== k) {
      const t = (k - g[i - 1]) / ((g[i] - g[i - 1]) || 1);
      return d.branches.map(b => (b[i] && b[i - 1] ? { re: b[i - 1].re + (b[i].re - b[i - 1].re) * t, im: b[i - 1].im + (b[i].im - b[i - 1].im) * t } : null)).filter(Boolean);
    }
    return d.branches.map(b => b[i]).filter(Boolean);
  };
  if (finite(kq) && kq >= 0) polesAt(kq).forEach((r, j) => mark(f.marks, 'sq', f.X(r.re), f.Y(r.im), ctx.colorOf(j)));
  return {
    ...f.zoomLayout(),
    size: hits.length,
    at: k => {
      const { x, y, i, r } = hits[k];
      const gain = d.gains[i];
      const poles = d.branches.map(b => b[i]).filter(Boolean);
      const dm = dampingOf(r, d.Ts);
      return {
        x, y, dots: poles.map((p, j) => ({ x: f.X(p.re), y: f.Y(p.im), color: ctx.colorOf(j) })).filter(q => f.inside(q.x, q.y)),
        title: `k = ${sig(ctx, gain)}`,
        rows: [{ name: ctx.t('pole'), value: `${sig(ctx, r.re)} ${r.im < 0 ? '−' : '+'} ${sig(ctx, Math.abs(r.im))}j` }, { name: ctx.t('damping'), value: sig(ctx, dm.zeta, 3) }, { name: ctx.t('natFreq'), value: `${sig(ctx, dm.wn)} rad/s` }],
        pick: { k: gain, re: r.re, im: r.im, zeta: dm.zeta, wn: dm.wn, poles, index: k },
      };
    },
    hit: (mx, my) => nearestPoint(hits, mx, my, 14),
  };
}

// ---------------------------------------------------------------- time response
function timeresp(ctx) {
  const { series, opts } = ctx;
  const list = series.filter(se => se.data?.t?.length);
  if (!list.length) return empty(ctx);
  const ts = list.flatMap(se => se.data.t), ys = list.flatMap(se => se.data.y);
  const [x0, x1] = [Math.min(...ts), Math.max(...ts)];
  const [y0, y1] = niceRange([...ys, 0], [0, 1]);
  const f = frame(ctx, { x: { min: x0, max: x1, label: ctx.t('time'), unit: 's' }, y: { min: y0, max: y1, label: ctx.t('output') } });
  const band = toNumber(opts.settle) > 0 ? toNumber(opts.settle) : 2;
  const show = opts.characteristics !== false;
  const notes = s('g', { class: 'chars' }, f.marks);
  list.forEach((se, k) => {
    const d = se.data, inf = show ? { ...stepInfo(d.t, d.y, band), ...d.info } : null;
    if (inf && k === 0 && finite(inf.final)) {
      const span = Math.abs(inf.final - d.y[0]) * band / 100;
      s('rect', { class: 'settle', x: f.L, y: f.Y(inf.final + span), width: f.pw, height: Math.max(0, f.Y(inf.final - span) - f.Y(inf.final + span)) }, f.marks);
    }
    // a discrete system holds each value until the next sample: steps
    const pts = d.Ts > 0 ? d.t.flatMap((t, i) => [[f.X(t), f.Y(d.y[i])], [f.X(d.t[i + 1] ?? t + d.Ts), f.Y(d.y[i])]]) : d.t.map((t, i) => [f.X(t), f.Y(d.y[i])]);
    s('path', lineAttrs(se, { d: pathThrough(pts) }), f.marks);
    if (!inf) return;
    if (finite(inf.final)) s('line', { class: 'ref', x1: f.L, x2: f.R, y1: f.Y(inf.final), y2: f.Y(inf.final), style: `stroke:${se.color}` }, notes);
    if (finite(inf.peakTime) && inf.overshoot > 0.05) {
      s('circle', { class: 'cmark', cx: f.X(inf.peakTime), cy: f.Y(inf.peak), r: 4, style: `fill:${se.color}` }, notes);
      if (k === 0) s('text', { x: f.X(inf.peakTime) + 7, y: f.Y(inf.peak) - 5, text: `${ctx.t('peak')} ${sig(ctx, inf.peak)} · +${sig(ctx, inf.overshoot, 3)}%` }, notes);
    }
    if (finite(inf.riseStart) && finite(inf.riseEnd)) {
      const yv = d.y[0] + (inf.final - d.y[0]) * 0.9;
      s('line', { class: 'rise', x1: f.X(inf.riseStart), x2: f.X(inf.riseEnd), y1: f.Y(yv), y2: f.Y(yv), style: `stroke:${se.color}` }, notes);
      if (k === 0) s('text', { x: f.X(inf.riseEnd) + 5, y: f.Y(yv) + 12, text: `${ctx.t('rise')} ${sig(ctx, inf.riseTime, 3)} s` }, notes);
    }
    if (finite(inf.settlingTime)) {
      const x = f.X(d.t[0] + inf.settlingTime);
      s('line', { class: 'mguide', x1: x, x2: x, y1: f.Y(inf.final), y2: f.B, style: `stroke:${se.color}` }, notes);
      if (k === 0) s('text', { x: x + 4, y: f.B - 6, text: `${ctx.t('settling')} ${sig(ctx, inf.settlingTime, 3)} s` }, notes);
    }
  });
  const first = list[0].data;
  const targetAt = tq => {
    const rows = [], dots = [];
    let x = f.X(tq);
    for (const se of list) {
      const d = se.data;
      let i = 0, best = Infinity;
      for (let j = 0; j < d.t.length; j++) { const e = Math.abs(d.t[j] - tq); if (e < best) { best = e; i = j; } }
      x = f.X(d.t[i]);
      rows.push({ color: se.color, name: se.name || ctx.t('output'), value: sig(ctx, d.y[i]) });
      dots.push({ x, y: f.Y(d.y[i]), color: se.color });
    }
    return { x, y: Math.min(...dots.map(q => q.y)), guide: { x, y0: f.T, y1: f.B }, dots, title: `${sig(ctx, tq, 4)} s`, rows, pick: { t: tq } };
  };
  return {
    ...f.zoomLayout(),
    size: first.t.length,
    at: i => targetAt(first.t[i]),
    hit: (mx, my) => (f.inside(mx, my) ? targetAt(f.fromX(mx)) : -1),
  };
}

// ---------------------------------------------------------------- tables (view and CSV)
const name = (t, se, i, n) => se.name || (n > 1 ? `${t('series')} ${i + 1}` : t('value'));
function responseTable(model, opts, t, cols) {
  const hz = opts.freqUnit === 'Hz';
  return {
    head: [t('series'), hz ? 'f (Hz)' : 'ω (rad/s)', ...cols.map(c => c[0])],
    rows: model.series.flatMap((se, i) => (se.data?.w ?? []).map((w, k) => [name(t, se, i, model.series.length), hz ? w / TAU : w, ...cols.map(c => se.data[c[1]][k])])),
    types: ['text', 'num', ...cols.map(() => 'num')],
  };
}

const TABLES = {
  bode: (m, o, t) => responseTable(m, o, t, [[`${t('magnitude')} (dB)`, 'db'], [`${t('phase')} (°)`, 'phase']]),
  nichols: (m, o, t) => responseTable(m, o, t, [[`${t('phase')} (°)`, 'phase'], [`${t('gain')} (dB)`, 'db']]),
  nyquist: (m, o, t) => responseTable(m, o, t, [[t('real'), 're'], [t('imaginary'), 'im']]),
  pzmap: (m, o, t) => ({
    head: [t('series'), '', t('real'), t('imaginary'), t('damping'), `${t('natFreq')} (rad/s)`],
    rows: m.series.flatMap((se, i) => [['pole', se.data?.poles ?? []], ['zero', se.data?.zeros ?? []]].flatMap(([k, rs]) => rs.map(r => { const dm = dampingOf(r, se.data.Ts); return [name(t, se, i, m.series.length), t(k), r.re, r.im, dm.zeta, dm.wn]; }))),
    types: ['text', 'text', 'num', 'num', 'num', 'num'],
  }),
  rlocus: (m, o, t) => {
    const d = m.series[0]?.data;
    if (!d) return { head: ['k'], rows: [], types: ['num'] };
    return { head: ['k', ...d.branches.flatMap((_, j) => [`${t('real')} ${j + 1}`, `${t('imaginary')} ${j + 1}`])], rows: d.gains.map((k, i) => [k, ...d.branches.flatMap(b => [b[i]?.re ?? null, b[i]?.im ?? null])]), types: ['num', ...d.branches.flatMap(() => ['num', 'num'])] };
  },
  timeresp: (m, o, t) => ({
    head: [t('series'), `${t('time')} (s)`, t('output')],
    rows: m.series.flatMap((se, i) => (se.data?.t ?? []).map((x, k) => [name(t, se, i, m.series.length), x, se.data.y[k]])),
    types: ['text', 'num', 'num'],
  }),
};

// ---------------------------------------------------------------- the kinds
const kind = (fn, parse, zoom = 'xy') => Object.assign(fn, { parse, table: TABLES[fn.name], zoom, payload: true });
export const CONTROL_KINDS = {
  bode: kind(bode, parseResponse, 'x'),
  nyquist: kind(nyquist, parseResponse),
  nichols: kind(nichols, parseResponse),
  pzmap: kind(pzmap, parseRoots),
  rlocus: kind(rlocus, parseLocus),
  timeresp: kind(timeresp, parseTime),
};
