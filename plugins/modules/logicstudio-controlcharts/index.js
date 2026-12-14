import { join } from 'node:path';

/**
 * Logic Studio, control charts: registers components.js with the engine, which serves it to the
 * browser (lilOS and the IDE draw the windows of the projects with it). The drawing is the control
 * kinds of the SDK's chart library (sdk/ui/charts/control.js), given to the components by LogicUI;
 * the data comes from the blocks of logicstudio-control.
 */
let handle = null;

export default {
  async init(ctx) {
    ctx.provide('logicui.controlcharts', { api: 1 });
    handle = await ctx.service('logicstudio').register({
      name: ctx.name, version: ctx.version,
      label: { en: 'Control charts', it: 'Grafici dei controlli' },
      components: join(ctx.dir, 'components.js'),
      docs: join(ctx.dir, 'docs'),   // the documentation (docs/<lang>/…), shown in the IDE
    });
  },
  async stop() { handle?.unregister(); },
};
