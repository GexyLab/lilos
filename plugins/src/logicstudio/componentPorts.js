import { h, icon, textField, selectField, checkbox, actionButton, messageBox } from '@lilos/sdk';
import { t, i18n } from './i18n.js';
import { colorField } from './fields.js';

/**
 * The ports a Componente UI lets one add (its definition's `grow`: the series of the charts
 * Tempo reale, Gradini and Linee). They belong to the component in its window (.lwin, the node's
 * `added`), so every object of the component in the schemas has them. They are added, renamed and
 * removed from Proprietà, in the window editor and on the object in a schema alike: both use these
 * functions. Removing one takes away its links (and its exposure by a group) in every schema of
 * the project, asked first. The window and the schemas each keep their own history (Ctrl+Z).
 * A definition may give its added ports settings of their own (grow.<side>.props, the style of a
 * chart's stream): the window editor shows them under the port (⚙), kept on the port (props).
 *
 * Settings (props of a component, of an added port) may depend on others:
 *   when: { <key>: value | [values] }          shown only when it holds
 *   enabledWhen: { <key>: value | [values] }   shown, but off (greyed) when it does not hold
 */

/** How many ports of a side the component can have added: grow.max, within the administrator's limit. */
export function addedMax(studio, def, side) {
  return Math.min(def?.grow?.[side]?.max ?? 0, studio.limits?.maxAddedPorts ?? 32);
}

/** The window document of a component's object (block.config.window), when loaded. */
export function windowDocOf(studio, windowName) {
  const ws = studio.ws;
  const path = ws?.project?.data.windows[windowName];
  return path ? ws.loaded(path) : null;
}

/** After a change of the added ports: the objects on the open schemas and Proprietà drawn again. */
function refresh(studio) {
  for (const tab of studio.tabs ?? []) if (tab.kind === 'schema') tab.view?.canvas?.refresh(true);
  studio.inspector.render();
}

/** «Aggiungi ingresso / uscita» with how many there are, for each side the component can grow. */
export function addPortActions(studio, win, node, def, { disabled = false } = {}) {
  const acts = [];
  for (const side of ['inputs', 'outputs']) {
    if (!def?.grow?.[side]) continue;
    const have = node.added?.[side]?.length ?? 0;
    const max = addedMax(studio, def, side);
    acts.push(actionButton({
      label: t(side === 'inputs' ? 'inspector.addInput' : 'inspector.addOutput'), icon: icon('plus'), primary: true,
      disabled: disabled || have >= max,
      onClick: () => {
        try { win.addPort(node.id, def, side, { limit: max, lang: i18n.lang }); } catch (err) { messageBox(studio.win, { icon: 'warning', title: err.message }); return; }
        refresh(studio);
      },
    }));
    acts.push(h('span', { class: 'ls-hint' }, t('inspector.addedCount', { n: have, max })));
  }
  return acts.length ? [h('div', { class: 'ls-insp-acts col' }, ...acts), h('p', { class: 'ls-hint' }, t('inspector.componentPortsHint'))] : [];
}

/** The name of an added port: a field when the definition lets the user name them (grow.name 'user'). */
export function portNameField(studio, win, node, def, side, p, { disabled = false } = {}) {
  if (def?.grow?.[side]?.name !== 'user') return h('span', { class: 'added' }, p.label);
  return textField({
    value: p.label, maxLength: 60, className: 'ls-port-name', disabled,
    onChange: v => { win.renamePort(node.id, side, p.name, v); refresh(studio); },
  });
}

/** «Togli» beside an added port. */
export function removePortButton(studio, win, windowName, node, side, p, { disabled = false } = {}) {
  return h('button', { type: 'button', class: 'ls-link-btn danger', disabled, onclick: () => removePort(studio, win, windowName, node, side, p) }, t('inspector.removePort'));
}

/** Removes an added port of a component: its links in every schema go too (asked first when there are some). */
async function removePort(studio, win, windowName, node, side, p) {
  const ws = studio.ws;
  const hits = [];   // [{ doc, block, links }]
  if (ws?.project) {
    for (const path of Object.values(ws.project.data.schemas)) if (!ws.loaded(path)) await ws.doc(path).catch(() => null);
    for (const path of Object.values(ws.project.data.schemas)) {
      const doc = ws.loaded(path);
      for (const b of doc?.data.blocks ?? []) {
        if (studio.blockDef(b.type)?.role !== 'component' || b.config.window !== windowName || b.config.component !== node.id) continue;
        hits.push({ doc, block: b.id, links: doc.linksOf(b.id, p.name, side) });
      }
    }
  }
  const n = hits.reduce((sum, x) => sum + x.links.length, 0);
  if (n) {
    const res = await messageBox(studio.win, {
      icon: 'warning', title: t('inspector.removeQ', { name: p.label }), text: t('inspector.componentRemoveLinks', { n }),
      buttons: ['cancel', { value: 'ok', label: t('inspector.removePort'), danger: true }],
    });
    if (res !== 'ok') return;
  }
  const s = side === 'inputs' ? 'in' : 'out';
  for (const { doc, block, links } of hits) {
    if (links.length) doc.disconnect(links);
    const g = doc.groupOf?.(block);
    if (g?.expose.some(e => e.block === block && e.side === s && e.port === p.name)) doc.setExposed(g.id, block, s, p.name, false);
  }
  win.removePort(node.id, side, p.name);
  refresh(studio);
}

/** Whether a condition { <key>: value | [values] } holds, valueOf(key) giving the current values. */
export function conditionMet(cond, valueOf) {
  if (!cond || typeof cond !== 'object') return true;
  return Object.entries(cond).every(([k, want]) => { const v = valueOf(k); return Array.isArray(want) ? want.includes(v) : v === want; });
}

/** A setting shown but turned off (its enabledWhen does not hold). */
export function setOff(el) {
  el.classList.add('ls-off');
  el.inert = true;
  return el;
}

/** A field for a simple setting (checkbox, number, select, color, text). */
function simpleField(studio, p, value, set) {
  const label = studio.label(p);
  const row = control => h('label', { class: 'ls-field' }, h('span', {}, label), control);
  switch (p.type) {
    case 'checkbox': return h('div', { class: 'ls-field' }, checkbox({ value: !!value, label, onChange: set }));
    case 'number': return row(textField({ type: 'number', value: value ?? '', min: p.min, max: p.max, step: p.step ?? 'any', onChange: v => set(v === '' ? undefined : Number(v)) }));
    case 'select': return row(selectField({ value, options: (p.options ?? []).map(o => (o && typeof o === 'object' ? { value: o.value, label: studio.label(o) } : { value: o, label: String(o) })), onChange: set }));
    case 'color': return row(colorField({ value: value ?? '', onChange: v => set(v === '' ? undefined : v) }));
    default: return row(textField({ value: value ?? '', maxLength: 2000, onChange: set }));
  }
}

/** Whether the added ports of a side have settings of their own. */
export const hasPortSettings = (def, side) => (def?.grow?.[side]?.props ?? []).length > 0;

/** The settings of an added port (grow.<side>.props), for under its row: [fields]. */
export function portSettingsFields(studio, win, node, def, side, portId) {
  const list = def?.grow?.[side]?.props ?? [];
  const port = node.added?.[side]?.find(x => x.id === portId);
  if (!list.length || !port) return [];
  const valueOf = k => port.props?.[k] ?? list.find(q => q.key === k)?.default;
  return list.filter(q => conditionMet(q.when, valueOf)).map(q => {
    const field = simpleField(studio, q, valueOf(q.key), v => win.setPortProp(node.id, side, portId, q.key, v));
    return conditionMet(q.enabledWhen, valueOf) ? field : setOff(field);
  });
}

/** ⚙ beside an added port with settings: opens or closes them under it. */
export function portSettingsButton(open, onToggle) {
  const label = t(open ? 'inspector.portSettingsClose' : 'inspector.portSettings');
  return h('button', { type: 'button', class: `ls-port-gear${open ? ' on' : ''}`, title: label, 'aria-label': label, 'aria-expanded': String(open), onclick: onToggle }, icon('gear'));
}
