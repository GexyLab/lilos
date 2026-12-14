import { kernel } from '@lilos/sdk';
import { installedApps, getApp, isInstalled } from './registry.js';
import { entrypointsOf } from './entrypoints.js';

/**
 * Tabs of the Control Panel made by apps (manifest contributes.controlPanel, system apps only):
 *
 *   contributes: { controlPanel: { entry: 'panel', admin?: true } }
 *   entrypoints: { panel: { kind: 'panel' } }
 *
 * The entry point is the export with its name of the app's module (as a system app's other entry
 * points): a function ({ rerender, openWindow }) → the tab, in the format of the SDK's
 * SettingsView ({ label?, description?, subtabs: [{ id, label, sections }] } or { sections }), plus
 * an optional reload() the Control Panel calls each time the tab is shown; null when the app has
 * nothing to show now. The Control Panel loads the module only when the tab is opened.
 * `admin`: the tab is for administrators only.
 */

/** The apps with a tab of their own: [{ app, name, glyph, color, admin }], by name. */
export function controlPanels() {
  const admin = kernel.user?.role === 'admin';
  return installedApps()
    .filter(app => app.trusted && panelEntry(app))
    .map(app => ({ app: app.id, name: app.name, glyph: app.glyph, color: app.color, admin: app.package.manifest.contributes.controlPanel.admin === true }))
    .filter(p => !p.admin || admin)
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** The entry point of an app's tab, or null. */
function panelEntry(app) {
  const entry = app.package?.manifest?.contributes?.controlPanel?.entry;
  return typeof entry === 'string' && entrypointsOf(app)[entry]?.kind === 'panel' ? entry : null;
}

/** The function that makes the app's tab (see above). */
export async function loadControlPanel(appId) {
  const app = getApp(appId);
  const entry = app && isInstalled(appId) && app.trusted ? panelEntry(app) : null;
  if (!entry) throw new Error(`${appId}: no panel for the Control Panel`);
  const mod = await app.load();
  if (typeof mod[entry] !== 'function') throw new Error(`${appId}: the module does not export ${entry}`);
  return mod[entry];
}
