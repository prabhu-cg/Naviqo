/**
 * Project files. Exports are a small envelope around the project so the format and app version are visible;
 * imports accept the envelope, a bare project (V1.0 files) and multi-project backups. Nothing is applied
 * until the whole file has been validated.
 */
import { newId } from '../model/factory';
import { parseProject, type ParseResult } from '../model/schema';
import { APP_VERSION, SCHEMA_VERSION, type Project } from '../model/types';

export const MAX_IMPORT_BYTES = 8_000_000;
export const PROJECT_FORMAT = 'naviqo.project';
export const BACKUP_FORMAT = 'naviqo.backup';

export interface ProjectFile {
  format: typeof PROJECT_FORMAT;
  schemaVersion: number;
  app: string;
  exportedAt: string;
  project: Project;
}

export interface BackupFile {
  format: typeof BACKUP_FORMAT;
  schemaVersion: number;
  app: string;
  exportedAt: string;
  projects: Project[];
}

export const serialiseProject = (project: Project, now = new Date()) =>
  JSON.stringify(
    { format: PROJECT_FORMAT, schemaVersion: SCHEMA_VERSION, app: APP_VERSION, exportedAt: now.toISOString(), project } satisfies ProjectFile,
    null,
    2,
  );

export const serialiseBackup = (projects: Project[], now = new Date()) =>
  JSON.stringify(
    { format: BACKUP_FORMAT, schemaVersion: SCHEMA_VERSION, app: APP_VERSION, exportedAt: now.toISOString(), projects } satisfies BackupFile,
    null,
    2,
  );

export interface ImportEntry {
  /** Name shown in the report; falls back to a position when the file is too broken to have one. */
  label: string;
  result: ParseResult;
}

export interface ImportReport {
  kind: 'project' | 'backup';
  entries: ImportEntry[];
  /** Problems with the file itself, before any project was read. */
  fileError?: string;
}

const labelOf = (raw: unknown, index: number) => {
  const name = (raw as { name?: unknown } | null)?.name;
  return typeof name === 'string' && name ? name : `Project ${index + 1}`;
};

/** Reads and validates a file without applying anything. */
export function inspectImport(text: string): ImportReport {
  if (text.length > MAX_IMPORT_BYTES) return { kind: 'project', entries: [], fileError: 'That file is too large (limit 8 MB).' };
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch (error) {
    return { kind: 'project', entries: [], fileError: `That file is not valid JSON (${error instanceof Error ? error.message : 'parse error'}).` };
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return { kind: 'project', entries: [], fileError: 'Not a Naviqo file: expected a JSON object.' };
  }
  const doc = data as Record<string, unknown>;
  if (doc.format === BACKUP_FORMAT) {
    if (!Array.isArray(doc.projects)) return { kind: 'backup', entries: [], fileError: 'This backup has no projects list.' };
    if (typeof doc.schemaVersion === 'number' && doc.schemaVersion > SCHEMA_VERSION) {
      return { kind: 'backup', entries: [], fileError: `Made with a newer version of Naviqo (schema ${doc.schemaVersion}).` };
    }
    return { kind: 'backup', entries: doc.projects.map((raw, i) => ({ label: labelOf(raw, i), result: parseProject(raw) })) };
  }
  // The envelope wraps the project; V1.0 files are the bare project.
  const raw = doc.format === PROJECT_FORMAT ? doc.project : doc;
  return { kind: 'project', entries: [{ label: labelOf(raw, 0), result: parseProject(raw) }] };
}

/** Valid projects from a report, each given a new ID unless `keepIds` is set (used to replace on restore). */
export function acceptedProjects(report: ImportReport, keepIds = false): Project[] {
  return report.entries.flatMap((e) => (e.result.ok ? [keepIds ? e.result.project : { ...e.result.project, id: newId('project') }] : []));
}

/** Single-project import used by V1.0 callers. Imported projects get a new ID so they never overwrite another. */
export function importProject(text: string): ParseResult {
  const report = inspectImport(text);
  if (report.fileError) return { ok: false, error: report.fileError, errors: [report.fileError] };
  const entry = report.entries[0];
  if (report.kind === 'backup' || !entry) {
    const message = 'That is a multi-project backup. Use “Restore backup” to open it.';
    return { ok: false, error: message, errors: [message] };
  }
  return entry.result.ok ? { ...entry.result, project: { ...entry.result.project, id: newId('project') } } : entry.result;
}

const fileSafe = (name: string, fallback: string) => name.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase() || fallback;

/** Hands a file to the browser as a download. */
export function saveFile(data: BlobPart, filename: string, type = 'application/octet-stream') {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

const download = (text: string, filename: string) => saveFile(text, filename, 'application/json');

export const downloadProject = (project: Project) => download(serialiseProject(project), `${fileSafe(project.name, 'navigation')}.naviqo.json`);
export const downloadBackup = (projects: Project[]) =>
  download(serialiseBackup(projects), `naviqo-backup-${new Date().toISOString().slice(0, 10)}.json`);
