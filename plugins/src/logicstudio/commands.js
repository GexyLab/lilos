import { shortcuts } from '@lilos/sdk';
import { t } from './i18n.js';

/**
 * The commands of Logic Studio in the keyboard registry (SDK shortcuts, group «Logic Studio»): the
 * user changes their keys in Pannello di controllo → Usabilità → Scorciatoie, and the Ribbon of each
 * tab shows the keys chosen. They are registered once for all the IDE windows and run in the one
 * in front. Annulla and Ripeti stay with the IDE's own keys (Ctrl+Z, Ctrl+Y): lilOS has its own
 * Annulla in the registry, for the desk.
 */
export const CMD = {
  save: 'logicstudio.save',
  test: 'logicstudio.test',
  docs: 'logicstudio.docs',
  palette: 'logicstudio.palette',
};

const studios = new Set();
let off = null;

const front = () => [...studios].find(s => s.win.active) ?? null;

/** An IDE window joins (the first one registers the commands); returns the function that takes it out. */
export function attachStudio(studio) {
  studios.add(studio);
  off ??= register();
  return () => {
    studios.delete(studio);
    if (!studios.size) { off?.(); off = null; }
  };
}

function register() {
  const group = () => t('app.name');
  const cmd = (name, keys, run, when = () => true, extra = {}) => shortcuts.register({
    id: CMD[name], label: () => t(`cmd.${name}`), group, keys,
    when: () => { const s = front(); return !!s && when(s); },
    run: e => run(front(), e),
    ...extra,
  });
  const offs = [
    cmd('save', ['Ctrl+S'], s => s.saveAll(), s => !!s.ws, { whenEditing: true }),
    cmd('test', ['F5'], s => (s.runner.program ? s.runner.stop() : s.runner.test()), s => !!s.ws),
    cmd('docs', ['F1'], s => s.showDoc(s.docOfSelection())),
    cmd('palette', ['Ctrl+B'], s => s.togglePalette(), s => s.paletteInWindow, { whenEditing: true }),
  ];
  return () => offs.forEach(f => f());
}
