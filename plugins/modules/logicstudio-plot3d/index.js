import { join } from 'node:path';

/**
 * Logic Studio, 3D charts: registers components.js with the engine, which serves it to the browser
 * (lilOS and the IDE draw the windows of the projects with it). The drawing is the 3D kinds of the
 * SDK's chart library (sdk/ui/charts/plot3d.js), given to the components by LogicUI; the data comes
 * from blocks such as fn.grid, num.griddata, num.interpolate2 and sig.spectrogram.
 */
let handle = null;

export default {
  async init(ctx) {
    ctx.provide('logicui.plot3d', { api: 1 });
    handle = await ctx.service('logicstudio').register({
      name: ctx.name, version: ctx.version,
      label: { en: '3D charts', it: 'Grafici 3D' },
      components: join(ctx.dir, 'components.js'),
      docs: join(ctx.dir, 'docs'),   // the documentation (docs/<lang>/…), shown in the IDE
    });
  },
  async stop() { handle?.unregister(); },
};
