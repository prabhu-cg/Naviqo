import { projectFromTemplate } from '../model/templates';
import { SCHEMA_VERSION } from '../model/types';
import { v1Project } from '../test/fixtures';
import { addRestorePoint, listRestorePoints, removeRestorePoint, RESTORE_KEY } from './storage';
import {
  acceptedProjects, BACKUP_FORMAT, importProject, inspectImport, MAX_IMPORT_BYTES, PROJECT_FORMAT, serialiseBackup, serialiseProject,
} from './transfer';

describe('project export', () => {
  it('writes a versioned envelope', () => {
    const project = projectFromTemplate('saas');
    const file = JSON.parse(serialiseProject(project, new Date('2026-01-02T03:04:05Z')));
    expect(file).toMatchObject({ format: PROJECT_FORMAT, schemaVersion: SCHEMA_VERSION, app: '2.0.0', exportedAt: '2026-01-02T03:04:05.000Z' });
    expect(file.project.id).toBe(project.id);
  });

  it('round-trips with a new project ID and identical content', () => {
    const project = projectFromTemplate('shop');
    project.layout.mega.placement = { [project.tree[0].id]: 2 };
    const result = importProject(serialiseProject(project));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.project.id).not.toBe(project.id);
    expect({ ...result.project, id: project.id }).toEqual(project);
  });
});

describe('project import', () => {
  it('reads a bare V1.0 file and says it was upgraded', () => {
    const report = inspectImport(JSON.stringify(v1Project('business')));
    expect(report.kind).toBe('project');
    const entry = report.entries[0];
    expect(entry.result.ok && entry.result.migratedFrom).toBe(1);
    expect(entry.result.ok && entry.result.warnings[0]).toMatch(/upgraded/);
  });

  it('imports a V1.0 file through the single-project helper, with a new ID', () => {
    const old = v1Project();
    const result = importProject(JSON.stringify(old));
    expect(result.ok && result.project.id).not.toBe(old.id);
    expect(result.ok && result.project.schemaVersion).toBe(SCHEMA_VERSION);
  });

  it.each([
    ['not JSON', 'nope', /not valid JSON/],
    ['an array', '[]', /expected a JSON object/],
    ['null', 'null', /expected a JSON object/],
    ['no version', '{"name":"x"}', /Missing schema version/],
    ['a newer version', JSON.stringify({ format: PROJECT_FORMAT, project: { schemaVersion: 50 } }), /newer version/],
  ])('rejects %s with a clear message and applies nothing', (_n, text, message) => {
    const report = inspectImport(text);
    const errors = [report.fileError, ...report.entries.flatMap((e) => (e.result.ok ? [] : e.result.errors))].join(' ');
    expect(errors).toMatch(message);
    expect(acceptedProjects(report)).toEqual([]);
  });

  it('lists every validation problem with its location', () => {
    const bad = structuredClone(projectFromTemplate('saas')) as any;
    bad.layout.mega.widths = [1, 1, 0, 1];
    bad.layout.breakpoints = { tablet: 700, mobile: 900 };
    bad.tree[0].url = 'javascript:alert(1)';
    const report = inspectImport(serialiseProject(bad));
    const result = report.entries[0].result;
    expect(result.ok).toBe(false);
    if (result.ok) return;
    const text = result.errors.join('\n');
    expect(text).toMatch(/layout\.mega\.widths/);
    expect(text).toMatch(/layout\.breakpoints/);
    expect(text).toMatch(/tree\.0\.url/);
  });

  it('rejects duplicate item IDs', () => {
    const bad = structuredClone(projectFromTemplate('business'));
    bad.tree[1].id = bad.tree[0].id;
    expect(inspectImport(serialiseProject(bad)).entries[0].result).toMatchObject({ ok: false, error: expect.stringMatching(/duplicate/) });
  });

  it('refuses oversize files', () => {
    expect(inspectImport(' '.repeat(MAX_IMPORT_BYTES + 1)).fileError).toMatch(/too large/);
  });

  it('survives a hostile deeply nested file without crashing', () => {
    let nested = '{"id":"a","children":[]}';
    for (let i = 0; i < 5000; i++) nested = `{"id":"a${i}","children":[${nested}]}`;
    const text = `{"schemaVersion":2,"tree":[${nested}]}`;
    const report = inspectImport(text);
    expect(report.entries[0].result.ok).toBe(false);
  });
});

describe('backup and restore', () => {
  const projects = () => [projectFromTemplate('saas'), projectFromTemplate('docs'), projectFromTemplate('shop')];

  it('backs up every project in one file', () => {
    const all = projects();
    const file = JSON.parse(serialiseBackup(all));
    expect(file).toMatchObject({ format: BACKUP_FORMAT, schemaVersion: SCHEMA_VERSION });
    expect(file.projects).toHaveLength(3);
  });

  it('restores all projects from a backup, as copies by default', () => {
    const all = projects();
    const report = inspectImport(serialiseBackup(all));
    expect(report.kind).toBe('backup');
    const copies = acceptedProjects(report);
    expect(copies).toHaveLength(3);
    expect(copies.map((p) => p.id)).not.toEqual(expect.arrayContaining(all.map((p) => p.id)));
    expect(acceptedProjects(report, true).map((p) => p.id)).toEqual(all.map((p) => p.id));
  });

  it('keeps the valid projects when one in the backup is damaged, and reports the damaged one', () => {
    const [a, b, c] = projects();
    const file = JSON.parse(serialiseBackup([a, b, c]));
    file.projects[1].layout.megaColumns = 9;
    const report = inspectImport(JSON.stringify(file));
    expect(report.entries.map((e) => e.result.ok)).toEqual([true, false, true]);
    expect(acceptedProjects(report)).toHaveLength(2);
    expect(report.entries[1].label).toBe(b.name);
  });

  it('accepts a backup containing V1.0 projects', () => {
    const file = { format: BACKUP_FORMAT, schemaVersion: 1, projects: [v1Project('saas'), v1Project('docs')] };
    const report = inspectImport(JSON.stringify(file));
    expect(acceptedProjects(report)).toHaveLength(2);
  });

  it('refuses a single-project call on a backup file', () => {
    expect(importProject(serialiseBackup(projects()))).toMatchObject({ ok: false, error: expect.stringMatching(/backup/) });
  });

  it('refuses a backup from a newer version and one without a projects list', () => {
    expect(inspectImport(JSON.stringify({ format: BACKUP_FORMAT, schemaVersion: 99, projects: [] })).fileError).toMatch(/newer/);
    expect(inspectImport(JSON.stringify({ format: BACKUP_FORMAT, schemaVersion: 2 })).fileError).toMatch(/no projects/);
  });
});

describe('restore points', () => {
  it('keeps, lists and removes copies of replaced projects, newest first, capped at ten', () => {
    const project = projectFromTemplate('saas');
    for (let i = 0; i < 12; i++) addRestorePoint({ ...project, name: `v${i}` }, 'test');
    const points = listRestorePoints();
    expect(points).toHaveLength(10);
    expect((points[0].project as { name: string }).name).toBe('v11');
    removeRestorePoint(points[0].id);
    expect(listRestorePoints()).toHaveLength(9);
  });
  it('ignores corrupted storage', () => {
    localStorage.setItem(RESTORE_KEY, '{oops');
    expect(listRestorePoints()).toEqual([]);
  });
});
