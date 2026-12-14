/**
 * '@lilos/system': what system apps (installed from the official repository, run inside lilOS
 * without a sandbox) use of the system besides the SDK. They are built apart and import
 * '/host/system.js' and '/host/sdk.js', which hand them these same modules (see
 * scripts/host-shims.mjs and system.js). Change it with care: removing or renaming something
 * breaks the installed apps that use it.
 */
export { version } from '../package.json';
export { ACCENTS, DESK_COLORS, LASSO_OPTIONS, RETENTION_OPTIONS, UI_SCALES, accents, deskColors, lassoOptions, retentionOptions, uiScale } from './systemSettings.js';
export { SYSTEM_FOLDERS, DESK_NAME, SYSTEM_NAME, NETWORK_NAME } from './systemFs.js';
export { FOLDER_COLOR, itemIcon, itemBadges } from './desktop/itemIcons.js';
export { wallpaper, wallpaperInfo, setWallpaper, clearWallpaper, isWallpaperImage, WALLPAPER_EXTS } from './desktop/wallpaper.js';
export { revealOnDesk, bringToDesk, newWidgetOnDesk } from './desktop/reveal.js';
export { widgetFor } from './desktop/widgets.js';
export { FIXED_ITEMS as DESK_FIXED_ITEMS, isFixedShown, setFixedShown, setFixedShownEverywhere } from './desktop/fixedItems.js';
export { USER_PAGE_GROUPS, USER_PAGE_ITEMS, isUserPageShown, setUserPageShown } from './user/items.js';
export { LIMITS as WORKSPACE_LIMITS } from './workspaces/store.js';
export { describeWorkspace, onWorkspacesChange, workspaceManager } from './workspaces/info.js';
export { apps, registry, getApp, isInstalled, installedApps, launch } from './apps/registry.js';
export { fileApps, appFor, defaultAppFor, setAppFor, resetAppsFor, knownExtensions, openFile } from './apps/open.js';
export { handleCommand } from './apps/commands.js';
export { callEntrypoint, connectEntrypoint, entrypointsOf } from './apps/entrypoints.js';
export { filePreview, previewAppFor, PREVIEW_ENTRY } from './apps/filePreview.js';
export { controlPanels, loadControlPanel } from './apps/controlPanels.js';
export { fileThumbnail, canThumbnail } from './apps/thumbnails.js';
export { appActionEntries } from './apps/appActions.js';
export { appPipes } from './apps/pipes.js';
export { startup } from './apps/startup.js';
export { services } from './apps/services.js';
export { updateApps, requestRestart, restartSystem, updates } from './apps/updates.js';
export { executionMode, canChangeExecution } from './apps/packages/isolation.js';
export { describePermission, needsGrant, IMPLICIT_PERMISSIONS } from './apps/packages/permissions.js';
export { compareVersions } from './apps/packages/packages.js';
export { showAppProperties, showAppSecurity } from './apps/appProperties.js';
export { showProperties, nodeFacts } from './items/properties.js';
export { pickFile } from './apps/filePicker.js';
export { addTarget } from './items/targets.js';
export { links, linkEntry } from './items/links.js';
export { linkTo, canLinkOnDesk, addDeskLinks, openLink, openWebLink, findLinkTarget, locateLink } from './items/deskLinks.js';
export { markItem, dropZone, dragItems, movableInto, moveInto } from './items/itemDrag.js';
export { recordCreated, renameNode, moveNode, restoreNodes, removeNodes } from './items/fsHistory.js';
export { confirmRemove, confirmMenu, confirmPurge, confirmEmptyTrash, deleteLabel } from './items/confirmRemove.js';
export { tagDots, tagSubmenu, setTag } from './tags/tagUi.js';
export { sendKey } from './input/sendKey.js';
export { tray } from './taskbar/tray.js';
export { deskCorners } from './canvas/deskCorners.js';
export { automations } from './automation/index.js';
