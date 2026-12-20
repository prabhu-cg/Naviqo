export const SITE = {
  name: 'Naviqo',
  tagline: 'Structure. Design. Navigate.',
  summary: 'A visual navigation design platform: organise, explore and preview website navigation before you build it.',
  /** Add { label, href } entries only for profiles that actually exist. */
  social: [] as { label: string; href: string }[],
  updated: '20 December 2026',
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

/**
 * The contact address is kept in two pieces and joined only in the browser,
 * so it is not written in the pre-rendered pages. This deters simple
 * scrapers; it cannot hide the address from someone who uses the form.
 */
const EMAIL_PARTS = ['productsanddesigns', 'gmail.com'] as const;
export const contactEmail = () => EMAIL_PARTS.join('@');
