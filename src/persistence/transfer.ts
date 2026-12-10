import { newId } from '../model/factory';
import { parseProject, type ParseResult } from '../model/schema';
import type { Project } from '../model/types';

export const MAX_IMPORT_BYTES = 2_000_000;

export const serialiseProject = (project: Project) => JSON.stringify(project, null, 2);

/** Imported projects get a new project ID so they never overwrite an existing one. */
export function importProject(text: string): ParseResult {
  if (text.length > MAX_IMPORT_BYTES) return { ok: false, error: 'That file is too large (limit 2 MB).' };
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, error: 'That file is not valid JSON.' };
  }
  const result = parseProject(data);
  return result.ok ? { ok: true, project: { ...result.project, id: newId('project') } } : result;
}

export function downloadProject(project: Project) {
  const url = URL.createObjectURL(new Blob([serialiseProject(project)], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `${project.name.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase() || 'navigation'}.naviqo.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
