/**
 * Navigation health: a deterministic, explainable score.
 *
 * Every rule below is a plain function of the navigation's structure. The weights and thresholds are starting
 * points drawn from common information-architecture guidance, not values proven by research, and a score is not
 * evidence of how real people will use the navigation. Only user research or analytics can show that.
 */
import { runChecks } from '../checks/accessibility';
import { flatten, maxDepth } from '../model/tree';
import { checkUrl, isPlaceholder } from '../model/url';
import type { NavItem, Project } from '../model/types';
import { recommend } from '../recommend/engine';

export const HEALTH_DISCLAIMER =
  'Scores come from fixed rules applied to your structure. They are not measured user behaviour, and the thresholds are starting points rather than proven values.';

export interface RuleResult {
  id: string;
  label: string;
  /** Relative importance inside its category. */
  weight: number;
  /** 0 (poor) to 1 (good). */
  score: number;
  /** What was found, in words. */
  detail: string;
  /** Up to eight items the finding refers to. */
  items: string[];
  /** What to change. Empty when nothing needs changing. */
  advice: string;
}

export interface CategoryResult {
  id: string;
  label: string;
  weight: number;
  score: number;
  rules: RuleResult[];
}

export interface Contribution {
  category: string;
  rule: RuleResult;
  /** Points (out of 100) this rule costs the overall score. */
  lost: number;
}

export interface HealthReport {
  /** 0 to 100. */
  score: number;
  band: 'Strong' | 'Fair' | 'Needs work';
  categories: CategoryResult[];
  /** Rules that cost points, largest first. */
  contributions: Contribution[];
  disclaimer: string;
}

const CATEGORY_WEIGHTS = { hierarchy: 0.22, labels: 0.2, links: 0.18, grouping: 0.15, responsive: 0.13, accessibility: 0.12 };

const GENERIC = new Set(['click here', 'here', 'more', 'misc', 'miscellaneous', 'other', 'others', 'stuff', 'things', 'general', 'learn more', 'read more', 'details', 'info', 'link', 'page', 'untitled', 'new item']);
const STOP = new Set(['and', 'the', 'for', 'of', 'to', 'a', 'an', 'in', 'on', 'with', 'your', 'our', 'my', 'all', 'by', 'at', 'from', 'about']);

const norm = (text: string) => text.trim().toLowerCase().replace(/\s+/g, ' ');
const share = (n: number, of: number) => (of === 0 ? 0 : n / of);
const clamp01 = (n: number) => Math.max(0, Math.min(1, n));
const names = (items: NavItem[], limit = 8) => items.slice(0, limit).map((i) => i.label.trim() || 'Untitled');
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

function rule(id: string, label: string, weight: number, score: number, detail: string, items: string[] = [], advice = ''): RuleResult {
  return { id, label, weight, score: clamp01(score), detail, items: items.slice(0, 8), advice: score >= 0.95 ? '' : advice };
}

const tokens = (label: string) =>
  norm(label).replace(/[^a-z0-9 ]/g, ' ').split(' ').filter((t) => t && !STOP.has(t)).map((t) => (t.length > 3 && t.endsWith('s') ? t.slice(0, -1) : t));

/** Rules about shape: how deep, how wide, how balanced. */
function hierarchy(project: Project): RuleResult[] {
  const tree = project.tree;
  const all = flatten(tree);
  const levels = maxDepth(tree);
  const groups = all.filter((f) => f.item.children.length > 0);
  const widest = groups.reduce<NavItem | null>((a, f) => (!a || f.item.children.length > a.children.length ? f.item : a), null);
  const biggest = Math.max(tree.length, widest?.children.length ?? 0);
  const single = groups.filter((f) => f.item.children.length === 1 && !f.item.isGroupHeading).map((f) => f.item);
  const sizes = tree.filter((i) => i.children.length > 0).map((i) => flatten(i.children).length);
  const mean = sizes.reduce((a, b) => a + b, 0) / (sizes.length || 1);
  const cv = sizes.length > 1 && mean > 0 ? Math.sqrt(sizes.reduce((a, b) => a + (b - mean) ** 2, 0) / sizes.length) / mean : 0;

  return [
    rule('depth', 'Levels of nesting', 2, levels <= 2 ? 1 : levels === 3 ? 0.75 : levels === 4 ? 0.35 : 0.1,
      `${plural(levels, 'level')} deep.`, [], 'Aim for two or three levels. Flatten deeper branches or promote them to their own section.'),
    rule('primary-count', 'Top-level items', 2, tree.length === 0 ? 0 : tree.length <= 7 ? 1 : tree.length <= 9 ? 0.7 : tree.length <= 12 ? 0.35 : 0.1,
      `${plural(tree.length, 'top-level item')}.`, [], 'Around seven or fewer top-level items are easier to scan. Merge related items or move some into groups.'),
    rule('group-size', 'Items in the largest list', 1.5, biggest <= 8 ? 1 : biggest <= 12 ? 0.7 : biggest <= 20 ? 0.35 : 0.1,
      `The largest list has ${plural(biggest, 'item')}.`, widest ? [widest.label] : [], 'Split long lists into labelled groups.'),
    rule('single-child', 'Groups with a single item', 1, 1 - clamp01(share(single.length, Math.max(1, groups.length)) * 1.5),
      single.length ? `${plural(single.length, 'group')} contain${single.length === 1 ? 's' : ''} only one item.` : 'No group has just one item.',
      names(single), 'A group with one item adds a click without adding choice. Promote the item or add its siblings.'),
    rule('balance', 'Balance between sections', 1, 1 - clamp01(cv / 1.5),
      sizes.length > 1 ? `Section sizes range from ${Math.min(...sizes)} to ${Math.max(...sizes)} items.` : 'Too few sections to compare.',
      [], 'Very uneven sections can hide content. Consider splitting the largest or merging the smallest.'),
  ];
}

function labels(project: Project): RuleResult[] {
  const all = flatten(project.tree);
  const total = all.length || 1;
  const empty = all.filter((f) => ['', 'new item', 'untitled'].includes(norm(f.item.label))).map((f) => f.item);
  const generic = all.filter((f) => GENERIC.has(norm(f.item.label)) && !empty.includes(f.item)).map((f) => f.item);
  const dupes: NavItem[] = [];
  const bySibling = new Map<string, NavItem[]>();
  for (const f of all) {
    const key = `${f.parentId ?? ''}|${norm(f.item.label)}`;
    bySibling.set(key, [...(bySibling.get(key) ?? []), f.item]);
  }
  for (const [key, list] of bySibling) if (list.length > 1 && !key.endsWith('|')) dupes.push(...list);
  const long = all.filter((f) => f.item.label.trim().length > 28 || f.item.label.trim().split(/\s+/).length > 4).map((f) => f.item);
  const styled = all.map((f) => f.item.label.trim()).filter((l) => /[a-z]/i.test(l));
  const kind = (l: string) => (l === l.toUpperCase() ? 'upper' : l === l.toLowerCase() ? 'lower' : /^[A-Z][a-z]*(\s+[A-Z][a-z]*)+$/.test(l) ? 'title' : 'sentence');
  const counts = styled.reduce<Record<string, number>>((m, l) => ({ ...m, [kind(l)]: (m[kind(l)] ?? 0) + 1 }), {});
  const dominant = Math.max(0, ...Object.values(counts)) / (styled.length || 1);

  return [
    rule('empty', 'Missing or placeholder labels', 3, empty.length === 0 ? 1 : 1 - clamp01(share(empty.length, total) * 4),
      empty.length ? `${plural(empty.length, 'item')} still ${empty.length === 1 ? 'has' : 'have'} no real label.` : 'Every item has a label.',
      names(empty), 'Give every item a short, specific label.'),
    rule('duplicate-labels', 'Repeated labels in the same list', 2, dupes.length === 0 ? 1 : 1 - clamp01(share(dupes.length, total) * 5),
      dupes.length ? `${plural(dupes.length, 'item')} share a label with a neighbour.` : 'No list repeats a label.',
      names(dupes), 'Two neighbours with the same label cannot be told apart. Rename one or merge them.'),
    rule('generic', 'Vague labels', 1.5, generic.length === 0 ? 1 : 1 - clamp01(share(generic.length, total) * 4),
      generic.length ? `${plural(generic.length, 'label')} could mean almost anything.` : 'No label is vague.',
      names(generic), 'Replace words like “More” or “Other” with what the page is about.'),
    rule('length', 'Long labels', 1, 1 - clamp01(share(long.length, total) * 2),
      long.length ? `${plural(long.length, 'label')} run past about four words or 28 characters.` : 'Labels are short.',
      names(long), 'Shorter labels scan faster and wrap less on phones.'),
    rule('case', 'Consistent capitalisation', 0.5, styled.length < 4 ? 1 : dominant,
      styled.length < 4 ? 'Too few labels to compare.' : `${Math.round(dominant * 100)}% of labels share one capitalisation style.`,
      [], 'Pick Title Case or sentence case and use it throughout.'),
  ];
}

function links(project: Project): RuleResult[] {
  const all = flatten(project.tree);
  const linkable = all.filter((f) => f.item.linkType !== 'none').map((f) => f.item);
  const placeholders = linkable.filter((i) => isPlaceholder(i.url));
  const problems = linkable.filter((i) => !isPlaceholder(i.url) && checkUrl(i.url, i.linkType).level !== 'ok');
  const byUrl = new Map<string, NavItem[]>();
  for (const i of linkable) {
    if (isPlaceholder(i.url)) continue;
    const key = i.url.trim().toLowerCase().replace(/\/$/, '');
    byUrl.set(key, [...(byUrl.get(key) ?? []), i]);
  }
  const dupes = [...byUrl.values()].filter((list) => list.length > 1).flat();
  const deadEnds = all.filter((f) => f.item.children.length === 0 && f.item.linkType === 'none').map((f) => f.item);
  const n = Math.max(1, linkable.length);

  return [
    rule('placeholders', 'Links with no destination yet', 2, 1 - clamp01(share(placeholders.length, n) * 1.5),
      placeholders.length ? `${plural(placeholders.length, 'link')} ${placeholders.length === 1 ? 'has' : 'have'} no destination.` : 'Every link has a destination.',
      names(placeholders), 'Add the real address before launch.'),
    rule('invalid-links', 'Links that look wrong', 3, 1 - clamp01(share(problems.length, n) * 4),
      problems.length ? `${plural(problems.length, 'link')} may be mistyped or the wrong type.` : 'No link looks mistyped.',
      names(problems), 'Open the item and read the link message.'),
    rule('duplicate-destinations', 'Several items, one destination', 2, 1 - clamp01(share(dupes.length, n) * 3),
      dupes.length ? `${plural(dupes.length, 'item')} point to a page another item also points to.` : 'Each destination is used once.',
      names(dupes), 'Duplicates dilute the menu. Keep one, or make the difference between them clear in the labels.'),
    rule('dead-ends', 'Labels that lead nowhere', 1.5, 1 - clamp01(share(deadEnds.length, Math.max(1, all.length)) * 3),
      deadEnds.length ? `${plural(deadEnds.length, 'item')} ${deadEnds.length === 1 ? 'is' : 'are'} plain text with nothing under ${deadEnds.length === 1 ? 'it' : 'them'}.` : 'Every item leads somewhere.',
      names(deadEnds), 'Add a link, or remove the label.'),
  ];
}

function grouping(project: Project): RuleResult[] {
  const all = flatten(project.tree);
  const hollow = all.filter((f) => f.item.children.length === 0 && (f.item.isGroupHeading || f.item.behaviour !== 'link')).map((f) => f.item);
  const nested = all.filter((f) => f.depth > 0);
  const described = nested.filter((f) => f.item.description.trim()).length;
  const wantsDescriptions = project.pattern === 'mega' && project.layout.showDescriptions;

  // Lexical overlap: a leaf that shares words with another section's name but none with its own section.
  const sections = project.tree.filter((i) => i.children.length >= 2);
  const sectionWords = sections.map((s) => new Set(tokens(s.label)));
  const flagged: string[] = [];
  let leaves = 0;
  sections.forEach((section, at) => {
    // How many items in this section use each word, so an item's own wording does not count as company.
    const uses = new Map<string, number>();
    for (const { item } of flatten(section.children)) for (const w of new Set(tokens(item.label))) uses.set(w, (uses.get(w) ?? 0) + 1);
    for (const { item } of flatten(section.children)) {
      if (item.children.length) continue;
      leaves++;
      const words = tokens(item.label);
      if (words.some((w) => sectionWords[at].has(w))) continue;
      const elsewhere = sections.findIndex((_, i) => i !== at && words.some((w) => sectionWords[i].has(w)));
      const sharesOwn = words.some((w) => (uses.get(w) ?? 0) > 1 && !sectionWords.some((set, i) => i !== at && set.has(w)));
      if (elsewhere >= 0 && !sharesOwn) flagged.push(`“${item.label}” (in ${section.label}) reads like ${sections[elsewhere].label}`);
    }
  });

  return [
    rule('empty-groups', 'Groups with nothing in them', 2, 1 - clamp01(share(hollow.length, Math.max(1, all.length)) * 4),
      hollow.length ? `${plural(hollow.length, 'group')} ${hollow.length === 1 ? 'is' : 'are'} set to open but ${hollow.length === 1 ? 'has' : 'have'} no items.` : 'Every group has items.',
      names(hollow), 'Add items, or turn the item into a plain link.'),
    rule('descriptions', 'Descriptions in the mega menu', 0.5, wantsDescriptions && nested.length ? share(described, nested.length) : 1,
      wantsDescriptions ? `${described} of ${nested.length} nested items have a description.` : 'Not needed for this pattern.',
      [], 'Short descriptions help people choose between similar links in a mega menu.'),
    rule('overlap', 'Items that may sit in the wrong section', 1.5, leaves === 0 ? 1 : 1 - clamp01(share(flagged.length, Math.max(3, leaves)) * 2),
      flagged.length ? `${plural(flagged.length, 'item')} use${flagged.length === 1 ? 's' : ''} words from another section's name.` : 'No item looks out of place by its wording.',
      flagged, 'This only compares words. Check whether each item belongs where it is.'),
  ];
}

function responsive(project: Project): RuleResult[] {
  const onPhone = (items: NavItem[]): NavItem[] => items.filter((i) => i.visibility.mobile).map((i) => ({ ...i, children: onPhone(i.children) }));
  const phone = onPhone(project.tree);
  const phoneLevels = maxDepth(phone);
  const taps = phoneLevels + 1;
  const desktopItems = flatten(project.tree).filter((f) => f.item.visibility.desktop);
  const hidden = desktopItems.filter((f) => !f.item.visibility.mobile).map((f) => f.item);
  const ranked = recommend(project);
  const rank = ranked.findIndex((r) => r.pattern === project.pattern);

  return [
    rule('phone-top', 'Top-level items on phones', 1.5, phone.length <= 6 ? 1 : phone.length <= 8 ? 0.7 : phone.length <= 12 ? 0.4 : 0.15,
      `${plural(phone.length, 'top-level item')} on phones.`, [], 'Long phone menus take more scrolling. Hide or group the least important items on phones.'),
    rule('phone-taps', 'Taps to reach the deepest item on a phone', 1.5, taps <= 3 ? 1 : taps === 4 ? 0.7 : taps === 5 ? 0.4 : 0.15,
      `${plural(taps, 'tap')} (open the menu, then one per level).`, [], 'Fewer levels on phones means fewer taps.'),
    rule('parity', 'Items hidden on phones', 1, 1 - clamp01(share(hidden.length, Math.max(1, desktopItems.length)) * 2),
      hidden.length ? `${plural(hidden.length, 'desktop item')} ${hidden.length === 1 ? 'is' : 'are'} hidden on phones.` : 'Phones show everything desktops do.',
      names(hidden), 'Hiding content on phones makes it harder to find. Do this deliberately.'),
    rule('pattern-fit', 'Fit of the chosen pattern', 1.5, ranked.length === 0 ? 1 : rank === 0 ? 1 : rank === 1 ? 0.75 : rank === 2 ? 0.55 : 0.3,
      ranked.length === 0 ? 'No items to compare yet.' : rank === 0 ? 'The chosen pattern is the best match for this structure.' : rank > 0 ? `The chosen pattern ranks ${rank + 1} of ${ranked.length} for this structure.` : 'The chosen pattern is not among the recommended ones for this structure.',
      [], 'See the Ideas tab for what fits better and why.'),
  ];
}

function accessibility(project: Project): RuleResult[] {
  const issues = runChecks(project);
  const errors = issues.filter((i) => i.severity === 'error');
  const warnings = issues.filter((i) => i.severity === 'warning');
  return [
    rule('a11y-errors', 'Accessibility errors', 3, 1 - clamp01(errors.length * 0.25),
      errors.length ? `${plural(errors.length, 'error')} found by the automated checks.` : 'No errors found by the automated checks.',
      errors.map((e) => e.title), 'Open the Checks tab and fix these first.'),
    rule('a11y-warnings', 'Accessibility warnings', 1, 1 - clamp01(warnings.length * 0.1),
      warnings.length ? `${plural(warnings.length, 'warning')} found.` : 'No warnings.',
      warnings.map((w) => w.title), 'Open the Checks tab to see each one.'),
  ];
}

const CATEGORIES: { id: keyof typeof CATEGORY_WEIGHTS; label: string; run: (p: Project) => RuleResult[] }[] = [
  { id: 'hierarchy', label: 'Hierarchy', run: hierarchy },
  { id: 'labels', label: 'Label clarity', run: labels },
  { id: 'links', label: 'Links', run: links },
  { id: 'grouping', label: 'Content grouping', run: grouping },
  { id: 'responsive', label: 'Responsive complexity', run: responsive },
  { id: 'accessibility', label: 'Accessibility', run: accessibility },
];

export function computeHealth(project: Project): HealthReport {
  const categories: CategoryResult[] = CATEGORIES.map((c) => {
    const rules = c.run(project);
    const total = rules.reduce((n, r) => n + r.weight, 0);
    return { id: c.id, label: c.label, weight: CATEGORY_WEIGHTS[c.id], score: rules.reduce((n, r) => n + r.score * r.weight, 0) / total, rules };
  });
  const score = Math.round(categories.reduce((n, c) => n + c.score * c.weight, 0) * 100);
  const contributions: Contribution[] = categories
    .flatMap((c) => {
      const total = c.rules.reduce((n, r) => n + r.weight, 0);
      return c.rules.map((rule) => ({ category: c.label, rule, lost: (1 - rule.score) * (rule.weight / total) * c.weight * 100 }));
    })
    .filter((c) => c.lost >= 0.05)
    .sort((a, b) => b.lost - a.lost);
  return { score, band: score >= 80 ? 'Strong' : score >= 60 ? 'Fair' : 'Needs work', categories, contributions, disclaimer: HEALTH_DISCLAIMER };
}

/* History ---------------------------------------------------------------------------------------- */

export interface HealthPoint {
  at: string;
  score: number;
  categories: Record<string, number>;
  /** What prompted the reading, such as "Saved version". */
  note: string;
}

const key = (projectId: string) => `naviqo:health:${projectId}`;
export const HEALTH_HISTORY_LIMIT = 60;

export function loadHealthHistory(projectId: string): HealthPoint[] {
  try {
    const raw = JSON.parse(localStorage.getItem(key(projectId)) ?? '[]');
    return Array.isArray(raw) ? raw.filter((p) => p && typeof p.score === 'number' && typeof p.at === 'string') : [];
  } catch {
    return [];
  }
}

export function recordHealth(project: Project, note: string, report = computeHealth(project)): HealthPoint[] {
  const point: HealthPoint = { at: new Date().toISOString(), score: report.score, note, categories: Object.fromEntries(report.categories.map((c) => [c.id, Math.round(c.score * 100)])) };
  const next = [...loadHealthHistory(project.id), point].slice(-HEALTH_HISTORY_LIMIT);
  try {
    localStorage.setItem(key(project.id), JSON.stringify(next));
  } catch {
    /* history is a convenience; ignore a full or blocked store */
  }
  return next;
}

export function clearHealthHistory(projectId: string) {
  try {
    localStorage.removeItem(key(projectId));
  } catch {
    /* nothing to clear */
  }
}
