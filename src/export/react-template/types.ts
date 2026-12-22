/** Data shapes used by the navigation components. `navigation.data.ts` and `navigation.config.ts` are typed with these. */

export interface NavigationItem {
  /** Stable key, used for React keys, element IDs and mega menu column placement. */
  key: string;
  label: string;
  description: string;
  /** Always a safe URL: http, https, mailto, tel, a path or an anchor. `#` means "no destination yet". */
  href: string;
  /** True when the item is a plain label with no link. */
  noLink: boolean;
  /** True when the item has a link but no destination has been set. */
  placeholder: boolean;
  /** Open in a new tab. */
  blank: boolean;
  behaviour: 'link' | 'dropdown' | 'accordion';
  /** Icon name from `icons.tsx`, or an empty string. */
  icon: string;
  badge: string;
  /** Image URL for featured cards, or an empty string. */
  image: string;
  featured: boolean;
  /** A group heading inside a menu rather than a normal link. */
  heading: boolean;
  /** Which screen sizes show this item. */
  show: { desktop: boolean; tablet: boolean; mobile: boolean };
  children: NavigationItem[];
}

export interface PromoBanner {
  enabled: boolean;
  title: string;
  text: string;
  label: string;
  url: string;
  image: string;
  position: 'top' | 'bottom';
  tone: 'accent' | 'neutral';
}

export interface UtilitySubLink {
  key: string;
  label: string;
  href: string;
}

/** An entry in the utility bar. With `links` it is a menu, such as a language switcher. */
export interface UtilityEntry extends UtilitySubLink {
  icon: string;
  links: UtilitySubLink[];
}

export interface NavigationConfig {
  /** Set when the header reacts to scrolling. */
  headerBehaviour?: 'hide' | 'shrink' | 'transparent';
  utility?: { left: UtilityEntry[]; right: UtilityEntry[] };
  brand: string;
  /** The pattern used on wide screens. */
  pattern: 'horizontal' | 'mega' | 'sidebar';
  /** Whether the wide-screen and phone navigation were exported. */
  desktop: boolean;
  mobile: boolean;
  alignment: 'start' | 'center' | 'end';
  showIcons: boolean;
  showDescriptions: boolean;
  iconPlacement: 'left' | 'top' | 'right';
  megaColumns: 2 | 3 | 4;
  megaWidth: 'content' | 'full';
  sidebarCollapsed: boolean;
  mobileVariant: 'drawer' | 'fullscreen' | 'accordion';
  breakpoints: { tablet: number; mobile: number };
  mega: {
    /** Item key → column (1 to 4). */
    placement: Record<string, number>;
    asidePosition: 'left' | 'right';
    contentAlign: 'start' | 'center';
    itemStyle: 'list' | 'rich';
    featuredStyle: 'list' | 'cards';
    imagePosition: 'top' | 'left' | 'right' | 'cover';
    banner: PromoBanner;
  };
  cta: { enabled: boolean; title: string; text: string; label: string; url: string; image: string };
}
