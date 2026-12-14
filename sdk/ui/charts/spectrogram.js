/**
 * The spectrogram kind of the SDK charts: the energy of a signal over time (x) and frequency (y) as
 * colours, with the signal itself above it (waveform) and a colour bar. The FFT is not done here:
 * the data comes computed (Logic Studio: sig.spectrogram).
 *
 *   data    { x: [n times (s)], y: [m frequencies (Hz)], z: [m rows][n] (dB), signal? }
 *           also { times, frequencies, values | z };  signal: { fs, t0, samples } for the waveform
 *   append  another { x, y, z } (its columns go at the right) or a { fs, t0, samples } frame of the
 *           signal: the real-time mode keeps the last `window` seconds and scrolls
 *
 * Options: freqScale ('linear' | 'log' | 'mel'), range (dB under the maximum shown, 80), max ('auto'
 * or dB), colormap ('magma' and the others of colormaps.js), colorbar (true), waveform (true: drawn
 * when there is a signal), live (false: the scrolling mode), window (s, 10), fmin, fmax (Hz).
 */
import { formatNumber } from './scale.js';
import { finite, isPlain, toNumber } from './data.js';
import { s } from './kinds.js';
import { frame } from './plane2d.js';
import { lutOf, drawColorbar, COLORMAPS } from './colormaps.js';

const mel = f => 2595 * Math.log10(1 + f / 700);
const fromMel = m => 700 * (10 ** (m / 2595) - 1);
const MEL_HZ = [0, 50, 100, 200, 300, 500, 700, 1000, 1500, 2000, 3000, 4000, 5000, 7000, 10000, 15000, 20000, 30000, 50000, 100000];
const json = v => { if (typeof v === 'string') { try { return JSON.parse(v); } catch { return null; } } return v; };
const nums = a => (Array.isArray(a) ? a.map(toNumber) : []);

/** A grid from the accepted shapes, sorted (times and frequencies growing), or null. */
function gridOf(v) {
  v = json(v);
  if (!isPlain(v)) return null;
  const x = nums(v.x ?? v.times), y = nums(v.y ?? v.frequencies), z0 = v.z ?? v.values;
  if (!x.length || !y.length || !Array.isArray(z0) || z0.length !== y.length) return null;
  let z = z0.map(r => (Array.isArray(r) ? r.map(toNumber) : []));
  let ys = y;
  if (y.length > 1 && y[0] > y[y.length - 1]) { ys = [...y].reverse(); z = [...z].reverse(); }
  return { x, y: ys, z };
}
const signalOf = v => { v = json(v); return isPlain(v) && Array.isArray(v.samples) && toNumber(v.fs) > 0 ? { fs: toNumber(v.fs), t0: toNumber(v.t0) || 0, samples: nums(v.samples) } : null; };

function parse(input) {
  const v = json(input);
  if (v === null || v === undefined || v === '') return [];
  const grid = gridOf(v), signal = signalOf(isPlain(v) ? v.signal : null) ?? (grid ? null : signalOf(v));
  if (!grid && !signal) return [];
  return [{ name: '', color: null, data: { ...(grid ?? { x: [], y: [], z: [] }), signal } }];
}

/** Columns or a frame of the signal at the end (real time): the old ones beyond the window go. */
function append(model, point, opts) {
  let se = model.series[0];
  if (!se) { se = { index: 0, key: '0:', name: '', color: null, points: [], data: { x: [], y: [], z: [], signal: null } }; model.series.push(se); }
  if (!se.data) se.data = { x: [], y: [], z: [], signal: null };
  const d = se.data, win = toNumber(opts.window) > 0 ? toNumber(opts.window) : 10;
  const g = gridOf(point), sg = signalOf(point);
  if (g) {
    if (d.y.length !== g.y.length || d.y.some((f, j) => Math.abs(f - g.y[j]) > 1e-9 * Math.max(1, f))) { d.x = []; d.z = g.y.map(() => []); d.y = g.y; }
    for (let i = 0; i < g.x.length; i++) {
      if (d.x.length && g.x[i] <= d.x[d.x.length - 1]) continue;   // columns already shown
      d.x.push(g.x[i]);
      d.z.forEach((row, j) => row.push(g.z[j][i]));
    }
    const last = d.x[d.x.length - 1];
    let k = 0;
    while (k < d.x.length - 1 && d.x[k] < last - win) k++;
    if (k) { d.x.splice(0, k); d.z.forEach(row => row.splice(0, k)); }
  }
  if (sg) {
    const cur = d.signal;
    if (!cur || cur.fs !== sg.fs || Math.abs(cur.t0 + cur.samples.length / cur.fs - sg.t0) > 1.5 / sg.fs) d.signal = { ...sg, samples: [...sg.samples] };
    else cur.samples.push(...sg.samples);
    const sig = d.signal, keep = Math.ceil(win * sig.fs);
    if (sig.samples.length > keep) { const cut = sig.samples.length - keep; sig.samples.splice(0, cut); sig.t0 += cut / sig.fs; }
  }
}

/** The index of the nearest value of a growing list. */
function nearestIndex(list, v) {
  let lo = 0, hi = list.length - 1;
  if (hi < 0) return -1;
  while (lo < hi) { const m = (lo + hi) >> 1; if (list[m] < v) lo = m + 1; else hi = m; }
  return lo > 0 && Math.abs(list[lo - 1] - v) <= Math.abs(list[lo] - v) ? lo - 1 : lo;
}

function spectrogram(ctx) {
  const { opts, w, h } = ctx;
  const d = ctx.series[0]?.data;
  const hasGrid = !!d?.x?.length, sig = d?.signal?.samples?.length ? d.signal : null;
  if (!hasGrid && !sig) {
    s('text', { x: w / 2, y: h / 2, class: 'empty', 'text-anchor': 'middle', dy: '0.32em', text: ctx.t('empty') }, ctx.g);
    ctx.layer();
    return { size: 0 };
  }
  const g2 = ctx.layer();
  const ink = ctx.resolve('var(--lui-chart-label)');
  const scale = ['log', 'mel'].includes(opts.freqScale) ? opts.freqScale : 'linear';
  const cmap = COLORMAPS.includes(opts.colormap) ? opts.colormap : 'magma';
  const win = toNumber(opts.window) > 0 ? toNumber(opts.window) : 10;
  // the times: the columns' edges, or the signal's span; the real-time mode shows the last window
  const dx = hasGrid && d.x.length > 1 ? (d.x[d.x.length - 1] - d.x[0]) / (d.x.length - 1) : 0;
  let t0 = hasGrid ? d.x[0] - dx / 2 : sig.t0, t1 = hasGrid ? d.x[d.x.length - 1] + dx / 2 : sig.t0 + sig.samples.length / sig.fs;
  if (sig && hasGrid) { t0 = Math.min(t0, sig.t0); t1 = Math.max(t1, sig.t0 + sig.samples.length / sig.fs); }
  if (opts.live) t0 = t1 - win;
  if (!(t1 > t0)) t1 = t0 + 1;
  const xAx = { min: t0, max: t1, label: ctx.t('time'), unit: 's' };
  const showWave = sig && opts.waveform !== false;
  const right = hasGrid && opts.colorbar !== false ? 62 : 14;
  const split = showWave ? (hasGrid ? Math.round(h * 0.28) : h) : 0;
  const layouts = [];
  // the waveform: min and max of the samples under each column of pixels
  if (showWave) {
    let amp = 0;
    for (const v of sig.samples) { const a = Math.abs(v); if (a > amp && Number.isFinite(a)) amp = a; }
    amp = amp || 1;
    const fw = frame(ctx, { x: xAx, y: { min: -amp, max: amp, label: ctx.t('amplitude') }, zoom: 'x', right, xLabels: !hasGrid, y1: split, left: 52 });
    g2.save();
    g2.beginPath(); g2.rect(fw.L, fw.T, fw.pw, fw.ph); g2.clip();
    g2.strokeStyle = ctx.resolve('var(--lui-chart-1)');
    g2.lineWidth = 1;
    g2.beginPath();
    for (let px = Math.floor(fw.L); px < fw.R; px++) {
      const a = Math.floor((fw.fromX(px) - sig.t0) * sig.fs), b = Math.ceil((fw.fromX(px + 1) - sig.t0) * sig.fs);
      if (b < 0 || a >= sig.samples.length) continue;
      let lo = Infinity, hi = -Infinity;
      for (let k = Math.max(0, a); k <= Math.min(sig.samples.length - 1, Math.max(a, b)); k++) { const v = sig.samples[k]; if (v < lo) lo = v; if (v > hi) hi = v; }
      if (lo > hi) continue;
      g2.moveTo(px + 0.5, fw.Y(hi)); g2.lineTo(px + 0.5, Math.max(fw.Y(lo), fw.Y(hi) + 1));
    }
    g2.stroke();
    g2.restore();
    layouts.push(fw);
  }
  if (!hasGrid) return { ...layouts[0].zoomLayout(), size: 0 };

  // the spectrogram
  const fmin = toNumber(opts.fmin), fmax = toNumber(opts.fmax);
  const dy = d.y.length > 1 ? (d.y[d.y.length - 1] - d.y[0]) / (d.y.length - 1) : 1;
  let f0 = d.y[0] - dy / 2, f1 = d.y[d.y.length - 1] + dy / 2;
  if (finite(fmin) && fmin >= 0) f0 = Math.max(f0, fmin);
  if (finite(fmax) && fmax > f0) f1 = Math.min(f1, fmax);
  f0 = Math.max(0, f0);
  let yAx;
  if (scale === 'log') yAx = { min: Math.max(f0, d.y.find(f => f > 0) / 2 || 1), max: f1, log: true, label: ctx.t('frequency'), unit: 'Hz' };
  else if (scale === 'mel') {
    yAx = {
      min: mel(f0), max: mel(f1), label: ctx.t('frequency'), unit: 'Hz',
      // ticks at round frequencies, far enough apart on the mel scale
      tickAt: (a, b, count) => { const out = []; for (const f of MEL_HZ) { const m = mel(f); if (m >= a && m <= b && (!out.length || m - out[out.length - 1] >= (b - a) / (count + 1))) out.push(m); } return out; },
      fmt: m => formatNumber(Math.round(fromMel(m)), ctx.lang),
    };
  } else yAx = { min: f0, max: f1, label: ctx.t('frequency'), unit: 'Hz' };
  const f = frame(ctx, { x: xAx, y: yAx, right, y0: split, top: showWave ? 18 : null, left: 52 });
  const toHz = scale === 'mel' ? fromMel : v => v;
  // colours: max (auto: the highest value) and range dB under it
  let zmax = toNumber(opts.max);
  if (!finite(zmax)) { zmax = -Infinity; for (const row of d.z) for (const v of row) if (v > zmax && Number.isFinite(v)) zmax = v; }
  if (!finite(zmax)) zmax = 0;
  const range = toNumber(opts.range) > 0 ? toNumber(opts.range) : 80, zmin = zmax - range;
  const lut = lutOf(cmap);
  const pw = Math.max(1, Math.round(f.pw)), ph = Math.max(1, Math.round(f.ph));
  const img = new ImageData(pw, ph);
  const uniformY = d.y.length > 1 && d.y.every((v, j) => !j || Math.abs(v - d.y[j - 1] - dy) < Math.abs(dy) * 1e-6);
  const cols = new Int32Array(pw), rows = new Int32Array(ph);
  for (let px = 0; px < pw; px++) {
    const tv = f.fromX(f.L + px + 0.5);
    const i = nearestIndex(d.x, tv);
    // the nearest column fills the pixel (columns may be unevenly spaced: frames of a live signal)
    cols[px] = i >= 0 && tv >= d.x[0] - (dx || 1e9) / 2 && tv <= d.x[d.x.length - 1] + (dx || 1e9) / 2 ? i : -1;
  }
  for (let py = 0; py < ph; py++) {
    const fv = toHz(f.fromY(f.T + py + 0.5));
    const j = uniformY ? Math.round((fv - d.y[0]) / dy) : nearestIndex(d.y, fv);
    rows[py] = j >= 0 && j < d.y.length ? j : -1;
  }
  for (let py = 0; py < ph; py++) {
    const j = rows[py];
    if (j < 0) continue;
    const row = d.z[j];
    for (let px = 0; px < pw; px++) {
      const i = cols[px];
      if (i < 0) continue;
      const v = row[i];
      if (!Number.isFinite(v)) continue;
      const k = Math.round(Math.max(0, Math.min(1, (v - zmin) / range)) * 255) * 3, o = (py * pw + px) * 4;
      img.data[o] = lut[k]; img.data[o + 1] = lut[k + 1]; img.data[o + 2] = lut[k + 2]; img.data[o + 3] = 255;
    }
  }
  const off = document.createElement('canvas');
  off.width = pw; off.height = ph;
  off.getContext('2d').putImageData(img, 0, 0);
  g2.imageSmoothingEnabled = false;
  g2.drawImage(off, Math.round(f.L), Math.round(f.T));
  if (opts.colorbar !== false) drawColorbar(g2, { x: f.R + 10, y: f.T, h: f.ph, lo: zmin, hi: zmax, name: cmap, label: 'dB', ink, font: ctx.font, fmt: v => formatNumber(v, ctx.lang, 0) });

  return {
    ...f.zoomLayout(),
    size: 0,
    hit(mx, my) {
      if (!f.inside(mx, my)) return -1;
      const tv = f.fromX(mx), fv = toHz(f.fromY(my));
      const i = nearestIndex(d.x, tv), j = uniformY ? Math.round((fv - d.y[0]) / dy) : nearestIndex(d.y, fv);
      if (i < 0 || j < 0 || j >= d.y.length) return -1;
      const v = d.z[j][i];
      return {
        x: mx, y: my, guide: { x: f.X(d.x[i]), y0: f.T, y1: f.B },
        title: `${formatNumber(Number(d.x[i].toPrecision(6)), ctx.lang)} s`,
        rows: [{ name: ctx.t('frequency'), value: `${formatNumber(Number(d.y[j].toPrecision(6)), ctx.lang)} Hz` }, { name: ctx.t('value'), value: finite(v) ? `${formatNumber(v, ctx.lang, 1)} dB` : '—' }],
        pick: { t: d.x[i], f: d.y[j], db: v },
      };
    },
  };
}

/** The table: a row per time, a column per frequency. */
function table(model, opts, t) {
  const d = model.series[0]?.data;
  if (!d?.x?.length) return { head: [`${t('time')} (s)`], rows: [], types: ['num'] };
  return { head: [`${t('time')} (s)`, ...d.y.map(f => `${f} Hz`)], rows: d.x.map((x, i) => [x, ...d.z.map(r => r[i])]), types: ['num', ...d.y.map(() => 'num')] };
}

export const SPECTROGRAM_KINDS = { spectrogram: Object.assign(spectrogram, { parse, append, table, zoom: 'xy', canvas: true, payload: true }) };
