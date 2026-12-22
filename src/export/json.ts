import { resolveTokens } from '../theme/themes';
import type { Project } from '../model/types';
import { applyVariation, type ExportModel } from './model';
import type { ExportFile } from './types';
import { APP_VERSION } from '../model/types';

export const NAVIGATION_FORMAT = 'naviqo.navigation';

/** A framework-neutral description of the navigation, its responsive rules and its design tokens. */
export function generateJson(model: ExportModel, source: Project): ExportFile[] {
  const project = applyVariation(source, model.options.variationId);
  const document = {
    format: NAVIGATION_FORMAT,
    formatVersion: 1,
    generator: `Naviqo ${APP_VERSION}`,
    name: model.name,
    pattern: model.config.pattern,
    items: model.items,
    responsive: {
      breakpoints: model.config.breakpoints,
      phoneVariant: model.config.mobileVariant,
      note: 'Items list the screen sizes that show them under "show". Widths at or below breakpoints.mobile are phones; at or below breakpoints.tablet are tablets. Tablets and phones use the phone menu.',
    },
    layout: model.config,
    design: {
      theme: project.design.themeId,
      tokens: resolveTokens(project.design),
      cssVariables: model.vars,
    },
  };
  return [
    { path: 'navigation.json', content: `${JSON.stringify(document, null, 2)}\n` },
    ...model.assets,
    {
      path: 'README.md',
      content: `# ${model.name}: navigation data (JSON)

\`navigation.json\` is plain data you can feed to any framework or CMS.

| Field | Meaning |
|---|---|
| \`items\` | The navigation tree. Each item has a \`label\`, a safe \`href\`, \`children\`, and \`show\` flags for desktop, tablet and mobile. |
| \`items[].noLink\` | The item is a label without a link. |
| \`items[].href\` | Always http, https, mailto, tel, a path or an anchor. \`#\` means no destination was set. |
| \`responsive\` | Breakpoints and the phone menu style. |
| \`layout\` | Pattern and layout settings (mega menu columns, banner, call to action). |
| \`design\` | The resolved design tokens and the CSS variables built from them. |

The data does not depend on any framework. Images uploaded in Naviqo are in \`assets/images\`.
`,
    },
  ];
}
