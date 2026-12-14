/**
 * The types of a project (D108): how it is meant to run, kept in the .lsproj as `app.runs`.
 *   'open'     App con finestre: its windows open from the menu, «Crea app» makes a lilOS app of it
 *   'service'  Servizio: no windows; «Attiva» runs it in the kernel, also with lilOS closed
 *   'cli'      Programma da riga di comando: arguments in, a value out (`lilos logic run FILE ARGS…`)
 * The type changes what a new project starts with, what «Crea app» does and what the IDE offers
 * first; the engine runs every project the same way. A value not known is read as 'open'.
 */
export const PROJECT_TYPES = Object.freeze(['open', 'service', 'cli']);
export const TYPE_ICONS = Object.freeze({ open: 'window', service: 'power', cli: 'terminal' });

/** The type of a project's data (or of a project template's content.project). */
export const projectType = data => (PROJECT_TYPES.includes(data?.app?.runs) ? data.app.runs : 'open');
