import type { NavigationItem } from './types';

export const isGroup = (item: NavigationItem) => item.heading || item.children.length > 0;

/**
 * Splits a mega menu's items into featured links, groups and loose links. A featured link is lifted out of
 * whichever level it sits on. What counts as a group is decided first, so a group stays a group even when
 * all of its links are featured.
 */
export function splitMega<T extends { featured: boolean; children: T[] }>(
  children: T[], isGroupItem: (item: T) => boolean, lift: (item: T, parent: T) => T = (item) => item,
): { featured: T[]; groups: T[]; loose: T[] } {
  const featured: T[] = [];
  const strip = (parent: T): T => ({
    ...parent,
    children: parent.children.flatMap((child) => {
      const item = lift(child, parent);
      if (item.featured && !isGroupItem(item)) {
        featured.push(item);
        return [];
      }
      return [strip(item)];
    }),
  });
  const groups: T[] = [];
  const loose: T[] = [];
  for (const child of children) {
    if (isGroupItem(child)) groups.push(strip(child));
    else (child.featured ? featured : loose).push(child);
  }
  return { featured, groups, loose };
}

/** A link lifted out of its group stays hidden wherever the group is hidden. */
export const inheritShow = (item: NavigationItem, parent: NavigationItem): NavigationItem => ({
  ...item,
  show: {
    desktop: item.show.desktop && parent.show.desktop,
    tablet: item.show.tablet && parent.show.tablet,
    mobile: item.show.mobile && parent.show.mobile,
  },
});

/** Items shown in the compact menu, on tablets or phones. */
export const forPhone = (items: NavigationItem[]): NavigationItem[] =>
  items.filter((i) => i.show.mobile || i.show.tablet).map((i) => ({ ...i, children: forPhone(i.children) }));

/** Items shown on tablets or desktops. The stylesheet then hides the ones that are not for the current width. */
export const forWide = (items: NavigationItem[]): NavigationItem[] =>
  items.filter((i) => i.show.desktop || i.show.tablet).map((i) => ({ ...i, children: forWide(i.children) }));

export const find = (items: NavigationItem[], key: string): NavigationItem | undefined => {
  for (const item of items) {
    if (item.key === key) return item;
    const found = find(item.children, key);
    if (found) return found;
  }
};

/**
 * Spread mega menu groups over columns. A group with a saved placement goes to that column; the rest fill
 * whichever column is currently shortest, so columns stay balanced as content changes.
 */
export function distributeGroups<T extends { key: string; children: unknown[] }>(
  groups: T[], columns: number, placement: Record<string, number>,
): T[][] {
  const lanes: T[][] = Array.from({ length: columns }, () => []);
  const load = lanes.map(() => 0);
  const weight = (g: T) => 1 + g.children.length;
  const unplaced: T[] = [];
  for (const group of groups) {
    const wanted = placement[group.key];
    if (wanted) {
      const at = Math.min(Math.max(wanted, 1), columns) - 1;
      lanes[at].push(group);
      load[at] += weight(group);
    } else unplaced.push(group);
  }
  for (const group of unplaced) {
    const at = load.indexOf(Math.min(...load));
    lanes[at].push(group);
    load[at] += weight(group);
  }
  const order = new Map(groups.map((g, i) => [g.key, i]));
  for (const lane of lanes) lane.sort((a, b) => order.get(a.key)! - order.get(b.key)!);
  return lanes;
}

/** True when the link points at the page being viewed. Only same-site paths are compared. */
export function isCurrentPage(href: string, location: Pick<Location, 'origin' | 'pathname' | 'search' | 'hash'>): boolean {
  if (!href || href === '#') return false;
  try {
    const url = new URL(href, `${location.origin}${location.pathname}`);
    if (url.origin !== location.origin) return false;
    if (url.hash && url.pathname === location.pathname) return url.hash === location.hash;
    return url.pathname.replace(/\/$/, '') === location.pathname.replace(/\/$/, '') && url.search === location.search;
  } catch {
    return false;
  }
}
