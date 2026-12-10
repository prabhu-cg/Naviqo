/** Basic, automated checks. They catch common problems and do not replace manual testing. */
import { contrastRatio, resolveTokens } from '../theme/themes';
import { flatten, maxDepth } from '../model/tree';
import type { Project } from '../model/types';
import { checkUrl } from '../model/url';

export interface Issue {
  id: string;
  severity: 'error' | 'warning' | 'info';
  title: string;
  detail: string;
  itemId?: string;
}

export function runChecks(project: Project): Issue[] {
  const issues: Issue[] = [];
  const add = (issue: Omit<Issue, 'id'>) => issues.push({ ...issue, id: `${issues.length}` });
  const t = resolveTokens(project.design);

  const contrast = (name: string, fg: string, bg: string, minimum: number) => {
    const ratio = contrastRatio(fg, bg);
    if (ratio < minimum) {
      add({ severity: 'error', title: `Low contrast: ${name}`, detail: `${ratio.toFixed(2)}:1. Aim for at least ${minimum}:1.` });
    }
  };
  contrast('text on background', t.text, t.background, 4.5);
  contrast('text on menu panels', t.text, t.panelBackground, 4.5);
  contrast('accent on background', t.accent, t.background, 3);
  contrast('accent on menu panels', t.accent, t.panelBackground, 3);

  if (t.fontSize < 14) add({ severity: 'warning', title: 'Small text', detail: `${t.fontSize}px can be hard to read. Use 14px or more.` });
  if (project.tree.length > 7) {
    add({ severity: 'info', title: 'Many primary items', detail: `${project.tree.length} top-level items. Consider grouping to 7 or fewer.` });
  }
  if (maxDepth(project.tree) > 3) {
    add({ severity: 'info', title: 'Deep hierarchy', detail: 'More than three levels is hard to explore, especially on phones.' });
  }

  const entries = flatten(project.tree);
  const siblingLabels = new Set<string>();
  for (const { item, parentId } of entries) {
    const name = item.label.trim();
    if (!name) add({ severity: 'error', title: 'Missing label', detail: 'Every item needs an accessible name.', itemId: item.id });
    else {
      const key = `${parentId}|${name.toLowerCase()}`;
      if (siblingLabels.has(key)) {
        add({ severity: 'warning', title: `Duplicate label “${name}”`, detail: 'Siblings with the same name are hard to tell apart.', itemId: item.id });
      }
      siblingLabels.add(key);
    }
    const title = name || 'Unnamed item';
    const isContainer = item.children.length > 0 || item.isGroupHeading;
    if (!isContainer && item.linkType === 'none') {
      add({ severity: 'warning', title: `${title}: goes nowhere`, detail: 'No destination and no child items.', itemId: item.id });
    }
    if (item.behaviour !== 'link' && item.children.length === 0) {
      add({ severity: 'warning', title: `${title}: nothing to open`, detail: 'Set to open a menu but has no children.', itemId: item.id });
    }
    const url = checkUrl(item.url, item.linkType);
    const isTriggerOnly = isContainer && item.behaviour !== 'link';
    if (url.level === 'error' || url.level === 'warning') {
      add({ severity: url.level, title: `${title}: check the link`, detail: url.message, itemId: item.id });
    } else if (url.level === 'placeholder' && !isTriggerOnly && !item.isGroupHeading) {
      add({ severity: 'info', title: `${title}: placeholder link`, detail: url.message, itemId: item.id });
    }
  }
  return issues;
}
