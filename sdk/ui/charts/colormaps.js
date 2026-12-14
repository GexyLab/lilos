/**
 * Colour maps for the SDK charts that colour by a value (spectrogram, and the fields, contours and
 * surfaces of the other scientific kinds), and the colour bar that explains them.
 *
 *   colormapRGB('magma', 0.5) → [r, g, b] (0…255);  colormap('magma', 0.5) → 'rgb(r, g, b)'
 *   lutOf('magma') → Uint8ClampedArray of 256 × [r, g, b] (fast lookups for images)
 *   drawColorbar(g, { x, y, h, lo, hi, name, label, fmt, ink })   on a canvas 2D context
 *
 * viridis: the polynomial fit by Matt Zucker (CC0) of the matplotlib map by Stéfan van der Walt and
 * Nathaniel Smith (CC0); turbo: the polynomial by Anton Mikhailov (Copyright 2019 Google LLC,
 * Apache-2.0); magma: stops sampled from the matplotlib map (CC0); cividis (Nuñez, Anderton, Renslow)
 * and coolwarm (Kenneth Moreland): stops sampled from Matplotlib (Matplotlib License). Credited in
 * plugins/scripts/credits.mjs (DATA).
 * Every map goes from low (t = 0) to high (t = 1) and is safe for the common colour blindness, except
 * turbo, hot and coolwarm.
 */
import { niceTicks, formatNumber, decimalsOf } from './scale.js';

export const COLORMAPS = Object.freeze(['viridis', 'turbo', 'cividis', 'magma', 'coolwarm', 'hot', 'gray']);

const clamp01 = t => (t < 0 ? 0 : t > 1 ? 1 : Number.isFinite(t) ? t : 0);
const poly = (c, t) => c.reduceRight((acc, k) => acc * t + k, 0);

// viridis (Matt Zucker's fit): c0…c6 per channel
const VIRIDIS = [
  [0.2777273272234177, 0.1050930431085774, -0.3308618287255563, -4.634230498983486, 6.228269936347081, 4.776384997670288, -5.435455855934631],
  [0.005407344544966578, 1.404613529898575, 0.214847559468213, -5.799100973351585, 14.17993336680509, -13.74514537774601, 4.645852612178535],
  [0.3340998053353061, 1.384590162594685, 0.09509516302823659, -19.33244095627987, 56.69055260068105, -65.35303263337234, 26.3124352495832],
];
// turbo (Anton Mikhailov's polynomial)
const TURBO = [
  [0.13572138, 4.61539260, -42.66032258, 132.13108234, -152.94239396, 59.28637943],
  [0.09140261, 2.19418839, 4.84296658, -14.18503333, 4.27729857, 2.82956604],
  [0.10667330, 12.64194608, -60.58204836, 110.36276771, -89.90310912, 27.34824973],
];
const STOPS = {
  magma: [[0, 0, 4], [28, 16, 68], [79, 18, 123], [129, 37, 129], [181, 54, 122], [229, 80, 100], [251, 135, 97], [254, 194, 135], [252, 253, 191]],
  cividis: [[0, 32, 77], [0, 48, 111], [42, 64, 108], [72, 82, 107], [102, 105, 112], [132, 126, 116], [165, 150, 112], [200, 175, 102], [237, 207, 80], [255, 234, 70]],
  coolwarm: [[59, 76, 192], [98, 130, 234], [141, 176, 254], [184, 208, 249], [221, 221, 221], [245, 196, 173], [244, 154, 123], [222, 96, 77], [180, 4, 38]],
};

const fromStops = (stops, t) => {
  const x = t * (stops.length - 1), i = Math.min(stops.length - 2, Math.floor(x)), f = x - i;
  return stops[i].map((a, k) => a + (stops[i + 1][k] - a) * f);
};

/** The colour of t (0…1) in a map, as [r, g, b] 0…255 (an unknown map is viridis). */
export function colormapRGB(name, t) {
  t = clamp01(t);
  let c;
  switch (name) {
    case 'turbo': c = TURBO.map(k => clamp01(poly(k, t)) * 255); break;
    case 'hot': c = [clamp01(t / 0.375), clamp01((t - 0.375) / 0.375), clamp01((t - 0.75) / 0.25)].map(v => v * 255); break;
    case 'gray': c = [t * 255, t * 255, t * 255]; break;
    case 'magma': case 'cividis': case 'coolwarm': c = fromStops(STOPS[name], t); break;
    default: c = VIRIDIS.map(k => clamp01(poly(k, t)) * 255);
  }
  return c.map(v => Math.round(v));
}

/** The colour of t (0…1) as CSS text. */
export function colormap(name, t) {
  const [r, g, b] = colormapRGB(name, t);
  return `rgb(${r}, ${g}, ${b})`;
}

const luts = new Map();
/** 256 colours of a map in a row ([r, g, b] × 256), made once: index = round(t × 255) × 3. */
export function lutOf(name) {
  if (!luts.has(name)) {
    const a = new Uint8ClampedArray(256 * 3);
    for (let i = 0; i < 256; i++) a.set(colormapRGB(name, i / 255), i * 3);
    luts.set(name, a);
  }
  return luts.get(name);
}

/**
 * A vertical colour bar 12 px wide at (x, y), h px high, from lo (bottom) to hi (top), with ticks
 * and their values on its right; label above it. fmt(v) writes a value (default: the locale-free
 * number with the decimals of the step); ink: the colour of the texts.
 */
export function drawColorbar(g, { x, y, h, lo, hi, name = 'viridis', label = '', fmt = null, ink = '#888', font = null }) {
  if (!(h > 4) || !Number.isFinite(lo) || !Number.isFinite(hi)) return;
  const W = 12;
  for (let i = 0; i < h; i++) {
    g.fillStyle = colormap(name, 1 - i / Math.max(1, h - 1));
    g.fillRect(x, y + i, W, 1);
  }
  g.strokeStyle = ink;
  g.globalAlpha = 0.5;
  g.lineWidth = 1;
  g.strokeRect(x + 0.5, y + 0.5, W - 1, h - 1);
  g.globalAlpha = 1;
  if (font) g.font = font;
  g.fillStyle = ink;
  g.textBaseline = 'middle';
  g.textAlign = 'left';
  if (hi > lo) {
    const nt = niceTicks(lo, hi, Math.max(2, Math.floor(h / 30)), { fixedMin: lo, fixedMax: hi });
    const text = fmt ?? (v => formatNumber(v, 'en', decimalsOf(nt.step)));
    for (const v of nt.ticks) {
      const py = Math.round(y + h - (v - lo) / (hi - lo) * h) + 0.5;
      g.fillRect(x + W, py - 0.5, 3, 1);
      g.fillText(text(v), x + W + 5, py);
    }
  }
  if (label) { g.textAlign = 'left'; g.textBaseline = 'bottom'; g.fillText(label, x, y - 4); }
}
