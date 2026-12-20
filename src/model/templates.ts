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
  /** `advanced` templates are part of the Pro plan (open to everyone while Pro is in preview). */
  tier?: 'free' | 'advanced';
  /** The kind of site the template suits. */
  industry?: string;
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
  {
    id: 'corporate',
    name: 'Corporate website',
    summary: 'Mega menu for a large company: about, solutions, investors and careers.',
    tier: 'advanced',
    industry: 'Corporate',
    pattern: 'mega',
    themeId: 'corporate',
    layout: { brand: 'Meridian Group', megaColumns: 3, alignment: 'start' },
    items: [
      {
        label: 'About',
        children: [
          {
            label: 'Company',
            isGroupHeading: true,
            children: [
              { label: 'Our story', url: '/about', description: 'How we got here' },
              { label: 'Leadership', url: '/about/leadership', description: 'The people who run the business' },
              { label: 'Locations', url: '/about/locations', icon: 'map-pin', description: 'Offices around the world' },
            ],
          },
          {
            label: 'Responsibility',
            isGroupHeading: true,
            children: [
              { label: 'Sustainability', url: '/sustainability', icon: 'leaf', description: 'Our targets and progress' },
              { label: 'Ethics and compliance', url: '/ethics', icon: 'shield-check' },
            ],
          },
          { label: 'Annual report', url: '/annual-report', featured: true, description: 'Results and outlook for the year' },
        ],
      },
      {
        label: 'Solutions',
        children: [
          {
            label: 'By industry',
            isGroupHeading: true,
            children: [
              { label: 'Financial services', url: '/solutions/finance', icon: 'landmark' },
              { label: 'Healthcare', url: '/solutions/healthcare', icon: 'health' },
              { label: 'Manufacturing', url: '/solutions/manufacturing', icon: 'factory' },
            ],
          },
          {
            label: 'By need',
            isGroupHeading: true,
            children: [
              { label: 'Cost reduction', url: '/solutions/cost', icon: 'percent' },
              { label: 'Risk and security', url: '/solutions/risk', icon: 'lock' },
            ],
          },
        ],
      },
      { label: 'Investors', url: '/investors', icon: 'trending-up' },
      { label: 'Newsroom', url: '/news', icon: 'newspaper' },
      { label: 'Careers', url: '/careers', icon: 'briefcase', badge: 'Hiring' },
      { label: 'Contact', url: '/contact' },
    ],
  },
  {
    id: 'editorial',
    name: 'Editorial and publishing',
    summary: 'Sections, topics and a subscribe call to action for a magazine or news site.',
    tier: 'advanced',
    industry: 'Publishing',
    pattern: 'horizontal',
    themeId: 'editorial',
    layout: { brand: 'The Weekly Ledger', alignment: 'center' },
    items: [
      { label: 'Latest', url: '/latest' },
      {
        label: 'News',
        children: [
          { label: 'Politics', url: '/news/politics' },
          { label: 'Business', url: '/news/business' },
          { label: 'Science', url: '/news/science' },
          { label: 'World', url: '/news/world' },
        ],
      },
      {
        label: 'Culture',
        children: [
          { label: 'Books', url: '/culture/books' },
          { label: 'Film and TV', url: '/culture/film' },
          { label: 'Music', url: '/culture/music' },
        ],
      },
      { label: 'Opinion', url: '/opinion' },
      { label: 'Podcasts', url: '/podcasts', icon: 'headphones' },
      { label: 'Newsletters', url: '/newsletters', icon: 'mail' },
      { label: 'Subscribe', url: '/subscribe', featured: true, badge: 'Offer' },
    ],
  },
  {
    id: 'portfolio',
    name: 'Portfolio',
    summary: 'A short top bar for a designer, photographer or studio.',
    tier: 'advanced',
    industry: 'Creative',
    pattern: 'horizontal',
    themeId: 'minimal',
    layout: { brand: 'Studio Alder', alignment: 'end', showDescriptions: false },
    items: [
      {
        label: 'Work',
        children: [
          { label: 'Branding', url: '/work/branding' },
          { label: 'Websites', url: '/work/websites' },
          { label: 'Illustration', url: '/work/illustration' },
        ],
      },
      { label: 'Services', url: '/services' },
      { label: 'Journal', url: '/journal' },
      { label: 'About', url: '/about' },
      { label: 'Contact', url: '/contact', icon: 'mail' },
    ],
  },
  {
    id: 'enterprise',
    name: 'Enterprise software',
    summary: 'Platform, solutions, customers and resources with a sales call to action.',
    tier: 'advanced',
    industry: 'Enterprise',
    pattern: 'mega',
    themeId: 'enterprise',
    layout: {
      brand: 'Axiom Cloud',
      megaColumns: 4,
      cta: { enabled: true, title: 'Talk to sales', text: 'Plan a rollout for your organisation.', label: 'Contact sales', url: '/contact-sales', image: '' },
    },
    items: [
      {
        label: 'Platform',
        children: [
          {
            label: 'Core',
            isGroupHeading: true,
            children: [
              { label: 'Data platform', url: '/platform/data', icon: 'database', description: 'One governed source of truth' },
              { label: 'Workflow engine', url: '/platform/workflow', icon: 'git-branch', description: 'Automate approvals and handoffs' },
              { label: 'Analytics', url: '/platform/analytics', icon: 'chart' },
            ],
          },
          {
            label: 'Security and control',
            isGroupHeading: true,
            children: [
              { label: 'Identity and access', url: '/platform/identity', icon: 'key' },
              { label: 'Audit and compliance', url: '/platform/compliance', icon: 'shield-check' },
              { label: 'Data residency', url: '/platform/residency', icon: 'globe' },
            ],
          },
          {
            label: 'Extend',
            isGroupHeading: true,
            children: [
              { label: 'APIs', url: '/developers/api', icon: 'code' },
              { label: 'Marketplace', url: '/marketplace', icon: 'puzzle' },
            ],
          },
        ],
      },
      {
        label: 'Solutions',
        children: [
          { label: 'Finance', url: '/solutions/finance', icon: 'wallet' },
          { label: 'Operations', url: '/solutions/operations', icon: 'cog' },
          { label: 'People', url: '/solutions/people', icon: 'users' },
          { label: 'IT', url: '/solutions/it', icon: 'server' },
        ],
      },
      { label: 'Customers', url: '/customers' },
      {
        label: 'Resources',
        children: [
          { label: 'Documentation', url: '/docs', icon: 'book' },
          { label: 'Trust centre', url: '/trust', icon: 'shield' },
          { label: 'Events', url: '/events', icon: 'calendar' },
        ],
      },
      { label: 'Pricing', url: '/pricing' },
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
