/**
 * Linear time-invariant SISO systems for the control blocks of Logic Studio: transfer functions,
 * zeros, poles and gain, state space, interconnections, frequency and time responses, margins,
 * root locus, discretisation. Plain JavaScript, no dependencies but polyRoots (lib/shared).
 *
 * A system travels as
 *   { kind: 'lti', num: [b0, b1, …], den: [1, a1, …], Ts: 0, delay: 0, ss?: { A, B, C, D } }
 * num and den in descending powers of s (or z), den monic; Ts = 0 continuous, > 0 discrete (s);
 * delay: a dead time in s (continuous) kept exact where it can be (frequency and time responses).
 * ss is kept only by the blocks that make one (ctl.ss), for the initial-condition response.
 * Error messages are Italian, like the engine's.
 */
import { polyRoots } from './shared/mathexpr.js';

const EPS = 1e-12;
export const tidy = x => (Number.isFinite(x) ? Number(x.toPrecision(12)) : x);

// ---------------------------------------------------------------- polynomials (descending)
/** Without the leading zeros (at least [0]). */
export function trim(p) {
  const big = Math.max(...p.map(Math.abs), 0);
  let i = 0;
  while (i < p.length - 1 && Math.abs(p[i]) <= big * 1e-14) i++;
  return p.slice(i);
}
export const degree = p => trim(p).length - 1;
export function polyMul(p, q) {
  const r = new Array(p.length + q.length - 1).fill(0);
  p.forEach((a, i) => q.forEach((b, j) => { r[i + j] += a * b; }));
  return r;
}
export function polyAdd(p, q) {
  const n = Math.max(p.length, q.length);
  const r = new Array(n).fill(0);
  p.forEach((a, i) => { r[n - p.length + i] += a; });
  q.forEach((a, i) => { r[n - q.length + i] += a; });
  return r;
}
export const polyScale = (p, k) => p.map(a => a * k);
/** The value at a complex point. */
export function polyAt(p, z) {
  let re = 0, im = 0;
  for (const a of p) { const r = re * z.re - im * z.im + a; im = re * z.im + im * z.re; re = r; }
  return { re, im };
}
/** The roots of a descending polynomial (complex, as { re, im }). */
export function rootsOf(p) {
  const t = trim(p);
  if (t.length < 2) return [];
  return polyRoots([...t].reverse());
}
/** The real polynomial (descending, monic) with these roots; complex ones should come in pairs. */
export function polyFromRoots(roots) {
  let re = [1], im = [0];
  for (const r of roots) {
    // (x − r) times (re + j im)
    const nr = new Array(re.length + 1).fill(0), ni = new Array(re.length + 1).fill(0);
    for (let i = 0; i < re.length; i++) {
      nr[i] += re[i]; ni[i] += im[i];
      nr[i + 1] -= re[i] * r.re - im[i] * r.im; ni[i + 1] -= re[i] * r.im + im[i] * r.re;
    }
    re = nr; im = ni;
  }
  return re.map(v => (Math.abs(v) < 1e-14 ? 0 : v));
}

// ---------------------------------------------------------------- systems
/** A system from num and den (descending), normalised: den monic, no leading zeros. */
export function make(num, den, Ts = 0, delay = 0, extra = {}) {
  let n = trim(num.map(Number)), d = trim(den.map(Number));
  if (!n.every(Number.isFinite) || !d.every(Number.isFinite)) throw new Error('Il sistema ha coefficienti che non sono numeri');
  if (d.length === 1 && d[0] === 0) throw new Error('Il denominatore è zero');
  const lead = d[0];
  n = n.map(a => tidy(a / lead)); d = d.map(a => tidy(a / lead));
  if (!(Ts >= 0)) throw new Error('Il tempo di campionamento deve essere 0 (continuo) o positivo');
  if (!(delay >= 0)) throw new Error('Il ritardo deve essere positivo o zero');
  // a discrete system takes its delay as whole samples: z^−d
  if (Ts > 0 && delay > 0) { const k = Math.round(delay / Ts); if (k > 0) d = [...d, ...new Array(k).fill(0)]; delay = 0; }
  return { kind: 'lti', num: n, den: d, Ts: tidy(Ts) || 0, delay: tidy(delay) || 0, ...extra };
}

/** A system from a port: an lti object, or a number (a static gain). */
export function systemOf(v, what = 'Il sistema') {
  if (typeof v === 'string') { try { v = JSON.parse(v); } catch { throw new Error(`${what} deve essere un sistema (da un blocco Funzione di trasferimento, Zeri e poli o Spazio degli stati)`); } }
  if (typeof v === 'number' && Number.isFinite(v)) return make([v], [1]);
  if (v && typeof v === 'object' && Array.isArray(v.num) && Array.isArray(v.den)) {
    const Ts = Number(v.Ts) || 0, delay = Number(v.delay) || 0;
    return make(v.num, v.den, Ts, delay, v.ss ? { ss: v.ss } : {});
  }
  throw new Error(`${what} deve essere un sistema (da un blocco Funzione di trasferimento, Zeri e poli o Spazio degli stati)`);
}

export const isProper = sys => degree(sys.num) <= degree(sys.den);
export const zerosOf = sys => rootsOf(sys.num);
export const polesOf = sys => rootsOf(sys.den);
/** The gain k of k·Π(s − z)/Π(s − p). */
export const gainOf = sys => trim(sys.num)[0] / trim(sys.den)[0];

/** From zeros, poles and gain. */
export function fromZpk(zeros, poles, k, Ts = 0, delay = 0) {
  return make(polyScale(polyFromRoots(zeros), k), polyFromRoots(poles), Ts, delay);
}

function sameTs(a, b) {
  if (Math.abs(a.Ts - b.Ts) > 1e-12 * Math.max(1, a.Ts)) throw new Error('I due sistemi hanno tempi di campionamento diversi (uno continuo e uno discreto, o due Ts diversi)');
}

/** A system without its delay: a Padé approximant of that order in its place (continuous). */
export function padeOf(sys, order = 3) {
  if (!sys.delay) return sys;
  if (sys.Ts > 0) return sys;
  const [pn, pd] = pade(sys.delay, order);
  return make(polyMul(sys.num, pn), polyMul(sys.den, pd), 0, 0);
}

/** Padé approximant of e^(−sτ) of order N: [num, den] descending. */
export function pade(tau, N = 3) {
  N = Math.max(1, Math.min(10, Math.round(N)));
  const fact = n => { let r = 1; for (let i = 2; i <= n; i++) r *= i; return r; };
  const c = k => fact(2 * N - k) * fact(N) / (fact(2 * N) * fact(k) * fact(N - k));
  const num = [], den = [];
  for (let k = N; k >= 0; k--) { num.push((-1) ** k * c(k) * tau ** k); den.push(c(k) * tau ** k); }
  return [num, den];
}

export function series(a, b) {
  sameTs(a, b);
  return make(polyMul(a.num, b.num), polyMul(a.den, b.den), a.Ts, a.delay + b.delay);
}

export function parallel(a, b, sign = 1, order = 3) {
  sameTs(a, b);
  let delay = 0;
  if (Math.abs(a.delay - b.delay) < 1e-15) { delay = a.delay; a = { ...a, delay: 0 }; b = { ...b, delay: 0 }; }
  else { a = padeOf(a, order); b = padeOf(b, order); }
  return make(polyAdd(polyMul(a.num, b.den), polyScale(polyMul(b.num, a.den), sign)), polyMul(a.den, b.den), a.Ts, delay);
}

/** G / (1 ± G H): sign −1 is the usual negative feedback. Delays in the loop become Padé. */
export function feedback(g, h, sign = -1, order = 3) {
  sameTs(g, h);
  g = padeOf(g, order); h = padeOf(h, order);
  return make(polyMul(g.num, h.den), polyAdd(polyMul(g.den, h.den), polyScale(polyMul(g.num, h.num), -sign)), g.Ts, 0);
}

/** A PID: Kp + Ki/s + Kd s / (Tf s + 1). */
export function pid(Kp, Ki, Kd, Tf = 0) {
  let num = [Kp], den = [1];
  if (Ki) { num = polyAdd(polyMul(num, [1, 0]), [Ki]); den = [1, 0]; }
  if (Kd) {
    const dTerm = Tf > 0 ? [[Kd, 0], [Tf, 1]] : [[Kd, 0], [1]];
    // num/den + Kd s / (Tf s + 1)
    num = polyAdd(polyMul(num, dTerm[1]), polyMul(dTerm[0], den));
    den = polyMul(den, dTerm[1]);
  }
  return make(num, den);
}

// ---------------------------------------------------------------- state space
const zeros2 = (r, c) => Array.from({ length: r }, () => new Array(c).fill(0));
const eye = n => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
const matMul = (A, B) => A.map(row => B[0].map((_, j) => row.reduce((s, a, k) => s + a * B[k][j], 0)));
const matAdd = (A, B, k = 1) => A.map((row, i) => row.map((a, j) => a + k * B[i][j]));
const matScale = (A, k) => A.map(row => row.map(a => a * k));
const trace = A => A.reduce((s, row, i) => s + row[i], 0);
const norm1 = A => Math.max(0, ...A[0].map((_, j) => A.reduce((s, row) => s + Math.abs(row[j]), 0)));

/** Solves A X = B (Gauss with partial pivoting). */
function solve(A, B) {
  const n = A.length, m = B[0].length;
  const M = A.map((row, i) => [...row, ...B[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    if (Math.abs(M[p][c]) < 1e-300) throw new Error('Matrice singolare');
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = M[r][c] / M[c][c];
      if (f) for (let k = c; k < n + m; k++) M[r][k] -= f * M[c][k];
    }
  }
  return M.map((row, i) => row.slice(n).map(v => v / M[i][i]));
}

/** e^A by scaling and squaring with a Padé (6, 6) approximant. */
export function expm(A) {
  const n = A.length;
  if (!n) return [];
  const s = Math.max(0, Math.ceil(Math.log2(norm1(A) || 1)) + 1);
  const As = matScale(A, 2 ** -s);
  const c = [1, 1 / 2, 5 / 44, 1 / 66, 1 / 792, 1 / 15840, 1 / 665280];
  let X = eye(n), N = eye(n), D = eye(n);
  for (let k = 1; k <= 6; k++) {
    X = matMul(As, X);
    N = matAdd(N, X, c[k]);
    D = matAdd(D, X, (-1) ** k * c[k]);
  }
  let E = solve(D, N);
  for (let k = 0; k < s; k++) E = matMul(E, E);
  return E;
}

/** A, B, C, D (controllable canonical form) of a proper system. */
export function toSS(sys) {
  if (sys.ss) return sys.ss;
  if (!isProper(sys)) throw new Error('Il sistema non è proprio (il numeratore ha grado più alto del denominatore): non si può simulare nel tempo');
  const a = sys.den, n = a.length - 1;
  const b = [...new Array(n + 1 - sys.num.length).fill(0), ...sys.num];
  const D = [[b[0]]];
  if (n === 0) return { A: [], B: [], C: [], D };
  const A = zeros2(n, n);
  for (let j = 0; j < n; j++) A[0][j] = -a[j + 1];
  for (let i = 1; i < n; i++) A[i][i - 1] = 1;
  const B = zeros2(n, 1); B[0][0] = 1;
  const C = [Array.from({ length: n }, (_, j) => b[j + 1] - a[j + 1] * b[0])];
  return { A, B, C, D };
}

/** A transfer function from A, B, C, D (single input, single output), by Faddeev–LeVerrier. */
export function fromSS(A, B, C, D, Ts = 0) {
  const n = A.length;
  const d = Number(D?.[0]?.[0] ?? D ?? 0);
  if (!n) return make([d], [1], Ts);
  // char poly: s^n + c1 s^(n−1) + … ; adj(sI − A) = Σ M_k s^(n−k)
  const coef = [1];
  let M = eye(n);
  const Ms = [M];
  for (let k = 1; k <= n; k++) {
    const AM = matMul(A, M);
    const ck = -trace(AM) / k;
    coef.push(ck);
    M = matAdd(AM, eye(n), ck);
    if (k < n) Ms.push(M);
  }
  // num = C adj B + D det
  const num = Ms.map(Mk => matMul(matMul(C, Mk), B)[0][0]);
  return make(polyAdd([0, ...num], polyScale(coef, d)), coef, Ts, 0, { ss: { A, B, C, D: [[d]] } });
}

/** The matrices of a state-space system checked: A n×n, B n×1, C 1×n, D 1×1. */
export function checkSS(A, B, C, D) {
  const mat = (v, what) => {
    if (typeof v === 'string') { try { v = JSON.parse(v); } catch { throw new Error(`${what}: non è una matrice`); } }
    if (typeof v === 'number') return [[v]];
    if (!Array.isArray(v)) throw new Error(`${what}: non è una matrice`);
    if (!v.length) return [];
    const m = Array.isArray(v[0]) ? v : [v];
    return m.map(row => row.map(x => { const n = Number(x); if (!Number.isFinite(n)) throw new Error(`${what}: c'è un valore che non è un numero`); return n; }));
  };
  const a = mat(A, 'A'), n = a.length;
  if (a.some(r => r.length !== n)) throw new Error('A deve essere quadrata');
  let b = mat(B, 'B'), c = mat(C, 'C');
  const d = D === undefined || D === null || D === '' ? [[0]] : mat(D, 'D');
  if (b.length === 1 && n > 1 && b[0].length === n) b = b[0].map(x => [x]);   // a row given for a column
  if (b.length !== n || b.some(r => r.length !== 1)) throw new Error(`B deve essere una colonna di ${n} valori (un solo ingresso)`);
  if (c.length !== 1 || c[0].length !== n) throw new Error(`C deve essere una riga di ${n} valori (una sola uscita)`);
  if (d.length !== 1 || d[0].length !== 1) throw new Error('D deve essere un solo valore');
  return { A: a, B: b, C: c, D: d };
}

/** Exact zero-order-hold discretisation of x' = A x + B u over a step h: [Ad, Bd]. */
export function zohOf(A, B, h) {
  const n = A.length;
  const M = zeros2(n + 1, n + 1);
  for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) M[i][j] = A[i][j] * h; M[i][n] = B[i][0] * h; }
  const E = expm(M);
  return [E.slice(0, n).map(r => r.slice(0, n)), E.slice(0, n).map(r => [r[n]])];
}

// ---------------------------------------------------------------- discretisation
export function c2d(sys, Ts, method = 'zoh') {
  if (sys.Ts > 0) throw new Error('Il sistema è già discreto');
  if (!(Ts > 0)) throw new Error('Il tempo di campionamento deve essere positivo');
  // a delay becomes whole samples: z^−d
  const d = Math.round(sys.delay / Ts);
  const zd = d > 0 ? [1, ...new Array(d).fill(0)] : [1];
  const base = { ...sys, delay: 0, ss: undefined };
  let out;
  if (method === 'tustin') out = tustin(base, Ts);
  else if (method === 'matched') out = matched(base, Ts);
  else {
    const { A, B, C, D } = toSS(base);
    if (!A.length) out = make([D[0][0]], [1], Ts);
    else { const [Ad, Bd] = zohOf(A, B, Ts); out = fromSS(Ad, Bd, C, D, Ts); delete out.ss; }
  }
  return make(out.num, polyMul(out.den, zd), Ts, 0);
}

function tustin(sys, Ts) {
  const N = Math.max(degree(sys.num), degree(sys.den));
  const k = 2 / Ts;
  // p(s) → Σ c_i k^i (z − 1)^i (z + 1)^(N − i)
  const map = p => {
    const t = trim(p), m = t.length - 1;
    let out = [0];
    t.forEach((c, idx) => {
      const i = m - idx;
      let term = [c * k ** i];
      for (let j = 0; j < i; j++) term = polyMul(term, [1, -1]);
      for (let j = 0; j < N - i; j++) term = polyMul(term, [1, 1]);
      out = polyAdd(out, term);
    });
    return out;
  };
  return make(map(sys.num), map(sys.den), Ts);
}

function matched(sys, Ts) {
  const z = zerosOf(sys).map(r => expC({ re: r.re * Ts, im: r.im * Ts }));
  const p = polesOf(sys).map(r => expC({ re: r.re * Ts, im: r.im * Ts }));
  const d = make(polyFromRoots(z), polyFromRoots(p), Ts);
  // the gain matched at a low frequency (DC, or a little above when there is a pole at 0)
  const w = polesOf(sys).some(r => Math.hypot(r.re, r.im) < 1e-9) || zerosOf(sys).some(r => Math.hypot(r.re, r.im) < 1e-9) ? 1e-3 / Ts : 0;
  const hc = Math.hypot(...Object.values(respAt(sys, w)));
  const hd = Math.hypot(...Object.values(respAt(d, w)));
  return make(polyScale(d.num, hd > 0 ? hc / hd : 1), d.den, Ts);
}

const expC = z => { const m = Math.exp(z.re); return { re: m * Math.cos(z.im), im: m * Math.sin(z.im) }; };

// ---------------------------------------------------------------- frequency response
/** H(jω) (continuous) or H(e^(jωTs)) (discrete), without the delay: { re, im }. */
export function respAt(sys, w) {
  const z = sys.Ts > 0 ? { re: Math.cos(w * sys.Ts), im: Math.sin(w * sys.Ts) } : { re: 0, im: w };
  const n = polyAt(sys.num, z), d = polyAt(sys.den, z);
  const dd = d.re * d.re + d.im * d.im;
  return { re: (n.re * d.re + n.im * d.im) / dd, im: (n.im * d.re - n.re * d.im) / dd };
}

/** The phase in degrees, continuous in ω: the angles of k, of the zeros and of the poles. */
function phaseAt(sys, w, zs, ps, k) {
  const z = sys.Ts > 0 ? { re: Math.cos(w * sys.Ts), im: Math.sin(w * sys.Ts) } : { re: 0, im: w };
  let ph = k < 0 ? -Math.PI : 0;
  for (const r of zs) ph += Math.atan2(z.im - r.im, z.re - r.re);
  for (const r of ps) ph -= Math.atan2(z.im - r.im, z.re - r.re);
  return ph * 180 / Math.PI - w * sys.delay * 180 / Math.PI;
}

/** A good range of frequencies (rad/s) for a system: a decade around its zeros and poles. */
export function freqRange(sys) {
  const mags = [...zerosOf(sys), ...polesOf(sys)].map(r => {
    if (sys.Ts > 0) { const m = Math.hypot(r.re, r.im); return m > 0 ? Math.hypot(Math.log(m), Math.atan2(r.im, r.re)) / sys.Ts : 0; }
    return Math.hypot(r.re, r.im);
  }).filter(m => m > 1e-9);
  if (sys.delay > 0) mags.push(1 / sys.delay);
  let lo = mags.length ? Math.min(...mags) : 1, hi = mags.length ? Math.max(...mags) : 1;
  lo = 10 ** Math.floor(Math.log10(lo) - 1); hi = 10 ** Math.ceil(Math.log10(hi) + 1);
  if (sys.delay > 0) hi = Math.min(hi, 10 ** Math.ceil(Math.log10(100 / sys.delay)));
  if (sys.Ts > 0) { hi = Math.PI / sys.Ts; lo = Math.min(lo, hi / 1000); }
  return [lo, hi];
}

/** The frequency response on n points between wmin and wmax (rad/s, log spaced). */
export function freqResp(sys, { wmin, wmax, points = 400 } = {}) {
  const [lo, hi] = freqRange(sys);
  const a = wmin > 0 ? wmin : lo, b = wmax > a ? wmax : (hi > a ? hi : a * 1000);
  const n = Math.max(8, Math.min(20000, Math.round(points)));
  const zs = zerosOf(sys), ps = polesOf(sys), k = gainOf(sys);
  const w = [], mag = [], db = [], phase = [];
  for (let i = 0; i < n; i++) {
    const x = a * (b / a) ** (i / (n - 1));
    const h = respAt(sys, x), m = Math.hypot(h.re, h.im);
    w.push(tidy(x)); mag.push(m); db.push(m > 0 ? 20 * Math.log10(m) : -300); phase.push(phaseAt(sys, x, zs, ps, k));
  }
  // a phase starting below −180° by whole turns is brought up, like the usual plots
  const turns = Math.round((phase[0] ?? 0) / 360);
  if (turns) for (let i = 0; i < n; i++) phase[i] -= 360 * turns;
  const re = mag.map((m, i) => m * Math.cos(phase[i] * Math.PI / 180)), im = mag.map((m, i) => m * Math.sin(phase[i] * Math.PI / 180));
  const out = { kind: 'response', w, f: w.map(x => tidy(x / (2 * Math.PI))), mag, db, phase, re, im };
  out.margins = margins(sys, out);
  return out;
}

/**
 * Gain margin (dB) at the phase crossing wcg, phase margin (degrees) at the gain crossing wcp, from a
 * response on a grid, refined by bisection on the system. null where there is no crossing.
 */
export function margins(sys, r = freqResp(sys)) {
  const zs = zerosOf(sys), ps = polesOf(sys), k = gainOf(sys);
  const magAt = w => { const h = respAt(sys, w); return Math.hypot(h.re, h.im); };
  const turns = Math.round((r.phase[0] - phaseAt(sys, r.w[0], zs, ps, k)) / 360);
  const phAt = w => phaseAt(sys, w, zs, ps, k) + 360 * turns;
  const bisect = (f, a, b) => { let fa = f(a); for (let i = 0; i < 60; i++) { const m = Math.sqrt(a * b), fm = f(m); if (fa * fm <= 0) b = m; else { a = m; fa = fm; } } return Math.sqrt(a * b); };
  let gm = null, wcg = null, pm = null, wcp = null;
  for (let i = 1; i < r.w.length; i++) {
    const p0 = r.phase[i - 1], p1 = r.phase[i];
    const c = -180 + 360 * Math.floor((Math.max(p0, p1) + 180) / 360);
    if ((p0 - c) * (p1 - c) <= 0 && p0 !== p1) {
      const w = bisect(x => phAt(x) - c, r.w[i - 1], r.w[i]);
      const g = -20 * Math.log10(magAt(w));
      if (gm === null || Math.abs(g) < Math.abs(gm)) { gm = g; wcg = w; }
    }
    const d0 = r.db[i - 1], d1 = r.db[i];
    if (d0 * d1 <= 0 && d0 !== d1) {
      const w = bisect(x => 20 * Math.log10(magAt(x)), r.w[i - 1], r.w[i]);
      const m = ((phAt(w) + 180) % 360 + 540) % 360 - 180;
      if (pm === null || Math.abs(m) < Math.abs(pm)) { pm = m; wcp = w; }
    }
  }
  const t = v => (v === null ? null : tidy(v));
  return { gm: t(gm), wcg: t(wcg), pm: t(pm), wcp: t(wcp) };
}

// ---------------------------------------------------------------- poles, damping, stability
export function dampingOf(r, Ts = 0) {
  let re = r.re, im = r.im;
  if (Ts > 0) { const m = Math.hypot(re, im); if (!(m > 0)) return { zeta: NaN, wn: Infinity }; re = Math.log(m) / Ts; im = Math.atan2(r.im, r.re) / Ts; }
  const wn = Math.hypot(re, im);
  return { zeta: wn > 0 ? -re / wn : -1, wn };
}

export function isStable(sys) {
  const ps = polesOf(sys);
  return sys.Ts > 0 ? ps.every(p => Math.hypot(p.re, p.im) < 1 - 1e-10) : ps.every(p => p.re < -1e-10);
}

export function dcGain(sys) {
  const z = sys.Ts > 0 ? { re: 1, im: 0 } : { re: 0, im: 0 };
  const n = polyAt(sys.num, z).re, d = polyAt(sys.den, z).re;
  if (Math.abs(d) < EPS) return n === 0 ? NaN : Infinity * Math.sign(n);
  return n / d;
}

// ---------------------------------------------------------------- root locus
/** Roots of den + k num, matched to the previous ones (each branch continuous). */
function nextRoots(sys, k, prev) {
  const p = polyAdd(sys.den, polyScale(sys.num, k));
  const r = rootsOf(p);
  if (!prev) return r.sort((a, b) => a.re - b.re || a.im - b.im);
  const left = [...r], out = new Array(prev.length);
  // greedy on the closest pairs first
  const pairs = [];
  prev.forEach((q, i) => left.forEach((z, j) => pairs.push([Math.hypot(z.re - q.re, z.im - q.im), i, j])));
  pairs.sort((a, b) => a[0] - b[0]);
  const usedI = new Set(), usedJ = new Set();
  for (const [, i, j] of pairs) { if (usedI.has(i) || usedJ.has(j)) continue; out[i] = left[j]; usedI.add(i); usedJ.add(j); }
  // a root that went to infinity (k num of higher degree): the branch ends
  return out.map(z => z ?? { re: NaN, im: NaN });
}

/**
 * The root locus of the closed loop 1 + k G(s) = 0 for k from 0 to kmax (auto: far enough that
 * the branches reach the zeros or run along their asymptotes).
 */
export function rootLocus(sys, { kmax, points = 300 } = {}) {
  if (sys.delay > 0) sys = padeOf(sys, 3);
  if (degree(sys.num) > degree(sys.den)) throw new Error('Il luogo delle radici vuole un sistema proprio');
  const p0 = polesOf(sys), z0 = zerosOf(sys);
  const scale = Math.max(1, ...[...p0, ...z0].map(r => Math.hypot(r.re, r.im)));
  if (!(kmax > 0)) {
    // the gain at which |G| = 1 far out (5 × the size of the map), times 10
    const R = 5 * scale;
    const at = { re: -R * 0.7, im: R * 0.7 };
    const n = polyAt(sys.num, at), d = polyAt(sys.den, at);
    kmax = 10 * Math.hypot(d.re, d.im) / Math.max(1e-300, Math.hypot(n.re, n.im));
    if (!Number.isFinite(kmax) || kmax <= 0) kmax = 1000;
  }
  const n = Math.max(20, Math.min(2000, Math.round(points)));
  const ks = [0];
  for (let i = 0; i < n; i++) ks.push(kmax * 10 ** (-6 + 6 * i / (n - 1)));
  // refine where a root jumps more than 3 % of the size of the map
  const gains = [], rows = [];
  let prev = null;
  const step = scale * 0.03;
  for (let i = 0; i < ks.length; i++) {
    const k = ks[i];
    let r = nextRoots(sys, k, prev);
    if (prev && i > 0) {
      let a = ks[i - 1], guard = 0;
      while (guard++ < 12 && r.some((z, j) => Math.hypot(z.re - prev[j].re, z.im - prev[j].im) > step)) {
        const mid = (a + k) / 2;
        const rm = nextRoots(sys, mid, prev);
        gains.push(mid); rows.push(rm); prev = rm; a = mid;
        r = nextRoots(sys, k, prev);
        if (gains.length > 6000) break;
      }
    }
    gains.push(k); rows.push(r); prev = r;
  }
  const branches = p0.map((_, j) => rows.map(r => ({ re: tidy(r[j]?.re), im: tidy(r[j]?.im) })));
  return { kind: 'locus', branches, gains: gains.map(tidy), poles: p0, zeros: z0, Ts: sys.Ts };
}

/** The closed-loop poles for one gain k. */
export const polesAtGain = (sys, k) => rootsOf(polyAdd(padeOf(sys, 3).den, polyScale(padeOf(sys, 3).num, k)));

// ---------------------------------------------------------------- time responses
/** A final time that shows the response settled: from the slowest stable pole. */
export function finalTime(sys) {
  const ps = polesOf(sys);
  let T = 0;
  for (const p of ps) {
    const { zeta, wn } = dampingOf(p, sys.Ts);
    const sigma = zeta * wn;
    if (sigma > 1e-9) T = Math.max(T, 4 / sigma);
    else if (wn > 1e-9) T = Math.max(T, 10 * 2 * Math.PI / wn);
  }
  if (!T) T = sys.Ts > 0 ? 50 * sys.Ts : 10;
  T = T * 1.5 + sys.delay;
  return sys.Ts > 0 ? Math.max(T, 10 * sys.Ts) : T;
}

/**
 * The response to an input u on times t (uniform step h), from a zero state or x0: { t, y }.
 * kind: 'step' (u = 1), 'impulse', 'initial' (u = 0, x(0) = x0), 'input' (u given per time).
 */
export function simulate(sys, { kind = 'step', tfinal, points = 500, x0 = null, u = null, h: hGiven = null, maxPoints = 100000 } = {}) {
  const { A, B, C, D } = toSS(sys);
  const n = A.length, d = D[0][0];
  const discrete = sys.Ts > 0;
  let N, h;
  if (u) { N = u.length; h = discrete ? sys.Ts : hGiven; }
  else {
    const T = tfinal > 0 ? tfinal : finalTime(sys);
    if (discrete) { h = sys.Ts; N = Math.floor(T / h) + 1; } else { N = Math.max(2, Math.round(points)); h = T / (N - 1); }
  }
  if (N > maxPoints) throw new Error(`Troppi punti: ${N}, al massimo ${maxPoints}`);
  if (!(h > 0)) throw new Error('Il passo del tempo non è valido');
  const [Ad, Bd] = !n ? [[], []] : discrete ? [A, B] : zohOf(A, B, h);
  // the delay: whole steps in discrete time (the system was made so), a shift in continuous time
  const shift = discrete ? 0 : sys.delay;
  let x = new Array(n).fill(0);
  if (kind === 'initial') {
    if (!x0 || x0.length !== n) throw new Error(`Lo stato iniziale deve avere ${n} valori`);
    x = x0.map(Number);
  }
  if (kind === 'impulse') {
    if (discrete) { /* a unit pulse at k = 0 */ } else x = B.map(r => r[0]);
  }
  const t = [], y = [];
  for (let k = 0; k < N; k++) {
    let uk = 0;
    if (kind === 'step') uk = 1;
    else if (kind === 'input') uk = Number(u[k]) || 0;
    else if (kind === 'impulse' && discrete && k === 0) uk = 1;
    let yk = d * uk;
    for (let i = 0; i < n; i++) yk += C[0][i] * x[i];
    if (kind === 'impulse' && !discrete && k === 0 && d) yk = NaN;   // D δ(t): not a number
    t.push(tidy(k * h)); y.push(yk);
    if (n) {
      const nx = new Array(n).fill(0);
      for (let i = 0; i < n; i++) { let v = Bd[i][0] * uk; for (let j = 0; j < n; j++) v += Ad[i][j] * x[j]; nx[i] = v; }
      x = nx;
    }
  }
  if (shift > 0) {
    // y(t) = 0 before the delay, then the response moved by it
    const ts = t.map(v => v + shift);
    return { kind: 'time', t: [0, ...ts.map(v => tidy(v))], y: [0, ...y] };
  }
  return { kind: 'time', t, y: y.map(v => (Number.isFinite(v) ? tidy(v) : v)), ...(discrete && { Ts: sys.Ts }) };
}

/** Rise (10–90 %), peak, overshoot, settling time (band in %) and final value of a step response. */
export function stepInfo(t, y, settle = 2) {
  const n = y.length;
  const out = { riseTime: null, peak: null, peakTime: null, overshoot: null, undershoot: null, settlingTime: null, final: null };
  if (n < 2) return out;
  const fin = y[n - 1], y0 = y[0], span = fin - y0;
  out.final = tidy(fin);
  let ip = 0;
  for (let i = 1; i < n; i++) if (Math.sign(span || 1) * (y[i] - y[ip]) > 0) ip = i;
  out.peak = tidy(y[ip]); out.peakTime = tidy(t[ip]);
  if (Math.abs(span) < 1e-12) return out;
  const at = lev => { for (let i = 1; i < n; i++) if ((y[i] - y0) / span >= lev) { const a = (y[i - 1] - y0) / span, b = (y[i] - y0) / span; return t[i - 1] + (lev - a) / ((b - a) || 1) * (t[i] - t[i - 1]); } return NaN; };
  const r = at(0.9) - at(0.1);
  out.riseTime = Number.isFinite(r) ? tidy(r) : null;
  out.overshoot = tidy(Math.max(0, (y[ip] - fin) / span * 100));
  let lowest = 0;
  for (let i = 0; i < n; i++) lowest = Math.min(lowest, (y[i] - y0) / span);
  out.undershoot = tidy(-lowest * 100);
  let is = 0;
  for (let i = n - 1; i >= 0; i--) if (Math.abs(y[i] - fin) > Math.abs(span) * settle / 100) { is = Math.min(n - 1, i + 1); break; }
  out.settlingTime = tidy(t[is] - t[0]);
  return out;
}

/** A readable text of the transfer function: «(s + 2) / (s^2 + 3 s + 2)». */
export function textOf(sys) {
  const v = sys.Ts > 0 ? 'z' : 's';
  const poly = p => {
    const t = trim(p), m = t.length - 1;
    const parts = [];
    t.forEach((c, i) => {
      if (c === 0) return;
      const e = m - i, a = Math.abs(c), sign = c < 0 ? '−' : '+';
      const coef = a === 1 && e > 0 ? '' : String(tidy(a)).replace(/e\+?/, '·10^');
      const pow = e === 0 ? '' : e === 1 ? v : `${v}^${e}`;
      parts.push([sign, `${coef}${coef && pow ? ' ' : ''}${pow}` || '1']);
    });
    if (!parts.length) return '0';
    return parts.map(([s, x], i) => (i === 0 ? (s === '−' ? `−${x}` : x) : ` ${s} ${x}`)).join('');
  };
  const n = poly(sys.num), d = poly(sys.den);
  const wrap = x => (/ [+−] /.test(x) ? `(${x})` : x);
  const frac = d === '1' ? n : `${wrap(n)} / ${wrap(d)}`;
  return sys.delay > 0 ? `${frac} · e^(−${tidy(sys.delay)} s)` : frac;
}
