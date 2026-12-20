/**
 * Version history. Snapshots are kept in browser storage next to the project, validated again before they
 * are restored, and pruned to a fixed budget so history can never crowd out the projects themselves.
 */
import { parseProject } from '../model/schema';
import { flatten } from '../model/tree';
import type { Project } from '../model/types';
import { computeHealth } from '../intelligence/health';

export type VersionKind = 'manual' | 'auto' | 'restore' | 'import';

export interface Version {
  id: string;
  createdAt: string;
  label: string;
  kind: VersionKind;
  /** Navigation health when the version was saved, if it could be computed. */
  score: number | null;
  items: number;
  /** Raw project JSON. Validated by `restoreVersion`. */
  project: unknown;
}

export const MAX_VERSIONS = 30;
/** Rough ceiling for one project's history, in characters of JSON. */
export const VERSION_BUDGET = 1_500_000;
export const AUTO_INTERVAL_MS = 10 * 60_000;

const key = (projectId: string) => `naviqo:versions:${projectId}`;

export function listVersions(projectId: string): Version[] {
  try {
    const raw = JSON.parse(localStorage.getItem(key(projectId)) ?? '[]');
    return Array.isArray(raw)
      ? raw.filter((v): v is Version => !!v && typeof v.id === 'string' && typeof v.createdAt === 'string' && !!v.project).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      : [];
  } catch {
    return [];
  }
}

/** The parts of a project that matter when deciding whether anything changed. */
export const fingerprint = (project: Project) => JSON.stringify({ ...project, updatedAt: '', archived: false, tags: [] });

function prune(versions: Version[]): Version[] {
  let kept = [...versions].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const size = () => kept.reduce((n, v) => n + JSON.stringify(v.project).length, 0);
  // Drop the oldest automatic snapshots first, then the oldest of anything.
  while (kept.length > MAX_VERSIONS || (kept.length > 1 && size() > VERSION_BUDGET)) {
    const autos = kept.filter((v) => v.kind === 'auto');
    const victim = autos.length ? autos[autos.length - 1] : kept[kept.length - 1];
    kept = kept.filter((v) => v !== victim);
  }
  return kept;
}

export type SaveVersionResult = { ok: true; version: Version } | { ok: false; error: string };

export function saveVersion(project: Project, label: string, kind: VersionKind = 'manual', now = new Date()): SaveVersionResult {
  let score: number | null = null;
  try {
    score = computeHealth(project).score;
  } catch {
    score = null;
  }
  const version: Version = {
    id: `v_${now.getTime().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    createdAt: now.toISOString(),
    label: label.trim() || (kind === 'auto' ? 'Automatic snapshot' : 'Saved version'),
    kind,
    score,
    items: flatten(project.tree).length,
    project: structuredClone(project),
  };
  const next = prune([version, ...listVersions(project.id)]);
  try {
    localStorage.setItem(key(project.id), JSON.stringify(next));
  } catch {
    return { ok: false, error: 'Browser storage is full or blocked, so the version could not be saved. Export the project instead.' };
  }
  return next.includes(version) || next.some((v) => v.id === version.id)
    ? { ok: true, version }
    : { ok: false, error: 'This project is too large to keep in version history.' };
}

/** Takes a snapshot when something changed since the last one and enough time has passed. */
export function autoSnapshot(project: Project, now = new Date()): Version | null {
  const [latest] = listVersions(project.id);
  if (latest) {
    const parsed = parseProject(latest.project);
    if (parsed.ok && fingerprint(parsed.project) === fingerprint(project)) return null;
    if (latest.kind === 'auto' && now.getTime() - new Date(latest.createdAt).getTime() < AUTO_INTERVAL_MS) return null;
  } else if (flatten(project.tree).length === 0) return null;
  const result = saveVersion(project, 'Automatic snapshot', 'auto', now);
  return result.ok ? result.version : null;
}

export type RestoreResult = { ok: true; project: Project } | { ok: false; error: string };

/** The stored project, validated and migrated, with the identity of the project it belongs to. */
export function restoreVersion(version: Version, projectId: string): RestoreResult {
  const parsed = parseProject(version.project);
  if (!parsed.ok) return { ok: false, error: `This version could not be opened (${parsed.error}).` };
  return { ok: true, project: { ...parsed.project, id: projectId } };
}

export function deleteVersion(projectId: string, id: string): boolean {
  try {
    localStorage.setItem(key(projectId), JSON.stringify(listVersions(projectId).filter((v) => v.id !== id)));
    return true;
  } catch {
    return false;
  }
}

export function clearVersions(projectId: string) {
  try {
    localStorage.removeItem(key(projectId));
  } catch {
    /* nothing to clear */
  }
}
