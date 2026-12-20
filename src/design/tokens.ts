/**
 * Design tokens as a file that is independent of any navigation content. A token file can restyle any project
 * without touching its information architecture, and a project's look can be exported for reuse.
 */
import { z } from 'zod';
import { isObject, schemas } from '../model/schema';
import { resolveTokens } from '../theme/themes';
import { APP_VERSION, ICON_PLACEMENTS, THEME_IDS, type DesignTokens, type Project, type ThemeId } from '../model/types';

export const TOKENS_FORMAT = 'naviqo.tokens';
export const TOKENS_FILE_VERSION = 1;
export const TOKENS_KEY = 'naviqo:design-systems';
export const MAX_DESIGN_SYSTEMS = 30;
export const MAX_TOKEN_BYTES = 200_000;

/** Which group of the file each design token belongs to. Groups are for readability only. */
const GROUPS = {
  colour: ['background', 'text', 'accent', 'panelBackground', 'borderColor', 'hoverBackground', 'hoverText', 'focusColor', 'activeColor', 'activeBackground'],
  typography: ['font', 'fontSize', 'fontWeight', 'letterSpacing', 'lineHeight'],
  spacing: ['spacing', 'itemGap', 'panelPadding', 'headerHeight'],
  border: ['radius', 'borderWidth', 'shadow', 'shadowY', 'shadowBlur', 'shadowOpacity'],
  states: ['focusWidth', 'focusOffset', 'focusStyle', 'activeIndicator'],
  motion: ['transitionMs', 'easing'],
  header: ['headerPosition'],
} as const satisfies Record<string, readonly (keyof DesignTokens)[]>;

type GroupName = keyof typeof GROUPS;

export interface TokenSet {
  theme?: ThemeId;
  groups: Partial<Record<GroupName, Partial<DesignTokens>>>;
  icons?: { placement?: (typeof ICON_PLACEMENTS)[number]; show?: boolean };
  breakpoints?: { tablet: number; mobile: number };
}

export interface TokenFile {
  format: typeof TOKENS_FORMAT;
  fileVersion: number;
  app: string;
  exportedAt: string;
  name: string;
  tokens: Record<string, unknown>;
}

/** The complete look of a project as a token file. */
export function tokenFileFor(project: Project, name: string, now = new Date()): TokenFile {
  const all = resolveTokens(project.design);
  const tokens: Record<string, unknown> = { theme: project.design.themeId };
  for (const [group, keys] of Object.entries(GROUPS)) {
    tokens[group] = Object.fromEntries(keys.map((k) => [k, all[k as keyof DesignTokens]]));
  }
  tokens.icons = { placement: project.layout.iconPlacement, show: project.layout.showIcons };
  tokens.breakpoints = { ...project.layout.breakpoints };
  return { format: TOKENS_FORMAT, fileVersion: TOKENS_FILE_VERSION, app: APP_VERSION, exportedAt: now.toISOString(), name: name.trim() || project.name, tokens };
}

export const serialiseTokens = (file: TokenFile) => JSON.stringify(file, null, 2);

const tokensEnvelope = z.object({
  format: z.literal(TOKENS_FORMAT),
  fileVersion: z.number().int().min(1),
  name: z.string().trim().min(1).max(120),
  tokens: z.record(z.string(), z.unknown()),
});

const iconsSchema = z.object({ placement: z.enum(ICON_PLACEMENTS).optional(), show: z.boolean().optional() }).strict();
const breakpointsSchema = z
  .object({ tablet: z.number().int().min(600).max(1800), mobile: z.number().int().min(320).max(1400) })
  .refine((b) => b.mobile < b.tablet, 'the mobile breakpoint must be narrower than the tablet breakpoint');

export type TokenParse = { ok: true; name: string; set: TokenSet } | { ok: false; error: string };

export function parseTokens(text: string): TokenParse {
  if (text.length > MAX_TOKEN_BYTES) return { ok: false, error: 'The file is too large for a token file.' };
  let doc: unknown;
  try {
    doc = JSON.parse(text);
  } catch {
    return { ok: false, error: 'The file is not valid JSON.' };
  }
  return parseTokenDocument(doc);
}

export function parseTokenDocument(doc: unknown): TokenParse {
  if (!isObject(doc) || doc.format !== TOKENS_FORMAT) return { ok: false, error: 'This is not a Naviqo design token file.' };
  if (typeof doc.fileVersion === 'number' && doc.fileVersion > TOKENS_FILE_VERSION) {
    return { ok: false, error: 'This token file was made by a newer version of Naviqo.' };
  }
  const envelope = tokensEnvelope.safeParse(doc);
  if (!envelope.success) return { ok: false, error: `${envelope.error.issues[0].path.join('.') || 'file'} — ${envelope.error.issues[0].message}` };
  const { tokens, name } = envelope.data;

  const set: TokenSet = { groups: {} };
  if (tokens.theme !== undefined) {
    if (typeof tokens.theme !== 'string' || !(THEME_IDS as readonly string[]).includes(tokens.theme)) return { ok: false, error: 'theme — unknown theme.' };
    set.theme = tokens.theme as ThemeId;
  }
  const flat: Record<string, unknown> = {};
  for (const [group, keys] of Object.entries(GROUPS)) {
    const value = tokens[group];
    if (value === undefined) continue;
    if (!isObject(value)) return { ok: false, error: `${group} — expected an object.` };
    for (const key of Object.keys(value)) {
      if (!(keys as readonly string[]).includes(key)) return { ok: false, error: `${group}.${key} — unknown token.` };
      flat[key] = value[key];
    }
  }
  const checked = schemas.tokens.strict().safeParse(flat);
  if (!checked.success) {
    const issue = checked.error.issues[0];
    const key = String(issue.path[0] ?? '');
    const group = Object.entries(GROUPS).find(([, keys]) => (keys as readonly string[]).includes(key))?.[0] ?? 'tokens';
    return { ok: false, error: `${group}.${key} — ${issue.message}` };
  }
  for (const [group, keys] of Object.entries(GROUPS)) {
    const part = Object.fromEntries(keys.filter((k) => k in checked.data).map((k) => [k, checked.data[k as keyof DesignTokens]]));
    if (Object.keys(part).length) set.groups[group as GroupName] = part;
  }
  if (tokens.icons !== undefined) {
    const icons = iconsSchema.safeParse(tokens.icons);
    if (!icons.success) return { ok: false, error: `icons — ${icons.error.issues[0].message}` };
    set.icons = icons.data;
  }
  if (tokens.breakpoints !== undefined) {
    const breakpoints = breakpointsSchema.safeParse(tokens.breakpoints);
    if (!breakpoints.success) return { ok: false, error: `breakpoints — ${breakpoints.error.issues[0].message}` };
    set.breakpoints = breakpoints.data;
  }
  return { ok: true, name, set };
}

/** Applies tokens to a project's design and layout. Navigation content is never touched. */
export function applyTokens(project: Project, set: TokenSet): Project {
  const overrides: Partial<DesignTokens> = { ...project.design.overrides };
  for (const part of Object.values(set.groups)) Object.assign(overrides, part);
  return {
    ...project,
    design: { themeId: set.theme ?? project.design.themeId, overrides },
    layout: {
      ...project.layout,
      iconPlacement: set.icons?.placement ?? project.layout.iconPlacement,
      showIcons: set.icons?.show ?? project.layout.showIcons,
      breakpoints: set.breakpoints ?? project.layout.breakpoints,
    },
  };
}

/* Saved design systems ------------------------------------------------------------------------------ */

export interface DesignSystem {
  id: string;
  name: string;
  savedAt: string;
  file: TokenFile;
}

export function loadDesignSystems(): DesignSystem[] {
  try {
    const raw = JSON.parse(localStorage.getItem(TOKENS_KEY) ?? '[]');
    if (!Array.isArray(raw)) return [];
    return raw.filter((entry): entry is DesignSystem => {
      if (!isObject(entry) || typeof entry.id !== 'string' || typeof entry.name !== 'string') return false;
      return parseTokenDocument(entry.file).ok;
    });
  } catch {
    return [];
  }
}

export function saveDesignSystem(entry: DesignSystem): boolean {
  try {
    const raw = JSON.parse(localStorage.getItem(TOKENS_KEY) ?? '[]');
    const list: unknown[] = Array.isArray(raw) ? raw.filter((e) => (e as { id?: unknown })?.id !== entry.id) : [];
    if (list.length >= MAX_DESIGN_SYSTEMS) return false;
    localStorage.setItem(TOKENS_KEY, JSON.stringify([...list, entry]));
    return true;
  } catch {
    return false;
  }
}

export function deleteDesignSystem(id: string): boolean {
  try {
    const raw = JSON.parse(localStorage.getItem(TOKENS_KEY) ?? '[]');
    if (!Array.isArray(raw)) return false;
    localStorage.setItem(TOKENS_KEY, JSON.stringify(raw.filter((e) => (e as { id?: unknown })?.id !== id)));
    return true;
  } catch {
    return false;
  }
}
