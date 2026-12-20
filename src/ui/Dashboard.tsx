import { Archive, ArchiveRestore, Copy, Download, FileUp, FolderOpen, Globe, LayoutTemplate, Plus, Search, Trash2, Upload } from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { hasFeature, isProPreview } from '../config/entitlements';
import { visibleProjects } from '../model/search';
import { deleteTemplate, inspectTemplateFile, loadTemplates, projectFromCustomTemplate, saveTemplates, serialiseTemplates, type CustomTemplate } from '../templates/custom';
import { projectFromTemplate, TEMPLATES } from '../model/templates';
import { countDescendants } from '../model/tree';
import { PATTERN_LABELS, PATTERNS, type NavItem, type Pattern, type Project } from '../model/types';
import { downloadBackup, downloadProject, saveFile } from '../persistence/transfer';
import { useStore } from '../state/store';
import { ConfirmDialog, Field } from './common';
import { Drawer } from './Drawer';
import { ImportDrawer } from './ImportDrawer';
import { LogoMark } from './LogoMark';
import { Menu } from './Menu';
import { ThemeToggle } from './theme';

export function Brand() {
  return (
    <div className="brand">
      <LogoMark />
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
  const [custom, setCustom] = useState(() => loadTemplates());
  const builtIn = (id: string) => TEMPLATES.find((t) => t.id === id);
  const advancedOk = hasFeature('advancedTemplates');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [templateId, setTemplateId] = useState(initial);
  const [pattern, setPattern] = useState<Pattern>(builtIn(initial)?.pattern ?? 'horizontal');
  const [message, setMessage] = useState('');
  const picked: CustomTemplate | undefined = custom.templates.find((t) => t.id === templateId);

  function create(event: FormEvent) {
    event.preventDefault();
    const input = { name, description, pattern };
    open(picked ? projectFromCustomTemplate(picked, input) : projectFromTemplate(templateId, input));
  }

  async function importFile(file: File | undefined) {
    if (!file) return;
    const report = inspectTemplateFile(await file.text());
    if (report.fileError) return setMessage(`Import failed. ${report.fileError}`);
    const ok = report.templates.length > 0 && saveTemplates(report.templates);
    setCustom(loadTemplates());
    setMessage(ok
      ? `Added ${report.templates.length} template${report.templates.length === 1 ? '' : 's'}.${report.problems.length ? ` ${report.problems.length} could not be read: ${report.problems.join(' ')}` : ''}`
      : report.templates.length ? 'The templates could not be saved: storage is full, blocked, or you have reached the limit of 50.' : `Nothing was added. ${report.problems.join(' ')}`);
  }

  const choose = (id: string, p: Pattern) => { setTemplateId(id); setPattern(p); };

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
            {TEMPLATES.map((t) => {
              const locked = t.tier === 'advanced' && !advancedOk;
              return (
                <label key={t.id} className={`choice ${templateId === t.id ? 'is-picked' : ''}`}>
                  <input type="radio" name="template" value={t.id} checked={templateId === t.id} disabled={locked} onChange={() => choose(t.id, t.pattern)} />
                  <span>
                    <strong>{t.name}{t.tier === 'advanced' && <span className="pro-tag">{locked ? 'Pro' : isProPreview('advancedTemplates') ? 'Pro preview' : 'Pro'}</span>}</strong>
                    <small>{t.summary}</small>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
        <fieldset>
          <legend>Your templates</legend>
          {!hasFeature('customTemplates') ? (
            <p className="hint">Saving your own templates is part of Pro.</p>
          ) : (
            <>
              {custom.templates.length === 0 && <p className="hint">None yet. Save one from a project's Project tab, or import a template file.</p>}
              <div className="choices">
                {custom.templates.map((t) => (
                  <div key={t.id} className="choice-row">
                    <label className={`choice ${templateId === t.id ? 'is-picked' : ''}`}>
                      <input type="radio" name="template" value={t.id} checked={templateId === t.id} onChange={() => choose(t.id, t.pattern)} />
                      <span><strong>{t.name}</strong><small>{t.summary || PATTERN_LABELS[t.pattern]}</small></span>
                    </label>
                    <button type="button" className="icon-btn" aria-label={`Download ${t.name}`} onClick={() => saveFile(serialiseTemplates([t]), `${t.name.replace(/[^a-z0-9]+/gi, '-').toLowerCase() || 'template'}.naviqo-template.json`, 'application/json')}><Download size={14} aria-hidden /></button>
                    <button type="button" className="icon-btn" aria-label={`Delete template ${t.name}`} onClick={() => { deleteTemplate(t.id); if (templateId === t.id) choose('blank', 'horizontal'); setCustom(loadTemplates()); }}><Trash2 size={14} aria-hidden /></button>
                  </div>
                ))}
              </div>
              <label className="btn small file-btn">
                <Upload size={14} aria-hidden /> Import template file
                <input type="file" accept=".json,application/json" data-testid="template-input" onChange={(e) => { void importFile(e.target.files?.[0]); e.target.value = ''; }} />
              </label>
              {custom.problems.length > 0 && <p className="hint error">{custom.problems.join(' ')}</p>}
              <div role="status">{message && <p className={`notice ${message.startsWith('Import failed') ? 'error' : ''}`}>{message}</p>}</div>
            </>
          )}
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
  const { open, removeProject, duplicateProject, archiveProject } = useStore.getState();
  // The website links here as /app/?template=<id> to start from a particular example.
  const [creating, setCreating] = useState<string | null>(() => {
    const id = new URLSearchParams(window.location.search).get('template');
    return TEMPLATES.some((t) => t.id === id) ? id : null;
  });
  // Projects and Examples are two views of this page. The address keeps the choice so it survives a reload.
  const [view, setView] = useState<'projects' | 'examples'>(() => (window.location.hash === '#examples' ? 'examples' : 'projects'));
  const show = (next: 'projects' | 'examples') => {
    setView(next);
    window.history.replaceState(null, '', `${window.location.pathname}${next === 'examples' ? '#examples' : ''}`);
  };
  useEffect(() => {
    if (window.location.search) window.history.replaceState(null, '', `${window.location.pathname}${window.location.hash}`);
  }, []);
  const [importing, setImporting] = useState(false);
  const [doomed, setDoomed] = useState<Project | null>(null);
  const [query, setQuery] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const recent = useMemo(() => visibleProjects(projects, { query, archived: showArchived }), [projects, query, showArchived]);
  const archivedCount = projects.filter((p) => p.archived).length;

  return (
    <div className="shell">
      <aside className="app-side">
        <Brand />
        <nav aria-label="Dashboard">
          <a href="#projects" aria-current={view === 'projects' ? 'page' : undefined} onClick={(e) => { e.preventDefault(); show('projects'); }}><FolderOpen size={18} aria-hidden /> Projects</a>
          <a href="#examples" aria-current={view === 'examples' ? 'page' : undefined} onClick={(e) => { e.preventDefault(); show('examples'); }}><LayoutTemplate size={18} aria-hidden /> Examples</a>
          <a href={import.meta.env.BASE_URL}><Globe size={18} aria-hidden /> Website</a>
        </nav>
        <div className="app-side-foot">
          <p>Free plan. Projects are saved in this browser only; export JSON to back them up.</p>
        </div>
      </aside>

      <main className="page">
        {/* The header stays put while the page scrolls, so choosing Projects or Examples never collapses it. */}
        <header className="page-head sticky">
          <h1 id="projects">{view === 'examples' ? 'Examples' : 'Projects'}</h1>
          <div className="row wrap">
            <ThemeToggle />
            <button type="button" className="btn primary" onClick={() => setCreating('blank')}><Plus size={16} aria-hidden /> New project</button>
            <Menu label="Backup & import" trigger={{ text: 'Backup & import' }} items={[
              { label: 'Back up all', icon: Archive, disabled: projects.length === 0, run: () => downloadBackup(projects) },
              { label: 'Import JSON', icon: FileUp, run: () => setImporting(true) },
            ]} />
          </div>
        </header>
        {view === 'projects' && (
        <section aria-labelledby="projects" className="page-section">
          {projects.length > 0 && (
            <div className="row wrap project-tools">
              <div className="search-field">
                <Search size={16} aria-hidden />
                <input type="search" aria-label="Search projects" placeholder="Search names, tags and menu items" value={query} onChange={(e) => setQuery(e.target.value)} />
              </div>
              {(archivedCount > 0 || showArchived) && (
                <label className="check"><input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} /> Show archived ({archivedCount})</label>
              )}
            </div>
          )}
          {recent.length === 0 ? (
            <p className="empty-block">{projects.length === 0 ? 'No projects yet. Start with a blank one, or choose an example from the Examples page and change it to suit you.' : query ? `No ${showArchived ? 'archived ' : ''}projects match “${query}”.` : showArchived ? 'No archived projects.' : 'Every project is archived. Tick “Show archived” to see them.'}</p>
          ) : (
            <ul className="projects">
              {recent.map((p) => (
                <li key={p.id} className="project">
                  <div className="project-top">
                    <h2><button type="button" className="stretched" onClick={() => open(p)}>{p.name}</button></h2>
                    <Menu label={`Actions for ${p.name}`} items={[
                      { label: 'Duplicate', icon: Copy, run: () => duplicateProject(p.id) },
                      p.archived
                        ? { label: 'Restore from archive', icon: ArchiveRestore, run: () => archiveProject(p.id, false) }
                        : { label: 'Archive', icon: Archive, run: () => archiveProject(p.id, true) },
                      { label: 'Export JSON', icon: Download, run: () => downloadProject(p) },
                      { label: 'Delete project', icon: Trash2, danger: true, run: () => setDoomed(p) },
                    ]} />
                  </div>
                  <p>{p.description || PATTERN_LABELS[p.pattern]}</p>
                  {p.tags.length > 0 && <p className="tags">{p.tags.map((t) => <button key={t} type="button" className="tag" onClick={() => setQuery(t)} aria-label={`Search for tag ${t}`}>{t}</button>)}</p>}
                  <p className="project-meta">
                    <span>{plural(itemCount(p.tree))}</span>
                    <span className={Date.now() - new Date(p.updatedAt).getTime() < DAY ? 'recent' : ''}>{editedText(p.updatedAt)}</span>
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
        )}

        {view === 'examples' && (
        <section aria-labelledby="examples" className="page-section">
          <h2 id="examples">Start from an example</h2>
          <ul className="examples">
            {TEMPLATES.filter((t) => t.id !== 'blank').map((t) => (
              <li key={t.id}>
                <div>
                  <h3>{t.name}</h3>
                  <p>{t.summary}</p>
                </div>
                <span>{PATTERN_LABELS[t.pattern]}{t.tier === 'advanced' && <span className="pro-tag">{isProPreview('advancedTemplates') ? 'Pro preview' : 'Pro'}</span>}</span>
                <button type="button" className="btn small" aria-label={`Use ${t.name}`} onClick={() => setCreating(t.id)}>Use</button>
              </li>
            ))}
          </ul>
        </section>
        )}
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
