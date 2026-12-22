/**
 * Prepares a project for export: applies the chosen variation, drops unsafe values, resolves design tokens
 * and pulls uploaded images out into files. Both generators work from this and never read the raw project.
 */
import { FONT_STACKS, resolveTokens, tokenStyle } from '../theme/themes';
import { flatten } from '../model/tree';
import { isDataImage, isSafeImageUrl, safeHref } from '../model/url';
import type { LayoutSettings, NavItem, Pattern, Project, UtilityLink } from '../model/types';
import type { NavigationConfig } from './react-template/types';
import { headerBehaviour } from './react-template/utils';
import type { ExportFile, ExportOptions } from './types';

export type { NavigationItem as XItem } from './react-template/types';
import type { NavigationItem as XItem } from './react-template/types';

export interface ExportModel {
  name: string;
  pattern: Pattern;
  layout: LayoutSettings & { cta: LayoutSettings['cta'] };
  /** Everything the components need besides the items. */
  config: NavigationConfig;
  /** The whole navigation, with each item's screen-size visibility. */
  items: XItem[];
  /** Navigation for wide screens (items visible on desktop or tablet). */
  desktop: XItem[];
  /** Navigation for the compact menu used on tablets and phones. */
  mobile: XItem[];
  /** Design tokens as `--nv-*` custom properties. */
  vars: Record<string, string>;
  font: string;
  /** Item icon keys in use. */
  icons: string[];
  /** Uploaded images extracted from the project. */
  assets: ExportFile[];
  /** Original item ID → exported key, for mega menu column placement. */
  keys: Map<string, string>;
  options: ExportOptions;
}

const SAFE_FONT_STACKS: Record<string, string> = {
  inter: "Inter, system-ui, -apple-system, 'Segoe UI', sans-serif",
  manrope: "Manrope, system-ui, -apple-system, 'Segoe UI', sans-serif",
  serif: "Georgia, 'Times New Roman', serif",
  system: 'system-ui, -apple-system, \'Segoe UI\', sans-serif',
};

const EXTENSIONS: Record<string, string> = { png: 'png', jpeg: 'jpg', webp: 'webp', gif: 'gif' };

/** The project with a saved variation's pattern, design and layout applied. */
export function applyVariation(project: Project, variationId: string | null): Project {
  const variation = variationId ? project.variations.find((v) => v.id === variationId) : undefined;
  return variation ? { ...project, pattern: variation.pattern, design: variation.design, layout: variation.layout } : project;
}

export const slug = (text: string, fallback = 'navigation') =>
  text.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48) || fallback;

export function buildModel(source: Project, options: ExportOptions, imageBase: string): ExportModel {
  const project = applyVariation(source, options.variationId);
  const assets: ExportFile[] = [];
  const seen = new Map<string, string>();

  /** Uploaded images become files; remote and relative images are kept if safe; anything else is dropped. */
  function image(src: string): string {
    const value = src.trim();
    if (!value || !isSafeImageUrl(value)) return '';
    if (!/^data:/i.test(value)) return value;
    if (!isDataImage(value)) return '';
    const known = seen.get(value);
    if (known) return known;
    const [, kind, base64] = /^data:image\/(png|jpeg|webp|gif);base64,(.*)$/i.exec(value)!;
    const name = `image-${seen.size + 1}.${EXTENSIONS[kind.toLowerCase()]}`;
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    assets.push({ path: `${imageBase.replace(/^\//, '')}${name}`, content: bytes });
    const ref = `${imageBase}${name}`;
    seen.set(value, ref);
    return ref;
  }

  const keys = new Map<string, string>();
  flatten(project.tree).forEach((f, i) => keys.set(f.item.id, `n${i + 1}`));
  const icons = new Set<string>();

  const convert = (item: NavItem): XItem => {
    const noLink = item.linkType === 'none';
    const href = safeHref(item.url, item.linkType);
    if (item.icon) icons.add(item.icon);
    return {
      key: keys.get(item.id)!,
      label: item.label.trim() || 'Untitled',
      description: item.description,
      href,
      noLink,
      placeholder: !noLink && href === '#',
      blank: item.target === 'blank' && !noLink,
      behaviour: item.behaviour,
      icon: item.icon,
      badge: item.badge,
      image: image(item.image),
      featured: item.featured,
      heading: item.isGroupHeading,
      show: item.visibility,
      children: item.children.map(convert),
    };
  };

  const prune = (items: XItem[], keep: (i: XItem) => boolean): XItem[] =>
    items.filter(keep).map((i) => ({ ...i, children: prune(i.children, keep) }));
  const all = project.tree.map(convert);
  const desktop = prune(all, (i) => i.show.desktop || i.show.tablet);
  const mobile = prune(all, (i) => i.show.mobile || i.show.tablet);

  const layout = structuredClone(project.layout);
  layout.mega.banner.image = image(layout.mega.banner.image);
  layout.cta.image = image(layout.cta.image);
  layout.cta.url = safeHref(layout.cta.url, 'custom');
  layout.mega.banner.url = safeHref(layout.mega.banner.url, 'custom');
  // Column placement follows the exported keys; entries for items that no longer exist are dropped.
  layout.mega.placement = Object.fromEntries(
    Object.entries(project.layout.mega.placement)
      .filter(([id]) => keys.has(id))
      .map(([id, column]) => [keys.get(id)!, column]),
  );

  const vars = Object.fromEntries(Object.entries(tokenStyle(project.design)).map(([k, v]) => [k, String(v)]));
  vars['--nv-font'] = SAFE_FONT_STACKS[resolveTokens(project.design).font] ?? FONT_STACKS.system;

  const utilitySide = (side: UtilityLink[], prefix: string) =>
    side.filter((entry) => entry.label.trim()).map((entry, i) => {
      const key = `${prefix}${i + 1}`;
      if (entry.icon) icons.add(entry.icon);
      return {
        key,
        label: entry.label.trim(),
        icon: entry.icon,
        href: safeHref(entry.url, 'custom'),
        links: entry.links.filter((l) => l.label.trim()).map((l, j) => ({ key: `${key}-${j + 1}`, label: l.label.trim(), href: safeHref(l.url, 'custom') })),
      };
    });
  const utility = layout.utility?.enabled
    ? { left: utilitySide(layout.utility.left, 'ul'), right: utilitySide(layout.utility.right, 'ur') }
    : undefined;

  const pattern: NavigationConfig['pattern'] = project.pattern === 'mobile' ? 'horizontal' : project.pattern;
  const behaviour = headerBehaviour(resolveTokens(project.design).headerPosition);
  const config: NavigationConfig = {
    brand: layout.brand,
    pattern,
    desktop: options.desktop,
    mobile: options.mobile,
    alignment: layout.alignment,
    showIcons: layout.showIcons && options.icons === 'inline-svg',
    showDescriptions: layout.showDescriptions,
    iconPlacement: layout.iconPlacement,
    megaColumns: layout.megaColumns,
    megaWidth: layout.megaWidth === 'content' ? 'content' : 'full',
    sidebarCollapsed: layout.sidebarCollapsed,
    mobileVariant: layout.mobileVariant,
    breakpoints: layout.breakpoints,
    mega: {
      placement: layout.mega.placement,
      asidePosition: layout.mega.asidePosition,
      contentAlign: layout.mega.contentAlign,
      itemStyle: layout.mega.itemStyle,
      featuredStyle: layout.mega.featuredStyle,
      imagePosition: layout.mega.imagePosition,
      banner: layout.mega.banner,
    },
    cta: layout.cta,
    ...(utility && (utility.left.length || utility.right.length) ? { utility } : {}),
    ...(behaviour && pattern !== 'sidebar' ? { headerBehaviour: behaviour } : {}),
  };

  return {
    name: project.name,
    pattern,
    config,
    layout,
    items: all,
    desktop,
    mobile,
    vars,
    font: resolveTokens(project.design).font,
    icons: [...icons],
    assets,
    keys,
    options,
  };
}
