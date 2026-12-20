import type { NavigationConfig } from './types';

/** Placeholder so this template type-checks inside Naviqo. The export replaces this file with your settings. */
export const navigationConfig: NavigationConfig = {
  brand: 'Brand', pattern: 'horizontal', desktop: true, mobile: true, alignment: 'start', showIcons: true, showDescriptions: true,
  iconPlacement: 'left', megaColumns: 3, megaWidth: 'full', sidebarCollapsed: false, mobileVariant: 'drawer',
  breakpoints: { tablet: 1024, mobile: 640 },
  mega: {
    placement: {}, asidePosition: 'right', contentAlign: 'start', itemStyle: 'list', featuredStyle: 'list', imagePosition: 'top',
    banner: { enabled: false, title: '', text: '', label: '', url: '', image: '', position: 'bottom', tone: 'neutral' },
  },
  cta: { enabled: false, title: '', text: '', label: '', url: '', image: '' },
};
