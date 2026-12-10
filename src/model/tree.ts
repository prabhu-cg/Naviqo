/** Pure, immutable operations on the navigation tree. Items are always addressed by stable ID. */
import { newId } from './factory';
import type { NavItem } from './types';

export interface FlatItem {
  item: NavItem;
  depth: number;
  parentId: string | null;
  index: number;
  siblingCount: number;
}

export function flatten(tree: NavItem[], skipChildrenOf: ReadonlySet<string> = new Set()): FlatItem[] {
  const out: FlatItem[] = [];
  const walk = (items: NavItem[], depth: number, parentId: string | null) => {
    items.forEach((item, index) => {
      out.push({ item, depth, parentId, index, siblingCount: items.length });
      if (!skipChildrenOf.has(item.id)) walk(item.children, depth + 1, item.id);
    });
  };
  walk(tree, 0, null);
  return out;
}

export const findEntry = (tree: NavItem[], id: string): FlatItem | undefined =>
  flatten(tree).find((f) => f.item.id === id);

export const findItem = (tree: NavItem[], id: string): NavItem | undefined => findEntry(tree, id)?.item;

export function countDescendants(item: NavItem): number {
  return item.children.reduce((sum, child) => sum + 1 + countDescendants(child), 0);
}

export function maxDepth(tree: NavItem[]): number {
  return tree.reduce((max, item) => Math.max(max, 1 + maxDepth(item.children)), 0);
}

export function ancestorIds(tree: NavItem[], id: string): string[] {
  const byId = new Map(flatten(tree).map((f) => [f.item.id, f]));
  const out: string[] = [];
  let current = byId.get(id)?.parentId ?? null;
  while (current) {
    out.unshift(current);
    current = byId.get(current)?.parentId ?? null;
  }
  return out;
}

export function updateItem(tree: NavItem[], id: string, patch: Partial<Omit<NavItem, 'id' | 'children'>>): NavItem[] {
  return tree.map((item) =>
    item.id === id ? { ...item, ...patch } : { ...item, children: updateItem(item.children, id, patch) },
  );
}

export function removeItem(tree: NavItem[], id: string): NavItem[] {
  return tree.filter((item) => item.id !== id).map((item) => ({ ...item, children: removeItem(item.children, id) }));
}

/** Insert under `parentId` (null = top level). `index` is clamped; omitted means append. */
export function insertItem(tree: NavItem[], parentId: string | null, item: NavItem, index?: number): NavItem[] {
  const place = (list: NavItem[]) => {
    const at = Math.max(0, Math.min(index ?? list.length, list.length));
    return [...list.slice(0, at), item, ...list.slice(at)];
  };
  if (parentId === null) return place(tree);
  return tree.map((node) =>
    node.id === parentId
      ? { ...node, children: place(node.children) }
      : { ...node, children: insertItem(node.children, parentId, item, index) },
  );
}

/**
 * Move an item (with its descendants). `index` is the position among the new
 * parent's children *after* the item has been taken out. Moves into itself are ignored.
 */
export function moveItem(tree: NavItem[], id: string, parentId: string | null, index: number): NavItem[] {
  const item = findItem(tree, id);
  if (!item) return tree;
  if (parentId !== null) {
    if (parentId === id || findItem(item.children, parentId) || !findItem(tree, parentId)) return tree;
  }
  return insertItem(removeItem(tree, id), parentId, item, index);
}

export function moveUp(tree: NavItem[], id: string): NavItem[] {
  const entry = findEntry(tree, id);
  return entry && entry.index > 0 ? moveItem(tree, id, entry.parentId, entry.index - 1) : tree;
}

export function moveDown(tree: NavItem[], id: string): NavItem[] {
  const entry = findEntry(tree, id);
  return entry && entry.index < entry.siblingCount - 1 ? moveItem(tree, id, entry.parentId, entry.index + 1) : tree;
}

/** Nest: become the last child of the previous sibling. */
export function indent(tree: NavItem[], id: string): NavItem[] {
  const entry = findEntry(tree, id);
  if (!entry || entry.index === 0) return tree;
  const siblings = entry.parentId ? findItem(tree, entry.parentId)!.children : tree;
  const previous = siblings[entry.index - 1];
  return moveItem(tree, id, previous.id, previous.children.length);
}

/** Unnest: become the sibling that follows the current parent. */
export function outdent(tree: NavItem[], id: string): NavItem[] {
  const entry = findEntry(tree, id);
  if (!entry?.parentId) return tree;
  const parent = findEntry(tree, entry.parentId)!;
  return moveItem(tree, id, parent.parentId, parent.index + 1);
}

function cloneWithNewIds(item: NavItem): NavItem {
  return {
    ...item,
    id: newId('item'),
    visibility: { ...item.visibility },
    children: item.children.map(cloneWithNewIds),
  };
}

export function duplicateItem(tree: NavItem[], id: string): { tree: NavItem[]; newId: string | null } {
  const entry = findEntry(tree, id);
  if (!entry) return { tree, newId: null };
  const copy = cloneWithNewIds(entry.item);
  copy.label = `${entry.item.label} copy`.slice(0, 120);
  return { tree: insertItem(tree, entry.parentId, copy, entry.index + 1), newId: copy.id };
}
