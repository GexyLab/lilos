/**
 * The automatic configuration of the SDK charts (options.auto, D118, SDK 0.56.0). It reads the
 * data a chart holds (and, for the real-time kinds, the points as they arrive) and chooses the
 * options that show them well: minimum and maximum, decimals, the SI prefix of the unit, the log
 * scales, the value axes, the time shown and the points kept, the classes of a histogram, the
 * colour range of a heat map. It never changes the data, only how they are shown; the title, the
 * units, the names and the colours stay the app's.
 *
 *   const auto = autoConfig('live');
 *   auto.observe(seriesIndex, x, y);          // every point appended (the real-time analysis)
 *   const r = auto.compute({ model, base, now, height, limit });
 *   // r: { overlay (options over the app's), info { mode, values, period, rate, levels, logBlocked,
 *   //      limited, learning }, wake (ms: compute again then, a range waits to shrink) } | null
 *   auto.reset();                             // «clear»: learn again
 *
 * Modes: 'once' learns from the first 200 points (or the first 2 s), then keeps its choices until
 * reset; 'follow' follows the data for the whole life of the chart: a range widens as soon as a
 * point leaves it and shrinks only when the data have used less than 40 % of it for a whole time
 * shown (at least 3 s).
 */
import { niceTicks, decimalsOf, siPrefix } from './scale.js';
import { finite } from './data.js';

export const AUTO_MODES = Object.freeze(['off', 'once', 'follow']);
/** The kinds the automatic configuration knows. */
export const AUTO_KINDS = new Set(['line', 'area', 'column', 'bar', 'scatter', 'histogram', 'live', 'step', 'heatmap', 'radar', 'spark', 'stem', 'errorbar', 'box']);

const RANGE_KINDS = new Set(['line', 'area', 'column', 'bar', 'scatter', 'live', 'radar', 'spark', 'stem', 'errorbar', 'box']);
const ZERO_KINDS = new Set(['area', 'column', 'bar', 'radar']);   // their axis always holds 0
const LOG_Y_KINDS = new Set(['line', 'scatter', 'stem', 'errorbar', 'column', 'bar']);
const LOG_X_KINDS = new Set(['line', 'scatter']);
const AXES_KINDS = new Set(['line', 'area', 'scatter', 'live', 'stem']);
const PREFIX_KINDS = new Set(['line', 'area', 'column', 'bar', 'scatter', 'live', 'stem', 'errorbar', 'box']);

const MARGIN = 0.05, LEVEL_MARGIN = 0.15, SHRINK = 0.4, HOLD = 3000;
const LEARN_POINTS = 200, LEARN_MS = 2000;
const LOG_ON = 1000, LOG_OFF = 100;            // decades: 3 to turn the log scale on, under 2 to turn it off
const SPLIT = 10, JOIN = 5;                    // magnitudes: ×10 apart get their own axis, back together under ×5
const PERIODS = 5, SAMPLES = 500;              // time shown: 5 periods, or about 500 samples
const MIN_WINDOW = 0.01, MAX_WINDOW = 3600;
const MAX_AXES = 4;

/** A pyramid of the samples of one series: level 0 at full rate, each level the averages of pairs. */
function pyramid(cap = 2048, levels = 12) {
  const L = Array.from({ length: levels }, () => ({ t: [], y: [], pend: null }));
  const pushAt = (k, t, y) => {
    const lv = L[k];
    lv.t.push(t); lv.y.push(y);
    if (lv.t.length > 2 * cap) { lv.t.splice(0, lv.t.length - cap); lv.y.splice(0, lv.y.length - cap); }
    if (k + 1 >= levels) return;
    if (lv.pend) { pushAt(k + 1, (lv.pend[0] + t) / 2, (lv.pend[1] + y) / 2); lv.pend = null; } else lv.pend = [t, y];
  };
  return {
    push: (t, y) => pushAt(0, t, y),
    level: k => ({ t: L[k].t.slice(-cap), y: L[k].y.slice(-cap) }),
    levels,
    clear() { for (const lv of L) { lv.t = []; lv.y = []; lv.pend = null; } },
  };
}

/** The period of a signal (in the units of t), from its upward crossings of the mean; null when not regular. */
export function periodOf(t, y) {
  const n = y.length;
  if (n < 16) return null;
  let lo = Infinity, hi = -Infinity, sum = 0;
  for (const v of y) { if (v < lo) lo = v; if (v > hi) hi = v; sum += v; }
  const mean = sum / n, amp = hi - lo;
  if (!(amp > 0)) return null;
  const band = amp * 0.1;
  const ups = [];
  let armed = false, below = -1;
  for (let i = 0; i < n; i++) {
    if (y[i] <= mean) below = i;
    if (y[i] < mean - band) armed = true;
    else if (armed && y[i] > mean + band && below >= 0 && below + 1 < n) {
      const j = below, dy = y[j + 1] - y[j];
      ups.push(t[j] + (dy ? (mean - y[j]) / dy : 0) * (t[j + 1] - t[j]));
      armed = false;
    }
  }
  if (ups.length < 4) return null;
  const d = [];
  for (let i = Math.max(1, ups.length - 20); i < ups.length; i++) d.push(ups[i] - ups[i - 1]);
  const m = d.reduce((a, b) => a + b, 0) / d.length;
  if (!(m > 0)) return null;
  const sd = Math.sqrt(d.reduce((a, b) => a + (b - m) ** 2, 0) / d.length);
  return sd / m <= 0.1 ? m : null;
}

/** The smallest step between different values (their resolution), from up to 500 of them. */
function resolutionOf(values) {
  const list = [...new Set(values.slice(-500))].sort((a, b) => a - b);
  let res = Infinity;
  for (let i = 1; i < list.length; i++) { const d = list[i] - list[i - 1]; if (d > 0 && d < res) res = d; }
  return res;
}

/** The decimals of the values (tooltips, table): their resolution, at most 2 more than the ticks' and 6. */
function decimalsFor(values, step, k = 1) {
  if (values.every(v => Number.isInteger(v))) return 0;
  const tick = decimalsOf(step / k);
  const res = resolutionOf(values) / k;
  const need = Number.isFinite(res) && res > 0 ? Math.ceil(-Math.log10(res) - 1e-9) : tick;
  return Math.max(0, Math.min(6, tick + 2, Math.max(tick, need)));
}

const extent = values => { let lo = Infinity, hi = -Infinity; for (const v of values) { if (v < lo) lo = v; if (v > hi) hi = v; } return [lo, hi]; };
const quantile = (sorted, q) => { const i = (sorted.length - 1) * q, a = Math.floor(i), b = Math.ceil(i); return sorted[a] + (sorted[b] - sorted[a]) * (i - a); };
const sig = v => (finite(v) ? Number(v.toPrecision(3)) : null);
// a bound without the dust of floating point (0.30000000000000004)
const clean = v => Number(v.toPrecision(12));

export function autoConfig(kind) {
  const st = {};
  const buf = pyramid();
  const arrivals = [];
  function reset() {
    Object.assign(st, { first: 0, seen: 0, frozen: null, axes: new Map(), groups: null, xLog: false, window: null, maxPoints: null });
    buf.clear();
    arrivals.length = 0;
  }
  reset();

  /** A point appended to a series: counted, and series 0 feeds the analysis of time. */
  function observe(index, x, y) {
    st.seen++;
    if (!st.first) st.first = Date.now();
    if (typeof x === 'number' && Number.isFinite(x)) { arrivals.push(x); if (arrivals.length > 64) arrivals.shift(); }
    if (index === 0 && typeof x === 'number' && Number.isFinite(x) && typeof y === 'number' && Number.isFinite(y)) buf.push(x, y);
  }

  /** The rate (s between samples) and the period (s) of series 0, from the pyramid. */
  function timing() {
    const l0 = buf.level(0);
    if (l0.t.length < 20) return { dt: null, period: null };
    const dtMs = (l0.t[l0.t.length - 1] - l0.t[0]) / (l0.t.length - 1);
    const dt = dtMs > 0 ? dtMs / 1000 : null;
    for (let k = 0; k < buf.levels; k++) {
      const lv = k ? buf.level(k) : l0;
      if (lv.t.length < 64) break;
      const p = periodOf(lv.t, lv.y);
      const step = (lv.t[lv.t.length - 1] - lv.t[0]) / (lv.t.length - 1);
      if (p && p >= 8 * step) return { dt, period: p / 1000 };
    }
    return { dt, period: null };
  }

  /** The range of one axis, with the hysteresis of 'follow': { min, max, step, log }. */
  function rangeOf(key, values, { zero, logOk, now, hold, count, learning }) {
    const ax = st.axes.get(key) ?? st.axes.set(key, { lo: null, hi: null, since: 0, log: false }).get(key);
    let [lo, hi] = extent(values);
    const positive = lo > 0;
    // the log scale: all > 0 and 3 decades (off again under 2, or with a value ≤ 0)
    const ratio = positive ? hi / lo : 0;
    const wasLog = ax.log;
    ax.log = logOk && positive && (ax.log ? ratio >= LOG_OFF : ratio >= LOG_ON);
    if (ax.log !== wasLog) { ax.lo = null; ax.hi = null; ax.since = 0; }
    // a log scale would help, but values ≤ 0 do not allow it
    const pos = logOk && !positive ? extent(values.filter(v => v > 0)) : [NaN, NaN];
    const blocked = pos[1] / pos[0] >= LOG_ON;
    if (ax.log) {
      const a = 10 ** Math.floor(Math.log10(lo) + 1e-9), b = 10 ** Math.ceil(Math.log10(hi) - 1e-9);
      if (ax.lo === null || a < ax.lo || b > ax.hi) { ax.lo = Math.min(a, ax.lo ?? a); ax.hi = Math.max(b, ax.hi ?? b); ax.since = 0; }
      else if (Math.log10(hi / lo) < SHRINK * Math.log10(ax.hi / ax.lo) && !learning) { ax.since ||= now; if (now - ax.since >= hold) { ax.lo = a; ax.hi = b; ax.since = 0; } }
      else ax.since = 0;
      if (ax.hi <= ax.lo) ax.hi = ax.lo * 10;
      return { min: clean(ax.lo), max: clean(ax.hi), step: null, log: true, wait: ax.since ? Math.max(0, hold - (now - ax.since)) : 0, blocked: false };
    }
    if (zero) { lo = Math.min(0, lo); hi = Math.max(0, hi); }
    let span = hi - lo;
    if (!(span > 0)) span = Math.abs(hi) * 0.1 || 1;
    const levels = new Set(values.slice(-500)).size;
    const m = (levels <= 2 ? LEVEL_MARGIN : MARGIN) * span;
    // the margin never takes values ≥ 0 under zero (or ≤ 0 over it), except for two levels (0/1)
    const keep0 = levels > 2;
    const want = [zero && lo === 0 ? 0 : keep0 && lo >= 0 ? Math.max(0, lo - m) : lo - m, zero && hi === 0 ? 0 : keep0 && hi <= 0 ? Math.min(0, hi + m) : hi + m];
    if (ax.lo === null || want[0] < ax.lo || want[1] > ax.hi) {
      // widen at once (keeping the side that holds), never narrower than the data
      ax.lo = ax.lo === null ? want[0] : Math.min(ax.lo, want[0]);
      ax.hi = ax.hi === null ? want[1] : Math.max(ax.hi, want[1]);
      ax.since = 0;
    } else if (hi - lo < SHRINK * (ax.hi - ax.lo) && !learning) {
      ax.since ||= now;
      if (now - ax.since >= hold) { ax.lo = want[0]; ax.hi = want[1]; ax.since = 0; }
    } else ax.since = 0;
    const nt = niceTicks(ax.lo, ax.hi, count);
    // two levels (0/1): the margin stays, the ends need not be round
    const min = levels <= 2 ? ax.lo : nt.min, max = levels <= 2 ? ax.hi : nt.max;
    return { min: clean(min), max: clean(max), step: nt.step, log: false, wait: ax.since ? Math.max(0, hold - (now - ax.since)) : 0, blocked, levels };
  }

  /** The groups of series (an axis each), by order of magnitude: [[index…]…], the first holds series 0. */
  function groupsOf(mags) {
    const items = mags.filter(m => m.mag > 0).sort((a, b) => a.mag - b.mag);
    const apart = (a, b) => !!st.groups && st.groups.findIndex(g => g.includes(a)) !== st.groups.findIndex(g => g.includes(b));
    let groups = [];
    for (const it of items) {
      const g = groups[groups.length - 1];
      if (g && it.mag / g.base < (apart(it.index, g.first) ? JOIN : SPLIT)) g.list.push(it.index);
      else groups.push({ base: it.mag, first: it.index, list: [it.index] });
    }
    // more than 4: the two nearest neighbours join
    while (groups.length > MAX_AXES) {
      let best = 1, gap = Infinity;
      for (let i = 1; i < groups.length; i++) { const d = Math.log10(groups[i].base / groups[i - 1].base); if (d < gap) { gap = d; best = i; } }
      groups[best - 1].list.push(...groups[best].list);
      groups.splice(best, 1);
    }
    let lists = groups.map(g => g.list.sort((a, b) => a - b));
    // series without values go with the first; the group of the lowest index is axis 1
    const empty = mags.filter(m => !(m.mag > 0)).map(m => m.index);
    if (!lists.length) lists = [[]];
    lists.sort((a, b) => Math.min(...a, Infinity) - Math.min(...b, Infinity));
    lists[0].push(...empty);
    return lists;
  }

  /** The options for the data now. */
  function compute({ model, base, now = Date.now(), height = 200, limit = 100000 }) {
    if (st.frozen) return st.frozen;
    const mode = base.auto === 'once' ? 'once' : 'follow';
    const sizeOf = se => se.points.length || (Array.isArray(se.data) ? se.data.length : se.data?.values?.length ?? (se.data?.stats ? 1 : 0));
    const total = model.series.reduce((a, se) => a + sizeOf(se), 0) + (model.grid ? model.grid.values.flat().length : 0);
    if (!total) return null;
    if (!st.first) st.first = now;
    const learning = mode === 'once' && (Math.max(st.seen, total) < LEARN_POINTS && now - st.first < LEARN_MS);
    const overlay = {}, info = { mode, learning, period: null, rate: null, levels: null, logBlocked: false, limited: false };
    const count = Math.max(2, Math.min(8, Math.floor((Math.max(60, Number(height) || 200) - 44) / 34)));
    const timeKind = kind === 'live' || kind === 'step';
    let wake = 0;

    // ---- the time shown and the points kept (Tempo reale, Gradini)
    if (timeKind) {
      const { dt, period } = timing();
      info.rate = dt ? sig(1 / dt) : null;
      info.period = period ? sig(period) : null;
      let win = null;
      if (kind === 'live' && dt) win = period ? PERIODS * period : SAMPLES * dt;
      else if (kind === 'step' && arrivals.length >= 3) {
        const from = arrivals[Math.max(0, arrivals.length - 20)];
        win = Math.max(1, (now - from) / 1000 * 1.1);
      }
      if (win) {
        win = Math.max(MIN_WINDOW, Math.min(MAX_WINDOW, win));
        if (!st.window || win / st.window > 1.25 || win / st.window < 0.8) st.window = Number(win.toPrecision(2));
      }
      if (st.window) overlay.window = st.window;
      if (kind === 'live' && st.window && dt) {
        const need = Math.ceil(st.window / dt * 1.2) + 10;
        info.limited = need > limit;
        overlay.maxPoints = Math.max(50, Math.min(limit, need));
      }
    }

    // ---- the values in view (time kinds: in the time shown)
    const winMs = (overlay.window ?? Number(base.window)) * 1000;
    const inView = p => !(timeKind && winMs > 0) || p.x >= now - winMs;
    const valuesOf = se => {
      // the kinds that take payloads (stem, errorbar: points in data; box: values or computed boxes)
      if (kind === 'box') {
        const d = se.data ?? {};
        return (d.stats ? [d.stats.min, d.stats.max, d.stats.q1, d.stats.q3, d.stats.median, ...(d.stats.outliers ?? [])] : Array.isArray(d.values) ? d.values : []).map(Number).filter(finite);
      }
      const pts = se.points.length ? se.points : Array.isArray(se.data) ? se.data : [];
      return pts.filter(p => finite(p.y) && inView(p)).flatMap(p => (kind === 'errorbar' ? [p.y, p.lo, p.hi] : [p.y])).filter(finite);
    };
    const hold = Math.max(HOLD, winMs || 0);

    if (kind === 'heatmap') {
      const flat = (model.grid?.values ?? []).flat().filter(finite).sort((a, b) => a - b);
      if (flat.length) {
        overlay.min = sig(quantile(flat, 0.01));
        overlay.max = sig(quantile(flat, 0.99));
        if (!(overlay.max > overlay.min)) { delete overlay.min; delete overlay.max; }
        overlay.decimals = decimalsFor(flat, niceTicks(flat[0], flat[flat.length - 1], 5).step);
      }
    } else if (kind === 'histogram') {
      const vals = model.series.flatMap(se => se.points.map(p => p.y)).filter(finite).sort((a, b) => a - b);
      if (vals.length >= 4) {
        const iqr = quantile(vals, 0.75) - quantile(vals, 0.25);
        const bw = 2 * iqr / Math.cbrt(vals.length);
        if (bw > 0) overlay.bins = Math.max(5, Math.min(100, Math.ceil((vals[vals.length - 1] - vals[0]) / bw)));
        overlay.decimals = decimalsFor(vals, niceTicks(vals[0], vals[vals.length - 1], 5).step);
      }
    } else if (RANGE_KINDS.has(kind)) {
      const stacked = !!base.stacked && base.stacked !== 'none';
      const all = model.series.map(se => ({ index: se.index, values: valuesOf(se) }));
      const flat = all.flatMap(a => a.values);
      if (flat.length) {
        info.levels = new Set(flat.slice(-500)).size <= 4 ? new Set(flat.slice(-500)).size : null;
        // the x: a log scale for numbers > 0 over 3 decades
        if (LOG_X_KINDS.has(kind) && model.xType === 'num') {
          const xs = model.series.flatMap(se => se.points.map(p => p.x)).filter(finite);
          const [a, b] = extent(xs);
          st.xLog = a > 0 && (st.xLog ? b / a >= LOG_OFF : b / a >= LOG_ON);
          overlay.xScale = st.xLog ? 'log' : 'linear';
        }
        // the axes: groups by order of magnitude (only for kinds with several axes, not stacked)
        let lists = [all.map(a => a.index)];
        if (AXES_KINDS.has(kind) && !stacked && all.length > 1) {
          lists = groupsOf(all.map(a => { const [lo, hi] = extent(a.values); return { index: a.index, mag: a.values.length ? Math.max(Math.abs(lo), Math.abs(hi)) : 0 }; }));
          st.groups = lists;
        }
        const logOk = LOG_Y_KINDS.has(kind) && !stacked;
        const zero = ZERO_KINDS.has(kind) || kind === 'stem';
        const axes = [], seriesAxes = [];
        lists.forEach((list, gi) => {
          const values = all.filter(a => list.includes(a.index)).flatMap(a => a.values);
          if (!values.length) return;
          const r = rangeOf(`a${gi}`, values, { zero, logOk, now, hold, count, learning });
          wake = Math.max(wake, r.wait);
          if (r.blocked) info.logBlocked = true;
          const unit = gi === 0 ? base.unit : base.axes?.[gi - 1]?.unit;
          const pre = PREFIX_KINDS.has(kind) && !r.log ? siPrefix(unit, r.min, r.max) : null;
          const decimals = r.log ? null : decimalsFor(values, r.step, pre?.k ?? 1);
          const scale = r.log ? 'log' : 'linear';
          const keepRange = !stacked;
          if (gi === 0) {
            if (keepRange) { overlay.min = r.min; overlay.max = r.max; }
            if (logOk) overlay.yScale = scale;
            if (decimals !== null) overlay.decimals = decimals;
          } else {
            const mine = base.axes?.[gi - 1] ?? {};
            const names = model.series.filter(se => list.includes(se.index)).map(se => se.name).filter(Boolean);
            axes.push({ ...mine, name: mine.name || names.join(', '), min: r.min, max: r.max, scale, ...(decimals !== null && { decimals }) });
          }
          for (const i of list) seriesAxes[i] = gi + 1;
        });
        if (AXES_KINDS.has(kind) && !stacked) { overlay.axes = axes; overlay.seriesAxes = axes.length ? seriesAxes : null; }
        if (PREFIX_KINDS.has(kind)) overlay.prefix = true;
      }
    }

    if (!Object.keys(overlay).length) return null;
    info.values = { ...overlay };
    const out = { overlay, info, wake };
    if (mode === 'once' && !learning) st.frozen = { ...out, wake: 0 };
    return out;
  }

  return { observe, compute, reset };
}
