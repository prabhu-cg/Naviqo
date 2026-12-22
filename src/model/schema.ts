/** Runtime validation and migration for anything read from storage or imported. */
import { z } from 'zod';
import { flatten } from './tree';
import { defaultBreakpoints, defaultMega } from './factory';
import {
  ACTIVE_INDICATORS, BEHAVIOURS, EASINGS, FEATURED_STYLES, FOCUS_STYLES, FONTS, HEADER_POSITIONS, ICON_PLACEMENTS, IMAGE_POSITIONS,
  LINK_TYPES, MAX_UTILITY_LINKS, MAX_UTILITY_SUBLINKS, MEGA_ITEM_STYLES, MOBILE_VARIANTS, PATTERNS, SCHEMA_VERSION, SHADOWS, TARGETS, THEME_IDS,
  type NavItem, type Project,
} from './types';
import { hasSafeScheme, isSafeImageUrl, MAX_DATA_IMAGE_CHARS } from './url';

export const LIMITS = { depth: 20, items: 2000 };

const id = z.string().min(1).max(80);
const short = z.string().max(300);
const long = z.string().max(2000);
const link = long.refine(hasSafeScheme, 'unsafe URL scheme');
const image = z.string().max(MAX_DATA_IMAGE_CHARS).refine(isSafeImageUrl, 'images must use http(s) or a relative path');
const colour = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'expected a #rrggbb colour');
/** `''` means "derive it from the accent". */
const optionalColour = z.union([colour, z.literal('')]);

const item: z.ZodType<NavItem> = z.lazy(() =>
  z.object({
    id,
    label: short,
    description: long,
    url: link,
    linkType: z.enum(LINK_TYPES),
    target: z.enum(TARGETS),
    behaviour: z.enum(BEHAVIOURS),
    icon: short,
    badge: short,
    image,
    featured: z.boolean(),
    visibility: z.object({ desktop: z.boolean(), tablet: z.boolean(), mobile: z.boolean() }),
    isGroupHeading: z.boolean(),
    children: z.array(item),
  }),
);

const tokens = z
  .object({
    background: colour,
    text: colour,
    accent: colour,
    panelBackground: colour,
    borderColor: colour,
    font: z.enum(FONTS),
    fontSize: z.number().min(10).max(28),
    fontWeight: z.number().min(300).max(800),
    spacing: z.number().min(0).max(48),
    radius: z.number().min(0).max(32),
    borderWidth: z.number().min(0).max(6),
    shadow: z.enum(SHADOWS),
    letterSpacing: z.number().min(-0.05).max(0.3),
    lineHeight: z.number().min(1).max(2.4),
    itemGap: z.number().min(0).max(32),
    panelPadding: z.number().min(0).max(80),
    shadowY: z.number().min(0).max(60),
    shadowBlur: z.number().min(0).max(120),
    shadowOpacity: z.number().min(0).max(80),
    hoverBackground: optionalColour,
    hoverText: optionalColour,
    focusColor: optionalColour,
    focusWidth: z.number().min(1).max(8),
    focusOffset: z.number().min(0).max(8),
    focusStyle: z.enum(FOCUS_STYLES),
    activeColor: optionalColour,
    activeBackground: optionalColour,
    activeIndicator: z.enum(ACTIVE_INDICATORS),
    transitionMs: z.number().min(0).max(1000),
    easing: z.enum(EASINGS),
    headerHeight: z.number().min(40).max(160),
    headerPosition: z.enum(HEADER_POSITIONS),
  })
  .partial();

const design = z.object({ themeId: z.enum(THEME_IDS), overrides: tokens });

const banner = z.object({
  enabled: z.boolean(), title: short, text: long, label: short, url: link, image,
  position: z.enum(['top', 'bottom']), tone: z.enum(['accent', 'neutral']),
});

const weight = z.number().min(1).max(8);
const mega = z.object({
  widths: z.tuple([weight, weight, weight, weight]),
  asidePosition: z.enum(['right', 'left']),
  asideWidth: z.number().min(160).max(420),
  contentAlign: z.enum(['start', 'center']),
  maxWidth: z.number().min(480).max(1600),
  itemStyle: z.enum(MEGA_ITEM_STYLES),
  featuredStyle: z.enum(FEATURED_STYLES),
  imagePosition: z.enum(IMAGE_POSITIONS),
  placement: z.record(id, z.number().int().min(1).max(4)),
  banner,
});

const breakpoints = z
  .object({ tablet: z.number().int().min(600).max(1800), mobile: z.number().int().min(320).max(1400) })
  .refine((b) => b.mobile < b.tablet, 'the mobile breakpoint must be narrower than the tablet breakpoint');

const utilitySubLink = z.object({ id, label: short, url: link });
const utilitySide = z.array(utilitySubLink.extend({ icon: short, links: z.array(utilitySubLink).max(MAX_UTILITY_SUBLINKS) })).max(MAX_UTILITY_LINKS);
const utility = z.object({ enabled: z.boolean(), left: utilitySide, right: utilitySide });

const layout = z.object({
  utility: utility.optional(),
  brand: short,
  alignment: z.enum(['start', 'center', 'end']),
  megaColumns: z.union([z.literal(2), z.literal(3), z.literal(4)]),
  megaWidth: z.enum(['content', 'wide', 'full']),
  showIcons: z.boolean(),
  showDescriptions: z.boolean(),
  sidebarCollapsed: z.boolean(),
  mobileVariant: z.enum(MOBILE_VARIANTS),
  cta: z.object({ enabled: z.boolean(), title: short, text: long, label: short, url: link, image }),
  iconPlacement: z.enum(ICON_PLACEMENTS),
  breakpoints,
  mega,
});

const variation = z.object({
  id,
  name: short,
  source: z.enum(['manual', 'recommended']),
  pattern: z.enum(PATTERNS),
  design,
  layout,
  createdAt: z.string(),
});

const project = z.object({
  schemaVersion: z.literal(SCHEMA_VERSION),
  id,
  name: short.min(1),
  description: long,
  pattern: z.enum(PATTERNS),
  tree: z.array(item),
  design,
  layout,
  variations: z.array(variation),
  activeVariationId: z.string().nullable(),
  archived: z.boolean(),
  tags: z.array(z.string().trim().min(1).max(40)).max(20),
  createdAt: z.string(),
  updatedAt: z.string(),
});

/** Building blocks reused by templates and design-token files so they are validated exactly like projects. */
export const schemas = { item, tokens, design, layout };

/** `migrations[n]` upgrades a version-n document to version n+1. Add one whenever SCHEMA_VERSION changes. */
export type Migrations = Record<number, (doc: Record<string, unknown>) => Record<string, unknown>>;
export const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

/** V1.1 added icon placement, breakpoints and the mega menu builder settings to every layout. */
function upgradeLayout(layout: unknown): unknown {
  if (!isObject(layout)) return layout;
  return {
    iconPlacement: 'left',
    breakpoints: defaultBreakpoints(),
    ...layout,
    mega: { ...defaultMega(), ...(isObject(layout.mega) ? layout.mega : {}) },
  };
}

/** V2.0 added project management metadata. */
const upgradeToV3 = (doc: Record<string, unknown>) => ({ archived: false, tags: [], ...doc });

export const MIGRATIONS: Migrations = {
  1: (doc) => ({
    ...doc,
    layout: upgradeLayout(doc.layout),
    variations: Array.isArray(doc.variations)
      ? doc.variations.map((v) => (isObject(v) ? { ...v, layout: upgradeLayout(v.layout) } : v))
      : doc.variations,
  }),
  2: upgradeToV3,
};

export function migrate(
  doc: Record<string, unknown>,
  migrations: Migrations = MIGRATIONS,
  target = SCHEMA_VERSION,
): Record<string, unknown> {
  let version = doc.schemaVersion;
  if (typeof version !== 'number' || !Number.isInteger(version)) throw new Error('Missing schema version.');
  if (version > target) throw new Error(`Made with a newer version of Naviqo (schema ${version}).`);
  let current = doc;
  while ((version as number) < target) {
    const step = migrations[version as number];
    if (!step) throw new Error(`No migration available from schema ${version}.`);
    version = (version as number) + 1;
    current = { ...step(current), schemaVersion: version };
  }
  return current;
}

export const LIMIT_MESSAGE = `Limit reached: up to ${LIMITS.items} items and ${LIMITS.depth} levels.`;

/** Checked before recursive validation so hostile input cannot overflow the stack. */
export function assertTreeSize(tree: unknown) {
  const stack: { node: unknown; depth: number }[] = Array.isArray(tree) ? tree.map((node) => ({ node, depth: 1 })) : [];
  let count = 0;
  while (stack.length) {
    const { node, depth } = stack.pop()!;
    if (++count > LIMITS.items) throw new Error(`Too many navigation items (limit ${LIMITS.items}).`);
    if (depth > LIMITS.depth) throw new Error(`Navigation is nested too deeply (limit ${LIMITS.depth} levels).`);
    const children = (node as { children?: unknown })?.children;
    if (Array.isArray(children)) for (const child of children) stack.push({ node: child, depth: depth + 1 });
  }
}

export interface ParseSuccess {
  ok: true;
  project: Project;
  /** Set when the file was made by an older version and upgraded on the way in. */
  migratedFrom?: number;
  warnings: string[];
}
export interface ParseFailure {
  ok: false;
  /** The first problem, for one-line messages. */
  error: string;
  /** Every problem found (capped), each with its location. */
  errors: string[];
}
export type ParseResult = ParseSuccess | ParseFailure;

const MAX_REPORTED = 25;
const fail = (...errors: string[]): ParseFailure => ({ ok: false, error: errors[0], errors });

export function parseProject(input: unknown): ParseResult {
  try {
    if (!input || typeof input !== 'object' || Array.isArray(input)) return fail('Not a Naviqo project.');
    const version = (input as Record<string, unknown>).schemaVersion;
    const doc = migrate(input as Record<string, unknown>);
    assertTreeSize(doc.tree);
    const result = project.safeParse(doc);
    if (!result.success) {
      const errors = result.error.issues
        .slice(0, MAX_REPORTED)
        .map((issue) => `${issue.path.join('.') || 'file'} — ${issue.message}`);
      const more = result.error.issues.length - errors.length;
      return fail(...errors.map((e) => `Invalid project: ${e}`), ...(more > 0 ? [`…and ${more} more problems.`] : []));
    }
    const ids = flatten(result.data.tree).map((f) => f.item.id);
    if (new Set(ids).size !== ids.length) return fail('Invalid project: duplicate item IDs.');
    const warnings: string[] = [];
    const migratedFrom = typeof version === 'number' && version < SCHEMA_VERSION ? version : undefined;
    if (migratedFrom !== undefined) {
      warnings.push(`Made with Naviqo schema ${migratedFrom}. It was upgraded to schema ${SCHEMA_VERSION}; the original file is untouched.`);
    }
    const known = new Set(ids);
    const stale = Object.keys(result.data.layout.mega.placement).filter((key) => !known.has(key));
    if (stale.length) warnings.push(`${stale.length} mega menu column placement(s) refer to items that no longer exist and will be ignored.`);
    return { ok: true, project: result.data, migratedFrom, warnings };
  } catch (error) {
    return fail(error instanceof Error ? error.message : 'Could not read project.');
  }
}
