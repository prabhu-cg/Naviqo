/** Versioned JSON model shared by every editor, renderer and persistence layer. */
export const SCHEMA_VERSION = 3;
/** Application version written into exported files. */
export const APP_VERSION = '2.0.0';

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

export const SHADOWS = ['none', 'soft', 'strong', 'custom'] as const;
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
  // V1.1. Colours set to '' mean "work it out from the accent".
  letterSpacing: number;
  lineHeight: number;
  itemGap: number;
  panelPadding: number;
  shadowY: number;
  shadowBlur: number;
  shadowOpacity: number;
  hoverBackground: string;
  hoverText: string;
  focusColor: string;
  focusWidth: number;
  focusOffset: number;
  focusStyle: FocusStyle;
  activeColor: string;
  activeBackground: string;
  activeIndicator: ActiveIndicator;
  transitionMs: number;
  easing: Easing;
  headerHeight: number;
  headerPosition: HeaderPosition;
}

export const FOCUS_STYLES = ['ring', 'underline', 'none'] as const;
export type FocusStyle = (typeof FOCUS_STYLES)[number];
export const ACTIVE_INDICATORS = ['underline', 'pill', 'tint', 'none'] as const;
export type ActiveIndicator = (typeof ACTIVE_INDICATORS)[number];
export const EASINGS = ['ease-out', 'ease-in-out', 'linear', 'spring'] as const;
export type Easing = (typeof EASINGS)[number];
export const HEADER_POSITIONS = ['static', 'sticky', 'floating', 'hide', 'shrink', 'transparent'] as const;
export type HeaderPosition = (typeof HEADER_POSITIONS)[number];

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

export const ICON_PLACEMENTS = ['left', 'top', 'right'] as const;
export type IconPlacement = (typeof ICON_PLACEMENTS)[number];
export const MEGA_ITEM_STYLES = ['list', 'rich'] as const;
export type MegaItemStyle = (typeof MEGA_ITEM_STYLES)[number];
export const FEATURED_STYLES = ['list', 'cards'] as const;
export type FeaturedStyle = (typeof FEATURED_STYLES)[number];
export const IMAGE_POSITIONS = ['top', 'left', 'right', 'cover'] as const;
export type ImagePosition = (typeof IMAGE_POSITIONS)[number];

export interface Banner {
  enabled: boolean;
  title: string;
  text: string;
  label: string;
  url: string;
  image: string;
  position: 'top' | 'bottom';
  tone: 'accent' | 'neutral';
}

export interface MegaSettings {
  /** Relative weight of each of up to four columns. */
  widths: [number, number, number, number];
  asidePosition: 'right' | 'left';
  asideWidth: number;
  contentAlign: 'start' | 'center';
  /** Panel width in pixels when `megaWidth` is `content`. */
  maxWidth: number;
  itemStyle: MegaItemStyle;
  featuredStyle: FeaturedStyle;
  imagePosition: ImagePosition;
  /** Group ID → column (1-4). Unlisted groups are placed automatically. */
  placement: Record<string, number>;
  banner: Banner;
}

export interface Breakpoints {
  /** Widths at or below this show the tablet layout. */
  tablet: number;
  /** Widths at or below this show the mobile layout. */
  mobile: number;
}

export interface UtilitySubLink {
  id: string;
  label: string;
  url: string;
}

export interface UtilityLink extends UtilitySubLink {
  icon: string;
  /** When there are any, the entry is a menu (a language switcher, say) instead of a link. */
  links: UtilitySubLink[];
}

/** The thin strip above the main navigation: languages, sign in and the like. */
export interface UtilityNav {
  enabled: boolean;
  left: UtilityLink[];
  right: UtilityLink[];
}

export const MAX_UTILITY_LINKS = 8;
export const MAX_UTILITY_SUBLINKS = 30;

export interface LayoutSettings {
  /** Absent until someone turns it on. */
  utility?: UtilityNav;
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
  iconPlacement: IconPlacement;
  breakpoints: Breakpoints;
  mega: MegaSettings;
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
  /** V2.0: archived projects are hidden from the main list but never deleted. */
  archived: boolean;
  /** V2.0: short labels for finding projects again. */
  tags: string[];
  createdAt: string;
  updatedAt: string;
}
