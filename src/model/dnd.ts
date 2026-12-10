/** Turns a drag position in the layers list into a tree move. Pure, so it can be tested directly. */
import { findItem, type FlatItem } from './tree';
import type { NavItem } from './types';

export interface DropTarget {
  depth: number;
  parentId: string | null;
  index: number;
}

export function projectDrop(
  tree: NavItem[],
  visible: FlatItem[],
  activeId: string,
  overId: string,
  depthOffset: number,
  collapsed: ReadonlySet<string>,
): DropTarget | null {
  const from = visible.findIndex((f) => f.item.id === activeId);
  const to = visible.findIndex((f) => f.item.id === overId);
  if (from < 0 || to < 0) return null;

  const list = [...visible];
  const [active] = list.splice(from, 1);
  list.splice(to, 0, active);

  const previous = list[to - 1];
  const next = list[to + 1];
  const max = previous ? previous.depth + 1 : 0;
  const min = next ? next.depth : 0;
  const depth = Math.max(min, Math.min(active.depth + depthOffset, max));

  let parentId: string | null = null;
  if (depth > 0 && previous) {
    if (depth > previous.depth) parentId = previous.item.id;
    else parentId = list.slice(0, to).reverse().find((f) => f.depth === depth)!.parentId;
  }

  // Hidden children are not in `visible`, so nesting into a collapsed item appends.
  if (parentId && collapsed.has(parentId)) {
    return { depth, parentId, index: findItem(tree, parentId)!.children.filter((c) => c.id !== activeId).length };
  }
  const index = list.slice(0, to).filter((f) => f.item.id !== activeId && f.parentId === parentId).length;
  return { depth, parentId, index };
}
