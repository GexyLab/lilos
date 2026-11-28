import '@lilos/sdk/styles.css';
import './styles/canvas.css';
import './styles/desktop.css';
import './styles/taskbar.css';
import './styles/start-menu.css';
import './styles/open-with.css';
import './styles/workareas.css';
import './styles/workspaces.css';
import './styles/tags.css';
import './styles/items.css';
import './styles/packages.css';
import './styles/properties.css';
import './styles/user-page.css';
import './styles/notifications.css';
import './styles/transfers.css';
import './styles/schedule.css';

import './systemSettings.js';
import * as sdk from '@lilos/sdk';
import { bus, fs, settings, shortcuts, history, kernel } from '@lilos/sdk';
import * as systemApi from './systemApi.js';
import { watchSession } from './boot/boot.js';
import { setupFileSystem } from './systemFs.js';
import { setupTrash } from './systemTrash.js';
import { registerItemCommands } from './items/targets.js';
import { launch } from './apps/registry.js';
import { systemActions } from './notifications/card.js';
import { registerPackages, connectPackages } from './apps/packages/packages.js';
import { openFile, setChooser } from './apps/open.js';
import { createOpenWith } from './apps/openWith.js';
import { connectProperties } from './items/properties.js';
import { connectAppProperties } from './apps/appProperties.js';
import { Canvas } from './canvas/Canvas.js';
import { createHud } from './canvas/Hud.js';
import { mountDeskCorners } from './canvas/deskCorners.js';
import { Desktop } from './desktop/Desktop.js';
import { openLink, connectWebLinks } from './items/deskLinks.js';
import { preloadWallpaper, connectWallpaper } from './desktop/wallpaper.js';
import { Taskbar } from './taskbar/Taskbar.js';
import { UserPage } from './user/UserPage.js';
import { WindowManager } from './windows/WindowManager.js';
import { connectLauncher } from './apps/launcher.js';
import { connectUpdates, systemNotices } from './apps/updates.js';
import { connectStartup } from './apps/startup.js';
import { connectServices, onKernelEvent } from './apps/services.js';
import { connectNotifications } from './notifications/connect.js';
import { connectNet } from './net/connect.js';
import { connectPipes } from './apps/pipes.js';
import { connectSystemEvents } from './apps/systemEvents.js';
import { Workareas } from './workareas/Workareas.js';
import { setupHistory } from './systemHistory.js';
import { setupWorkspaces } from './workspaces/setup.js';
import { workspaceKey } from './workspaces/store.js';
import { Workspaces } from './workspaces/Workspaces.js';
import { notify } from './notifications/notify.js';
import { connectAutomation } from './automation/index.js';
import { connectSchedule } from './schedule/runner.js';
import { logicHost } from './logic/host.js';
import { connectDesktop } from './host/desktop.js';
import { connectFileDrops } from './items/itemDrag.js';
import { connectReveal } from './desktop/reveal.js';
import { connectLanguage } from './systemLanguage.js';

const { t } = sdk.locale.define('lilos:system', {
  en: { strings: { unsaved: 'Changes not saved: {error}. Retrying…', saved: 'Changes saved' } },
});

const root = document.getElementById('app');
watchSession();
watchSaving();
// lilOS's own texts in the user's language (its language pack) before anything is drawn
await sdk.locale.ready;
connectLanguage();
// What system apps import as /host/sdk.js and /host/system.js (scripts/host-shims.mjs)
globalThis.__lilosHost = Object.freeze({ sdk, system: systemApi });
// Installed apps first (with their translations): the workspaces show every app they find
await registerPackages();
// Their pipes (manifest contributes.pipes), before anything opens or reads a file
connectPipes();
// Shared folders first, then the workspaces (each with its own desk): fs then shows only the current one's.
// The wallpaper is read in between, while every desk is still visible: it may be on another workspace's
const fsState = setupFileSystem();
preloadWallpaper();
const state = setupWorkspaces(fsState);
setupTrash();
const space = state.list.find(w => w.id === state.current);
const key = part => workspaceKey(space.id, part);

const canvas = new Canvas(root, { key: key('camera') });
connectWallpaper(canvas);
mountDeskCorners(canvas);
const hud = createHud(canvas);
root.append(hud);
registerItemCommands();
const desktop = new Desktop(canvas, space.desk, key('desktop-layout'));
const taskbar = new Taskbar(root);
const wm = new WindowManager(canvas, taskbar);
wm.setWorkspace(space.id);   // before any window opens (workareas reopen theirs right away)
const launcher = connectLauncher(wm);
connectUpdates(wm, launcher);
new UserPage({ taskbar, wm });
setChooser(createOpenWith(wm));
connectProperties(wm);
connectAppProperties(wm);
const workareas = new Workareas({ canvas, desktop, wm, launcher, key: key('workareas') });
const workspaces = new Workspaces({ state, canvas, desktop, wm, launcher, workareas, taskbar });
taskbar.startMenu.connect({ workspaces, workareas });
connectReveal({ desktop, workspaces, workareas, canvas });
connectSystemEvents({ wm, workspaces });
// Automations: lilOS's actions, the apps' ones, the recorder, the user's .automata files
connectAutomation({ wm, desktop, workspaces, taskbar });
connectPackages({ desk: () => workspaces.current?.desk ?? null }).catch(err => console.error('[lilos] app:', err));
setupHistory({ root: desktop.history, activeWindow: () => wm.active });

// Up, then the user is in (what starts by itself: apps/startup.js). After the saved windows are
// back, so an app that opens by itself finds its window instead of opening a second one.
connectStartup();
connectNotifications({ bell: taskbar.notificationBell, wm }).catch(err => console.error('[lilos] notifiche:', err));
connectNet({ wm, button: taskbar.transfersButton });
connectSchedule({ wm });
// Logic Studio: the windows of the projects running in its engine (D88)
logicHost.connect({ wm });
// The kernel's settings changed (Control Panel, another admin): the limits of the files are read again.
// «Spazio quasi esaurito» opens Spazio di archiviazione
onKernelEvent('settings.change', d => sdk.kernelSettings?.changed(d));
systemActions.set('storage', () => launch('settings', { tab: 'storage', subtab: 'mine' }));
connectServices();
// Inside the program lilOS (not a browser): the icon's number, system notifications, devices
connectDesktop({ wm });
// Files and folders dragged in from the computer
connectFileDrops();
// Links to web sites: in NetWave Browser (its option «Apri in NetWave i siti web»)
connectWebLinks();
Promise.all([workspaces.ready, workareas.ready]).then(() => {
  bus.emit('system:ready', { at: Date.now() });
  bus.emit('user:login', { user: kernel.data?.user ?? null, workspace: workspaces.currentId ?? null });
  // How the last change of lilOS's version went (admins)
  systemNotices().catch(err => console.error('[lilos] aggiornamento di lilOS:', err));
});

// The desktop keeps the keyboard only while no window is focused
wm.on('focus', win => { desktop.keyboard = !win; });

settings.watch('snap', on => { desktop.snapToGrid = on; });
settings.watch('minimap', on => {
  hud.classList.toggle('no-minimap', !on);
  canvas.changed();
});

// Folders open in the File Manager (in a window of their own with newWindow: Ctrl + double click);
// files with their app (or the "Apri con" window); links what they point to
bus.on('item:open', node => {
  const newWindow = node?.newWindow === true;
  if (node?.type === 'folder') launch('files', { folder: node.id }, 'main', { newWindow });
  else if (node?.type === 'file') openFile(node);
  else if (node?.type === 'link') openLink(node, { newWindow });
});

if (import.meta.env.DEV) window.lilos = { bus, canvas, desktop, taskbar, wm, workareas, workspaces, settings, shortcuts, fs, history, kernel };

/** Tells when changes cannot reach the kernel (they are retried), and when they did after all. */
function watchSaving() {
  let failing = false;
  kernel.on('status', ({ saving, error }) => {
    if (error) {
      if (!failing) notify(t('unsaved', { error }), { level: 'error' });
      failing = true;
    } else if (!saving && failing) {
      notify(t('saved'), { level: 'success' });
      failing = false;
    }
  });
  addEventListener('beforeunload', e => { if (kernel.pending) e.preventDefault(); });
}
