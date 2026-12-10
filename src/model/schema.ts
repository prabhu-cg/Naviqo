/** Runtime validation and migration for anything read from storage or imported. */
import { z } from 'zod';
import { flatten } from './tree';
import {
  BEHAVIOURS, FONTS, LINK_TYPES, MOBILE_VARIANTS, PATTERNS, SCHEMA_VERSION, SHADOWS, TARGETS, THEME_IDS,
  type NavItem, type Project,
} from './types';
import { hasSafeScheme, isSafeImageUrl } from './url';

export const LIMITS = { depth: 20, items: 2000 };

const id = z.string().min(1).max(80);
const short = z.string().max(300);
const long = z.string().max(2000);
const link = long.refine(hasSafeScheme, 'unsafe URL scheme');
const image = long.refine(isSafeImageUrl, 'images must use http(s) or a relative path');
const colour = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'expected a #rrggbb colour');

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
  })
  .partial();

const design = z.object({ themeId: z.enum(THEME_IDS), overrides: tokens });

const layout = z.object({
  brand: short,
  alignment: z.enum(['start', 'center', 'end']),
  megaColumns: z.union([z.literal(2), z.literal(3), z.literal(4)]),
  megaWidth: z.enum(['content', 'wide', 'full']),
  showIcons: z.boolean(),
  showDescriptions: z.boolean(),
  sidebarCollapsed: z.boolean(),
  mobileVariant: z.enum(MOBILE_VARIANTS),
  cta: z.object({ enabled: z.boolean(), title: short, text: long, label: short, url: link, image }),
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
  createdAt: z.string(),
  updatedAt: z.string(),
});

/** `migrations[n]` upgrades a version-n document to version n+1. Add one whenever SCHEMA_VERSION changes. */
export type Migrations = Record<number, (doc: Record<string, unknown>) => Record<string, unknown>>;
export const MIGRATIONS: Migrations = {};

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
function assertTreeSize(tree: unknown) {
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

export type ParseResult = { ok: true; project: Project } | { ok: false; error: string };

export function parseProject(input: unknown): ParseResult {
  try {
    if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('Not a Naviqo project.');
    const doc = migrate(input as Record<string, unknown>);
    assertTreeSize(doc.tree);
    const result = project.safeParse(doc);
    if (!result.success) {
      const issue = result.error.issues[0];
      throw new Error(`Invalid project: ${issue.path.join('.') || 'file'} — ${issue.message}`);
    }
    const ids = flatten(result.data.tree).map((f) => f.item.id);
    if (new Set(ids).size !== ids.length) throw new Error('Invalid project: duplicate item IDs.');
    return { ok: true, project: result.data };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Could not read project.' };
  }
}
