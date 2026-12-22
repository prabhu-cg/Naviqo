import { buildCss } from './css';
import { camel, type SvgNode } from './icons';
import type { ExportModel } from './model';
import type { ExportFile } from './types';

/** Real, type-checked source files that ship in every React export. */
const SOURCES = import.meta.glob('./react-template/*.{ts,tsx}', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const source = (name: string) => {
  const text = SOURCES[`./react-template/${name}`];
  if (text === undefined) throw new Error(`Missing export template ${name}.`);
  return text;
};

const COMMON = ['types.ts', 'utils.ts', 'context.ts', 'hooks.ts', 'NavLink.tsx', 'Utility.tsx'];
const PATTERN_FILES = { horizontal: ['TopBar.tsx', 'DropdownPanel.tsx'], mega: ['TopBar.tsx', 'MegaPanel.tsx'], sidebar: ['Sidebar.tsx'] } as const;
export const IMAGE_BASE_REACT = '/navigation-assets/';

const json = (value: unknown) => JSON.stringify(value, null, 2);

function iconsSource(icons: Record<string, SvgNode[]>): string {
  const data = Object.fromEntries(
    Object.entries(icons).map(([name, nodes]) => [name, nodes.map(([tag, attrs]) => [tag, Object.fromEntries(Object.entries(attrs).map(([k, v]) => [camel(k), v]))])]),
  );
  const text = source('icons.tsx');
  const marker = '/* @naviqo-icons */ {}';
  if (!text.includes(marker)) throw new Error('The icons template has lost its marker.');
  return text.replace(marker, json(data));
}

function navigationComponent(model: ExportModel): string {
  const { options, config } = model;
  const imports: string[] = [
    "import { useId, useMemo } from 'react';",
    "import { makeIsCurrent, NavigationContext, useCurrentPlace } from './context';",
    "import { navigationConfig } from './navigation.config';",
    "import { navigationItems } from './navigation.data';",
    "import type { NavigationConfig, NavigationItem } from './types';",
  ];
  const utils: string[] = [];
  let desktop = '';
  if (options.desktop) {
    if (config.pattern === 'sidebar') {
      imports.push("import { Sidebar } from './Sidebar';");
      desktop = '<Sidebar items={wide} />';
    } else {
      imports.push("import { TopBar } from './TopBar';");
      if (config.pattern === 'mega') {
        imports.push("import { MegaPanel } from './MegaPanel';");
        desktop = '<TopBar items={wide} kind="mega" renderPanel={(item, close) => <MegaPanel item={item} close={close} />} />';
      } else {
        imports.push("import { DropdownPanel } from './DropdownPanel';");
        desktop = '<TopBar items={wide} kind="horizontal" renderPanel={(item, close) => <DropdownPanel items={item.children} close={close} />} />';
      }
    }
    utils.push('forWide');
  }
  if (options.mobile) {
    imports.push("import { MobileMenu } from './MobileMenu';");
    utils.push('forPhone');
  }
  imports.push(`import { ${utils.join(', ')} } from './utils';`, "import './navigation.css';");

  return `'use client';

${imports.join('\n')}

export interface NavigationProps {
  /** The navigation tree. Defaults to the data exported from Naviqo (navigation.data.ts). */
  items?: NavigationItem[];
  /** Layout and behaviour settings. Defaults to navigation.config.ts. */
  config?: NavigationConfig;
  /** The current page, such as "/pricing" from your router. Without it, the browser address is used. */
  currentPath?: string;
}

export function Navigation({ items = navigationItems, config = navigationConfig, currentPath }: NavigationProps) {
  const uid = useId();
  const place = useCurrentPlace(currentPath);
  const value = useMemo(() => ({ config, uid, isCurrent: makeIsCurrent(place) }), [config, uid, place]);
${options.desktop ? '  const wide = useMemo(() => forWide(items), [items]);\n' : ''}${options.mobile ? '  const phone = useMemo(() => forPhone(items), [items]);\n' : ''}
  return (
    <NavigationContext.Provider value={value}>
      <div className="nv-root">
        <div className="nv-scope" data-icons={config.iconPlacement}>
${options.desktop ? `          <div className="nv-desktop">${desktop}</div>\n` : ''}${options.mobile ? '          <div className="nv-phone"><MobileMenu items={phone} /></div>\n' : ''}        </div>
      </div>
    </NavigationContext.Provider>
  );
}
`;
}

export function generateReact(model: ExportModel, icons: Record<string, SvgNode[]>): ExportFile[] {
  const { options, config } = model;
  const dir = 'src/navigation';
  const files: ExportFile[] = [];
  const add = (path: string, content: string | Uint8Array) => files.push({ path, content });

  const parts = [...COMMON, ...(options.desktop ? PATTERN_FILES[config.pattern] : []), ...(options.mobile ? ['MobileMenu.tsx'] : [])];
  for (const name of new Set(parts)) add(`${dir}/${name}`, source(name));
  add(`${dir}/icons.tsx`, iconsSource(icons));
  add(`${dir}/Navigation.tsx`, navigationComponent(model));
  add(`${dir}/navigation.data.ts`, `import type { NavigationItem } from './types';\n\n/** Your navigation. Edit labels and links here, or pass your own \`items\` to <Navigation>. */\nexport const navigationItems: NavigationItem[] = ${json(model.items)};\n`);
  add(`${dir}/navigation.config.ts`, `import type { NavigationConfig } from './types';\n\n/** Layout and behaviour settings from Naviqo. */\nexport const navigationConfig: NavigationConfig = ${json(config)};\n`);
  add(`${dir}/navigation.css`, buildCss(model));
  add(`${dir}/index.ts`, `export { Navigation } from './Navigation';\nexport type { NavigationProps } from './Navigation';\nexport type { NavigationConfig, NavigationItem } from './types';\nexport { navigationConfig } from './navigation.config';\nexport { navigationItems } from './navigation.data';\n`);

  const sidebar = options.desktop && config.pattern === 'sidebar';
  add('example/App.tsx', `import { Navigation } from '../src/navigation';

/** A minimal page using the exported navigation. */
export default function App() {
  return (
    <>
      <a href="#main" className="skip-link">Skip to content</a>
${sidebar ? '      <div style={{ display: \'flex\', minHeight: \'100vh\' }}>\n        <Navigation />\n        <main id="main" tabIndex={-1} style={{ flex: 1, padding: 24 }}>\n          <h1>' : '      <Navigation />\n      <main id="main" tabIndex={-1} style={{ padding: 24 }}>\n        <h1>'}${model.name.replace(/[{}<>]/g, '')}</h1>
        <p>Replace this with your page.</p>
      </main>${sidebar ? '\n      </div>' : ''}
    </>
  );
}
`);
  for (const asset of model.assets) add(`public/${asset.path}`, asset.content);
  add('README.md', `# ${model.name}: navigation (React + TypeScript)

Generated by Naviqo. The folder \`src/navigation\` is self-contained: copy it into your project.

## Requirements

React 18 or newer (the components use \`useId\`) and TypeScript. No other dependencies and no icon library. Your bundler must import \`.css\` files (Vite, Next.js and Create React App all do).

## Setup

1. Copy \`src/navigation\` into your app's \`src\` folder.${model.assets.length ? `\n2. Copy \`public/navigation-assets\` into your \`public\` folder so the images load from \`${IMAGE_BASE_REACT}\`.\n3.` : '\n2.'} Render the component where the navigation should appear:

\`\`\`tsx
import { Navigation } from './navigation';

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Navigation currentPath={router.pathname /* optional: your router's current path */} />
      <main id="main">{children}</main>
    </>
  );
}
\`\`\`

\`example/App.tsx\` shows a complete page.

## Folder layout

| File | Purpose |
|---|---|
| \`Navigation.tsx\` | The component you render. Chooses the ${config.pattern} layout${options.mobile ? ' and the phone menu' : ''}. |
| \`navigation.data.ts\` | Your items. Typed with \`NavigationItem\`. |
| \`navigation.config.ts\` | Layout and behaviour settings. Typed with \`NavigationConfig\`. |
| \`navigation.css\` | Styles. ${options.css === 'variables' ? 'Design tokens are CSS custom properties at the top.' : 'Design values are written into the rules.'} Class names start with \`nv-\`. |
| \`types.ts\` | The data types. |
| \`icons.tsx\` | Only the icons this navigation uses, as inline SVG. |
| \`hooks.ts\`, \`context.ts\`, \`utils.ts\`, \`NavLink.tsx\` | Shared behaviour. |
| ${[...(options.desktop ? PATTERN_FILES[config.pattern] : []), ...(options.mobile ? ['MobileMenu.tsx'] : [])].map((f) => `\`${f}\``).join(', ')} | The ${config.pattern}${options.mobile ? ' and phone' : ''} layouts. |

## Props

- \`items\`: the navigation tree (defaults to \`navigation.data.ts\`).
- \`config\`: settings (defaults to \`navigation.config.ts\`).
- \`currentPath\`: the page being viewed, for \`aria-current\`. Without it the component reads \`window.location\`, which does not follow client-side route changes.

## Accessibility

Menus are labelled \`nav\` landmarks. Submenu buttons use \`aria-expanded\` and \`aria-controls\`. Tab and Shift+Tab move through links; Enter or Space opens a submenu; Arrow keys move between top-level items and inside an open menu; Escape closes and returns focus to the button. The phone drawer is a modal dialog that moves focus in, keeps it inside and returns it on close. Animations stop when the visitor prefers reduced motion.

## Notes

${config.headerBehaviour === 'transparent' ? '- The transparent header sits over the top of your page, so start the page with a picture or banner.\n' : ''}- Fonts are not bundled. Load the font family used in \`navigation.css\` or change it.
- Links are written as safe URLs. A link set to \`#\` had no destination in Naviqo.
- The compact menu is used at ${config.breakpoints.tablet}px and below; items can differ between tablet and phone (${config.breakpoints.mobile}px and below). The sizes are in \`navigation.css\`.
- With Next.js, \`Navigation.tsx\` already starts with \`'use client'\`.
`);
  return files;
}
