/** Versioned JSON model shared by every editor, renderer and persistence layer. */
export const SCHEMA_VERSION = 1;

export const PATTERNS = ['horizontal', 'mega', 'sidebar', 'mobile'] as const;
export type Pattern = (typeof PATTERNS)[number];

export const PATTERN_LABELS: Record<Pattern, string> = {
  horizontal: 'Horizontal with dropdowns',
  mega: 'Mega menu',
  sidebar: 'Sidebar',
  mobile: 'Mobile navigation',
};

export const LINK_TYPES = ['internal', 'external', 'anchor', 'custom', 'none'] as const;
export type LinkType = (typeof LINK_TYPES)[number];

export const TARGETS = ['self', 'blank'] as const;
export type Target = (typeof TARGETS)[number];

export const BEHAVIOURS = ['link', 'dropdown', 'accordion'] as const;
export type Behaviour = (typeof BEHAVIOURS)[number];

export const VIEWPORTS = ['desktop', 'tablet', 'mobile'] as const;
export type Viewport = (typeof VIEWPORTS)[number];

export const MOBILE_VARIANTS = ['drawer', 'fullscreen', 'accordion'] as const;
export type MobileVariant = (typeof MOBILE_VARIANTS)[number];

export type Visibility = Record<Viewport, boolean>;

export interface NavItem {
  id: string;
  label: string;
  description: string;
  url: string;
  linkType: LinkType;
  target: Target;
  behaviour: Behaviour;
  icon: string;
  badge: string;
  image: string;
  featured: boolean;
  visibility: Visibility;
  isGroupHeading: boolean;
  children: NavItem[];
}

export const THEME_IDS = ['minimal', 'corporate', 'saas', 'editorial', 'ecommerce', 'enterprise'] as const;
export type ThemeId = (typeof THEME_IDS)[number];

export const FONTS = ['inter', 'manrope', 'serif', 'system'] as const;
export type FontChoice = (typeof FONTS)[number];

export const SHADOWS = ['none', 'soft', 'strong'] as const;
export type ShadowChoice = (typeof SHADOWS)[number];

export interface DesignTokens {
  background: string;
  text: string;
  accent: string;
  panelBackground: string;
  borderColor: string;
  font: FontChoice;
  fontSize: number;
  fontWeight: number;
  spacing: number;
  radius: number;
  borderWidth: number;
  shadow: ShadowChoice;
}

export interface DesignSettings {
  themeId: ThemeId;
  /** User changes layered on top of the theme. */
  overrides: Partial<DesignTokens>;
}

export interface Cta {
  enabled: boolean;
  title: string;
  text: string;
  label: string;
  url: string;
  image: string;
}

export interface LayoutSettings {
  brand: string;
  alignment: 'start' | 'center' | 'end';
  megaColumns: 2 | 3 | 4;
  /** `wide` is a retired value from earlier saves; it renders the same as `full`. */
  megaWidth: 'content' | 'wide' | 'full';
  showIcons: boolean;
  showDescriptions: boolean;
  sidebarCollapsed: boolean;
  mobileVariant: MobileVariant;
  cta: Cta;
}

/** A saved design option. Holds presentation only — never navigation content. */
export interface Variation {
  id: string;
  name: string;
  source: 'manual' | 'recommended';
  pattern: Pattern;
  design: DesignSettings;
  layout: LayoutSettings;
  createdAt: string;
}

export interface Project {
  schemaVersion: number;
  id: string;
  name: string;
  description: string;
  pattern: Pattern;
  tree: NavItem[];
  design: DesignSettings;
  layout: LayoutSettings;
  variations: Variation[];
  activeVariationId: string | null;
  createdAt: string;
  updatedAt: string;
}
