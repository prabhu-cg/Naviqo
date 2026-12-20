export const SITE = {
  name: 'Naviqo',
  tagline: 'Structure. Design. Navigate.',
  summary: 'A visual navigation design platform: organise, explore and preview website navigation before you build it.',
  /** Add { label, href } entries only for profiles that actually exist. */
  social: [] as { label: string; href: string }[],
  updated: '20 December 2026',
  email: 'productsanddesigns@gmail.com',
};

/** The application is served from /app/ on the same site. */
export const APP_URL = `${import.meta.env.BASE_URL}app/`;
export const templateUrl = (id: string) => `${APP_URL}?template=${id}`;
export const asset = (path: string) => `${import.meta.env.BASE_URL}${path}`;

export const MAIN_NAV = [
  { to: '/features/', label: 'Features' },
  { to: '/how-it-works/', label: 'How It Works' },
  { to: '/patterns/', label: 'Patterns' },
  { to: '/pricing/', label: 'Pricing' },
  { to: '/resources/', label: 'Resources' },
];
