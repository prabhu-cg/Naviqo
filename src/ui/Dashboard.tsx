import { Download, FileUp, Trash2 } from 'lucide-react';
import { useRef, useState, type FormEvent } from 'react';
import { projectFromTemplate, TEMPLATES } from '../model/templates';
import { countDescendants } from '../model/tree';
import { PATTERN_LABELS, PATTERNS, type Pattern, type Project } from '../model/types';
import { downloadProject, importProject, MAX_IMPORT_BYTES } from '../persistence/transfer';
import { useStore } from '../state/store';
import { ConfirmDialog, Field } from './common';

export function Brand() {
  return (
    <div className="brand">
      <img src="./favicon.svg" alt="" width={28} height={28} />
      <div>
        <strong>Naviqo</strong>
        <span>Structure. Design. Navigate.</span>
      </div>
    </div>
  );
}

export function Dashboard() {
  const projects = useStore((s) => s.projects);
  const { open, removeProject } = useStore.getState();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [templateId, setTemplateId] = useState('blank');
  const [pattern, setPattern] = useState<Pattern>('horizontal');
  const [importError, setImportError] = useState('');
  const [doomed, setDoomed] = useState<Project | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  function create(event: FormEvent) {
    event.preventDefault();
    open(projectFromTemplate(templateId, { name, description, pattern }));
  }

  async function onFile(file: File | undefined) {
    if (!file) return;
    setImportError('');
    if (file.size > MAX_IMPORT_BYTES) return setImportError('That file is too large (limit 2 MB).');
    const result = importProject(await file.text());
    if (result.ok) open(result.project);
    else setImportError(result.error);
  }

  const recent = [...projects].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  return (
    <div className="dashboard">
      <header className="topbar">
        <Brand />
        <div className="row">
          <button type="button" className="btn" onClick={() => fileRef.current?.click()}>
            <FileUp size={16} aria-hidden /> Import JSON
          </button>
          <input ref={fileRef} type="file" accept=".json,application/json" hidden data-testid="import-input"
            onChange={(e) => { void onFile(e.target.files?.[0]); e.target.value = ''; }} />
        </div>
      </header>
      <main>
        {importError && <p className="notice error" role="alert">Import failed. {importError}</p>}

        {recent.length > 0 && (
          <section aria-labelledby="saved-h">
            <h2 id="saved-h">Your projects</h2>
            <ul className="cards">
              {recent.map((p) => (
                <li key={p.id} className="card">
                  <button type="button" className="card-main" onClick={() => open(p)}>
                    <strong>{p.name}</strong>
                    <span>{p.description || PATTERN_LABELS[p.pattern]}</span>
                    <small>
                      {p.tree.reduce((n, i) => n + 1 + countDescendants(i), 0)} items · edited {new Date(p.updatedAt).toLocaleDateString()}
                    </small>
                  </button>
                  <div className="card-actions">
                    <button type="button" className="icon-btn" aria-label={`Export ${p.name}`} onClick={() => downloadProject(p)}>
                      <Download size={16} aria-hidden />
                    </button>
                    <button type="button" className="icon-btn" aria-label={`Delete ${p.name}`} onClick={() => setDoomed(p)}>
                      <Trash2 size={16} aria-hidden />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section aria-labelledby="new-h">
          <h2 id="new-h">New navigation</h2>
          <form onSubmit={create} className="new-form">
            <fieldset>
              <legend>Start from</legend>
              <div className="cards">
                {TEMPLATES.map((t) => (
                  <label key={t.id} className={`card choice ${templateId === t.id ? 'is-picked' : ''}`}>
                    <input type="radio" name="template" value={t.id} checked={templateId === t.id}
                      onChange={() => { setTemplateId(t.id); setPattern(t.pattern); }} />
                    <strong>{t.name}</strong>
                    <span>{t.summary}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="form-row">
              <Field label="Project name">{(id) => <input id={id} value={name} maxLength={120} placeholder="My website" onChange={(e) => setName(e.target.value)} />}</Field>
              <Field label="Description (optional)">{(id) => <input id={id} value={description} maxLength={300} onChange={(e) => setDescription(e.target.value)} />}</Field>
              <Field label="Navigation pattern">
                {(id) => (
                  <select id={id} value={pattern} onChange={(e) => setPattern(e.target.value as Pattern)}>
                    {PATTERNS.map((p) => <option key={p} value={p}>{PATTERN_LABELS[p]}</option>)}
                  </select>
                )}
              </Field>
              <button type="submit" className="btn primary">Create project</button>
            </div>
          </form>
          <p className="muted">Projects are saved in this browser only. Export JSON to back them up or move them.</p>
        </section>
      </main>
      {doomed && (
        <ConfirmDialog
          title={`Delete project “${doomed.name}”?`}
          body="This cannot be undone. Export it first if you may need it later."
          confirmLabel="Delete project"
          onCancel={() => setDoomed(null)}
          onConfirm={() => { removeProject(doomed.id); setDoomed(null); }}
        />
      )}
    </div>
  );
}
