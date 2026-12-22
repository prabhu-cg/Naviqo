import type { ExportFile } from './types';
import { buildCss } from './css';
import { escapeAttr, svgMarkup, type SvgNode } from './icons';
import type { ExportModel, XItem } from './model';
import script from './html-template/navigation.js?raw';
import heroImage from '../renderers/hero.svg?raw';
import { safeHref } from '../model/url';
import { distributeGroups, inheritShow, isGroup, splitMega } from './react-template/utils';

const esc = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const attr = escapeAttr;

/** The navigation as semantic HTML. Interaction is added by navigation.js through data attributes and ARIA. */
export function navigationFragment(model: ExportModel, icons: Record<string, SvgNode[]>): string {
  const { config, options } = model;
  const glyph = (name: string, size = 16, cls = '') => svgMarkup(icons[name], size, cls);
  const itemIcon = (item: XItem, enabled = true) =>
    enabled && config.showIcons && icons[item.icon] ? svgMarkup(icons[item.icon], 18, 'nv-icon') : '';
  const hide = (item: XItem, responsive: boolean) =>
    responsive ? `${item.show.desktop ? '' : ' data-hide-desktop'}${item.show.tablet ? '' : ' data-hide-tablet'}` : '';

  const hideCompact = (item: XItem) => `${item.show.tablet ? '' : ' data-hide-tablet'}${item.show.mobile ? '' : ' data-hide-mobile'}`;

  const content = (item: XItem, withIcon: boolean, description: boolean) =>
    `<span class="nv-content">${itemIcon(item, withIcon)}<span class="nv-text"><span class="nv-label">${esc(item.label)}${
      item.badge ? `<span class="nv-badge">${esc(item.badge)}</span>` : ''}</span>${
      description && item.description ? `<span class="nv-desc">${esc(item.description)}</span>` : ''}</span></span>`;

  function link(item: XItem, o: { icons?: boolean; description?: boolean; cls?: string; inner?: string } = {}): string {
    const inner = o.inner ?? content(item, o.icons ?? false, o.description ?? false);
    const cls = o.cls ? ` ${o.cls}` : '';
    if (item.noLink) return `<span class="nv-link is-static${cls}">${inner}</span>`;
    const blank = item.blank ? ' target="_blank" rel="noopener noreferrer"' : '';
    const note = item.blank ? ' <span class="nv-sr">(opens in a new tab)</span>' : '';
    return `<a class="nv-link${cls}" href="${attr(item.href)}"${blank}>${inner}${note}</a>`;
  }

  const image = (src: string) => (src ? `<img class="nv-image" src="${attr(src)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : '');
  const separate = (item: XItem) => item.children.length > 0 && item.behaviour === 'link' && !item.noLink;

  // Utility bar -----------------------------------------------------------------------------------------
  type Entry = NonNullable<typeof config.utility>['left'][number];
  const utilityLink = (label: string, href: string, icon = '') =>
    `<a class="nv-link" href="${attr(href)}"><span class="nv-content">${icons[icon] ? svgMarkup(icons[icon], 16, 'nv-icon') : ''}<span class="nv-label">${esc(label)}</span></span></a>`;

  function utilityBar(): string {
    const { utility } = config;
    if (!utility) return '';
    const entry = (e: Entry) => {
      if (!e.links.length) return `<li class="nv-util-item">${utilityLink(e.label, e.href, e.icon)}</li>`;
      const id = `nv-util-${e.key}`;
      const icon = icons[e.icon] ? svgMarkup(icons[e.icon], 16, 'nv-icon') : '';
      return `<li class="nv-util-item"><button type="button" class="nv-link" data-nv-utility aria-expanded="false" aria-controls="${id}"><span class="nv-content">${icon}<span class="nv-label">${esc(e.label)}</span></span>${glyph('ui-chevron-down', 14)}</button><ul id="${id}" class="nv-list nv-util-menu" hidden>${
        e.links.map((l) => `<li>${utilityLink(l.label, l.href)}</li>`).join('')}</ul></li>`;
    };
    return `<nav class="nv-utility" aria-label="Utility"><ul class="nv-list nv-util-side">${utility.left.map(entry).join('')}</ul><ul class="nv-list nv-util-side nv-util-end">${utility.right.map(entry).join('')}</ul></nav>\n`;
  }

  /** The same entries as a plain list, for the sidebar and the compact menu. */
  function utilityStack(): string {
    const { utility } = config;
    if (!utility) return '';
    const items = [...utility.left, ...utility.right].map((e) => (e.links.length
      ? `<li><span class="nv-util-menu-name">${esc(e.label)}</span><ul class="nv-list">${e.links.map((l) => `<li>${utilityLink(l.label, l.href)}</li>`).join('')}</ul></li>`
      : `<li>${utilityLink(e.label, e.href, e.icon)}</li>`));
    return `<div class="nv-util-stack"><ul class="nv-list">${items.join('')}</ul></div>`;
  }

  // Horizontal dropdown and mega menu bar -------------------------------------------------------------
  function dropdownList(items: XItem[]): string {
    return `<ul class="nv-list">${items
      .map((item) => `<li${hide(item, true)}>${
        item.heading
          ? link(item, { cls: 'nv-heading' })
          : link(item, { icons: true, description: config.showDescriptions })}${
        item.children.length ? dropdownList(item.children) : ''}</li>`)
      .join('')}</ul>`;
  }

  function megaLinks(items: XItem[]): string {
    return `<ul class="nv-list">${items
      .map((item) => `<li${hide(item, true)}>${item.heading ? link(item, { cls: 'nv-heading' }) : link(item, { icons: true, description: config.showDescriptions })}${
        item.children.length ? megaLinks(item.children) : ''}</li>`)
      .join('')}</ul>`;
  }

  function promoLink(label: string, url: string): string {
    return `<a class="nv-link nv-button" href="${attr(safeHref(url, 'custom'))}">${esc(label)}</a>`;
  }

  function megaPanel(item: XItem): string {
    const { mega, cta } = config;
    const { featured, groups, loose } = splitMega(item.children, isGroup, inheritShow);
    const hasCta = cta.enabled && !!(cta.title || cta.text || cta.label || cta.image);
    const aside = featured.length > 0 || hasCta || !!item.image;
    const lanes = distributeGroups(groups, config.megaColumns, mega.placement);
    const banner = mega.banner;
    const bannerHtml = banner.enabled && (banner.title || banner.text || banner.label)
      ? `<div class="nv-banner tone-${banner.tone}">${image(banner.image)}<div class="nv-banner-copy">${
        banner.title ? `<strong>${esc(banner.title)}</strong>` : ''}${banner.text ? `<p>${esc(banner.text)}</p>` : ''}</div>${
        banner.label ? promoLink(banner.label, banner.url) : ''}</div>`
      : '';
    const span = (position: 'top' | 'bottom') => (banner.position === position ? `<div class="nv-span">${bannerHtml}</div>` : '');

    return `<div class="nv-mega-inner style-${mega.itemStyle} align-${mega.contentAlign}${aside ? ` has-aside aside-${mega.asidePosition}` : ''}">${span('top')}
<div class="nv-columns">${lanes
      .map((lane, at) => `<div class="nv-lane" data-column="${at + 1}">${lane
        .map((group) => `<section class="nv-column"${hide(group, true)}>${link(group, { icons: true, cls: 'nv-heading' })}${
          config.showDescriptions && group.description ? `<p class="nv-desc">${esc(group.description)}</p>` : ''}${
          megaLinks(group.children)}</section>`)
        .join('')}</div>`)
      .join('')}${loose.length
      ? `<section class="nv-column${groups.length ? '' : ' nv-wide'}"><div${groups.length ? '' : ' class="nv-loose"'}>${megaLinks(loose)}</div></section>`
      : ''}</div>${aside
      ? `<aside class="nv-feature" aria-label="Featured">${image(item.image)}${featured
        .map((child) => `<div class="nv-feature-item ${isGroup(child) ? 'is-group pos-top' : `pos-${mega.imagePosition}`}${mega.featuredStyle === 'cards' ? ' is-card' : ''}"${hide(child, true)}>${image(child.image)}${
          isGroup(child) ? `${link(child, { icons: true, cls: 'nv-heading' })}${megaLinks(child.children)}` : link(child, { icons: true, description: true })}</div>`)
        .join('')}${hasCta
        ? `<div class="nv-cta">${image(cta.image)}${cta.title ? `<strong>${esc(cta.title)}</strong>` : ''}${cta.text ? `<p>${esc(cta.text)}</p>` : ''}${cta.label ? promoLink(cta.label, cta.url) : ''}</div>`
        : ''}</aside>`
      : ''}${span('bottom')}
</div>`;
  }

  function topBar(items: XItem[], kind: 'horizontal' | 'mega'): string {
    const cls = kind === 'horizontal' ? 'nv-horizontal' : `nv-megabar width-${config.megaWidth} panel-${config.alignment}`;
    const bar = `<header class="nv-bar ${cls}">
<span class="nv-brand">${esc(config.brand)}</span>
<nav aria-label="Primary" class="nv-primary align-${config.alignment}" data-nv-menubar>
<ul class="nv-row">${items.map((item) => {
      const has = item.children.length > 0;
      const panel = `nv-panel-${item.key}`;
      const chevron = glyph('ui-chevron-down');
      const trigger = separate(item)
        ? `${link(item, { icons: true })}<button type="button" class="nv-chevron" data-trigger aria-expanded="false" aria-controls="${panel}" aria-label="${attr(item.label)} submenu">${chevron}</button>`
        : has
          ? `<button type="button" class="nv-link nv-trigger" data-trigger aria-expanded="false" aria-controls="${panel}">${content(item, true, false)}${chevron}</button>`
          : link(item, { icons: true });
      return `<li class="nv-top" data-top="${item.key}"${hide(item, true)}>${trigger}${
        has ? `<div id="${panel}" class="nv-panel" data-panel hidden>${kind === 'mega' ? megaPanel(item) : dropdownList(item.children)}</div>` : ''}</li>`;
    }).join('\n')}</ul>
</nav>
</header>`;
    const scroll = config.headerBehaviour ? ` data-nv-scroll="${config.headerBehaviour}"` : '';
    return config.utility || scroll ? `<div class="nv-head"${scroll}>\n${utilityBar()}${bar}\n</div>` : bar;
  }

  // Sidebar and phone accordion share a nested, collapsible list ----------------------------------------
  function branches(items: XItem[], o: { chevron: string; label: string; responsive: boolean; description: boolean }): string {
    return `<ul class="nv-list">${items
      .map((item) => {
        const has = item.children.length > 0;
        const id = `nv-branch-${o.label}-${item.key}`;
        const open = item.heading;
        const chevron = glyph(o.chevron, o.chevron === 'ui-chevron-right' ? 16 : 18, 'nv-turn');
        const row = item.heading
          ? link(item, { icons: true, cls: 'nv-heading' })
          : !has
            ? link(item, { icons: true, description: o.description })
            : separate(item)
              ? `${link(item, { icons: true })}<button type="button" class="nv-chevron" data-toggle aria-expanded="${open}" aria-controls="${id}" aria-label="${attr(item.label)} section">${chevron}</button>`
              : `<button type="button" class="nv-link nv-trigger" data-toggle aria-expanded="${open}" aria-controls="${id}">${content(item, true, false)}${chevron}</button>`;
        const initial = !itemIcon(item) ? `<span class="nv-initial" aria-hidden="true">${esc(item.label.slice(0, 1).toUpperCase())}</span>` : '';
        return `<li${o.responsive ? hide(item, true) : hideCompact(item)}><div class="nv-side-row">${row}${o.label === 'side' ? initial : ''}</div>${
          has ? `<div id="${id}" class="nv-branch"${open ? '' : ' hidden'}>${branches(item.children, o)}</div>` : ''}</li>`;
      })
      .join('')}</ul>`;
  }

  function sidebar(items: XItem[]): string {
    const rail = config.sidebarCollapsed;
    return `<aside class="nv-sidebar${rail ? ' is-rail' : ''}" data-nv-sidebar>
<div class="nv-side-head"><span class="nv-brand">${esc(config.brand)}</span>
<button type="button" class="nv-iconbtn" data-sidebar-toggle aria-expanded="${!rail}" aria-label="${rail ? 'Expand sidebar' : 'Collapse sidebar'}" data-label-open="Collapse sidebar" data-label-rail="Expand sidebar">
<span class="nv-when-open">${glyph('ui-panel-close', 18)}</span><span class="nv-when-rail">${glyph('ui-panel-open', 18)}</span></button></div>
${utilityStack()}<nav aria-label="Sidebar">${branches(items, { chevron: 'ui-chevron-right', label: 'side', responsive: true, description: config.showDescriptions })}</nav>
</aside>`;
  }

  // Phone navigation ------------------------------------------------------------------------------------
  function drill(items: XItem[]): string {
    const all: XItem[] = [];
    const walk = (list: XItem[]) => list.forEach((i) => { if (i.children.length) { all.push(i); walk(i.children); } });
    walk(items);
    const parentOf = (key: string): string => {
      const parent = all.find((p) => p.children.some((c) => c.key === key));
      return parent ? parent.key : '';
    };
    const list = (entries: XItem[], head = '') => `<ul class="nv-list">${head}${entries
      .map((item) => `<li${hideCompact(item)}>${item.children.length
        ? `<button type="button" class="nv-link nv-trigger" data-drill-to="${item.key}">${content(item, true, false)}${glyph('ui-chevron-right', 18)}</button>`
        : link(item, { icons: true, description: config.showDescriptions, cls: item.heading ? 'nv-heading' : '' })}</li>`)
      .join('')}</ul>`;
    const root = `<div data-drill-panel="">${list(items)}${utilityStack()}</div>`;
    const panels = all.map((parent) => {
      const all_ = parent.noLink ? '' : `<li>${link(parent, { inner: `All ${esc(parent.label)}` })}</li>`;
      return `<div data-drill-panel="${parent.key}" hidden><div class="nv-drill-head"><button type="button" class="nv-link nv-back" data-drill-to="${parentOf(parent.key)}">${glyph('ui-back', 18)} Back</button><strong>${esc(parent.label)}</strong></div>${list(parent.children, all_)}</div>`;
    });
    return [root, ...panels].join('\n');
  }

  function phone(items: XItem[]): string {
    const variant = config.mobileVariant;
    const burger = glyph('ui-menu', 22);
    const head = `<header class="nv-bar"><span class="nv-brand">${esc(config.brand)}</span>`;
    if (variant === 'accordion') {
      return `<div class="nv-mobile variant-accordion" data-nv-mobile>${head}
<button type="button" class="nv-iconbtn" data-nv-open aria-expanded="false" aria-controls="nv-mobile-panel" aria-label="Open menu" data-label-open="Open menu" data-label-close="Close menu"><span class="nv-when-closed">${burger}</span><span class="nv-when-open" hidden>${glyph('ui-close', 22)}</span></button></header>
<nav id="nv-mobile-panel" class="nv-inline" aria-label="Mobile" hidden>${branches(items, { chevron: 'ui-chevron-down', label: 'acc', responsive: false, description: config.showDescriptions })}${utilityStack()}</nav>
</div>`;
    }
    return `<div class="nv-mobile variant-${variant}" data-nv-mobile>${head}
<button type="button" class="nv-iconbtn" data-nv-open aria-expanded="false" aria-controls="nv-mobile-panel" aria-label="Open menu">${burger}</button></header>
<div class="nv-overlay" data-nv-overlay hidden>${variant === 'drawer' ? '<div class="nv-scrim" data-nv-close></div>' : ''}
<div class="nv-sheet" id="nv-mobile-panel" role="dialog" aria-modal="true" aria-label="Menu">
<div class="nv-sheet-head"><span class="nv-brand">${esc(config.brand)}</span><button type="button" class="nv-iconbtn" data-nv-close data-nv-initial-focus aria-label="Close menu">${glyph('ui-close', 22)}</button></div>
<nav aria-label="Mobile">
${drill(items)}
</nav></div></div></div>`;
  }

  const parts: string[] = [];
  if (options.desktop) {
    const body = config.pattern === 'sidebar' ? sidebar(model.desktop) : topBar(model.desktop, config.pattern);
    parts.push(`<div class="nv-desktop">\n${body}\n</div>`);
  }
  if (options.mobile) parts.push(`<div class="nv-phone">\n${phone(model.mobile)}\n</div>`);
  return `<div class="nv-root" data-nv><div class="nv-scope" data-icons="${config.iconPlacement}">\n${parts.join('\n')}\n</div></div>`;
}

const DEMO_STYLE = `body { margin: 0; font-family: system-ui, sans-serif; }
.demo-layout { display: flex; min-height: 100vh; }
.demo-layout > .demo-main { flex: 1; min-width: 0; }
.demo-main { padding: 32px 24px; max-width: 720px; line-height: 1.6; }
.skip-link { position: absolute; left: -999px; top: 8px; background: #fff; color: #000; padding: 8px 12px; z-index: 100; }
.skip-link:focus { left: 8px; }`;

export function generateHtml(model: ExportModel, icons: Record<string, SvgNode[]>): ExportFile[] {
  const fragment = navigationFragment(model, icons);
  const { config } = model;
  const sidebar = model.options.desktop && config.pattern === 'sidebar';
  const title = `${model.name} navigation`;
  const demoBody = `<h1 id="main-heading">${esc(model.name)}</h1>
<p>This page shows the exported navigation. Copy the block between the BEGIN and END comments into your own pages, and keep <code>navigation.css</code> and <code>navigation.js</code> alongside.</p>`;
  const index = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<link rel="stylesheet" href="navigation.css">
<style>
${DEMO_STYLE}${config.headerBehaviour ? '\n.demo-main { min-height: 200vh; }' : ''}${config.headerBehaviour === 'transparent' ? '\n.demo-hero { height: 420px; background: url("assets/images/demo-hero.svg") center / cover; }' : ''}
</style>
</head>
<body>
<a class="skip-link" href="#main">Skip to content</a>
<!-- BEGIN NAVIGATION -->
${sidebar ? '<div class="demo-layout">\n' : ''}${fragment}
<!-- END NAVIGATION -->${config.headerBehaviour === 'transparent' ? '\n<div class="demo-hero" aria-hidden="true"></div>' : ''}
<main id="main" class="demo-main" tabindex="-1">
${demoBody}
</main>
${sidebar ? '</div>\n' : ''}<script src="navigation.js" defer></script>
</body>
</html>
`;
  const readme = `# ${model.name}: navigation (HTML, CSS and JavaScript)

Generated by Naviqo. No build step and no dependencies.

## Files

| File | Purpose |
|---|---|
| \`index.html\` | A demo page. Open it in a browser. |
| \`navigation.html\` | Just the navigation markup, ready to paste into your pages. |
| \`navigation.css\` | All styles. Class names start with \`nv-\`. ${model.options.css === 'variables' ? 'Design tokens are CSS custom properties at the top of the file.' : 'Design values are written directly into the rules.'} |
| \`navigation.js\` | Menu behaviour: dropdowns, mega menu, sidebar, phone drawer and accordion. |
${model.assets.length ? '| `assets/images/` | Images uploaded in Naviqo. |\n' : ''}
## Use it on your site

1. Add \`<link rel="stylesheet" href="navigation.css">\` to \`<head>\`.
2. Paste the contents of \`navigation.html\` where the navigation should appear${sidebar ? ' (see \`index.html\` for the two-column layout the sidebar expects)' : ''}.
3. Add \`<script src="navigation.js" defer></script>\` before \`</body>\`.
4. Change the links in the markup to your real pages. Links set to \`#\` had no destination in Naviqo.

## Accessibility

- Menus are \`nav\` landmarks with labels. Submenu buttons use \`aria-expanded\` and \`aria-controls\`.
- Keyboard: Tab and Shift+Tab move through links; Enter or Space opens a submenu; Arrow keys move between top-level items and inside open menus; Escape closes and returns focus to the button.
- The phone drawer is a modal dialog: focus moves into it, is kept inside, and returns to the menu button when it closes.
- The page address is compared with each link, and the matching link gets \`aria-current="page"\`.
- Animations stop when the visitor prefers reduced motion.

## Notes

${config.headerBehaviour === 'transparent' ? '- The transparent header sits over the top of your page, so start the page with a picture or banner. \`index.html\` shows one.\n' : ''}- Fonts are not bundled. Load the font family used in \`navigation.css\` or change it.
- Links to other sites open in a new tab only where you chose that; they carry \`rel="noopener noreferrer"\`.
- The compact menu is used at ${model.config.breakpoints.tablet}px and below. Items can differ between tablet and phone (${model.config.breakpoints.mobile}px and below).
- The JavaScript never builds markup from text, so link labels cannot inject script.
`;
  return [
    { path: 'index.html', content: index },
    { path: 'navigation.html', content: `<!-- Navigation generated by Naviqo. Needs navigation.css and navigation.js. -->\n${fragment}\n` },
    { path: 'navigation.css', content: buildCss(model) },
    { path: 'navigation.js', content: script },
    ...model.assets,
    // The demo page's own picture, so a transparent header has something to sit over.
    ...(config.headerBehaviour === 'transparent' ? [{ path: 'assets/images/demo-hero.svg', content: heroImage }] : []),
    { path: 'README.md', content: readme },
  ];
}
