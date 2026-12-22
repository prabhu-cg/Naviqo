import type { NavigationItem } from './types';

export const isGroup = (item: NavigationItem) => item.heading || item.children.length > 0;

/**
 * Splits a mega menu's items into featured entries, groups and loose links. A featured link or group is lifted
 * out of whichever level it sits on, and takes its own links with it.
 */
export function splitMega<T extends { featured: boolean; children: T[] }>(
  children: T[], isGroupItem: (item: T) => boolean, lift: (item: T, parent: T) => T = (item) => item,
): { featured: T[]; groups: T[]; loose: T[] } {
  const featured: T[] = [];
  const strip = (parent: T): T => ({
    ...parent,
    children: parent.children.flatMap((child) => {
      const item = lift(child, parent);
      if (!item.featured) return [strip(item)];
      featured.push(strip(item));
      return [];
    }),
  });
  const groups: T[] = [];
  const loose: T[] = [];
  for (const child of children) {
    if (child.featured) featured.push(strip(child));
    // What counts as a group is decided before lifting, so a group stays one even if all its links are featured.
    else if (isGroupItem(child)) groups.push(strip(child));
    else loose.push(child);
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

export type HeaderBehaviour = 'hide' | 'shrink' | 'transparent';

/** The header positions that react to scrolling, on top of being sticky. */
export const headerBehaviour = (position: string): HeaderBehaviour | undefined =>
  position === 'hide' || position === 'shrink' || position === 'transparent' ? position : undefined;

/**
 * Marks the header `is-scrolled` once the page has moved and, for "hide", `is-hidden` while it moves down.
 * The stylesheet does the rest, and keeps a header with an open menu or keyboard focus on screen.
 * Returns a function that stops watching.
 */
export function watchHeader(head: HTMLElement, behaviour: HeaderBehaviour): () => void {
  let scroller: HTMLElement | null = head.parentElement;
  while (scroller && !/(auto|scroll)/.test(getComputedStyle(scroller).overflowY)) scroller = scroller.parentElement;
  if (scroller === document.body || scroller === document.documentElement) scroller = null;
  const target: HTMLElement | Window = scroller ?? window;
  const position = () => (scroller ? scroller.scrollTop : window.scrollY);
  let last = position();
  const update = () => {
    const y = position();
    // Shrinking moves the page a little, so it starts and stops at different points to avoid flickering.
    const from = behaviour === 'shrink' && !head.classList.contains('is-scrolled') ? 60 : 10;
    head.classList.toggle('is-scrolled', y > from);
    if (behaviour === 'hide') {
      if (y < 80) head.classList.remove('is-hidden');
      else if (Math.abs(y - last) > 4) head.classList.toggle('is-hidden', y > last);
    }
    if (Math.abs(y - last) > 4) last = y;
  };
  update();
  target.addEventListener('scroll', update, { passive: true });
  return () => {
    target.removeEventListener('scroll', update);
    head.classList.remove('is-scrolled', 'is-hidden');
  };
}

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
