/**
 * Reusable templates saved by the user, and the versioned JSON files used to share them.
 * Everything read from storage or a file is validated and migrated exactly like a project.
 */
import { z } from 'zod';
import { newId } from '../model/factory';
import { assertTreeSize, isObject, migrate, schemas } from '../model/schema';
import { flatten } from '../model/tree';
import { APP_VERSION, PATTERNS, SCHEMA_VERSION, type DesignSettings, type LayoutSettings, type NavItem, type Pattern, type Project } from '../model/types';
import { createProject } from '../model/factory';

export const TEMPLATE_FORMAT = 'naviqo.template';
/** Bumped only when the template file layout itself changes. The contents follow the project schema version. */
export const TEMPLATE_FILE_VERSION = 1;
export const TEMPLATES_KEY = 'naviqo:templates';
export const MAX_TEMPLATES = 50;
export const MAX_TEMPLATE_BYTES = 8_000_000;

export interface CustomTemplate {
  id: string;
  name: string;
  summary: string;
  pattern: Pattern;
  design: DesignSettings;
  layout: LayoutSettings;
  tree: NavItem[];
  createdAt: string;
}

const templateSchema = z.object({
  id: z.string().min(1).max(80),
  name: z.string().trim().min(1).max(120),
  summary: z.string().max(300),
  pattern: z.enum(PATTERNS),
  design: schemas.design,
  layout: schemas.layout,
  tree: z.array(schemas.item),
  createdAt: z.string(),
});

export interface TemplateFile {
  format: typeof TEMPLATE_FORMAT;
  fileVersion: number;
  schemaVersion: number;
  app: string;
  exportedAt: string;
  templates: CustomTemplate[];
}

export function templateFromProject(project: Project, name: string, summary = ''): CustomTemplate {
  return structuredClone({
    id: newId('template'),
    name: name.trim() || project.name,
    summary: summary.trim(),
    pattern: project.pattern,
    design: project.design,
    layout: project.layout,
    tree: project.tree,
    createdAt: new Date().toISOString(),
  });
}

/** A new, independent project from a saved template. */
export function projectFromCustomTemplate(template: CustomTemplate, input: { name?: string; description?: string; pattern?: Pattern } = {}): Project {
  const copy = structuredClone(template);
  const project = createProject({
    name: input.name?.trim() || copy.name,
    description: input.description ?? copy.summary,
    pattern: input.pattern ?? copy.pattern,
    tree: copy.tree,
    layout: copy.layout,
  });
  return { ...project, design: copy.design };
}

export type TemplateParse = { ok: true; template: CustomTemplate } | { ok: false; error: string };

export function parseTemplate(raw: unknown, fileSchema: number = SCHEMA_VERSION): TemplateParse {
  try {
    if (!isObject(raw)) return { ok: false, error: 'Not a template.' };
    // Templates are upgraded with the same migrations as projects, so old files keep working.
    const doc = migrate({ ...raw, schemaVersion: fileSchema }, undefined, SCHEMA_VERSION) as Record<string, unknown>;
    assertTreeSize(doc.tree);
    const result = templateSchema.safeParse(doc);
    if (!result.success) {
      const issue = result.error.issues[0];
      return { ok: false, error: `${issue.path.join('.') || 'template'} — ${issue.message}` };
    }
    const ids = flatten(result.data.tree).map((f) => f.item.id);
    if (new Set(ids).size !== ids.length) return { ok: false, error: 'The template has duplicate item IDs.' };
    return { ok: true, template: result.data };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Could not read the template.' };
  }
}

export const serialiseTemplates = (templates: CustomTemplate[], now = new Date()) =>
  JSON.stringify(
    { format: TEMPLATE_FORMAT, fileVersion: TEMPLATE_FILE_VERSION, schemaVersion: SCHEMA_VERSION, app: APP_VERSION, exportedAt: now.toISOString(), templates } satisfies TemplateFile,
    null,
    2,
  );

export interface TemplateImport {
  templates: CustomTemplate[];
  problems: string[];
  fileError?: string;
}

/** Reads a template file. Valid templates are returned even when others in the file are not. */
export function inspectTemplateFile(text: string): TemplateImport {
  const fail = (fileError: string): TemplateImport => ({ templates: [], problems: [], fileError });
  if (text.length > MAX_TEMPLATE_BYTES) return fail('The file is too large (limit 8 MB).');
  let doc: unknown;
  try {
    doc = JSON.parse(text);
  } catch {
    return fail('The file is not valid JSON.');
  }
  if (!isObject(doc) || doc.format !== TEMPLATE_FORMAT) return fail('This is not a Naviqo template file.');
  if (typeof doc.fileVersion !== 'number' || doc.fileVersion > TEMPLATE_FILE_VERSION) {
    return fail('This template file was made by a newer version of Naviqo.');
  }
  const schema = doc.schemaVersion;
  if (typeof schema !== 'number' || !Number.isInteger(schema)) return fail('The file has no schema version.');
  if (schema > SCHEMA_VERSION) return fail(`Made with a newer version of Naviqo (schema ${schema}).`);
  if (!Array.isArray(doc.templates) || doc.templates.length === 0) return fail('The file contains no templates.');
  const templates: CustomTemplate[] = [];
  const problems: string[] = [];
  doc.templates.slice(0, MAX_TEMPLATES).forEach((raw, i) => {
    const result = parseTemplate(raw, schema);
    if (result.ok) templates.push(result.template);
    else problems.push(`Template ${i + 1}: ${result.error}`);
  });
  return { templates, problems };
}

/* Storage ------------------------------------------------------------------------------------------- */

export function loadTemplates(): { templates: CustomTemplate[]; problems: string[] } {
  try {
    const raw = JSON.parse(localStorage.getItem(TEMPLATES_KEY) ?? '[]');
    if (!Array.isArray(raw)) return { templates: [], problems: ['Saved templates were unreadable and were left untouched.'] };
    const templates: CustomTemplate[] = [];
    const problems: string[] = [];
    for (const entry of raw) {
      const result = parseTemplate(entry);
      if (result.ok) templates.push(result.template);
      else problems.push(`A saved template could not be opened (${result.error}). It was left in storage.`);
    }
    return { templates, problems };
  } catch {
    return { templates: [], problems: [] };
  }
}

/** Adds templates, keeping entries that failed validation untouched. Returns false when storage refuses the write. */
export function saveTemplates(add: CustomTemplate[]): boolean {
  try {
    const existing = JSON.parse(localStorage.getItem(TEMPLATES_KEY) ?? '[]');
    const kept: unknown[] = Array.isArray(existing) ? existing : [];
    const ids = new Set(kept.map((t) => (t as { id?: unknown })?.id));
    const next = [...kept, ...add.map((t) => (ids.has(t.id) ? { ...t, id: newId('template') } : t))];
    if (next.length > MAX_TEMPLATES) return false;
    localStorage.setItem(TEMPLATES_KEY, JSON.stringify(next));
    return true;
  } catch {
    return false;
  }
}

export function deleteTemplate(id: string): boolean {
  try {
    const existing = JSON.parse(localStorage.getItem(TEMPLATES_KEY) ?? '[]');
    if (!Array.isArray(existing)) return false;
    localStorage.setItem(TEMPLATES_KEY, JSON.stringify(existing.filter((t) => (t as { id?: unknown })?.id !== id)));
    return true;
  } catch {
    return false;
  }
}
