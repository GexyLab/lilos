/**
 * The automatic-control blocks of Logic Studio, loaded by the engine in each user's worker (and read
 * in the kernel's main thread for the catalog: nothing here runs at import). Same format as
 * logicstudio-core/blocks.js; the maths is in lib/lti.js.
 *
 * What travels between them (the components of logicstudio-controlcharts draw the last four):
 *   system    { kind: 'lti', num: [...], den: [...], Ts, delay }   descending powers, den monic;
 *             Ts 0 = continuous, > 0 = discrete (s); delay = dead time (s)
 *   response  { kind: 'response', w, f, mag, db, phase (degrees), re, im, margins }
 *   roots     { kind: 'roots', poles: [{ re, im }], zeros: [...], Ts }
 *   locus     { kind: 'locus', branches: [[{ re, im }, …], …], gains, poles, zeros, Ts }
 *   time      { kind: 'time', t: [...], y: [...], Ts? }   Ts of a discrete system (drawn as steps)
 * Polynomials are written as text in s (or z): «s^2 + 2s + 1», «(s+1)(s+3)», or as coefficients in
 * descending powers: «1 2 1», «1; 2; 1», «[1, 2, 1]». Error messages are Italian, like the engine's.
 */
import * as T from './lib/lti.js';
import { parse, polyCoeffs } from './lib/shared/mathexpr.js';

const L = (en, it) => ({ en, it });
const O = (value, en, it) => ({ value, label: L(en, it) });
const num = v => (typeof v === 'number' ? v : typeof v === 'boolean' ? Number(v) : Number(String(v ?? '').trim().replace(',', '.')));
const cfg = (b, key, d) => { const v = b.config[key]; return v === undefined || v === null || v === '' ? d : v; };
const cnum = (b, key, d) => { const v = num(cfg(b, key, d)); return Number.isFinite(v) ? v : d; };
const given = v => v !== undefined && v !== null && v !== '';
const MAX_POINTS = 100000;

// ---------------------------------------------------------------- texts → numbers
/** A list of number texts: «1 2 3», «1; 2; 3», «[1, 2, 3]», «1,5 2» (a comma between digits is a decimal comma). */
function tokens(text) {
  const s = String(text).trim().replace(/^\[|\]$/g, '').trim();
  if (!s) return [];
  if (s.includes(';')) return s.split(';').map(x => x.trim()).filter(Boolean);
  const parts = s.split(/,\s+|\s+/).filter(Boolean);
  // «1,2,3»: commas only, no spaces → a list
  if (parts.length === 1 && (s.match(/,/g) ?? []).length > 1) return s.split(',');
  return parts;
}
const tokenNumber = (t, what) => {
  const n = Number(/^-?\d+,\d+$/.test(t) ? t.replace(',', '.') : t);
  if (!Number.isFinite(n)) throw new Error(`${what}: «${t}» non è un numero`);
  return n;
};

/** A polynomial (descending) from a list of numbers, a text of coefficients or a text in s / z. */
function polyOf(v, what, variable = 's') {
  if (typeof v === 'number') return [v];
  if (Array.isArray(v)) return v.map(x => tokenNumber(String(x), what));
  const text = String(v ?? '').trim();
  if (!text) throw new Error(`${what} manca`);
  if (/[a-zA-Z]/.test(text.replace(/e[+-]?\d/g, ''))) {
    let node;
    // a decimal comma («0,9») is a dot in an expression
    // «s (s + 2)» is a product, not a function s
    try { node = parse(text.replace(/(\d),(\d)/g, '$1.$2').replace(/\b([sz])\s*\(/g, '$1*(')); } catch (e) { throw new Error(`${what}: ${e.message}`); }
    // the variable is s for a continuous system, z for a discrete one; either is accepted
    for (const vname of [variable, variable === 's' ? 'z' : 's']) {
      const c = polyCoeffs(node, vname, 60);
      if (c) return [...c].reverse();
    }
    throw new Error(`${what}: «${text}» non è un polinomio in ${variable}`);
  }
  return tokens(text).map(t => tokenNumber(t, what));
}

/** Complex numbers: «-1; -2+3j; -2-3j», «-1 -2±3j», a list of numbers, { re, im } or [re, im]. */
function complexList(v, what) {
  if (!given(v)) return [];
  if (typeof v === 'number') return [{ re: v, im: 0 }];
  if (Array.isArray(v)) {
    return v.map(x => {
      if (typeof x === 'number') return { re: x, im: 0 };
      if (Array.isArray(x)) return { re: num(x[0]), im: num(x[1] ?? 0) };
      if (x && typeof x === 'object') return { re: num(x.re), im: num(x.im ?? 0) };
      return complexText(String(x), what)[0];
    }).map(z => { if (!Number.isFinite(z?.re) || !Number.isFinite(z?.im)) throw new Error(`${what}: c'è un valore che non è un numero`); return z; });
  }
  const s = String(v).trim().replace(/^\[|\]$/g, '');
  const parts = s.includes(';') ? s.split(';') : s.split(/,\s+|\s+(?=[-+]?\d|[-+]?[ij])/);
  return parts.map(x => x.trim()).filter(Boolean).flatMap(x => complexText(x, what));
}
function complexText(t, what) {
  const s = t.replace(/\s+/g, '').replace(/(\d),(\d)/g, '$1.$2');
  const pm = s.match(/^([-+]?[\d.]+(?:e[-+]?\d+)?)±([\d.]*(?:e[-+]?\d+)?)[ij]$/i);
  if (pm) { const re = Number(pm[1]), im = pm[2] === '' ? 1 : Number(pm[2]); if (Number.isFinite(re) && Number.isFinite(im)) return [{ re, im }, { re, im: -im }]; }
  const m = s.match(/^([-+]?[\d.]+(?:e[-+]?\d+)?)?(?:([-+])([\d.]*(?:e[-+]?\d+)?)[ij])?$/i) ?? s.match(/^([-+]?)([\d.]*(?:e[-+]?\d+)?)[ij]$/i);
  if (m && /[ij]$/i.test(s) && m.length === 3) { const im = Number(`${m[1]}${m[2] === '' ? '1' : m[2]}`); if (Number.isFinite(im)) return [{ re: 0, im }]; }
  if (m && m.length === 4) {
    const re = m[1] === undefined ? 0 : Number(m[1]);
    const im = m[2] === undefined ? 0 : Number(`${m[2]}${m[3] === '' ? '1' : m[3]}`);
    if (Number.isFinite(re) && Number.isFinite(im)) return [{ re, im }];
  }
  throw new Error(`${what}: «${t}» non è un numero (complesso: -2+3j)`);
}
/** Complex roots must come with their conjugates (a real system). */
function checkPairs(list, what) {
  for (const z of list) {
    if (Math.abs(z.im) < 1e-12) continue;
    if (!list.some(w => Math.abs(w.re - z.re) < 1e-9 * Math.max(1, Math.abs(z.re)) && Math.abs(w.im + z.im) < 1e-9 * Math.max(1, Math.abs(z.im)))) {
      throw new Error(`${what}: ${z.re}${z.im < 0 ? '' : '+'}${z.im}j non ha il suo coniugato (un sistema reale ha le radici complesse in coppie)`);
    }
  }
  return list;
}

/** A matrix from a port or a text: «0 1; -2 -3», «[[0, 1], [-2, -3]]», a number. */
function matrixOf(v, what) {
  if (!given(v)) return null;
  if (typeof v === 'number' || Array.isArray(v)) return v;
  const s = String(v).trim();
  if (s.startsWith('[[')) { try { return JSON.parse(s); } catch { throw new Error(`${what}: non è una matrice`); } }
  return s.replace(/^\[|\]$/g, '').split(';').map(row => tokens(row).map(t => tokenNumber(t, what)));
}

const out = sys => ({ system: sys, text: T.textOf(sys) });
const SYS_OUT = [
  { name: 'system', type: 'object', label: L('system', 'sistema') },
  { name: 'text', type: 'text', label: L('as text', 'come testo'), hidden: true },
];
const SEND = { name: 'send', type: 'pulse', label: L('send', 'invia'), hidden: true };
const SYS_IN = { name: 'system', type: 'object', label: L('system', 'sistema') };
const F_TS = { key: 'Ts', type: 'number', default: 0, min: 0, label: L('Sampling time Ts (s, 0: continuous)', 'Tempo di campionamento Ts (s, 0: continuo)') };
const F_DELAY = { key: 'delay', type: 'number', default: 0, min: 0, label: L('Delay (s)', 'Ritardo (s)') };
const F_PADE = { key: 'pade', type: 'number', default: 3, min: 1, max: 10, label: L('Padé order (for delays in a loop)', 'Ordine di Padé (per i ritardi in un anello)') };
/**
 * A model block sends its system at the start of the schema, like core.value, when none of its
 * inputs is linked (with «send» linked it sends at each pulse).
 */
function sendAtStart(b, type, ports) {
  if (ports.some(p => b.linked(p))) return;
  const r = blocks.find(d => d.type === type).run({}, b);
  for (const [k, v] of Object.entries(r)) b.send(k, v);
}

const sysIn = (v, what = 'Il sistema') => T.systemOf(v, what);
const roundList = list => list.map(z => ({ re: T.tidy(z.re), im: T.tidy(z.im) }));

export const blocks = [
  // ---------------------------------------------------------------------------------- models
  {
    type: 'ctl.tf', version: 1, category: 'control', icon: 'function', label: L('Transfer function', 'Funzione di trasferimento'),
    inputs: [SEND, { name: 'num', type: 'any', label: L('numerator', 'numeratore'), hidden: true }, { name: 'den', type: 'any', label: L('denominator', 'denominatore'), hidden: true }],
    outputs: SYS_OUT,
    config: [
      { key: 'num', type: 'text', default: '1', label: L('Numerator (in s, or coefficients)', 'Numeratore (in s, o coefficienti)') },
      { key: 'den', type: 'text', default: 's + 1', label: L('Denominator (in s, or coefficients)', 'Denominatore (in s, o coefficienti)') },
      F_TS, F_DELAY,
    ],
    start(b) { sendAtStart(b, 'ctl.tf', ['send', 'num', 'den']); },
    run({ num: n, den: d }, b) {
      const Ts = cnum(b, 'Ts', 0), v = Ts > 0 ? 'z' : 's';
      const numP = polyOf(given(n) ? n : cfg(b, 'num', '1'), 'Il numeratore', v);
      const denP = polyOf(given(d) ? d : cfg(b, 'den', 's + 1'), 'Il denominatore', v);
      return out(T.make(numP, denP, Ts, cnum(b, 'delay', 0)));
    },
  },
  {
    type: 'ctl.zpk', version: 1, category: 'control', icon: 'function', label: L('Zeros, poles and gain', 'Zeri, poli e guadagno'),
    inputs: [SEND, { name: 'zeros', type: 'any', label: L('zeros', 'zeri'), hidden: true }, { name: 'poles', type: 'any', label: L('poles', 'poli'), hidden: true }, { name: 'gain', type: 'number', label: L('gain', 'guadagno'), hidden: true }],
    outputs: SYS_OUT,
    config: [
      { key: 'zeros', type: 'text', default: '', label: L('Zeros (-1; -2+3j; -2-3j)', 'Zeri (-1; -2+3j; -2-3j)') },
      { key: 'poles', type: 'text', default: '-1; -2', label: L('Poles', 'Poli') },
      { key: 'gain', type: 'number', default: 1, label: L('Gain k', 'Guadagno k') },
      F_TS, F_DELAY,
    ],
    start(b) { sendAtStart(b, 'ctl.zpk', ['send', 'zeros', 'poles', 'gain']); },
    run({ zeros, poles, gain }, b) {
      const z = checkPairs(complexList(given(zeros) ? zeros : cfg(b, 'zeros', ''), 'Gli zeri'), 'Gli zeri');
      const p = checkPairs(complexList(given(poles) ? poles : cfg(b, 'poles', ''), 'I poli'), 'I poli');
      const k = given(gain) ? num(gain) : cnum(b, 'gain', 1);
      if (!Number.isFinite(k)) throw new Error('Il guadagno non è un numero');
      return out(T.fromZpk(z, p, k, cnum(b, 'Ts', 0), cnum(b, 'delay', 0)));
    },
  },
  {
    type: 'ctl.ss', version: 1, category: 'control', icon: 'matrix', label: L('State space', 'Spazio degli stati'),
    inputs: [SEND, ...['A', 'B', 'C', 'D'].map(n => ({ name: n, type: 'matrix', label: L(n, n), hidden: true }))],
    outputs: SYS_OUT,
    config: [
      { key: 'A', type: 'text', default: '0 1; -2 -3', label: L('A (rows separated by ;)', 'A (righe separate da ;)') },
      { key: 'B', type: 'text', default: '0; 1', label: L('B (a column)', 'B (una colonna)') },
      { key: 'C', type: 'text', default: '1 0', label: L('C (a row)', 'C (una riga)') },
      { key: 'D', type: 'text', default: '0', label: L('D', 'D') },
      F_TS,
    ],
    start(b) { sendAtStart(b, 'ctl.ss', ['send', 'A', 'B', 'C', 'D']); },
    run(inputs, b) {
      const m = k => matrixOf(given(inputs[k]) ? inputs[k] : cfg(b, k, k === 'D' ? '0' : ''), k);
      const { A, B, C, D } = T.checkSS(m('A') ?? [], m('B') ?? [], m('C') ?? [], m('D'));
      return out(T.fromSS(A, B, C, D, cnum(b, 'Ts', 0)));
    },
  },
  {
    type: 'ctl.pid', version: 1, category: 'control', icon: 'slider', label: L('PID controller', 'Regolatore PID'),
    inputs: [SEND, ...['Kp', 'Ki', 'Kd'].map(n => ({ name: n, type: 'number', label: L(n, n), hidden: true }))],
    outputs: SYS_OUT,
    config: [
      { key: 'Kp', type: 'number', default: 1, label: L('Proportional gain Kp', 'Guadagno proporzionale Kp') },
      { key: 'Ki', type: 'number', default: 0, label: L('Integral gain Ki', 'Guadagno integrale Ki') },
      { key: 'Kd', type: 'number', default: 0, label: L('Derivative gain Kd', 'Guadagno derivativo Kd') },
      { key: 'Tf', type: 'number', default: 0, min: 0, label: L('Derivative filter Tf (s, 0: none)', 'Filtro della derivata Tf (s, 0: nessuno)') },
      { key: 'Ts', type: 'number', default: 0, min: 0, label: L('Sampling time Ts (s, 0: continuous; else Tustin)', 'Tempo di campionamento Ts (s, 0: continuo; altrimenti Tustin)') },
    ],
    start(b) { sendAtStart(b, 'ctl.pid', ['send', 'Kp', 'Ki', 'Kd']); },
    run(inputs, b) {
      const g = k => { const v = given(inputs[k]) ? num(inputs[k]) : cnum(b, k, k === 'Kp' ? 1 : 0); if (!Number.isFinite(v)) throw new Error(`${k} non è un numero`); return v; };
      let c = T.pid(g('Kp'), g('Ki'), g('Kd'), cnum(b, 'Tf', 0));
      const Ts = cnum(b, 'Ts', 0);
      if (Ts > 0) {
        if (!T.isProper(c)) throw new Error('Un PID discreto vuole il filtro della derivata (Tf > 0)');
        c = T.c2d(c, Ts, 'tustin');
      }
      return out(c);
    },
  },

  // ---------------------------------------------------------------------------------- connections
  {
    type: 'ctl.series', version: 1, category: 'control', icon: 'link', label: L('Series', 'Serie'),
    inputs: [{ name: 'a', type: 'object', label: L('first', 'primo') }, { name: 'b', type: 'object', label: L('second', 'secondo') }],
    outputs: SYS_OUT,
    run({ a, b: second }) {
      if (!given(a) || !given(second)) return undefined;
      return out(T.series(sysIn(a, 'Il primo sistema'), sysIn(second, 'Il secondo sistema')));
    },
  },
  {
    type: 'ctl.parallel', version: 1, category: 'control', icon: 'merge', label: L('Parallel', 'Parallelo'),
    inputs: [{ name: 'a', type: 'object', label: L('first', 'primo') }, { name: 'b', type: 'object', label: L('second', 'secondo') }],
    outputs: SYS_OUT,
    config: [{ key: 'sign', type: 'select', default: '+', options: [O('+', 'Sum (a + b)', 'Somma (a + b)'), O('-', 'Difference (a − b)', 'Differenza (a − b)')], label: L('Sign', 'Segno') }, F_PADE],
    run({ a, b: second }, b) {
      if (!given(a) || !given(second)) return undefined;
      return out(T.parallel(sysIn(a, 'Il primo sistema'), sysIn(second, 'Il secondo sistema'), cfg(b, 'sign', '+') === '-' ? -1 : 1, cnum(b, 'pade', 3)));
    },
  },
  {
    type: 'ctl.feedback', version: 1, category: 'control', icon: 'sync', label: L('Feedback', 'Retroazione'),
    inputs: [{ name: 'forward', type: 'object', label: L('forward path G', 'andata G') }, { name: 'back', type: 'object', label: L('feedback path H (unlinked: 1)', 'ritorno H (non collegato: 1)') }],
    outputs: SYS_OUT,
    config: [{ key: 'sign', type: 'select', default: '-', options: [O('-', 'Negative (G / (1 + GH))', 'Negativa (G / (1 + GH))'), O('+', 'Positive (G / (1 − GH))', 'Positiva (G / (1 − GH))')], label: L('Feedback', 'Retroazione') }, F_PADE],
    run({ forward, back }, b) {
      if (!given(forward)) return undefined;
      if (b.linked('back') && !given(back)) return undefined;
      const g = sysIn(forward, 'Il sistema di andata');
      const h = given(back) ? sysIn(back, 'Il sistema di ritorno') : T.make([1], [1], g.Ts);
      return out(T.feedback(g, h, cfg(b, 'sign', '-') === '+' ? 1 : -1, cnum(b, 'pade', 3)));
    },
  },
  {
    type: 'ctl.delay', version: 1, category: 'control', icon: 'wait', label: L('Delay', 'Ritardo'),
    inputs: [SYS_IN, { name: 'time', type: 'number', label: L('delay (s)', 'ritardo (s)'), hidden: true }],
    outputs: SYS_OUT,
    config: [
      { key: 'time', type: 'number', default: 0.1, min: 0, label: L('Delay (s)', 'Ritardo (s)') },
      { key: 'mode', type: 'select', default: 'exact', options: [O('exact', 'Exact (e^−sτ)', 'Esatto (e^−sτ)'), O('pade', 'Padé approximant', 'Approssimazione di Padé')], label: L('Kind', 'Tipo') },
      { ...F_PADE, label: L('Padé order', 'Ordine di Padé'), when: { mode: 'pade' } },
    ],
    run({ system, time }, b) {
      if (!given(system)) return undefined;
      const s = sysIn(system);
      const tau = given(time) ? num(time) : cnum(b, 'time', 0.1);
      if (!(tau >= 0)) throw new Error('Il ritardo deve essere positivo o zero');
      const d = T.make(s.num, s.den, s.Ts, s.delay + tau);
      return out(cfg(b, 'mode', 'exact') === 'pade' && d.Ts === 0 ? T.padeOf(d, cnum(b, 'pade', 3)) : d);
    },
  },
  {
    type: 'ctl.c2d', version: 1, category: 'control', icon: 'wave', label: L('Discretise (c2d)', 'Discretizza (c2d)'),
    inputs: [SYS_IN],
    outputs: SYS_OUT,
    config: [
      { key: 'Ts', type: 'number', default: 0.1, min: 0, label: L('Sampling time Ts (s)', 'Tempo di campionamento Ts (s)') },
      { key: 'method', type: 'select', default: 'zoh', options: [O('zoh', 'Zero-order hold (ZOH)', 'Mantenitore di ordine zero (ZOH)'), O('tustin', 'Tustin (bilinear)', 'Tustin (bilineare)'), O('matched', 'Matched poles and zeros', 'Poli e zeri corrispondenti')], label: L('Method', 'Metodo') },
    ],
    run({ system }, b) {
      if (!given(system)) return undefined;
      return out(T.c2d(sysIn(system), cnum(b, 'Ts', 0.1), cfg(b, 'method', 'zoh')));
    },
  },

  // ---------------------------------------------------------------------------------- analysis
  {
    type: 'ctl.response', version: 1, category: 'control', icon: 'chart', label: L('Frequency response (Bode)', 'Risposta in frequenza (Bode)'),
    inputs: [SYS_IN],
    outputs: [
      { name: 'response', type: 'object', label: L('response', 'risposta') },
      { name: 'margins', type: 'object', label: L('margins', 'margini'), hidden: true },
    ],
    config: [
      { key: 'points', type: 'number', default: 400, min: 8, max: 20000, label: L('Points', 'Punti') },
      { key: 'wmin', type: 'number', default: 0, min: 0, label: L('Lowest frequency (rad/s, 0: automatic)', 'Frequenza più bassa (rad/s, 0: automatica)') },
      { key: 'wmax', type: 'number', default: 0, min: 0, label: L('Highest frequency (rad/s, 0: automatic)', 'Frequenza più alta (rad/s, 0: automatica)') },
    ],
    run({ system }, b) {
      if (!given(system)) return undefined;
      const r = T.freqResp(sysIn(system), { points: cnum(b, 'points', 400), wmin: cnum(b, 'wmin', 0), wmax: cnum(b, 'wmax', 0) });
      return { response: r, margins: r.margins };
    },
  },
  {
    type: 'ctl.margins', version: 1, category: 'control', icon: 'gauge', label: L('Stability margins', 'Margini di stabilità'),
    inputs: [SYS_IN],
    outputs: [
      { name: 'gm', type: 'number', label: L('gain margin (dB)', 'margine di guadagno (dB)') },
      { name: 'pm', type: 'number', label: L('phase margin (°)', 'margine di fase (°)') },
      { name: 'wcg', type: 'number', label: L('phase crossover (rad/s)', 'attraversamento di fase (rad/s)'), hidden: true },
      { name: 'wcp', type: 'number', label: L('gain crossover (rad/s)', 'attraversamento di guadagno (rad/s)'), hidden: true },
      { name: 'stable', type: 'bool', label: L('closed loop stable', 'anello chiuso stabile') },
    ],
    run({ system }) {
      if (!given(system)) return undefined;
      const s = sysIn(system);
      const m = T.margins(s, T.freqResp(s, { points: 2000 }));
      const cl = T.feedback(s, T.make([1], [1], s.Ts), -1, 6);
      return { gm: m.gm ?? Infinity, pm: m.pm ?? Infinity, wcg: m.wcg, wcp: m.wcp, stable: T.isStable(cl) };
    },
  },
  {
    type: 'ctl.poles', version: 1, category: 'control', icon: 'shapes', label: L('Poles and zeros', 'Poli e zeri'),
    inputs: [SYS_IN],
    outputs: [
      { name: 'roots', type: 'object', label: L('poles and zeros (map)', 'poli e zeri (mappa)') },
      { name: 'poles', type: 'list', label: L('poles', 'poli'), hidden: true },
      { name: 'zeros', type: 'list', label: L('zeros', 'zeri'), hidden: true },
      { name: 'damping', type: 'list', label: L('damping of the poles', 'smorzamento dei poli'), hidden: true },
      { name: 'dcGain', type: 'number', label: L('DC gain', 'guadagno statico'), hidden: true },
      { name: 'stable', type: 'bool', label: L('stable', 'stabile') },
    ],
    run({ system }) {
      if (!given(system)) return undefined;
      const s = sysIn(system);
      const poles = roundList(T.polesOf(s)), zeros = roundList(T.zerosOf(s));
      const damping = poles.map(p => { const d = T.dampingOf(p, s.Ts); return { re: p.re, im: p.im, zeta: T.tidy(d.zeta), wn: T.tidy(d.wn) }; });
      return { roots: { kind: 'roots', poles, zeros, Ts: s.Ts }, poles, zeros, damping, dcGain: T.dcGain(s), stable: T.isStable(s) };
    },
  },
  {
    type: 'ctl.rlocus', version: 1, category: 'control', icon: 'branch', label: L('Root locus', 'Luogo delle radici'),
    inputs: [SYS_IN, { name: 'k', type: 'number', label: L('gain k', 'guadagno k'), hidden: true }],
    outputs: [
      { name: 'locus', type: 'object', label: L('locus', 'luogo') },
      { name: 'poles', type: 'list', label: L('closed-loop poles at k', 'poli ad anello chiuso a k'), hidden: true },
      { name: 'stable', type: 'bool', label: L('stable at k', 'stabile a k'), hidden: true },
    ],
    config: [
      { key: 'kmax', type: 'number', default: 0, min: 0, label: L('Largest gain (0: automatic)', 'Guadagno più grande (0: automatico)') },
      { key: 'points', type: 'number', default: 300, min: 20, max: 2000, label: L('Points', 'Punti') },
    ],
    run({ system, k }, b) {
      if (!given(system)) return undefined;
      const s = sysIn(system);
      const res = {};
      if (b.trigger !== 'k') res.locus = T.rootLocus(s, { kmax: cnum(b, 'kmax', 0), points: cnum(b, 'points', 300) });
      if (given(k)) {
        const kv = num(k);
        if (!Number.isFinite(kv)) throw new Error('k non è un numero');
        const p = roundList(T.polesAtGain(s, kv));
        res.poles = p;
        res.stable = s.Ts > 0 ? p.every(z => Math.hypot(z.re, z.im) < 1) : p.every(z => z.re < 0);
      }
      return res;
    },
  },

  // ---------------------------------------------------------------------------------- time responses
  timeBlock('ctl.step', L('Step response', 'Risposta al gradino'), 'step'),
  timeBlock('ctl.impulse', L('Impulse response', 'Risposta all\'impulso'), 'impulse'),
  {
    type: 'ctl.initial', version: 1, category: 'control', icon: 'play', label: L('Initial condition response', 'Risposta alle condizioni iniziali'),
    inputs: [SYS_IN, { name: 'x0', type: 'list', label: L('initial state x0', 'stato iniziale x0') }],
    outputs: [{ name: 'response', type: 'object', label: L('response', 'risposta') }],
    config: [
      { key: 'tfinal', type: 'number', default: 0, min: 0, label: L('Final time (s, 0: automatic)', 'Tempo finale (s, 0: automatico)') },
      { key: 'points', type: 'number', default: 500, min: 10, max: MAX_POINTS, label: L('Points (continuous systems)', 'Punti (sistemi continui)') },
    ],
    run({ system, x0 }, b) {
      if (!given(system) || !given(x0)) return undefined;
      const s = sysIn(system);
      if (!s.ss) throw new Error('Le condizioni iniziali vogliono un sistema nello spazio degli stati (blocco Spazio degli stati)');
      const x = (Array.isArray(x0) ? x0 : tokens(String(x0))).map(v => tokenNumber(String(v), 'Lo stato iniziale'));
      return { response: T.simulate(s, { kind: 'initial', x0: x, tfinal: cnum(b, 'tfinal', 0), points: cnum(b, 'points', 500), maxPoints: MAX_POINTS }) };
    },
  },
  {
    type: 'ctl.simulate', version: 1, category: 'control', icon: 'wave', label: L('Response to an input (lsim)', 'Risposta a un ingresso (lsim)'),
    inputs: [SYS_IN, { name: 'input', type: 'any', label: L('input u', 'ingresso u') }],
    outputs: [{ name: 'response', type: 'object', label: L('response', 'risposta') }],
    config: [{ key: 'dt', type: 'number', default: 0.01, min: 0, label: L('Time step of a plain list (s)', 'Passo del tempo di una lista semplice (s)') }],
    run({ system, input }, b) {
      if (!given(system) || !given(input)) return undefined;
      const s = sysIn(system);
      let u, h;
      let v = input;
      if (typeof v === 'string') { try { v = JSON.parse(v); } catch { throw new Error('L\'ingresso deve essere una lista di numeri, un segnale { fs, samples } o { t, u }'); } }
      if (Array.isArray(v)) { u = v; h = cnum(b, 'dt', 0.01); }
      else if (v && Array.isArray(v.samples) && num(v.fs) > 0) { u = v.samples; h = 1 / num(v.fs); }
      else if (v && Array.isArray(v.t) && Array.isArray(v.u ?? v.y)) {
        const t = v.t.map(num); u = v.u ?? v.y; h = t.length > 1 ? (t[t.length - 1] - t[0]) / (t.length - 1) : cnum(b, 'dt', 0.01);
        for (let i = 2; i < t.length; i++) if (Math.abs(t[i] - t[i - 1] - h) > h * 1e-3) throw new Error('I tempi dell\'ingresso devono avere passo costante');
      } else throw new Error('L\'ingresso deve essere una lista di numeri, un segnale { fs, samples } o { t, u }');
      const nums = u.map(num);
      if (!nums.every(Number.isFinite)) throw new Error('L\'ingresso ha valori che non sono numeri');
      if (s.Ts > 0 && Math.abs(h - s.Ts) > s.Ts * 1e-6) h = s.Ts;   // a discrete system takes one value per sample
      return { response: T.simulate(s, { kind: 'input', u: nums, h, maxPoints: MAX_POINTS }) };
    },
  },
  {
    type: 'ctl.stepinfo', version: 1, category: 'control', icon: 'calculator', label: L('Step response characteristics', 'Caratteristiche della risposta al gradino'),
    inputs: [{ name: 'response', type: 'object', label: L('response {t, y}', 'risposta {t, y}') }],
    outputs: [
      { name: 'riseTime', type: 'number', label: L('rise time (10–90 %)', 'tempo di salita (10–90 %)') },
      { name: 'overshoot', type: 'number', label: L('overshoot (%)', 'sovraelongazione (%)') },
      { name: 'settlingTime', type: 'number', label: L('settling time', 'tempo di assestamento') },
      { name: 'peak', type: 'number', label: L('peak', 'picco'), hidden: true },
      { name: 'peakTime', type: 'number', label: L('peak time', 'istante del picco'), hidden: true },
      { name: 'final', type: 'number', label: L('final value', 'valore finale'), hidden: true },
      { name: 'info', type: 'object', label: L('all (object)', 'tutto (oggetto)'), hidden: true },
    ],
    config: [{ key: 'settle', type: 'number', default: 2, min: 0.1, max: 50, label: L('Settling band (% of the final value)', 'Fascia di assestamento (% del valore finale)') }],
    run({ response }, b) {
      if (!given(response)) return undefined;
      const r = typeof response === 'string' ? JSON.parse(response) : response;
      if (!r || !Array.isArray(r.t) || !Array.isArray(r.y)) throw new Error('La risposta deve essere un oggetto { t, y } (da Risposta al gradino)');
      const info = T.stepInfo(r.t.map(num), r.y.map(num), cnum(b, 'settle', 2));
      return { ...info, info };
    },
  },
];

function timeBlock(type, label, kind) {
  return {
    type, version: 1, category: 'control', icon: kind === 'step' ? 'chart' : 'bolt', label,
    inputs: [SYS_IN],
    outputs: [{ name: 'response', type: 'object', label: L('response', 'risposta') }],
    config: [
      { key: 'tfinal', type: 'number', default: 0, min: 0, label: L('Final time (s, 0: automatic)', 'Tempo finale (s, 0: automatico)') },
      { key: 'points', type: 'number', default: 500, min: 10, max: MAX_POINTS, label: L('Points (continuous systems)', 'Punti (sistemi continui)') },
    ],
    run({ system }, b) {
      if (!given(system)) return undefined;
      return { response: T.simulate(sysIn(system), { kind, tfinal: cnum(b, 'tfinal', 0), points: cnum(b, 'points', 500), maxPoints: MAX_POINTS }) };
    },
  };
}

// glyphs on the blocks, and the subcategories of the palette
const GLYPHS = {
  'ctl.tf': 'G(s)', 'ctl.zpk': 'zpk', 'ctl.ss': 'ẋ=Ax', 'ctl.pid': 'PID', 'ctl.series': 'G₁G₂', 'ctl.parallel': 'G₁+G₂', 'ctl.feedback': '±H',
  'ctl.delay': 'e⁻ˢᵗ', 'ctl.c2d': 's→z', 'ctl.response': 'Bode', 'ctl.margins': 'Gm Pm', 'ctl.poles': '× ○', 'ctl.rlocus': 'k',
  'ctl.step': '⌐', 'ctl.impulse': 'δ', 'ctl.initial': 'x₀', 'ctl.simulate': 'lsim', 'ctl.stepinfo': 'tr ts',
};
for (const b of blocks) if (GLYPHS[b.type]) b.glyph = GLYPHS[b.type];

const SUBCATEGORIES = [
  ['models', L('Models', 'Modelli'), ['ctl.tf', 'ctl.zpk', 'ctl.ss', 'ctl.pid']],
  ['connections', L('Connections', 'Connessioni'), ['ctl.series', 'ctl.parallel', 'ctl.feedback', 'ctl.delay', 'ctl.c2d']],
  ['analysis', L('Analysis', 'Analisi'), ['ctl.response', 'ctl.margins', 'ctl.poles', 'ctl.rlocus']],
  ['time', L('Time responses', 'Risposte nel tempo'), ['ctl.step', 'ctl.impulse', 'ctl.initial', 'ctl.simulate', 'ctl.stepinfo']],
];
SUBCATEGORIES.forEach(([id, label, types], i) => {
  for (const b of blocks) if (types.includes(b.type)) b.subcategory = { id, label, order: i };
});
