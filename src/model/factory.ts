import { SCHEMA_VERSION, type Banner, type Breakpoints, type LayoutSettings, type MegaSettings, type NavItem, type Pattern, type Project, type ThemeId } from './types';

export function newId(prefix = 'id'): string {
  const random =
    globalThis.crypto?.randomUUID?.().replace(/-/g, '').slice(0, 16) ??
    Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
  return `${prefix}_${random}`;
}

export function createItem(partial: Partial<Omit<NavItem, 'id'>> = {}): NavItem {
  return {
    id: newId('item'),
    label: 'New item',
    description: '',
    url: '',
    linkType: 'internal',
    target: 'self',
    behaviour: 'link',
    icon: '',
    badge: '',
    image: '',
    featured: false,
    visibility: { desktop: true, tablet: true, mobile: true },
    isGroupHeading: false,
    children: [],
    ...partial,
  };
}

export const defaultBanner = (): Banner => ({
  enabled: false, title: '', text: '', label: '', url: '', image: '', position: 'bottom', tone: 'neutral',
});

export const defaultMega = (): MegaSettings => ({
  widths: [1, 1, 1, 1],
  asidePosition: 'right',
  asideWidth: 230,
  contentAlign: 'start',
  maxWidth: 640,
  itemStyle: 'list',
  featuredStyle: 'list',
  imagePosition: 'top',
  placement: {},
  banner: defaultBanner(),
});

export const defaultBreakpoints = (): Breakpoints => ({ tablet: 1024, mobile: 640 });

export function defaultLayout(): LayoutSettings {
  return {
    brand: 'Your brand',
    alignment: 'start',
    megaColumns: 3,
    megaWidth: 'full',
    showIcons: true,
    showDescriptions: true,
    sidebarCollapsed: false,
    mobileVariant: 'drawer',
    cta: { enabled: false, title: '', text: '', label: '', url: '', image: '' },
    iconPlacement: 'left',
    breakpoints: defaultBreakpoints(),
    mega: defaultMega(),
  };
}

export function createProject(input: {
  name: string;
  description?: string;
  pattern: Pattern;
  tree?: NavItem[];
  themeId?: ThemeId;
  layout?: Partial<LayoutSettings>;
}): Project {
  const now = new Date().toISOString();
  return {
    schemaVersion: SCHEMA_VERSION,
    id: newId('project'),
    name: input.name.trim() || 'Untitled navigation',
    description: input.description?.trim() ?? '',
    pattern: input.pattern,
    tree: input.tree ?? [],
    design: { themeId: input.themeId ?? 'minimal', overrides: {} },
    layout: { ...defaultLayout(), ...input.layout },
    variations: [],
    activeVariationId: null,
    archived: false,
    tags: [],
    createdAt: now,
    updatedAt: now,
  };
}
