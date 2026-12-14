import { h, icon, messageBox } from '@lilos/sdk';
import { templates } from './templates.js';
import { PROJECT_TYPES, TYPE_ICONS } from './projectTypes.js';
import { t } from './i18n.js';

/**
 * «Nuovo progetto»: one list with first the types of project (an empty project of that type:
 * App con finestre, Servizio, Programma da riga di comando), then the user's project templates,
 * each with the type it is. Returns { name, type } or { name, template } (a template's file id),
 * or null when cancelled. `template`: the template chosen already (from «I miei template»).
 */
export async function askNewProject(studio, template = null) {
  await templates.refresh();
  const list = templates.list(['project']);
  const chosen = list.find(it => it.id === template) ?? null;
  let value = chosen ? `tpl:${chosen.id}` : 'type:open';
  let named = false;   // the user typed a name: choosing a template no longer changes it
  const items = [];
  const option = (key, glyph, title, text, tag = null, preview = null) => {
    const el = h('button', {
      type: 'button', role: 'radio', class: 'ls-np-item', dataset: { value: key },
      onclick: () => pick(key, true),
      onkeydown: e => {
        const i = items.indexOf(el);
        const next = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? i - 1 : null;
        if (next === null) return;
        e.preventDefault();
        const to = items[(next + items.length) % items.length];
        pick(to.dataset.value, true);
        to.focus();
      },
    },
    preview ? h('img', { class: 'ls-np-prev', src: preview, alt: '' }) : h('span', { class: 'ls-np-ico' }, icon(glyph)),
    h('span', { class: 'ls-np-txt' },
      h('b', {}, title, tag ? h('span', { class: 'ls-np-tag' }, tag) : null),
      text ? h('small', {}, text) : null));
    items.push(el);
    return el;
  };
  const types = PROJECT_TYPES.map(k => option(`type:${k}`, TYPE_ICONS[k], t(`ptype.${k}`), t(`ptype.${k}.hint`)));
  const tpls = list.map(it => option(`tpl:${it.id}`, 'template', it.category ? `${it.category} › ${it.name}` : it.name, it.description, t(`ptype.${it.runs ?? 'open'}`), it.preview));
  const content = h('div', { class: 'ls-np', role: 'radiogroup', 'aria-label': t('ptype.choose') },
    h('div', { class: 'ls-np-h' }, t('ptype.types')), ...types,
    tpls.length ? h('div', { class: 'ls-np-h' }, t('ptype.templates')) : null, ...tpls);
  const nameInput = () => content.closest('.msgbox')?.querySelector('.msgbox-fields input');
  function pick(key, user) {
    value = key;
    for (const el of items) {
      const on = el.dataset.value === key;
      el.classList.toggle('on', on);
      el.setAttribute('aria-checked', String(on));
      el.tabIndex = on ? 0 : -1;
    }
    const input = user && !named ? nameInput() : null;
    if (input) {
      const tpl = key.startsWith('tpl:') ? list.find(it => `tpl:${it.id}` === key) : null;
      input.value = tpl?.name ?? t('new.default');
    }
  }
  pick(value, false);
  const box = messageBox(studio.win, {
    icon: 'blocks', title: t('new.title'), text: t('new.text', { folder: t('new.folder') }), content, width: 520,
    fields: [{ name: 'name', label: t('new.name'), value: chosen?.name ?? t('new.default'), required: true, maxLength: 80 }],
    buttons: ['cancel', { value: 'ok', label: t('new.create'), primary: true }],
  });
  // the box is on the page already (messageBox mounts it at once)
  nameInput()?.addEventListener('input', () => { named = true; });
  const res = await box;
  if (res?.button !== 'ok') return null;
  const name = String(res.values.name).trim();
  return value.startsWith('tpl:') ? { name, template: value.slice(4) } : { name, type: value.slice(5) };
}
