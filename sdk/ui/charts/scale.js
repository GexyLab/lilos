/**
 * Scales, ticks and formatting for the SDK charts (sdk/ui/charts.js).
 */

/** A «nice» step (1, 2, 2.5, 5 × 10^n) that cuts `span` in about `count` parts. */
export function niceStep(span, count) {
  const raw = Math.abs(span) / Math.max(1, count);
  if (!(raw > 0) || !Number.isFinite(raw)) return 1;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const f = raw / pow;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * pow;
}

/** How many decimals a step needs to be written exactly (0.25 → 2). */
export function decimalsOf(step) {
  if (!Number.isFinite(step) || step === 0) return 0;
  const s = String(Number(Math.abs(step).toPrecision(10)));
  if (s.includes('e-')) return Math.min(10, Number(s.split('e-')[1]) + (s.split('e')[0].split('.')[1]?.length ?? 0));
  return Math.min(10, s.split('.')[1]?.length ?? 0);
}

/**
 * Ticks for a value axis: { min, max, step, ticks } with min/max widened to whole steps.
 * fixedMin/fixedMax (when finite) are kept as they are.
 */
export function niceTicks(min, max, count = 5, { fixedMin, fixedMax, integer = false } = {}) {
  if (!Number.isFinite(min) || !Number.isFinite(max)) { min = 0; max = 1; }
  if (Number.isFinite(fixedMin)) min = fixedMin;
  if (Number.isFinite(fixedMax)) max = fixedMax;
  if (min > max) [min, max] = [max, min];
  if (min === max) { const d = Math.abs(min) * 0.1 || 1; min -= d; max += d; }
  let step = niceStep(max - min, count);
  if (integer && step < 1) step = 1;
  const lo = Number.isFinite(fixedMin) ? min : Math.floor(min / step + 1e-9) * step;
  const hi = Number.isFinite(fixedMax) ? max : Math.ceil(max / step - 1e-9) * step;
  const dec = decimalsOf(step);
  const ticks = [];
  const first = Math.ceil(lo / step - 1e-9) * step;
  for (let v = first; v <= hi + step * 1e-6 && ticks.length < 200; v += step) ticks.push(Number(v.toFixed(Math.min(15, dec + 2))));
  return { min: lo, max: hi, step, ticks };
}

/**
 * Ticks for a logarithmic axis (values > 0): { min, max, ticks (with a label), minor (grid only) }.
 * Without fixed ends the axis covers whole decades. Every decade gets a tick (one decade in two,
 * three… when they are many); with less than two decades in view 2 and 5 get a label too, and a
 * span under a third of a decade (a deep zoom) gets plain linear ticks.
 */
export function logTicks(min, max, count = 6, { fixedMin, fixedMax } = {}) {
  if (!(min > 0) || !Number.isFinite(min)) min = 1;
  if (!(max > 0) || !Number.isFinite(max)) max = min * 10;
  if (fixedMin > 0 && Number.isFinite(fixedMin)) min = fixedMin;
  if (fixedMax > 0 && Number.isFinite(fixedMax)) max = fixedMax;
  if (min > max) [min, max] = [max, min];
  if (min === max) { min /= 10; max *= 10; }
  const lo = fixedMin > 0 ? min : 10 ** Math.floor(Math.log10(min) + 1e-9);
  const hi = fixedMax > 0 ? max : 10 ** Math.ceil(Math.log10(max) - 1e-9);
  const decades = Math.log10(hi / lo);
  if (decades < 0.35) {
    const nt = niceTicks(lo, hi, count, { fixedMin: lo, fixedMax: hi });
    return { min: lo, max: hi, ticks: nt.ticks.filter(v => v > 0), minor: [], step: nt.step };
  }
  const d0 = Math.floor(Math.log10(lo) - 1e-9), d1 = Math.ceil(Math.log10(hi) + 1e-9);
  const every = Math.max(1, Math.ceil(decades / Math.max(2, count)));
  const inside = v => v >= lo * (1 - 1e-9) && v <= hi * (1 + 1e-9);
  const ticks = [], minor = [];
  const labelled = decades < 2 ? [1, 2, 5] : [1];
  for (let d = d0; d <= d1; d++) {
    for (let k = 1; k <= 9; k++) {
      const v = Number((k * 10 ** d).toPrecision(12));
      if (!inside(v)) continue;
      if (k === 1 && (d - d0) % every === 0) ticks.push(v);
      else if (k !== 1 && labelled.includes(k)) ticks.push(v);
      else if (every === 1 || k === 1) minor.push(v);
    }
  }
  return { min: lo, max: hi, ticks, minor, step: null };
}

const SI = [[1e12, 'T'], [1e9, 'G'], [1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'µ'], [1e-9, 'n'], [1e-12, 'p']];
const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };

// the units that take an SI prefix on a value axis (options.prefix, D118); s never grows to ks
// (that would be minutes), bytes and bits never shrink (no mB)
export const SI_UNITS = Object.freeze(['V', 'A', 'W', 'VA', 'var', 'Hz', 'Ω', 'S', 's', 'm', 'g', 'Pa', 'J', 'Wh', 'N', 'F', 'H', 'T', 'Wb', 'B', 'bit']);
const PREFIXES = { 12: 'T', 9: 'G', 6: 'M', 3: 'k', 0: '', '-3': 'm', '-6': 'µ', '-9': 'n', '-12': 'p' };

/**
 * The SI prefix for a value axis from lo to hi in `unit`: { k (the factor: shown value = v / k),
 * unit (with the prefix) }, or null when the unit takes none or the values need none.
 */
export function siPrefix(unit, lo, hi) {
  const u = String(unit ?? '').trim();
  if (!SI_UNITS.includes(u)) return null;
  const big = Math.max(Math.abs(lo), Math.abs(hi));
  if (!(big > 0) || !Number.isFinite(big)) return null;
  let e = 3 * Math.floor(Math.log10(big) / 3 + 1e-9);
  e = Math.max(-12, Math.min(12, e));
  if (u === 's') e = Math.min(0, e);
  if (u === 'B' || u === 'bit') e = Math.max(0, e);
  return e === 0 ? null : { k: 10 ** e, unit: `${PREFIXES[e]}${u}` };
}

/**
 * A value of a logarithmic axis: style 'si' (1, 10, 100, 1k, 10k, 1M; 0,1 and 0,01 between 0,001
 * and 1) or 'pow' (10⁰, 10³, 2·10³). Outside 10⁻¹² … 10¹⁵ always as a power.
 */
export function formatLog(v, lang = 'en', style = 'si') {
  if (!(v > 0) || !Number.isFinite(v)) return formatNumber(v, lang);
  const e = Math.floor(Math.log10(v) + 1e-9);
  const m = Number((v / 10 ** e).toPrecision(6));
  const pow = () => `${m === 1 ? '' : `${formatNumber(m, lang)}·`}10${String(e).split('').map(c => SUP[c]).join('')}`;
  if (style === 'pow' || e < -12 || e > 14) return pow();
  if (v >= 1e-3 && v < 1e3) return formatNumber(Number(v.toPrecision(6)), lang);
  const [f, p] = SI.find(([f]) => v >= f * (1 - 1e-9)) ?? SI[SI.length - 1];
  return `${formatNumber(Number((v / f).toPrecision(6)), lang)}${p}`;
}

/**
 * How values go along an axis: { log, f(v) → axis unit, inv(u) → value, ok(v) }. A logarithmic axis
 * works in log10(v): equal steps are equal ratios, and only values > 0 have a place on it.
 */
export function axisScale(log) {
  return log
    ? { log: true, f: v => Math.log10(v), inv: u => 10 ** u, ok: v => typeof v === 'number' && v > 0 && Number.isFinite(v) }
    : { log: false, f: v => v, inv: u => u, ok: v => typeof v === 'number' && Number.isFinite(v) };
}

const S = 1000, M = 60 * S, H = 60 * M, D = 24 * H;
// under a second too (a real-time chart showing 0,1 s: options.auto)
const TIME_STEPS = [1, 2, 5, 10, 20, 50, 100, 200, 500, S, 2 * S, 5 * S, 10 * S, 15 * S, 30 * S, M, 2 * M, 5 * M, 10 * M, 15 * M, 30 * M, H, 2 * H, 3 * H, 6 * H, 12 * H, D, 2 * D, 7 * D, 14 * D, 30 * D, 91 * D, 182 * D, 365 * D];

/** Ticks for a time axis (ms), on round local times: { ticks, step }. */
export function timeTicks(min, max, count = 5) {
  const raw = (max - min) / Math.max(1, count);
  const step = TIME_STEPS.find(s => s >= raw) ?? Math.ceil(raw / (365 * D)) * 365 * D;
  const off = step >= H ? new Date(min).getTimezoneOffset() * M : 0;
  const ticks = [];
  for (let t = Math.ceil((min - off) / step) * step + off; t <= max && ticks.length < 200; t += step) ticks.push(t);
  return { ticks, step };
}

const numberFormats = new Map();
/** Intl number formatting, cached: decimals null = up to 3, as needed. */
export function formatNumber(v, lang = 'en', decimals = null) {
  if (typeof v !== 'number' || !Number.isFinite(v)) return v === null || v === undefined ? '' : String(v);
  const key = `${lang}|${decimals}`;
  let f = numberFormats.get(key);
  if (!f) {
    try {
      f = new Intl.NumberFormat(lang, Number.isInteger(decimals) ? { minimumFractionDigits: decimals, maximumFractionDigits: decimals } : { maximumFractionDigits: 3 });
    } catch { f = new Intl.NumberFormat('en', { maximumFractionDigits: 3 }); }
    numberFormats.set(key, f);
  }
  return f.format(Object.is(v, -0) ? 0 : v);
}

/** A number with its unit («21,4 °C», «12 %»). */
export function withUnit(text, unit) {
  if (!unit || text === '') return text;
  return `${text} ${unit}`;
}

const timeFormats = new Map();
/** A time for an axis or a tooltip, as precise as `step` (ms) asks. */
export function formatTime(t, lang = 'en', step = M, full = false) {
  const kind = full ? (step < M ? 'fs' : step < D ? 'fm' : 'fd') : step < S ? 'ms' : step < M ? 's' : step < D ? 'm' : step < 182 * D ? 'd' : 'y';
  // under a second: the decimals of the seconds the step needs (1 ms: 3, 10 ms: 2, 100 ms: 1)
  const digits = kind === 'ms' ? (step < 10 ? 3 : step < 100 ? 2 : 1) : 0;
  const key = `${lang}|${kind}${digits || ''}`;
  let f = timeFormats.get(key);
  if (!f) {
    const o = {
      s: { hour: '2-digit', minute: '2-digit', second: '2-digit' },
      ms: { minute: '2-digit', second: '2-digit', fractionalSecondDigits: digits },
      m: { hour: '2-digit', minute: '2-digit' },
      d: { day: 'numeric', month: 'short' },
      y: { month: 'short', year: 'numeric' },
      fs: { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit' },
      fm: { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' },
      fd: { day: 'numeric', month: 'short', year: 'numeric' },
    }[kind];
    try { f = new Intl.DateTimeFormat(lang, o); } catch { f = new Intl.DateTimeFormat('en', o); }
    timeFormats.set(key, f);
  }
  return f.format(new Date(t));
}

let measureCtx = null;
/** The width in px of a text in a CSS font. */
export function textWidth(text, font) {
  measureCtx ??= document.createElement('canvas').getContext('2d');
  if (!measureCtx) return String(text).length * 6.5;
  measureCtx.font = font;
  return measureCtx.measureText(String(text)).width;
}

/** A text cut with «…» so that it fits in `max` px. */
export function fitText(text, max, font) {
  text = String(text);
  if (textWidth(text, font) <= max) return text;
  let lo = 0, hi = text.length;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (textWidth(`${text.slice(0, mid)}…`, font) <= max) lo = mid; else hi = mid - 1;
  }
  return lo > 0 ? `${text.slice(0, lo)}…` : '';
}

/** Index of the item of a sorted array nearest to v (by key). */
export function nearest(sorted, v, key = x => x) {
  let lo = 0, hi = sorted.length - 1;
  if (hi < 0) return -1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (key(sorted[mid]) < v) lo = mid + 1; else hi = mid;
  }
  if (lo > 0 && Math.abs(key(sorted[lo - 1]) - v) <= Math.abs(key(sorted[lo]) - v)) return lo - 1;
  return lo;
}

/** Index of the last item of a sorted array with key ≤ v (-1 when none). */
export function lastAtOrBefore(sorted, v, key = x => x) {
  let lo = 0, hi = sorted.length - 1, found = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (key(sorted[mid]) <= v) { found = mid; lo = mid + 1; } else hi = mid - 1;
  }
  return found;
}
