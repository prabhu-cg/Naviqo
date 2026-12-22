export interface Article {
  slug: string;
  category: string;
  title: string;
  summary: string;
  sections: { heading: string; paragraphs?: string[]; list?: string[] }[];
}

export const CATEGORIES = [
  'Navigation design guides', 'Information architecture', 'Mega menu design', 'Responsive navigation',
  'Accessibility', 'UX best practices', 'Product updates',
];

export const ARTICLES: Article[] = [
  {
    slug: 'choosing-a-navigation-pattern', category: 'Navigation design guides', title: 'Choosing a navigation pattern',
    summary: 'Start from the shape of your content, not from the look you like.',
    sections: [
      { heading: 'Count before you design', paragraphs: ['Write down every page a visitor might need. Count how many belong at the top level and how many levels sit beneath them. These two numbers narrow the choice more than taste does.'] },
      { heading: 'A rough guide', list: ['Few primary items and little depth: a horizontal bar is usually enough.', 'A few primary items with many related pages: consider a mega menu.', 'Deep, related content people move between: consider a sidebar.', 'Phones: plan a mobile menu whichever desktop pattern you choose.'] },
      { heading: 'Then test it', paragraphs: ['A guide is a starting point. Ask a few people to find specific pages and watch where they hesitate.'] },
    ],
  },
  {
    slug: 'grouping-pages', category: 'Information architecture', title: 'Grouping pages people can predict',
    summary: 'A good group lets someone guess what is inside before opening it.',
    sections: [
      { heading: 'Group by what people want to do', paragraphs: ['Internal team names rarely mean anything to visitors. Group pages by the task or question they answer, and name the group with the words visitors would use.'] },
      { heading: 'Signs a group is not working', list: ['Its name could describe almost anything, such as “Resources” holding unrelated pages.', 'One page could reasonably sit in two groups.', 'A group has a single child.'] },
      { heading: 'A quick check', paragraphs: ['Write each page on its own card and ask someone to sort them. Where their piles differ from your menu, look again.'] },
    ],
  },
  {
    slug: 'mega-menus-that-scan', category: 'Mega menu design', title: 'Mega menus that can be scanned',
    summary: 'Columns help only when each one has a clear job.',
    sections: [
      { heading: 'Give every column a heading', paragraphs: ['Headings let people skip whole columns. Keep them short and parallel: all tasks, or all audiences, not a mix.'] },
      { heading: 'Keep descriptions short', paragraphs: ['One line is enough to tell two similar links apart. If a link needs a paragraph, the label is probably wrong.'] },
      { heading: 'Restrain the feature area', paragraphs: ['A featured link or call to action should not outshout the navigation it sits in.'] },
    ],
  },
  {
    slug: 'planning-for-phones', category: 'Responsive navigation', title: 'Planning navigation for phones',
    summary: 'The desktop menu is not automatically a good phone menu.',
    sections: [
      { heading: 'Pick a style on purpose', list: ['Drawer: quick to open and close, keeps the page in view.', 'Full screen: room for a few important choices.', 'Accordion: sections stay visible while one is open.'] },
      { heading: 'Make levels obvious', paragraphs: ['When a tap moves down a level, offer a clear way back and show the name of the section you are in.'] },
      { heading: 'Size for thumbs', paragraphs: ['Give each row a comfortable height and avoid placing two small targets side by side.'] },
    ],
  },
  {
    slug: 'keyboard-friendly-menus', category: 'Accessibility', title: 'Menus that work from a keyboard',
    summary: 'A short list of behaviours to check before launch.',
    sections: [
      { heading: 'Check these', list: ['Every menu can be opened without a mouse.', 'Escape closes an open menu and returns focus to its trigger.', 'Focus is always visible.', 'Triggers report whether they are expanded.', 'Opening an overlay moves focus into it; closing it returns focus.', 'Motion respects the reduced-motion setting.'] },
      { heading: 'Automated checks are not enough', paragraphs: ['Tools can catch missing labels and low contrast. Only trying the menu with a keyboard and a screen reader shows whether it is usable.'] },
    ],
  },
  {
    slug: 'writing-menu-labels', category: 'UX best practices', title: 'Writing menu labels',
    summary: 'Plain words beat clever ones.',
    sections: [
      { heading: 'Name the destination', paragraphs: ['A label is a promise about what comes next. “Pricing” keeps it. “Get going” does not say where you will land.'] },
      { heading: 'Keep siblings distinct', paragraphs: ['If two links in the same menu could be confused, rename one or merge the pages.'] },
      { heading: 'Be consistent', paragraphs: ['Choose one style, nouns or verbs, for items at the same level.'] },
    ],
  },
  {
    slug: 'naviqo-1-0', category: 'Product updates', title: 'What is in Naviqo 1.0',
    summary: 'The first release, and what it does not do yet.',
    sections: [
      { heading: 'Included', list: ['Horizontal, mega menu, sidebar and mobile patterns.', 'Form and visual editors on one structure.', 'Desktop, tablet and mobile preview.', 'Six themes, rule-based recommendations and basic accessibility checks.', 'JSON import and export, saved in your browser.'] },
      { heading: 'Not included', paragraphs: ['There is no code export, account, cloud sync, shareable link or AI feature in this release.'] },
    ],
  },
  {
    slug: 'header-and-utility-bar', category: 'Product updates', title: 'New: a utility bar and headers that react to scrolling',
    summary: 'Three more header positions, an optional utility bar, help beside the settings and a simpler tablet menu.',
    sections: [
      { heading: 'Header', list: ['Three new positions: hide on scroll, shrink on scroll, and transparent over a hero picture. They apply on desktop.', 'A transparent header needs a picture or banner at the top of your page.', 'An optional utility bar holds links, a language menu and sign in. It moves with the header.'] },
      { heading: 'Menus and design', list: ['Tablets now use the same compact menu as phones.', 'Featured works on links and groups at any depth in a mega menu.', 'Icon placement applies to the top bar. Icons inside menus stay to the left of their labels.', 'The current-page underline is a flat bar with rounded ends.', 'Settings that need explaining have an info button beside them.'] },
      { heading: 'Exported code', paragraphs: ['The utility bar and header positions are part of the HTML and React exports, and sticky and floating headers now stay in view in exported pages.'] },
    ],
  },
  {
    slug: 'naviqo-2-0', category: 'Product updates', title: 'What is in Naviqo 2.0',
    summary: 'Code export, templates, design tokens, version history and a health score you can trace, and what still needs a server.',
    sections: [
      { heading: 'New in the browser', list: ['Export code as HTML, CSS and JavaScript, as React components, or as JSON, checked before download.', 'Four more industry templates and your own saved templates, shared as versioned JSON.', 'Design tokens as a file, separate from your menu content.', 'Version history with restore and a plain-language comparison.', 'A navigation health score that shows which rules cost points.', 'Project search, tags, duplicate and archive.'] },
      { heading: 'Pro preview', paragraphs: ['Pro cannot be bought yet. Until it can, the Pro features that run entirely in your browser are open to everyone. Features that need a server, such as shareable links, website URL analysis and AI, are not available yet.'] },
      { heading: 'Where it runs', paragraphs: ['The app is built for laptops and desktops and opens in windows at least 1024px wide. On smaller screens it explains why and lets you copy the link. The navigation you design still previews at desktop, tablet and phone sizes.'] },
      { heading: 'Still your data', paragraphs: ['Projects, versions and templates stay in your browser. Nothing is uploaded. Exporting code creates files on your device.'] },
    ],
  },
];
