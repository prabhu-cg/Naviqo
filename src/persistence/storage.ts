/** LocalStorage persistence. Unreadable data is preserved, never silently overwritten. */
import { parseProject } from '../model/schema';
import type { Project } from '../model/types';

export const STORAGE_KEY = 'naviqo:v1';
export const BACKUP_KEY = 'naviqo:backup';

interface Envelope {
  lastProjectId: string | null;
  /** Raw entries. Ones that fail validation are carried along untouched. */
  projects: unknown[];
}

export interface Library {
  projects: Project[];
  lastProjectId: string | null;
  warnings: string[];
}

const empty = (): Envelope => ({ lastProjectId: null, projects: [] });
const idOf = (raw: unknown) => (raw as { id?: unknown } | null)?.id;

/** `blocked` means unreadable data is still in place and must not be written over. */
function readEnvelope(): { envelope: Envelope; warning?: string; blocked?: boolean } {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { envelope: empty() };
    const data = JSON.parse(raw) as Envelope;
    if (!data || !Array.isArray(data.projects)) throw new Error('bad shape');
    return { envelope: data };
  } catch {
    let blocked = false;
    if (raw) {
      try {
        localStorage.setItem(BACKUP_KEY, raw);
        localStorage.removeItem(STORAGE_KEY);
      } catch {
        blocked = true;
      }
    }
    return {
      envelope: empty(),
      blocked,
      warning: !raw
        ? 'Browser storage is unavailable, so changes will not be saved.'
        : blocked
          ? 'Saved data is unreadable and could not be backed up, so it has been left untouched. New changes will not be saved.'
          : `Saved data was unreadable. A copy is kept in browser storage under “${BACKUP_KEY}”.`,
    };
  }
}

export function loadLibrary(): Library {
  const { envelope, warning } = readEnvelope();
  const projects: Project[] = [];
  const warnings = warning ? [warning] : [];
  for (const raw of envelope.projects) {
    const result = parseProject(raw);
    if (result.ok) projects.push(result.project);
    else warnings.push(`A saved project could not be opened (${result.error}). It has been left in storage.`);
  }
  return { projects, lastProjectId: envelope.lastProjectId, warnings };
}

/** Re-read before writing so other tabs' projects are not clobbered. */
function write(change: (envelope: Envelope) => Envelope): boolean {
  try {
    const { envelope, blocked } = readEnvelope();
    if (blocked) return false;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(change(envelope)));
    return true;
  } catch {
    return false;
  }
}

export const saveProject = (project: Project) =>
  write(({ projects }) => ({
    lastProjectId: project.id,
    projects: projects.some((p) => idOf(p) === project.id)
      ? projects.map((p) => (idOf(p) === project.id ? project : p))
      : [...projects, project],
  }));

export const deleteProject = (id: string) =>
  write(({ projects, lastProjectId }) => ({
    lastProjectId: lastProjectId === id ? null : lastProjectId,
    projects: projects.filter((p) => idOf(p) !== id),
  }));

export const setLastProject = (id: string | null) => write((envelope) => ({ ...envelope, lastProjectId: id }));

/** Restore points: copies of projects that were replaced by a restore, kept so the change can be reversed. */
export const RESTORE_KEY = 'naviqo:restore-points';
const RESTORE_LIMIT = 10;

export interface RestorePoint {
  id: string;
  savedAt: string;
  reason: string;
  /** Raw JSON, validated again when restored. */
  project: unknown;
}

export function listRestorePoints(): RestorePoint[] {
  try {
    const data = JSON.parse(localStorage.getItem(RESTORE_KEY) ?? '[]');
    return Array.isArray(data) ? data.filter((p) => p && typeof p.id === 'string' && p.project) : [];
  } catch {
    return [];
  }
}

export function addRestorePoint(project: Project, reason: string): boolean {
  try {
    const point: RestorePoint = { id: `${project.id}@${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, savedAt: new Date().toISOString(), reason, project };
    localStorage.setItem(RESTORE_KEY, JSON.stringify([point, ...listRestorePoints()].slice(0, RESTORE_LIMIT)));
    return true;
  } catch {
    return false;
  }
}

export function removeRestorePoint(id: string) {
  try {
    localStorage.setItem(RESTORE_KEY, JSON.stringify(listRestorePoints().filter((p) => p.id !== id)));
  } catch {
    /* nothing to remove if storage is blocked */
  }
}
