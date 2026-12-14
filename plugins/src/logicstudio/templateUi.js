import { Window, h, icon, fs, messageBox, actionButton, openMenu } from '@lilos/sdk';
import { launch, pickFile } from '@lilos/system';
import { templates, fragmentTemplate, windowTemplate, projectTemplate, tell, readTemplateFile, secretKeys, KINDS } from './templates.js';
import { t, i18n } from './i18n.js';
import { projectType } from './projectTypes.js';

/**
 * What the user sees of the templates: «Salva come template…» (one dialog for every kind), the
 * window «I miei template», adding a .lstpl from elsewhere, and the templates offered by the
 * palettes and by Nuovo progetto / Nuovo schema / Nuova finestra.
 */

/** The kinds a palette offers: the blocks' one the templates of schemas, the components' one those of windows. */
export const PALETTE_KINDS = Object.freeze({ blocks: ['fragment', 'schema'], components: ['windowPart', 'window'] });

/** The definition a palette shows for a template (as for a block): its type is 'tpl:<id of its file>'. */
export function templateDef(meta) {
  return {
    type: `tpl:${meta.id}`, category: 'templates', icon: 'template', version: 1,
    label: { en: meta.name, [i18n.lang]: meta.name },
    ...(meta.category && { subcategory: { id: `c-${meta.category}`, label: { en: meta.category, [i18n.lang]: meta.category }, order: 0 } }),
    template: meta,
  };
}

/** The pack a palette writes under a template (its tooltip): «Template · Parte di schema». */
export const templatePack = meta => ({ name: t('tpl.pack'), version: t(`tpl.kind.${meta.kind}`) });

/** The options «Parti da» of a new element: [{ value: '', label: empty }, …the templates of those kinds]. */
export function startOptions(kinds, emptyLabel) {
  const list = templates.list(kinds);
  return [{ value: '', label: emptyLabel }, ...list.map(m => ({ value: m.id, label: m.category ? `${m.category} › ${m.name}` : m.name }))];
}

// ------------------------------------------------------------------ Salva come template

/**
 * Saves something as a template, asking name, description and category.
 *   { kind: 'fragment', editor }            the blocks and groups selected in a schema
 *   { kind: 'schema', doc, name }           a whole schema
 *   { kind: 'window', doc, name }           a whole window
 *   { kind: 'windowPart', doc, id }         a component of a window with what is inside it
 *   { kind: 'project' }                     the project open
 */
export async function saveAsTemplate(studio, what) {
  let made, warnings = [], defaultName = '';
  try {
    if (what.kind === 'fragment') {
      const canvas = what.editor.canvas;
      const f = canvas.selectionFragment();
      if (!f?.blocks.length) return;
      ({ tpl: made } = fragmentTemplate(studio, f, { schemaDoc: what.editor.doc }));
      const removed = countSecrets(studio, f.blocks);
      if (removed) warnings.push(t('tpl.warn.secrets', { n: removed }));
      const ids = new Set([...f.blocks.map(b => b.id), ...f.groups.map(g => g.id)]);
      const outside = what.editor.doc.data.links.filter(l => ids.has(l.from[0]) !== ids.has(l.to[0])).length;
      if (outside) warnings.push(t(outside === 1 ? 'tpl.warn.linkOne' : 'tpl.warn.links', { n: outside }));
      if (f.blocks.some(b => studio.blockDef(b.type)?.role === 'component')) warnings.push(t('tpl.warn.objects'));
    } else if (what.kind === 'schema') {
      const doc = what.doc;
      const f = doc.extract(doc.data.blocks.map(b => b.id), doc.groups.map(g => g.id));
      ({ tpl: made } = fragmentTemplate(studio, f, { kind: 'schema', schemaDoc: doc }));
      const removed = countSecrets(studio, f.blocks);
      if (removed) warnings.push(t('tpl.warn.secrets', { n: removed }));
      if (f.blocks.some(b => studio.blockDef(b.type)?.role === 'component')) warnings.push(t('tpl.warn.objects'));
      defaultName = what.name;
    } else if (what.kind === 'window' || what.kind === 'windowPart') {
      const data = what.kind === 'window' ? what.doc.toJSON() : what.doc.extractNode(what.id);
      if (!data) return;
      const res = await windowTemplate(studio, data, { kind: what.kind });
      made = res.tpl;
      if (res.left.length) warnings.push(t('tpl.warn.resources', { list: res.left.join(', ') }));
      const opens = countOpens(studio, what.kind === 'window' ? data.root : data);
      if (opens) warnings.push(t('tpl.warn.opens'));
      defaultName = what.kind === 'window' ? what.name : studio.label(studio.componentDef(data.type)) || data.id;
    } else if (what.kind === 'project') {
      if (!studio.ws?.project) return;
      const res = await projectTemplate(studio);
      made = res.tpl;
      if (res.removed) warnings.push(t('tpl.warn.secrets', { n: res.removed }));
      if (res.left.length) warnings.push(t('tpl.warn.resources', { list: res.left.join(', ') }));
      defaultName = studio.ws.name;
    } else return;
  } catch (err) {
    await messageBox(studio.win, { icon: 'error', title: t('tpl.saveFailed'), text: err.message });
    return;
  }
  await templates.refresh();
  let values = { name: defaultName, description: '', category: '' };
  for (;;) {
    const res = await messageBox(studio.win, {
      icon: 'template', title: t('tpl.saveTitle'), text: summary(made),
      content: h('div', { class: 'ls-tpl-save' },
        made.preview ? h('img', { class: 'ls-tpl-prev', src: made.preview, alt: '' }) : null,
        ...warnings.map(w => h('p', { class: 'ls-notice small' }, icon('warning'), h('span', {}, w)))),
      fields: [
        { name: 'name', label: t('tpl.name'), value: values.name, required: true, maxLength: 80 },
        { name: 'description', type: 'textarea', label: t('tpl.description'), value: values.description, maxLength: 500, rows: 3 },
        { name: 'category', label: t('tpl.category'), value: values.category, maxLength: 60, placeholder: t('tpl.noCategory'), suggestions: templates.categories(), pattern: /^[^/\\:*?"<>|]*$/, invalid: t('explorer.badName') },
      ],
      buttons: ['cancel', { value: 'ok', label: t('common.save'), primary: true }],
      width: 440,
    });
    if (res?.button !== 'ok') return;
    values = res.values;
    const name = String(values.name).trim();
    const category = String(values.category ?? '').trim() || null;
    const existing = templates.find(name, category);
    if (existing) {
      const answer = await messageBox(studio.win, {
        icon: 'warning', title: t('tpl.replaceQ', { name }), text: t('tpl.replaceText'),
        buttons: ['cancel', { value: 'replace', label: t('tpl.replace'), danger: true }],
      });
      if (answer !== 'replace') continue;
    }
    try {
      await templates.save({ ...made, name, description: String(values.description ?? '') }, category, { replace: existing?.id ?? null });
      tell([t('tpl.saved', { name })], 'success');
    } catch (err) {
      await messageBox(studio.win, { icon: 'error', title: t('tpl.saveFailed'), text: err.message });
    }
    return;
  }
}

function countSecrets(studio, blocks) {
  return blocks.filter(b => secretKeys(studio, b).length).length;
}

function countOpens(studio, root) {
  let n = 0;
  const walk = node => {
    for (const p of studio.componentDef(node.type)?.props ?? []) if (p.type === 'action' && node.props?.[p.key]?.kind === 'open') n++;
    (node.children ?? []).forEach(walk);
  };
  walk(root);
  return n;
}

/** One line on what a template holds: «3 blocchi · 1 gruppo · 2 collegamenti». */
export function summary(tpl) {
  const c = tpl.content ?? {};
  const parts = [t(`tpl.kind.${tpl.kind}`)];
  if (tpl.kind === 'fragment' || tpl.kind === 'schema') {
    parts.push(t('tpl.sum.blocks', { n: c.blocks?.length ?? 0 }));
    if (c.groups?.length) parts.push(t('tpl.sum.groups', { n: c.groups.length }));
    if (c.links?.length) parts.push(t('tpl.sum.links', { n: c.links.length }));
  } else if (tpl.kind === 'window' || tpl.kind === 'windowPart') {
    let n = 0;
    const walk = node => { n++; (node.children ?? []).forEach(walk); };
    if (tpl.kind === 'window' && c.root) (c.root.children ?? []).forEach(walk); else if (c.type) walk(c);
    parts.push(t('tpl.sum.components', { n }));
  } else if (tpl.kind === 'project') {
    parts.push(t(`ptype.${projectType(c.project)}`), t('tpl.sum.schemas', { n: Object.keys(c.schemas ?? {}).length }), t('tpl.sum.windows', { n: Object.keys(c.windows ?? {}).length }));
  }
  const files = Object.keys(tpl.resources ?? {}).length;
  if (files) parts.push(t('tpl.sum.files', { n: files }));
  return parts.join(' · ');
}

// ------------------------------------------------------------------ a .lstpl from elsewhere

/** A .lstpl opened (double click, Apri con): among the templates already, the window shows it; else it asks to add it. */
export async function openTemplateFile(studio, fileId) {
  await templates.refresh();
  if (templates.isInside(fileId)) { openTemplateManager(studio, fileId); return; }
  let tpl;
  try {
    tpl = await readTemplateFile(fileId);
  } catch (err) {
    await messageBox(studio.win, { icon: 'error', title: t('tpl.openFailed'), text: err.message });
    return;
  }
  const res = await messageBox(studio.win, {
    icon: 'template', title: t('tpl.addQ', { name: tpl.name }), text: `${summary(tpl)}${tpl.description ? `\n\n${tpl.description}` : ''}`,
    content: tpl.preview ? h('div', { class: 'ls-tpl-save' }, h('img', { class: 'ls-tpl-prev', src: tpl.preview, alt: '' })) : null,
    buttons: ['cancel', { value: 'ok', label: t('tpl.add'), primary: true }],
  });
  if (res !== 'ok') return;
  try {
    const id = await templates.import(fileId);
    openTemplateManager(studio, id);
  } catch (err) {
    await messageBox(studio.win, { icon: 'error', title: t('tpl.openFailed'), text: err.message });
  }
}

// ------------------------------------------------------------------ I miei template

let manager = null;

/** The window «I miei template» (one for the page); `select`: the template to show. */
export function openTemplateManager(studio, select = null) {
  if (manager && manager.win.el.isConnected) {
    if (select) manager.select(select);
    studio.openWindow(manager.win, 'logicstudio-templates');
    return manager;
  }
  manager = new TemplateManager(studio, select);
  studio.openWindow(manager.win, 'logicstudio-templates');
  return manager;
}

class TemplateManager {
  win;
  #studio; #side; #list; #detail;
  #filter = 'all';      // 'all' | a kind | 'cat:<name>'
  #selected = null;
  #off;

  constructor(studio, select) {
    this.#studio = studio;
    this.#selected = select;
    this.win = new Window({ title: t('tpl.manager'), subtitle: t('app.name'), icon: 'template', width: 860, height: 480, minWidth: 560, minHeight: 320 });
    this.#side = h('div', { class: 'ls-tm-side', role: 'listbox', 'aria-label': t('tpl.filters') });
    this.#list = h('div', { class: 'ls-tm-list' });
    this.#detail = h('div', { class: 'ls-tm-det' });
    const top = h('div', { class: 'ls-tm-top' },
      actionButton({ label: t('tpl.import'), icon: icon('download'), onClick: () => this.#import() }),
      actionButton({ label: t('tpl.showFolder'), icon: icon('folderOpen'), onClick: () => launch('files', { folder: templates.folder(true) }) }),
      h('span', { class: 'sp' }),
      actionButton({ label: t('menu.docs'), icon: icon('help'), onClick: () => studio.showDoc('ide/templates') }));
    this.win.body.append(h('div', { class: 'ls ls-tm' }, top, h('div', { class: 'ls-tm-main' }, this.#side, this.#list, this.#detail)));
    const onChange = () => this.render();
    templates.on('change', onChange);
    this.#off = () => templates.off('change', onChange);
    this.win.on('destroy', () => { this.#off(); if (manager === this) manager = null; });
    this.win.el.addEventListener('keydown', e => {
      if (e.key === 'Delete' && this.#selected && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) { e.preventDefault(); this.#remove(templates.get(this.#selected)); }
    });
    this.render();
    templates.refresh();
  }

  select(id) { this.#selected = id; this.#filter = 'all'; this.render(); }

  render() {
    const items = templates.items;
    const counts = kind => items.filter(it => it.kind === kind).length;
    const cats = templates.categories();
    const entry = (key, label, n) => h('button', {
      type: 'button', role: 'option', class: this.#filter === key ? 'on' : '', 'aria-selected': String(this.#filter === key),
      onclick: () => { this.#filter = key; this.render(); },
    }, h('span', {}, label), h('small', {}, String(n)));
    this.#side.replaceChildren(...[
      entry('all', t('tpl.all'), items.length),
      ...KINDS.filter(k => counts(k)).map(k => entry(k, t(`tpl.kinds.${k}`), counts(k))),
      cats.length ? h('div', { class: 'ls-tm-h' }, t('tpl.categories')) : null,
      ...cats.map(c => entry(`cat:${c}`, c, items.filter(it => it.category === c).length)),
    ].filter(Boolean));
    const shown = items.filter(it => this.#filter === 'all' || it.kind === this.#filter || this.#filter === `cat:${it.category}`);
    if (!shown.some(it => it.id === this.#selected)) this.#selected = shown[0]?.id ?? null;
    this.#list.replaceChildren(...(shown.length ? shown.map(it => this.#card(it)) : [h('p', { class: 'ls-empty' }, items.length ? t('tpl.noneHere') : t('tpl.none'))]));
    this.#renderDetail(templates.get(this.#selected));
  }

  #card(it) {
    const card = h('button', {
      type: 'button', class: `ls-tm-card${it.id === this.#selected ? ' on' : ''}${it.broken ? ' broken' : ''}`,
      onclick: () => { this.#selected = it.id; this.render(); },
      ondblclick: () => this.#use(it),
    },
    it.preview ? h('img', { class: 'ls-tpl-prev', src: it.preview, alt: '' }) : h('span', { class: 'ls-tpl-prev none' }, icon('template')),
    h('b', {}, it.name),
    h('small', {}, it.broken ? t('tpl.broken') : [t(`tpl.kind.${it.kind}`), it.runs ? t(`ptype.${it.runs}`) : null, it.category].filter(Boolean).join(' · ')));
    card.addEventListener('contextmenu', e => {
      e.preventDefault();
      this.#selected = it.id;
      this.render();
      openMenu(e.clientX, e.clientY, this.#menuItems(it));
    });
    return card;
  }

  #menuItems(it) {
    return [
      { label: t('tpl.use'), icon: 'plus', disabled: it.broken || !this.#canUse(it), action: () => this.#use(it) },
      '-',
      { label: t('explorer.rename'), icon: 'pencil', disabled: it.broken, action: () => this.#rename(it) },
      { label: t('tpl.editDescription'), icon: 'note', disabled: it.broken, action: () => this.#describe(it) },
      { label: t('tpl.moveTo'), icon: 'folder', action: () => this.#move(it) },
      { label: t('tpl.showFile'), icon: 'folderOpen', action: () => launch('files', { folder: fs.get(it.id)?.parent }) },
      '-',
      { label: t('explorer.remove'), icon: 'trash', danger: true, shortcut: 'Canc', action: () => this.#remove(it) },
    ];
  }

  #renderDetail(it) {
    if (!it) { this.#detail.replaceChildren(h('p', { class: 'ls-empty' }, t('tpl.pick'))); return; }
    const studio = this.#studio;
    const labelOf = name => { const p = (studio.catalog?.packages ?? []).find(x => x.name === name); return p ? studio.label(p) || name : name; };
    const uses = Object.entries(it.uses ?? {}).map(([name, v]) => `${labelOf(name)}${v ? ` ${v}` : ''}`).join(', ');
    const row = (k, v) => [h('span', {}, k), h('span', {}, v)];
    // replaceChildren writes null as the text «null»: the parts left out are filtered
    this.#detail.replaceChildren(...[
      it.preview ? h('img', { class: 'ls-tpl-prev big', src: it.preview, alt: '' }) : null,
      h('h4', {}, it.name),
      it.description ? h('p', { class: 'ls-hint' }, it.description) : null,
      h('div', { class: 'ls-tm-kv' },
        ...row(t('tpl.kindLabel'), it.broken ? t('tpl.broken') : t(`tpl.kind.${it.kind}`)),
        ...(it.runs ? row(t('ptype.label'), t(`ptype.${it.runs}`)) : []),
        ...row(t('tpl.category'), it.category ?? t('tpl.noCategory')),
        ...(uses ? row(t('tpl.uses'), uses) : []),
        ...(it.saved ? row(t('tpl.savedAt'), i18n.date(it.saved, { dateStyle: 'short', timeStyle: 'short' })) : []),
        ...row(t('tpl.file'), fs.tildePath?.(it.id) ?? fs.path(it.id))),
      h('div', { class: 'ls-tm-acts' },
        actionButton({ label: t('tpl.use'), icon: icon('plus'), primary: true, disabled: it.broken || !this.#canUse(it), onClick: () => this.#use(it) }),
        actionButton({ label: t('explorer.rename'), icon: icon('pencil'), disabled: it.broken, onClick: () => this.#rename(it) }),
        actionButton({ label: t('tpl.editDescription'), icon: icon('note'), disabled: it.broken, onClick: () => this.#describe(it) }),
        actionButton({ label: t('tpl.moveTo'), icon: icon('folder'), onClick: () => this.#move(it) }),
        actionButton({ label: t('explorer.remove'), icon: icon('trash'), danger: true, onClick: () => this.#remove(it) })),
      !this.#canUse(it) && !it.broken ? h('p', { class: 'ls-hint' }, t(`tpl.useHint.${it.kind}`)) : null,
    ].filter(Boolean));
  }

  /** Where a template goes when used from here: the editor in front (a schema or a window), a new project. */
  #canUse(it) {
    const kind = this.#studio.current?.kind;
    if (it.kind === 'project') return true;
    if (it.kind === 'fragment' || it.kind === 'schema') return kind === 'schema';
    return kind === 'window' && this.#studio.current?.view?.mode === 'design';
  }

  async #use(it) {
    if (!it || it.broken) return;
    const studio = this.#studio;
    if (it.kind === 'project') { await studio.newProject(it.id); return; }
    const view = studio.current?.view;
    if (!this.#canUse(it) || !view?.insertTemplate) return;
    await view.insertTemplate(it);
  }

  async #rename(it) {
    const res = await messageBox(this.win, {
      icon: 'pencil', title: t('explorer.rename'),
      fields: [{ name: 'name', label: t('tpl.name'), value: it.name, required: true, maxLength: 80 }],
      buttons: ['cancel', { value: 'ok', label: t('explorer.rename'), primary: true }],
      validate: v => { const other = templates.find(String(v.name).trim(), it.category); return other && other.id !== it.id ? t('tpl.nameTaken') : true; },
    });
    if (res?.button === 'ok') await this.#do(() => templates.update(it.id, { name: String(res.values.name) }));
  }

  async #describe(it) {
    const res = await messageBox(this.win, {
      icon: 'note', title: t('tpl.editDescription'),
      fields: [{ name: 'description', type: 'textarea', label: t('tpl.description'), value: it.description ?? '', maxLength: 500, rows: 4 }],
      buttons: ['cancel', { value: 'ok', label: t('common.save'), primary: true }],
    });
    if (res?.button === 'ok') await this.#do(() => templates.update(it.id, { description: String(res.values.description ?? '') }));
  }

  async #move(it) {
    const res = await messageBox(this.win, {
      icon: 'folder', title: t('tpl.moveTo'),
      fields: [{ name: 'category', label: t('tpl.category'), value: it.category ?? '', maxLength: 60, placeholder: t('tpl.noCategory'), suggestions: templates.categories(), pattern: /^[^/\\:*?"<>|]*$/, invalid: t('explorer.badName') }],
      buttons: ['cancel', { value: 'ok', label: t('common.ok'), primary: true }],
    });
    if (res?.button === 'ok') await this.#do(() => templates.move(it.id, String(res.values.category ?? '').trim() || null));
  }

  async #remove(it) {
    if (!it) return;
    const res = await messageBox(this.win, {
      icon: 'warning', title: t('tpl.removeQ', { name: it.name }), text: t('tpl.removeText'),
      buttons: ['cancel', { value: 'ok', label: t('explorer.remove'), danger: true }],
    });
    if (res === 'ok') await this.#do(() => templates.remove(it.id));
  }

  async #import() {
    const file = await pickFile(this.#studio.openWindow, { title: t('tpl.import'), exts: ['lstpl'] });
    if (!file) return;
    await this.#do(async () => { this.#selected = await templates.import(file.id ?? file); });
  }

  async #do(fn) {
    try { await fn(); } catch (err) { await messageBox(this.win, { icon: 'error', title: t('explorer.failed'), text: err.message }); }
    this.render();
  }
}
