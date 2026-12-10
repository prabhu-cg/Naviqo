/**
 * Navigation Intelligence (V1): deterministic, rule-based pattern scoring.
 *
 * Every weight and threshold below is an initial hypothesis to be tuned through
 * usability testing. None of them is an empirically proven value.
 */
import { flatten, maxDepth } from '../model/tree';
import { PATTERNS, type LayoutSettings, type NavItem, type Pattern, type Project } from '../model/types';

export interface Preferences {
  primaryDevice: 'balanced' | 'desktop' | 'mobile';
  priority: 'simplicity' | 'discovery' | 'depth';
}

export const DEFAULT_PREFERENCES: Preferences = { primaryDevice: 'balanced', priority: 'simplicity' };

export interface Metrics {
  primaryCount: number;
  depth: number;
  totalItems: number;
  maxChildren: number;
  /** Share of non-primary items that have a description (0–1). */
  describedShare: number;
  featuredCount: number;
  /** Average number of descendants per primary item. */
  density: number;
}

export const WEIGHTS = { hierarchy: 0.25, itemCount: 0.2, density: 0.15, responsive: 0.25, requirements: 0.15 };
export type Dimension = keyof typeof WEIGHTS;

export function analyse(tree: NavItem[]): Metrics {
  const all = flatten(tree);
  const nested = all.filter((f) => f.depth > 0);
  return {
    primaryCount: tree.length,
    depth: maxDepth(tree),
    totalItems: all.length,
    maxChildren: all.reduce((max, f) => Math.max(max, f.item.children.length), 0),
    describedShare: nested.length ? nested.filter((f) => f.item.description.trim()).length / nested.length : 0,
    featuredCount: all.filter((f) => f.item.featured || f.item.image).length,
    density: tree.length ? nested.length / tree.length : 0,
  };
}

/** Per-pattern rules. Each returns a fit from 0 (poor) to 1 (strong). */
const RULES: Record<Pattern, Record<Dimension, (m: Metrics, p: Preferences) => number>> = {
  horizontal: {
    hierarchy: (m) => (m.depth <= 1 ? 1 : m.depth === 2 ? 0.9 : m.depth === 3 ? 0.45 : 0.15),
    itemCount: (m) => (m.primaryCount <= 6 ? 1 : m.primaryCount <= 8 ? 0.55 : 0.15),
    density: (m) => (m.density <= 3 ? 1 : m.density <= 5 ? 0.5 : 0.2),
    responsive: (_, p) => (p.primaryDevice === 'desktop' ? 1 : p.primaryDevice === 'balanced' ? 0.7 : 0.4),
    requirements: (_, p) => (p.priority === 'simplicity' ? 1 : p.priority === 'discovery' ? 0.45 : 0.2),
  },
  mega: {
    hierarchy: (m) => (m.depth <= 1 ? 0.1 : m.depth <= 3 ? 1 : 0.5),
    itemCount: (m) => (m.primaryCount <= 7 ? 0.9 : m.primaryCount <= 9 ? 0.5 : 0.15),
    density: (m) => Math.min(1, m.density / 5) * 0.7 + Math.min(1, m.describedShare + m.featuredCount * 0.25) * 0.3,
    responsive: (_, p) => (p.primaryDevice === 'desktop' ? 1 : p.primaryDevice === 'balanced' ? 0.55 : 0.2),
    requirements: (_, p) => (p.priority === 'discovery' ? 1 : p.priority === 'depth' ? 0.5 : 0.25),
  },
  sidebar: {
    hierarchy: (m) => (m.depth >= 3 ? 1 : m.depth === 2 ? 0.65 : 0.35),
    itemCount: (m) => (m.primaryCount >= 7 ? 1 : m.primaryCount >= 5 ? 0.65 : 0.4),
    density: (m) => (m.totalItems >= 20 ? 1 : m.totalItems >= 12 ? 0.7 : 0.35),
    responsive: (_, p) => (p.primaryDevice === 'desktop' ? 0.9 : p.primaryDevice === 'balanced' ? 0.55 : 0.3),
    requirements: (_, p) => (p.priority === 'depth' ? 1 : p.priority === 'simplicity' ? 0.4 : 0.45),
  },
  mobile: {
    hierarchy: (m) => (m.depth <= 2 ? 0.85 : m.depth === 3 ? 0.65 : 0.4),
    itemCount: (m) => (m.primaryCount <= 8 ? 0.7 : 0.55),
    density: (m) => (m.totalItems <= 15 ? 0.7 : 0.45),
    responsive: (_, p) => (p.primaryDevice === 'mobile' ? 1 : p.primaryDevice === 'balanced' ? 0.5 : 0.1),
    requirements: (_, p) => (p.priority === 'simplicity' ? 0.65 : 0.4),
  },
};

export function scorePattern(pattern: Pattern, metrics: Metrics, preferences: Preferences) {
  const parts = Object.fromEntries(
    (Object.keys(WEIGHTS) as Dimension[]).map((d) => [d, RULES[pattern][d](metrics, preferences)]),
  ) as Record<Dimension, number>;
  const score = (Object.keys(WEIGHTS) as Dimension[]).reduce((sum, d) => sum + parts[d] * WEIGHTS[d], 0);
  return { score: Math.round(score * 100), parts };
}

/** A pattern is only offered when the content can actually use it. */
function isSupported(pattern: Pattern, m: Metrics): boolean {
  if (pattern === 'mega') return m.depth >= 2;
  if (pattern === 'sidebar') return m.depth >= 2 || m.primaryCount >= 5;
  return true;
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

const COPY: Record<Pattern, { why: (m: Metrics) => string; strengths: string[]; limitations: string[]; responsive: string }> = {
  horizontal: {
    why: (m) => `You have ${plural(m.primaryCount, 'primary item')} across ${plural(m.depth, 'level')}, which a single row can show up front.`,
    strengths: ['Familiar and quick to scan', 'Keeps every primary choice visible', 'Takes little vertical space'],
    limitations: ['Rows get crowded beyond about six items', 'Deep levels become indented lists inside a dropdown'],
    responsive: 'Collapses to your chosen mobile menu on small screens. Check that labels fit on one line on tablet.',
  },
  mega: {
    why: (m) => `Parents hold up to ${plural(m.maxChildren, 'child item')}, with ${Math.round(m.describedShare * 100)}% of nested links described. Columns let people compare them at once.`,
    strengths: ['Shows grouped choices side by side', 'Room for descriptions, icons and a featured area'],
    limitations: ['Needs well-named groups to stay scannable', 'Large panels can feel heavy for small sites'],
    responsive: 'Columns reduce on tablet. On mobile it becomes your chosen mobile menu, so group order matters.',
  },
  sidebar: {
    why: (m) => `${plural(m.totalItems, 'item')} nested ${plural(m.depth, 'level')} deep suit a persistent, expandable hierarchy.`,
    strengths: ['Handles deep structures well', 'Shows where you are in the hierarchy', 'Scales as content grows'],
    limitations: ['Takes horizontal space from page content', 'Better for apps and documentation than marketing pages'],
    responsive: 'Can collapse to a narrow rail on tablet and becomes your chosen mobile menu on phones.',
  },
  mobile: {
    why: (m) => `A menu button keeps ${plural(m.primaryCount, 'primary item')} out of the way and gives touch users large targets.`,
    strengths: ['Same structure on every screen size', 'Generous touch targets', 'Works with deep content through drill-down'],
    limitations: ['Navigation is hidden until opened', 'Wastes space and discoverability on large desktops'],
    responsive: 'Designed for phones first. On desktop, consider showing key links alongside the menu button.',
  },
};

export interface Recommendation {
  pattern: Pattern;
  score: number;
  parts: Record<Dimension, number>;
  why: string;
  strengths: string[];
  limitations: string[];
  responsive: string;
  /** Presentation changes only. Content is never touched. */
  layout: Partial<LayoutSettings>;
}

export function recommend(project: Pick<Project, 'tree'>, preferences: Preferences = DEFAULT_PREFERENCES): Recommendation[] {
  const metrics = analyse(project.tree);
  if (metrics.primaryCount === 0) return [];
  const megaColumns = Math.max(2, Math.min(4, metrics.maxChildren)) as 2 | 3 | 4;
  const layouts: Record<Pattern, Partial<LayoutSettings>> = {
    horizontal: { alignment: metrics.primaryCount <= 4 ? 'end' : 'start' },
    mega: { megaColumns, megaWidth: megaColumns >= 4 ? 'full' : 'wide', showDescriptions: metrics.describedShare > 0 },
    sidebar: { sidebarCollapsed: false },
    mobile: { mobileVariant: metrics.depth >= 3 ? 'drawer' : metrics.totalItems <= 8 ? 'fullscreen' : 'accordion' },
  };
  return PATTERNS.filter((pattern) => isSupported(pattern, metrics))
    .map((pattern) => {
      const copy = COPY[pattern];
      return {
        pattern,
        ...scorePattern(pattern, metrics, preferences),
        why: copy.why(metrics),
        strengths: copy.strengths,
        limitations: copy.limitations,
        responsive: copy.responsive,
        layout: layouts[pattern],
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
}
