import { createItem, createProject } from './factory';
import type { LayoutSettings, NavItem, Pattern, Project, ThemeId } from './types';

type Spec = Partial<Omit<NavItem, 'id' | 'children'>> & { label: string; children?: Spec[] };

function build(specs: Spec[]): NavItem[] {
  return specs.map(({ children, ...rest }) => {
    const kids = build(children ?? []);
    return createItem({
      behaviour: kids.length ? 'dropdown' : 'link',
      linkType: kids.length && !rest.url ? 'none' : 'internal',
      ...rest,
      children: kids,
    });
  });
}

export interface Template {
  id: string;
  name: string;
  summary: string;
  pattern: Pattern;
  themeId: ThemeId;
  layout: Partial<LayoutSettings>;
  items: Spec[];
}

export const TEMPLATES: Template[] = [
  {
    id: 'blank',
    name: 'Blank canvas',
    summary: 'Start with nothing and add your own items.',
    pattern: 'horizontal',
    themeId: 'minimal',
    layout: {},
    items: [],
  },
  {
    id: 'business',
    name: 'Small business site',
    summary: 'Simple top bar with one services dropdown.',
    pattern: 'horizontal',
    themeId: 'corporate',
    layout: { brand: 'Harbour & Co', alignment: 'end' },
    items: [
      { label: 'Home', url: '/' },
      {
        label: 'Services',
        children: [
          { label: 'Consulting', url: '/services/consulting', description: 'Advice for growing teams' },
          { label: 'Workshops', url: '/services/workshops', description: 'Hands-on training days' },
          { label: 'Support', url: '/services/support', description: 'Ongoing help when you need it' },
        ],
      },
      { label: 'About', url: '/about' },
      { label: 'Journal', url: '/journal' },
      { label: 'Contact', url: '/contact' },
    ],
  },
  {
    id: 'saas',
    name: 'SaaS product',
    summary: 'Mega menu with groups, descriptions and a featured area.',
    pattern: 'mega',
    themeId: 'saas',
    layout: {
      brand: 'Northwind',
      cta: {
        enabled: true,
        title: 'See it in action',
        text: 'A ten-minute tour of the platform.',
        label: 'Watch the demo',
        url: '/demo',
        image: '',
      },
    },
    items: [
      {
        label: 'Product',
        children: [
          {
            label: 'Platform',
            isGroupHeading: true,
            children: [
              { label: 'Analytics', url: '/analytics', icon: 'chart', description: 'Understand usage at a glance' },
              { label: 'Automation', url: '/automation', icon: 'zap', description: 'Remove repetitive work', badge: 'New' },
              { label: 'Integrations', url: '/integrations', icon: 'plug', description: 'Connect your stack' },
            ],
          },
          {
            label: 'Trust',
            isGroupHeading: true,
            children: [
              { label: 'Security', url: '/security', icon: 'shield', description: 'How we protect data' },
              { label: 'Status', url: 'https://status.example.com', linkType: 'external', target: 'blank', icon: 'globe', description: 'Live service health' },
            ],
          },
          { label: 'Release notes', url: '/releases', featured: true, description: 'What shipped this month' },
        ],
      },
      {
        label: 'Solutions',
        children: [
          { label: 'For startups', url: '/startups', icon: 'rocket', description: 'Move quickly from day one' },
          { label: 'For enterprise', url: '/enterprise', icon: 'building', description: 'Governance at scale' },
        ],
      },
      { label: 'Pricing', url: '/pricing' },
      { label: 'Docs', url: '/docs' },
    ],
  },
  {
    id: 'docs',
    name: 'Documentation',
    summary: 'Deeply nested sidebar for help centres and docs.',
    pattern: 'sidebar',
    themeId: 'enterprise',
    layout: { brand: 'Atlas Docs' },
    items: [
      { label: 'Overview', url: '/docs', icon: 'home' },
      {
        label: 'Getting started',
        behaviour: 'accordion',
        icon: 'rocket',
        children: [
          { label: 'Installation', url: '/docs/install' },
          {
            label: 'Configuration',
            behaviour: 'accordion',
            children: [
              { label: 'Environment', url: '/docs/config/env' },
              { label: 'Options', url: '/docs/config/options' },
            ],
          },
        ],
      },
      {
        label: 'Guides',
        behaviour: 'accordion',
        icon: 'book',
        children: [
          { label: 'Authentication', url: '/docs/guides/auth' },
          { label: 'Deployment', url: '/docs/guides/deploy' },
        ],
      },
      { label: 'API reference', url: '/docs/api', icon: 'code' },
      { label: 'Changelog', url: '#changelog', linkType: 'anchor', icon: 'clock' },
    ],
  },
  {
    id: 'shop',
    name: 'Online shop',
    summary: 'Mobile-first drawer with category drill-down.',
    pattern: 'mobile',
    themeId: 'ecommerce',
    layout: { brand: 'Fern Market', mobileVariant: 'drawer' },
    items: [
      { label: 'New in', url: '/new', badge: 'New', icon: 'star' },
      {
        label: 'Shop',
        icon: 'cart',
        children: [
          { label: 'Kitchen', url: '/shop/kitchen', children: [{ label: 'Cookware', url: '/shop/cookware' }, { label: 'Tableware', url: '/shop/tableware' }] },
          { label: 'Living', url: '/shop/living' },
          { label: 'Garden', url: '/shop/garden' },
        ],
      },
      { label: 'Sale', url: '/sale', featured: true },
      { label: 'Help', url: '/help', icon: 'help' },
      { label: 'Account', url: '/account', icon: 'user' },
    ],
  },
];

export function projectFromTemplate(templateId: string, input: { name?: string; description?: string; pattern?: Pattern } = {}): Project {
  const template = TEMPLATES.find((t) => t.id === templateId) ?? TEMPLATES[0];
  return createProject({
    name: input.name?.trim() || (template.id === 'blank' ? 'Untitled navigation' : template.name),
    description: input.description,
    pattern: input.pattern ?? template.pattern,
    themeId: template.themeId,
    layout: template.layout,
    tree: build(template.items),
  });
}
