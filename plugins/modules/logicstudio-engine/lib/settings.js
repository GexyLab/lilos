/**
 * A value that reached a linked setting (the input `$<key>`, see project.js): checked and converted
 * with the rules of its field, as if it were written in the Proprietà. Returns the setting's new
 * value, or throws an Error with the message for the block's Exception (the setting stays as it was).
 *
 *   number     a number or a text with one («115200»), within min/max, whole when step is whole
 *   checkbox   true/false, 1/0, «true»/«false», «sì»/«no», «yes», «on»/«off»
 *   select     an option's value, or its label (in any language), case ignored for labels
 *   json       any value; a text is read as JSON when it is JSON
 *   others     a text (a number or yes/no become their text, an object its JSON)
 */

const MAX_TEXT = 64 * 1024;
const YES = new Set(['true', '1', 'sì', 'si', 'yes', 'on', 'vero']);
const NO = new Set(['false', '0', 'no', 'off', 'falso']);

export function coerceSetting(field, value) {
  const name = labelOf(field);
  const fail = (why) => { throw new Error(`${name} non valido: ${shown(value)}${why ? ` (${why})` : ''}`); };
  switch (field.type) {
    case 'number': {
      const n = typeof value === 'number' ? value : typeof value === 'string' && value.trim() !== '' ? Number(value.trim()) : NaN;
      if (!Number.isFinite(n)) fail('serve un numero');
      const min = Number.isFinite(field.min) ? field.min : null, max = Number.isFinite(field.max) ? field.max : null;
      if ((min !== null && n < min) || (max !== null && n > max)) fail(range(min, max));
      if (Number.isInteger(field.step) && field.step >= 1 && !Number.isInteger(n)) fail('serve un numero intero');
      return n;
    }
    case 'checkbox':
    case 'bool': {
      if (typeof value === 'boolean') return value;
      const s = String(value).trim().toLowerCase();
      if (YES.has(s)) return true;
      if (NO.has(s)) return false;
      return fail('serve sì o no');
    }
    case 'select': {
      const options = (field.options ?? []).map(o => (o && typeof o === 'object' ? { value: o.value, labels: labelsOf(o.label) } : { value: o, labels: [] }));
      const s = typeof value === 'string' ? value.trim() : String(value);
      const hit = options.find(o => String(o.value) === s) ?? options.find(o => o.labels.some(l => l.toLowerCase() === s.toLowerCase()));
      if (!hit) fail(`valori ammessi: ${options.map(o => o.value).join(', ')}`);
      return hit.value;
    }
    case 'json': {
      if (typeof value === 'string') { try { return JSON.parse(value); } catch { return value; } }
      if (JSON.stringify(value).length > MAX_TEXT) fail('troppo grande');
      return value;
    }
    default: {
      const s = typeof value === 'string' ? value : typeof value === 'object' ? JSON.stringify(value) : String(value);
      if (s.length > MAX_TEXT) fail(`al massimo ${MAX_TEXT} caratteri`);
      return s;
    }
  }
}

const labelsOf = l => (l && typeof l === 'object' ? Object.values(l).map(String) : l === undefined || l === null ? [] : [String(l)]);
const labelOf = f => (f.label && typeof f.label === 'object' ? f.label.it ?? f.label.en : f.label) ?? f.key;
const range = (min, max) => (min !== null && max !== null ? `da ${min} a ${max}` : min !== null ? `almeno ${min}` : `al massimo ${max}`);

function shown(v) {
  const s = typeof v === 'string' ? `«${v}»` : JSON.stringify(v) ?? String(v);
  return s.length > 60 ? `${s.slice(0, 57)}…` : s;
}
