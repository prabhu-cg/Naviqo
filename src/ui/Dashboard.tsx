import { Archive, Download, FileUp, FolderOpen, Globe, LayoutTemplate, Plus, Trash2 } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { projectFromTemplate, TEMPLATES } from '../model/templates';
import { countDescendants } from '../model/tree';
import { PATTERN_LABELS, PATTERNS, type NavItem, type Pattern, type Project } from '../model/types';
import { downloadBackup, downloadProject } from '../persistence/transfer';
import { useStore } from '../state/store';
import { ConfirmDialog, Field } from './common';
import { Drawer } from './Drawer';
import { ImportDrawer } from './ImportDrawer';
import { Menu } from './Menu';
import { ThemeToggle } from './theme';

export function Brand() {
  return (
    <div className="brand">
      <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" width={32} height={32} />
      <div>
        <strong>Naviqo</strong>
        <span>Structure. Design. Navigate.</span>
      </div>
    </div>
  );
}

const DAY = 86_400_000;
const itemCount = (tree: NavItem[]) => tree.reduce((n, i) => n + 1 + countDescendants(i), 0);
const plural = (n: number) => `${n} item${n === 1 ? '' : 's'}`;

function editedText(iso: string) {
  const age = Date.now() - new Date(iso).getTime();
  if (age < 60_000) return 'Edited just now';
  if (age < 3_600_000) return `Edited ${Math.floor(age / 60_000)} min ago`;
  if (age < DAY) return `Edited ${Math.floor(age / 3_600_000)} h ago`;
  return `Edited ${new Date(iso).toLocaleDateString()}`;
}

function CreateDrawer({ initial, onClose }: { initial: string; onClose(): void }) {
  const open = useStore((s) => s.open);
  const templateFor = (id: string) => TEMPLATES.find((t) => t.id === id)!;
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [templateId, setTemplateId] = useState(initial);
  const [pattern, setPattern] = useState<Pattern>(templateFor(initial).pattern);

  function create(event: FormEvent) {
    event.preventDefault();
    open(projectFromTemplate(templateId, { name, description, pattern }));
  }

  return (
    <Drawer title="New project" onClose={onClose} footer={
      <>
        <button type="button" className="btn" onClick={onClose}>Cancel</button>
        <button type="submit" form="new-project" className="btn primary">Create project</button>
      </>
    }>
      <form id="new-project" onSubmit={create} className="stack-gap">
        <Field label="Project name">
          {(id) => <input id={id} data-autofocus value={name} maxLength={120} placeholder="My website" onChange={(e) => setName(e.target.value)} />}
        </Field>
        <Field label="Description (optional)">{(id) => <input id={id} value={description} maxLength={300} onChange={(e) => setDescription(e.target.value)} />}</Field>
        <fieldset>
          <legend>Start from</legend>
          <div className="choices">
            {TEMPLATES.map((t) => (
              <label key={t.id} className={`choice ${templateId === t.id ? 'is-picked' : ''}`}>
                <input type="radio" name="template" value={t.id} checked={templateId === t.id}
                  onChange={() => { setTemplateId(t.id); setPattern(t.pattern); }} />
                <span><strong>{t.name}</strong><small>{t.summary}</small></span>
              </label>
            ))}
          </div>
        </fieldset>
        <Field label="Navigation pattern">
          {(id) => (
            <select id={id} value={pattern} onChange={(e) => setPattern(e.target.value as Pattern)}>
              {PATTERNS.map((p) => <option key={p} value={p}>{PATTERN_LABELS[p]}</option>)}
            </select>
          )}
        </Field>
      </form>
    </Drawer>
  );
}

export function Dashboard() {
  const projects = useStore((s) => s.projects);
  const { open, removeProject } = useStore.getState();
  // The website links here as /app/?template=<id> to start from a particular example.
  const [creating, setCreating] = useState<string | null>(() => {
    const id = new URLSearchParams(window.location.search).get('template');
    return TEMPLATES.some((t) => t.id === id) ? id : null;
  });
  useEffect(() => {
    if (window.location.search) window.history.replaceState(null, '', window.location.pathname);
  }, []);
  const [importing, setImporting] = useState(false);
  const [doomed, setDoomed] = useState<Project | null>(null);
  const recent = [...projects].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  return (
    <div className="shell">
      <aside className="app-side">
        <Brand />
        <nav aria-label="Dashboard">
          <a href="#projects"><FolderOpen size={18} aria-hidden /> Projects</a>
          <a href="#examples"><LayoutTemplate size={18} aria-hidden /> Examples</a>
          <a href={import.meta.env.BASE_URL}><Globe size={18} aria-hidden /> Website</a>
        </nav>
        <div className="app-side-foot">
          <p>Free plan. Projects are saved in this browser only; export JSON to back them up.</p>
          <ThemeToggle />
        </div>
      </aside>

      <main className="page">
        <section aria-labelledby="projects" className="page-section">
          <header className="page-head">
            <h1 id="projects">Projects</h1>
            <div className="row wrap">
              <button type="button" className="btn" disabled={projects.length === 0} onClick={() => downloadBackup(projects)}><Archive size={16} aria-hidden /> Back up all</button>
              <button type="button" className="btn" onClick={() => setImporting(true)}><FileUp size={16} aria-hidden /> Import JSON</button>
              <button type="button" className="btn primary" onClick={() => setCreating('blank')}><Plus size={16} aria-hidden /> New project</button>
            </div>
          </header>
          {recent.length === 0 ? (
            <p className="empty-block">No projects yet. Start with a blank one, or open an example below and change it to suit you.</p>
          ) : (
            <ul className="projects">
              {recent.map((p) => (
                <li key={p.id} className="project">
                  <div className="project-top">
                    <h2><button type="button" className="stretched" onClick={() => open(p)}>{p.name}</button></h2>
                    <Menu label={`Actions for ${p.name}`} items={[
                      { label: 'Export JSON', icon: Download, run: () => downloadProject(p) },
                      { label: 'Delete project', icon: Trash2, danger: true, run: () => setDoomed(p) },
                    ]} />
                  </div>
                  <p>{p.description || PATTERN_LABELS[p.pattern]}</p>
                  <p className="project-meta">
                    <span>{plural(itemCount(p.tree))}</span>
                    <span className={Date.now() - new Date(p.updatedAt).getTime() < DAY ? 'recent' : ''}>{editedText(p.updatedAt)}</span>
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="examples" className="page-section">
          <h2 id="examples">Start from an example</h2>
          <ul className="examples">
            {TEMPLATES.filter((t) => t.id !== 'blank').map((t) => (
              <li key={t.id}>
                <div>
                  <h3>{t.name}</h3>
                  <p>{t.summary}</p>
                </div>
                <span>{PATTERN_LABELS[t.pattern]}</span>
                <button type="button" className="btn small" aria-label={`Use ${t.name}`} onClick={() => setCreating(t.id)}>Use</button>
              </li>
            ))}
          </ul>
        </section>
      </main>

      {creating && <CreateDrawer initial={creating} onClose={() => setCreating(null)} />}
      {importing && <ImportDrawer onClose={() => setImporting(false)} />}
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
