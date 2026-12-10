import type { Pattern } from '../../model/types';

export interface PatternInfo {
  id: Pattern;
  template: string;
  name: string;
  short: string;
  what: string;
  capabilities: string[];
  use: string[];
  avoid: string[];
  benefits: string[];
  limits: string[];
  responsive: string;
  examples: string;
}

export const PATTERN_INFO: PatternInfo[] = [
  {
    id: 'horizontal', template: 'business', name: 'Horizontal navigation',
    short: 'For straightforward websites and primary navigation.',
    what: 'A single row of primary links across the top of the page, with dropdown menus for second-level items.',
    capabilities: ['Horizontal menu', 'Dropdown menus', 'Active and hover states', 'Click and keyboard interaction', 'Becomes a mobile menu on phones'],
    use: ['You have about seven or fewer primary destinations', 'Each has few or no sub-pages', 'Visitors should see every main choice at once'],
    avoid: ['The row would wrap or need tiny text', 'Sub-menus run three or more levels deep'],
    benefits: ['Familiar and quick to scan', 'Takes little vertical space'],
    limits: ['Room runs out quickly', 'Long labels crowd the row'],
    responsive: 'Check tablet widths, where labels often wrap first. On phones the row becomes your chosen mobile menu.',
    examples: 'Small business sites, portfolios, early-stage product sites.',
  },
  {
    id: 'mega', template: 'saas', name: 'Mega menu',
    short: 'For content-rich websites and complex structures.',
    what: 'A wide panel that opens from a primary item and shows grouped links side by side.',
    capabilities: ['Two to four columns', 'Group headings', 'Descriptions', 'Icons', 'Featured content', 'Call-to-action blocks'],
    use: ['A primary item holds many related pages', 'Those pages fall into clear groups', 'A short description helps people choose'],
    avoid: ['There are only a handful of links', 'You cannot name the groups plainly'],
    benefits: ['Lets people compare options at once', 'Room for context and a featured link'],
    limits: ['Heavy when content is thin', 'Poor grouping becomes very visible'],
    responsive: 'Columns do not survive on phones. The groups become nested levels, so their order and names matter even more.',
    examples: 'Software products, large retailers, universities.',
  },
  {
    id: 'sidebar', template: 'docs', name: 'Sidebar navigation',
    short: 'For applications, dashboards, documentation and information-heavy sites.',
    what: 'A persistent vertical list beside the content, with sections that expand to show deeper levels.',
    capabilities: ['Nested navigation', 'Collapsible groups', 'Active states', 'Hierarchy indicators', 'Collapsible sidebar rail'],
    use: ['The structure is deep', 'People move between related pages often', 'Knowing where you are matters'],
    avoid: ['The site is a short marketing site', 'Content needs the full page width'],
    benefits: ['Handles depth well', 'Keeps location visible', 'Grows without redesign'],
    limits: ['Uses horizontal space', 'Long trees need scrolling'],
    responsive: 'Collapse to a rail on tablets and switch to a drawer or accordion on phones.',
    examples: 'Documentation, help centres, web applications.',
  },
  {
    id: 'mobile', template: 'shop', name: 'Mobile navigation',
    short: 'For responsive mobile experiences.',
    what: 'A menu button that opens the navigation as a drawer, a full screen or an inline accordion.',
    capabilities: ['Drawer', 'Full screen', 'Accordion', 'Nested items with a back control', 'Touch-sized targets'],
    use: ['Screen width is limited', 'The structure has several levels', 'Most visitors use phones'],
    avoid: ['On wide screens where links could simply be visible'],
    benefits: ['Large, comfortable targets', 'Fits deep content'],
    limits: ['Hidden until opened', 'Drill-down hides sibling sections'],
    responsive: 'Choose a drawer for quick access, full screen for few important choices, and accordion when comparing sections helps.',
    examples: 'Online shops, mobile-first services, content sites.',
  },
];
