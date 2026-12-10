import { projectFromTemplate } from '../model/templates';
import { BACKUP_KEY, deleteProject, loadLibrary, saveProject, STORAGE_KEY } from './storage';
import { importProject, serialiseProject } from './transfer';

describe('storage', () => {
  it('saves, reloads the most recent project and deletes', () => {
    const a = projectFromTemplate('saas');
    const b = projectFromTemplate('docs');
    saveProject(a);
    saveProject(b);
    expect(loadLibrary()).toMatchObject({ lastProjectId: b.id, projects: [{ id: a.id }, { id: b.id }] });
    deleteProject(b.id);
    expect(loadLibrary()).toMatchObject({ lastProjectId: null, projects: [{ id: a.id }] });
  });

  it('backs up corrupted data instead of losing it', () => {
    localStorage.setItem(STORAGE_KEY, '{not json');
    const library = loadLibrary();
    expect(library.projects).toEqual([]);
    expect(library.warnings[0]).toMatch(/unreadable/);
    expect(localStorage.getItem(BACKUP_KEY)).toBe('{not json');
  });

  it('keeps an invalid entry untouched when saving others', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ lastProjectId: null, projects: [{ id: 'broken', schemaVersion: 99 }] }));
    expect(loadLibrary().warnings).toHaveLength(1);
    saveProject(projectFromTemplate('blank'));
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!).projects[0]).toEqual({ id: 'broken', schemaVersion: 99 });
  });
});

describe('import and export', () => {
  it('round-trips with a new project ID', () => {
    const project = projectFromTemplate('shop');
    const result = importProject(serialiseProject(project));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.project.id).not.toBe(project.id);
    expect(result.project.tree).toEqual(project.tree);
  });

  it('rejects junk', () => {
    expect(importProject('nope')).toMatchObject({ ok: false });
    expect(importProject('[]')).toMatchObject({ ok: false });
    expect(importProject('{"schemaVersion":1}')).toMatchObject({ ok: false });
  });
});
