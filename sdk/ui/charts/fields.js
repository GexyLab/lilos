/**
 * The field kinds of the SDK charts: a quantity of two variables seen from above, in the frame of
 * charts/plane2d.js (linear or logarithmic axes, zoom), drawn on the canvas of charts.js.
 *
 *   contour      level lines of a grid (MATLAB contour, contourf): lines, filled bands, labels
 *   colormap     a colour per cell of a grid (imagesc, pcolor): order maps, heat on a plate…
 *   vector       arrows of a field (quiver): velocity, force, gradient
 *   streamlines  the lines that follow a field (streamline, streamslice): where the flow goes
 *
 * Data (charts/grids.js): grids { x, y, z } (or a matrix) and fields { x, y, u, v } (on a grid, or
 * a list of arrows [{ x, y, u, v }]), one or several, as a list or an object name → data. Every
 * kind draws both: a grid under (contour: levels, colormap and the others: colours), a field over
 * it (arrows; streamlines: its lines). So «contour + arrows» is one chart with two series.
 *
 * Options: colormap ('viridis' and the others of colormaps.js), colorbar (true), min, max (the
 * colours), xLabel, yLabel, xUnit, yUnit, unit (z), xScale, yScale ('linear' | 'log'), logLabels,
 * square (one unit as long on x as on y), grid, zoom (true), decimals;
 *   contour: levels (10, or a list of values), lines (true), filled (false), labels (false)
 *   colormap: shading ('flat': a colour per cell | 'interp': smooth)
 *   vector, streamlines: arrowScale (1), spacing (28 px between arrows), colorBy ('uniform' |
 *     'magnitude'), background (vector: true, streamlines: false: the grid's colours, faint)
 *   streamlines: density (1 … 10, 5), seeds ([{ x, y }]: where lines start; empty: automatic)
 */
import { formatNumber, niceTicks } from './scale.js';
import { finite, toNumber } from './data.js';
import { s } from './kinds.js';
import { frame } from './plane2d.js';
import { COLORMAPS, lutOf, drawColorbar } from './colormaps.js';
import { gridOf, fieldOf, itemsOf, limitGrid, extentOf, levelSegments, levelsOf, cellIndex, bilinear } from './grids.js';

const MAX_ARROWS = 6000;
const cmapOf = o => (COLORMAPS.includes(o.colormap) ? o.colormap : 'viridis');
const num = (v, d) => { const n = toNumber(v); return Number.isFinite(n) ? n : d; };
const fmtv = (ctx, v) => (finite(v) ? formatNumber(Number(v.toPrecision(6)), ctx.lang, ctx.decimals ?? null) : '—');
const unitText = (text, unit) => (unit ? `${text} ${unit}` : text);

const classifyField = v => { const f = fieldOf(v); if (f) return { type: 'field', ...f }; const g = gridOf(v); return g ? { type: 'grid', ...g } : null; };
const parseFields = input => itemsOf(input, classifyField);

function empty(ctx) {
  s('text', { x: ctx.w / 2, y: ctx.h / 2, class: 'empty', 'text-anchor': 'middle', dy: '0.32em', text: ctx.t('empty') }, ctx.g);
  ctx.layer();
  return { size: 0 };
}

const extend = (r, v, log) => { if (Number.isFinite(v) && (!log || v > 0)) { if (v < r[0]) r[0] = v; if (v > r[1]) r[1] = v; } };

/** The image of a grid in the box: a colour per pixel from colourOf(value) → [r, g, b] or null. */
function paintGrid(g2, f, g, valueAt, colourOf, alpha = 1, bg = null) {
  const pw = Math.max(1, Math.round(f.pw)), ph = Math.max(1, Math.round(f.ph));
  const img = new ImageData(pw, ph);
  const xs = new Float64Array(pw), ys = new Float64Array(ph);
  for (let px = 0; px < pw; px++) xs[px] = f.fromX(f.L + px + 0.5);
  for (let py = 0; py < ph; py++) ys[py] = f.fromY(f.T + py + 0.5);
  for (let py = 0; py < ph; py++) for (let px = 0; px < pw; px++) {
    const c = colourOf(valueAt(xs[px], ys[py]));
    if (!c) continue;
    const o = (py * pw + px) * 4;
    if (bg) { img.data[o] = bg[0] + (c[0] - bg[0]) * alpha; img.data[o + 1] = bg[1] + (c[1] - bg[1]) * alpha; img.data[o + 2] = bg[2] + (c[2] - bg[2]) * alpha; img.data[o + 3] = 255; } else { img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = 255; }
  }
  const off = document.createElement('canvas');
  off.width = pw; off.height = ph;
  off.getContext('2d').putImageData(img, 0, 0);
  g2.imageSmoothingEnabled = false;
  g2.drawImage(off, Math.round(f.L), Math.round(f.T));
}

const rgbArr = css => { const m = /rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)/.exec(css); return m ? [+m[1], +m[2], +m[3]] : [255, 255, 255]; };

/** The value of a grid at a point: the cell's (flat) or bilinear (interp). */
const flatAt = g => (vx, vy) => { const i = cellIndex(g.x, vx), j = cellIndex(g.y, vy); return i < 0 || j < 0 ? NaN : g.z[j][i]; };
const smoothAt = g => (vx, vy) => (g.x.length > 1 && g.y.length > 1 ? bilinear(g.x, g.y, g.z, vx, vy) : flatAt(g)(vx, vy));

/** px per data unit at a value, on an axis mapping (works on a log axis too). */
const slope = (map, v, span) => { const e = Math.abs(span) * 1e-6 || 1e-9; return (map(v + e) - map(v)) / e; };

/** The arrows of a field, as px vectors: [{ px, py, dx, dy, x, y, u, v, m }]. */
function arrowsOf(field, f, spacing) {
  const spanX = f.fromX(f.R) - f.fromX(f.L), spanY = f.fromY(f.T) - f.fromY(f.B);
  const out = [];
  const add = (x, y, u, v) => {
    if (![x, y, u, v].every(Number.isFinite)) return;
    const px = f.X(x), py = f.Y(y);
    if (!Number.isFinite(px) || !Number.isFinite(py) || !f.inside(px, py)) return;
    out.push({ px, py, dx: u * slope(f.X, x, spanX), dy: v * slope(f.Y, y, spanY), x, y, u, v, m: Math.hypot(u, v) });
  };
  if (field.grid) {
    const n = field.x.length, m = field.y.length;
    // about one arrow every `spacing` px
    const stepI = Math.max(1, Math.round(spacing / Math.max(1e-9, Math.abs(f.X(field.x[Math.min(n - 1, 1)]) - f.X(field.x[0])) || spacing)));
    const stepJ = Math.max(1, Math.round(spacing / Math.max(1e-9, Math.abs(f.Y(field.y[Math.min(m - 1, 1)]) - f.Y(field.y[0])) || spacing)));
    for (let j = 0; j < m; j += stepJ) for (let i = 0; i < n; i += stepI) { add(field.x[i], field.y[j], field.u[j][i], field.v[j][i]); if (out.length >= MAX_ARROWS) return out; }
  } else for (const p of field.pts) { add(p.x, p.y, p.u, p.v); if (out.length >= MAX_ARROWS) break; }
  return out;
}

function drawArrow(g2, x, y, dx, dy, head) {
  const len = Math.hypot(dx, dy);
  if (!(len > 0.5)) return;
  const ex = x + dx, ey = y + dy, a = Math.atan2(dy, dx), hl = Math.min(head, len * 0.45);
  g2.beginPath(); g2.moveTo(x, y); g2.lineTo(ex, ey); g2.stroke();
  g2.beginPath(); g2.moveTo(ex, ey); g2.lineTo(ex - hl * Math.cos(a - 0.45), ey - hl * Math.sin(a - 0.45)); g2.lineTo(ex - hl * Math.cos(a + 0.45), ey - hl * Math.sin(a + 0.45)); g2.closePath(); g2.fill();
}

/** Streamlines of a gridded field, traced in px: lines no closer than `spacing` px. */
function streamsOf(field, f, spacing, seeds) {
  const W = Math.max(1, Math.ceil(f.pw / spacing * 2)), H = Math.max(1, Math.ceil(f.ph / spacing * 2));
  const used = new Int32Array(W * H).fill(-1);
  const cell = (px, py) => { const i = Math.floor((px - f.L) / f.pw * W), j = Math.floor((py - f.T) / f.ph * H); return i < 0 || j < 0 || i >= W || j >= H ? -1 : j * W + i; };
  const spanX = f.fromX(f.R) - f.fromX(f.L), spanY = f.fromY(f.T) - f.fromY(f.B);
  let vmax = 0;
  for (const r of field.u) for (let i = 0; i < r.length; i++) { const m = Math.hypot(r[i], 0); if (m > vmax) vmax = m; }
  for (const r of field.v) for (let i = 0; i < r.length; i++) { const m = Math.abs(r[i]); if (m > vmax) vmax = m; }
  const tiny = (vmax || 1) * 1e-9;
  const dir = (px, py) => {
    const x = f.fromX(px), y = f.fromY(py);
    const u = bilinear(field.x, field.y, field.u, x, y), v = bilinear(field.x, field.y, field.v, x, y);
    if (!Number.isFinite(u) || !Number.isFinite(v) || Math.hypot(u, v) < tiny) return null;
    const dx = u * slope(f.X, x, spanX), dy = v * slope(f.Y, y, spanY), l = Math.hypot(dx, dy);
    return l > 0 ? [dx / l, dy / l, Math.hypot(u, v)] : null;
  };
  const lines = [];
  const trace = (px, py, sign, id) => {
    const pts = [];
    const mine = new Set();
    for (let k = 0; k < 3000; k++) {
      const c = cell(px, py);
      if (c < 0 || !f.inside(px, py)) break;
      if (used[c] >= 0 && used[c] !== id) break;
      mine.add(c);
      const d1 = dir(px, py);
      if (!d1) break;
      pts.push([px, py, d1[2]]);
      const mx = px + sign * d1[0], my = py + sign * d1[1], d2 = dir(mx, my);
      if (!d2) break;
      px += sign * d2[0] * 2; py += sign * d2[1] * 2;
      // a closed loop: stop when back near the start
      if (k > 40 && Math.hypot(px - pts[0][0], py - pts[0][1]) < 1.5) { pts.push([pts[0][0], pts[0][1], pts[0][2]]); break; }
    }
    return { pts, mine };
  };
  const start = (px, py) => {
    const c = cell(px, py);
    if (c < 0 || used[c] >= 0) return;
    const id = lines.length;
    const fw = trace(px, py, 1, id), bw = trace(px, py, -1, id);
    const pts = bw.pts.reverse().concat(fw.pts.slice(1));
    if (pts.length < 8) return;
    for (const set of [fw.mine, bw.mine]) for (const k of set) used[k] = id;
    lines.push(pts);
  };
  if (seeds.length) for (const sd of seeds) start(f.X(sd.x), f.Y(sd.y));
  else for (let py = f.T + spacing / 2; py < f.B; py += spacing) for (let px = f.L + spacing / 2; px < f.R; px += spacing) start(px, py);
  return lines;
}

/** The common drawing of the four kinds. */
function fields(ctx, kind) {
  const { opts } = ctx;
  const grids = [], flds = [];
  let reduced = false;
  for (const se of ctx.series) {
    if (!se.data) continue;
    if (se.data.type === 'grid') { const lim = limitGrid(se.data); reduced ||= lim.reduced; grids.push({ se, g: lim.grid }); } else flds.push({ se, f: se.data });
  }
  if (!grids.length && !flds.length) return empty(ctx);
  const xLog = opts.xScale === 'log', yLog = opts.yScale === 'log';
  const xr = [Infinity, -Infinity], yr = [Infinity, -Infinity];
  const half = (list, i) => (list.length > 1 ? Math.abs(list[Math.min(list.length - 1, i + 1)] - list[Math.max(0, i - 1)]) / (list.length > 2 && i > 0 && i < list.length - 1 ? 4 : 2) : 0.5);
  for (const { g } of grids) {
    // a colour map covers its cells: half a cell beyond the first and the last node
    const pad = kind === 'colormap';
    extend(xr, g.x[0] - (pad && !xLog ? half(g.x, 0) : 0), xLog); extend(xr, g.x[g.x.length - 1] + (pad && !xLog ? half(g.x, g.x.length - 1) : 0), xLog);
    extend(yr, g.y[0] - (pad && !yLog ? half(g.y, 0) : 0), yLog); extend(yr, g.y[g.y.length - 1] + (pad && !yLog ? half(g.y, g.y.length - 1) : 0), yLog);
    if (xLog) for (const v of g.x) extend(xr, v, true);
    if (yLog) for (const v of g.y) extend(yr, v, true);
  }
  for (const { f } of flds) {
    if (f.grid) { for (const v of f.x) extend(xr, v, xLog); for (const v of f.y) extend(yr, v, yLog); } else for (const p of f.pts) { extend(xr, p.x, xLog); extend(yr, p.y, yLog); }
  }
  const zr = extentOf(...grids.map(x => x.g.z)) ?? [0, 1];
  const mn = toNumber(opts.min), mx = toNumber(opts.max);
  let z0 = Number.isFinite(mn) ? mn : zr[0], z1 = Number.isFinite(mx) ? mx : zr[1];
  if (!(z1 > z0)) { const d = Math.abs(z0) * 0.1 || 1; z0 -= d; z1 += d; }
  const cmap = cmapOf(opts), lut = lutOf(cmap);
  const rgbAt = t => { const i = Math.round(Math.max(0, Math.min(1, t)) * 255) * 3; return [lut[i], lut[i + 1], lut[i + 2]]; };
  const css = c => `rgb(${c[0]},${c[1]},${c[2]})`;
  const ct = v => (v - z0) / (z1 - z0);
  // what is coloured by the map: the grid (contour filled or lines, colormap, background), or the arrows/lines by magnitude
  const colorBy = opts.colorBy === 'magnitude' || (opts.colorBy !== 'uniform' && kind === 'vector' && !grids.length) ? 'magnitude' : 'uniform';
  const background = kind === 'vector' ? opts.background !== false : kind === 'streamlines' ? opts.background === true : true;
  const gridColoured = grids.length && (kind === 'colormap' || background || (kind === 'contour'));
  let mag = null;
  if (colorBy === 'magnitude') {
    let m1 = 0;
    for (const { f } of flds) { if (f.grid) f.u.forEach((r, j) => r.forEach((u, i) => { const m = Math.hypot(u, f.v[j][i]); if (m > m1) m1 = m; })); else for (const p of f.pts) m1 = Math.max(m1, Math.hypot(p.u, p.v)); }
    mag = [0, m1 || 1];
  }
  const bar = opts.colorbar !== false && (gridColoured || mag);
  const f = frame(ctx, {
    x: { min: xr[0], max: xr[1], log: xLog, label: opts.xLabel ?? '', unit: opts.xUnit },
    y: { min: yr[0], max: yr[1], log: yLog, label: opts.yLabel ?? '', unit: opts.yUnit },
    square: opts.square === true, right: bar ? 74 : 14,
  });
  const g2 = ctx.layer();
  const ink = ctx.resolve('var(--lui-chart-label)'), bgCss = ctx.resolve('var(--lui-chart-bg)'), bg = rgbArr(bgCss);
  g2.save();
  g2.beginPath(); g2.rect(f.L, f.T, f.pw, f.ph); g2.clip();
  const levelsList = grids.length ? levelsOf(opts.levels ?? 10, z0, z1, niceTicks) : [];

  // the grids
  for (const { g } of grids) {
    if (kind === 'colormap') paintGrid(g2, f, g, opts.shading === 'interp' ? smoothAt(g) : flatAt(g), v => (Number.isFinite(v) ? rgbAt(ct(v)) : null));
    else if (kind === 'contour') {
      if (opts.filled === true) {
        const edges = [z0, ...levelsList, z1];
        paintGrid(g2, f, g, smoothAt(g), v => {
          if (!Number.isFinite(v)) return null;
          let b = 0; while (b < levelsList.length && v >= levelsList[b]) b++;
          return rgbAt(ct((edges[b] + edges[b + 1]) / 2));
        });
      }
      if (opts.lines !== false) {
        g2.lineWidth = 1.2;
        for (const lv of levelsList) {
          g2.strokeStyle = opts.filled === true ? 'rgba(0,0,0,0.45)' : css(rgbAt(ct(lv)));
          g2.beginPath();
          for (const [ax, ay, bx, by] of levelSegments(g, lv)) { const a1 = f.X(ax), a2 = f.Y(ay), b1 = f.X(bx), b2 = f.Y(by); if ([a1, a2, b1, b2].every(Number.isFinite)) { g2.moveTo(a1, a2); g2.lineTo(b1, b2); } }
          g2.stroke();
        }
      }
      if (opts.labels === true) {
        g2.font = ctx.font; g2.textAlign = 'center'; g2.textBaseline = 'middle';
        const placed = [];
        for (const lv of levelsList) {
          const segs = levelSegments(g, lv);
          if (!segs.length) continue;
          const text = fmtv(ctx, lv);
          // three labels a level, spread over its segments
          const every = Math.max(1, Math.floor(segs.length / 3));
          for (let k = Math.floor(every / 2); k < segs.length; k += every) {
            const [ax, ay] = segs[k], px = f.X(ax), py = f.Y(ay);
            if (!f.inside(px, py) || placed.some(([qx, qy]) => Math.abs(qx - px) < 70 && Math.abs(qy - py) < 30)) continue;
            placed.push([px, py]);
            const tw = g2.measureText(text).width + 4;
            g2.fillStyle = bgCss; g2.globalAlpha = 0.85; g2.fillRect(px - tw / 2, py - 7, tw, 14); g2.globalAlpha = 1;
            g2.fillStyle = ink; g2.fillText(text, px, py);
          }
        }
      }
    } else if (background) paintGrid(g2, f, g, smoothAt(g), v => (Number.isFinite(v) ? rgbAt(ct(v)) : null), 0.45, bg);
  }

  // the fields
  const spacing = Math.max(8, Math.min(200, num(opts.spacing, 28)));
  const arrows = [];
  for (const { se, f: fld } of flds) {
    const color = kind === 'contour' || kind === 'colormap' ? ink : ctx.resolve(se.color);
    g2.strokeStyle = color; g2.fillStyle = color; g2.lineWidth = 1.1;
    if (kind === 'streamlines' && fld.grid) {
      const density = Math.max(1, Math.min(10, num(opts.density, 5)));
      const seeds = Array.isArray(opts.seeds) ? opts.seeds.map(p => (Array.isArray(p) ? { x: toNumber(p[0]), y: toNumber(p[1]) } : { x: toNumber(p?.x), y: toNumber(p?.y) })).filter(p => Number.isFinite(p.x) && Number.isFinite(p.y)) : [];
      for (const line of streamsOf(fld, f, Math.round(120 / (density + 1)), seeds)) {
        g2.lineWidth = 1.2;
        if (colorBy === 'magnitude') {
          for (let k = 1; k < line.length; k++) { g2.strokeStyle = css(rgbAt(line[k][2] / mag[1])); g2.beginPath(); g2.moveTo(line[k - 1][0], line[k - 1][1]); g2.lineTo(line[k][0], line[k][1]); g2.stroke(); }
        } else { g2.strokeStyle = color; g2.beginPath(); line.forEach((p, k) => (k ? g2.lineTo(p[0], p[1]) : g2.moveTo(p[0], p[1]))); g2.stroke(); }
        const mid = Math.floor(line.length / 2), p = line[mid], q = line[Math.min(line.length - 1, mid + 2)];
        if (q !== p) { g2.fillStyle = colorBy === 'magnitude' ? css(rgbAt(p[2] / mag[1])) : color; const a = Math.atan2(q[1] - p[1], q[0] - p[0]); g2.beginPath(); g2.moveTo(p[0] + 4.5 * Math.cos(a), p[1] + 4.5 * Math.sin(a)); g2.lineTo(p[0] - 4.5 * Math.cos(a - 0.5), p[1] - 4.5 * Math.sin(a - 0.5)); g2.lineTo(p[0] - 4.5 * Math.cos(a + 0.5), p[1] - 4.5 * Math.sin(a + 0.5)); g2.closePath(); g2.fill(); }
      }
      continue;
    }
    const list = arrowsOf(fld, f, spacing);
    let lmax = 0; for (const a of list) lmax = Math.max(lmax, Math.hypot(a.dx, a.dy));
    const k = lmax > 0 ? spacing * 0.9 / lmax * Math.max(0.05, Math.min(20, num(opts.arrowScale, 1))) : 0;
    for (const a of list) {
      if (colorBy === 'magnitude') { const c = css(rgbAt(a.m / mag[1])); g2.strokeStyle = c; g2.fillStyle = c; }
      drawArrow(g2, a.px, a.py, a.dx * k, a.dy * k, 5);
      arrows.push({ ...a, se });
    }
  }
  g2.restore();
  if (bar) {
    const byMag = !gridColoured && mag;
    drawColorbar(g2, { x: f.R + 12, y: f.T, h: f.ph, lo: byMag ? mag[0] : z0, hi: byMag ? mag[1] : z1, name: cmap, label: byMag ? '|v|' : (opts.unit || ''), ink, font: ctx.font, fmt: v => formatNumber(v, ctx.lang) });
  }
  if (reduced) { g2.save(); g2.font = ctx.font; g2.fillStyle = ink; g2.textAlign = 'right'; g2.textBaseline = 'bottom'; g2.fillText(ctx.t('reduced'), f.R, f.T - 4); g2.restore(); }

  return {
    ...f.zoomLayout(),
    size: 0,
    hit(mx, my) {
      if (!f.inside(mx, my)) return -1;
      const x = f.fromX(mx), y = f.fromY(my);
      const rows = [{ name: opts.xLabel || 'x', value: unitText(fmtv(ctx, x), opts.xUnit) }, { name: opts.yLabel || 'y', value: unitText(fmtv(ctx, y), opts.yUnit) }];
      let z = null;
      for (const { se, g } of grids) {
        const v = (kind === 'colormap' && opts.shading !== 'interp' ? flatAt(g) : smoothAt(g))(x, y);
        if (Number.isFinite(v)) { rows.push({ name: se.name || opts.zLabel || ctx.t('value'), value: unitText(fmtv(ctx, v), opts.unit) }); z ??= v; }
      }
      // the nearest arrow (within 20 px), else the field at the pointer
      let best = null, bd = 400;
      for (const a of arrows) { const d = (a.px - mx) ** 2 + (a.py - my) ** 2; if (d < bd) { bd = d; best = a; } }
      let pick = { x, y };
      const dots = [];
      if (best) {
        rows.push({ name: 'u', value: fmtv(ctx, best.u) }, { name: 'v', value: fmtv(ctx, best.v) }, { name: ctx.t('magnitude'), value: fmtv(ctx, best.m) });
        pick = { x: best.x, y: best.y, u: best.u, v: best.v, magnitude: best.m };
        dots.push({ x: best.px, y: best.py, color: ink, r: 3 });
      } else for (const { f: fld } of flds) {
        if (!fld.grid) continue;
        const u = bilinear(fld.x, fld.y, fld.u, x, y), v = bilinear(fld.x, fld.y, fld.v, x, y);
        if (Number.isFinite(u) && Number.isFinite(v)) { rows.push({ name: 'u', value: fmtv(ctx, u) }, { name: 'v', value: fmtv(ctx, v) }, { name: ctx.t('magnitude'), value: fmtv(ctx, Math.hypot(u, v)) }); pick = { x, y, u, v, magnitude: Math.hypot(u, v) }; break; }
      }
      if (rows.length === 2) return -1;
      if (z !== null) pick.z = z;
      return { x: mx, y: my, dots, title: '', rows, pick };
    },
  };
}

/** The table: one grid as a matrix (rows y, columns x); else a row per node or arrow. */
function tableFields(model, opts, t) {
  const list = model.series.filter(se => se.data);
  if (list.length === 1 && list[0].data.type === 'grid') {
    const g = list[0].data;
    return { head: [`${opts.yLabel || 'y'} \\ ${opts.xLabel || 'x'}`, ...g.x.map(String)], rows: g.z.map((r, j) => [g.y[j], ...r.map(v => (Number.isFinite(v) ? v : null))]), types: ['num', ...g.x.map(() => 'num')] };
  }
  const rows = [];
  for (const se of list) {
    const d = se.data;
    if (d.type === 'grid') d.y.forEach((y, j) => d.x.forEach((x, i) => rows.push([se.name, x, y, Number.isFinite(d.z[j][i]) ? d.z[j][i] : null, null, null])));
    else if (d.grid) d.y.forEach((y, j) => d.x.forEach((x, i) => rows.push([se.name, x, y, null, d.u[j][i], d.v[j][i]])));
    else for (const p of d.pts) rows.push([se.name, p.x, p.y, null, p.u, p.v]);
  }
  return { head: [t('series'), opts.xLabel || 'x', opts.yLabel || 'y', opts.zLabel || 'z', 'u', 'v'], rows, types: ['text', 'num', 'num', 'num', 'num', 'num'] };
}

const kf = name => Object.assign(ctx => fields(ctx, name), { parse: parseFields, table: tableFields, canvas: true, payload: true, zoom: 'xy' });

export const FIELD_KINDS = {
  contour: kf('contour'),
  colormap: kf('colormap'),
  vector: kf('vector'),
  streamlines: kf('streamlines'),
};
