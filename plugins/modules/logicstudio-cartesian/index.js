import { join } from 'node:path';

/**
 * Logic Studio, cartesian charts: registers components.js with the engine, which serves it to the
 * browser (lilOS and the IDE draw the windows of the projects with it). The drawing is the kind
 * 'cartesian' of the SDK's chart library (sdk/ui/charts.js), given to the components by LogicUI.
 */
let handle = null;

export default {
  async init(ctx) {
    ctx.provide('logicui.cartesian', { api: 1 });
    handle = await ctx.service('logicstudio').register({
      name: ctx.name, version: ctx.version,
      label: { en: 'Cartesian charts', it: 'Grafici cartesiani' },
      components: join(ctx.dir, 'components.js'),
      docs: join(ctx.dir, 'docs'),   // the documentation (docs/<lang>/…), shown in the IDE
    });
  },
  async stop() { handle?.unregister(); },
};
