import { ARTICLES } from './content/articles';

export interface Meta {
  path: string;
  title: string;
  description: string;
  noindex?: boolean;
}

export const META: Meta[] = [
  { path: '/', title: 'Naviqo — Visual navigation design tool for websites', description: 'Design, organise and preview website navigation visually. Build menus, mega menus and responsive navigation without code. Free to start.' },
  { path: '/features/', title: 'Features: visual navigation editor and mega menu builder — Naviqo', description: 'Form and visual editors, four navigation renderers, responsive preview, rule-based suggestions, checks, themes and JSON import and export.' },
  { path: '/how-it-works/', title: 'How it works: from website structure to menu design — Naviqo', description: 'Create a project, build your hierarchy, compare navigation patterns, preview interactions and save your work.' },
  { path: '/patterns/', title: 'Website navigation patterns: when to use each — Naviqo', description: 'Horizontal navigation, mega menus, sidebars and mobile menus explained, with live examples, limitations and responsive advice.' },
  { path: '/pricing/', title: 'Pricing: Free and Pro plans — Naviqo', description: 'What is free in Naviqo today, which Pro features are open during the preview, what is still planned, and how optional AI credits differ. Pro pricing is to be confirmed.' },
  { path: '/resources/', title: 'Resources: navigation UX and information architecture — Naviqo', description: 'Practical articles on website menu design, information architecture, mega menus, responsive navigation and accessibility.' },
  { path: '/about/', title: 'About Naviqo — a practical tool for better navigation decisions', description: 'Why Naviqo treats navigation as a matter of organising information, not just displaying links.' },
  { path: '/contact/', title: 'Contact — Naviqo', description: 'Send a question or feedback about Naviqo.' },
  { path: '/privacy/', title: 'Privacy Policy — Naviqo', description: 'How data is handled by the Naviqo website and application.' },
  { path: '/terms/', title: 'Terms of Service — Naviqo', description: 'Terms for using the Naviqo website and application.' },
  { path: '/cookies/', title: 'Cookie Policy — Naviqo', description: 'Naviqo sets no cookies. What it stores in your browser instead.' },
  ...ARTICLES.map((a) => ({ path: `/resources/${a.slug}/`, title: `${a.title} — Naviqo`, description: a.summary })),
  { path: '/404/', title: 'Page not found — Naviqo', description: 'That page does not exist.', noindex: true },
];

const normalise = (path: string) => (path.endsWith('/') ? path : `${path}/`);
export const metaFor = (path: string) => META.find((m) => m.path === normalise(path)) ?? META[META.length - 1];
