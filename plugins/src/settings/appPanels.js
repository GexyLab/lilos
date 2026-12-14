import * as system from '@lilos/system';   // controlPanels: lilOS with contributes.controlPanel
import { t } from './i18n.js';

/**
 * The tabs apps add to the Control Panel (contributes.controlPanel, see lilOS's
 * src/apps/controlPanels.js): one per app, listed by name; the app's module loads only when its tab
 * is shown (or searched). The app's function gives the tab ({ label?, description?, subtabs |
 * sections, reload? }); reload() runs each time the tab is shown again. Each Control Panel window
 * has its own tabs (appPanelTabs once per window).
 */

export const isAppPanel = id => typeof id === 'string' && id.startsWith('app.');

/**
 * The group «Apps» with a tab per app (none: nothing, not even the group); the list's reload(id)
 * tells the app its tab is shown again.
 */
export function appPanelTabs({ rerender, openWindow }) {
  const made = new Map();   // app id → { tab } | { error } | { loading: true }
  const tabs = (system.controlPanels?.() ?? []).map(p => {
    const state = () => made.get(p.app);
    const ensure = () => {
      if (made.has(p.app)) return;
      made.set(p.app, { loading: true });
      system.loadControlPanel(p.app)
        .then(make => made.set(p.app, { tab: make({ rerender, openWindow }) ?? null }), err => made.set(p.app, { error: err.message }))
        .finally(rerender);
    };
    const note = () => {
      const s = state();
      return [{ rows: [{ label: s?.error ? t('appPanel.error') : s?.tab === null ? t('appPanel.empty') : t('appPanel.loading'), description: s?.error || undefined }] }];
    };
    return {
      id: `app.${p.app}`, icon: p.glyph,
      get label() { return state()?.tab?.label ?? p.name; },
      get description() { return state()?.tab?.description; },
      get subtabs() { ensure(); return state()?.tab?.subtabs; },
      get sections() { ensure(); const tab = state()?.tab; return tab?.subtabs ? undefined : tab?.sections ?? note; },
    };
  });
  const list = tabs.length ? [{ get group() { return t('appPanel.group'); } }, ...tabs] : [];
  list.reload = id => {
    const tab = made.get(String(id).slice(4))?.tab;
    try { tab?.reload?.(); } catch { /* the app's */ }
  };
  return list;
}
