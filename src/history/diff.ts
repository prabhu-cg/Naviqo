/** What changed between two versions of a project, in words a person can scan. */
import { flatten, type FlatItem } from '../model/tree';
import { PATTERN_LABELS, type NavItem, type Project } from '../model/types';
import { THEMES } from '../theme/themes';

export interface ItemChange {
  id: string;
  label: string;
  /** Where the item sits, such as "Product › Platform". */
  path: string;
}

export interface ProjectDiff {
  added: ItemChange[];
  removed: ItemChange[];
  renamed: (ItemChange & { from: string })[];
  moved: (ItemChange & { from: string })[];
  relinked: (ItemChange & { from: string; to: string })[];
  /** Items whose other properties (description, icon, visibility, behaviour, badge, image) changed. */
  otherEdits: ItemChange[];
  settings: string[];
  identical: boolean;
}

const pathOf = (entry: FlatItem, byId: Map<string, FlatItem>): string => {
  const names: string[] = [];
  let parent = entry.parentId;
  while (parent) {
    const up = byId.get(parent);
    if (!up) break;
    names.unshift(up.item.label || 'Untitled');
    parent = up.parentId;
  }
  return names.join(' › ');
};

const SIGNATURE: (keyof NavItem)[] = ['description', 'icon', 'badge', 'image', 'featured', 'behaviour', 'isGroupHeading', 'target', 'linkType'];

export function diffProjects(before: Project, after: Project): ProjectDiff {
  const a = flatten(before.tree);
  const b = flatten(after.tree);
  const aById = new Map(a.map((f) => [f.item.id, f]));
  const bById = new Map(b.map((f) => [f.item.id, f]));
  const ref = (f: FlatItem, map: Map<string, FlatItem>): ItemChange => ({ id: f.item.id, label: f.item.label || 'Untitled', path: pathOf(f, map) });

  const diff: ProjectDiff = { added: [], removed: [], renamed: [], moved: [], relinked: [], otherEdits: [], settings: [], identical: false };
  for (const f of b) if (!aById.has(f.item.id)) diff.added.push(ref(f, bById));
  for (const f of a) if (!bById.has(f.item.id)) diff.removed.push(ref(f, aById));
  for (const f of b) {
    const old = aById.get(f.item.id);
    if (!old) continue;
    const here = ref(f, bById);
    const was = pathOf(old, aById);
    if (old.item.label !== f.item.label) diff.renamed.push({ ...here, from: old.item.label });
    if (old.item.url !== f.item.url) diff.relinked.push({ ...here, from: old.item.url, to: f.item.url });
    if (was !== here.path) diff.moved.push({ ...here, from: was || 'top level' });
    else if (old.parentId === f.parentId && old.index !== f.index) diff.moved.push({ ...here, from: `position ${old.index + 1}` });
    const changed = SIGNATURE.some((k) => JSON.stringify(old.item[k]) !== JSON.stringify(f.item[k])) ||
      JSON.stringify(old.item.visibility) !== JSON.stringify(f.item.visibility);
    if (changed) diff.otherEdits.push(here);
  }

  if (before.pattern !== after.pattern) diff.settings.push(`Pattern: ${PATTERN_LABELS[before.pattern]} → ${PATTERN_LABELS[after.pattern]}`);
  if (before.design.themeId !== after.design.themeId) diff.settings.push(`Theme: ${THEMES[before.design.themeId].name} → ${THEMES[after.design.themeId].name}`);
  const keys = new Set([...Object.keys(before.design.overrides), ...Object.keys(after.design.overrides)]);
  const styled = [...keys].filter((k) => JSON.stringify((before.design.overrides as Record<string, unknown>)[k]) !== JSON.stringify((after.design.overrides as Record<string, unknown>)[k]));
  if (styled.length) diff.settings.push(`${styled.length} design setting${styled.length === 1 ? '' : 's'} changed`);
  if (JSON.stringify(before.layout) !== JSON.stringify(after.layout)) diff.settings.push('Layout settings changed');
  if (before.variations.length !== after.variations.length) diff.settings.push(`Saved variations: ${before.variations.length} → ${after.variations.length}`);
  if (before.name !== after.name) diff.settings.push(`Name: “${before.name}” → “${after.name}”`);

  diff.identical = !(diff.added.length || diff.removed.length || diff.renamed.length || diff.moved.length || diff.relinked.length || diff.otherEdits.length || diff.settings.length);
  return diff;
}

export const diffSummary = (d: ProjectDiff): string => {
  if (d.identical) return 'No differences.';
  const parts = [
    d.added.length && `${d.added.length} added`,
    d.removed.length && `${d.removed.length} removed`,
    d.renamed.length && `${d.renamed.length} renamed`,
    d.moved.length && `${d.moved.length} moved`,
    d.relinked.length && `${d.relinked.length} relinked`,
    d.otherEdits.length && `${d.otherEdits.length} edited`,
    d.settings.length && `${d.settings.length} setting${d.settings.length === 1 ? '' : 's'}`,
  ].filter(Boolean);
  return parts.join(', ');
};
