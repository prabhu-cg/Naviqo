import { Download, Save, Trash2, Upload } from 'lucide-react';
import { useState } from 'react';
import { hasFeature, isProPreview } from '../config/entitlements';
import { deleteDesignSystem, loadDesignSystems, MAX_TOKEN_BYTES, parseTokenDocument, parseTokens, saveDesignSystem, serialiseTokens, tokenFileFor, type TokenFile, type TokenParse } from '../design/tokens';
import { newId } from '../model/factory';
import { saveFile } from '../persistence/transfer';
import { useStore } from '../state/store';
import { saveTemplates, serialiseTemplates, templateFromProject } from '../templates/custom';
import { Field, Section } from './common';
import { VersionHistory } from './VersionHistory';

const TAG_LIMIT = 20;

function Tags({ value, onChange }: { value: string[]; onChange(tags: string[]): void }) {
  const [draft, setDraft] = useState(value.join(', '));
  const commit = () => {
    const tags = [...new Set(draft.split(',').map((t) => t.trim().slice(0, 40)).filter(Boolean))].slice(0, TAG_LIMIT);
    setDraft(tags.join(', '));
    if (tags.join('\n') !== value.join('\n')) onChange(tags);
  };
  return (
    <Field label="Tags" hint={<p className="hint">Separate with commas. Up to {TAG_LIMIT}. Used for searching the project list.</p>}>
      {(id) => <input id={id} value={draft} onChange={(e) => setDraft(e.target.value)} onBlur={commit} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), commit())} />}
    </Field>
  );
}

function SaveAsTemplate() {
  const project = useStore((s) => s.project)!;
  const [name, setName] = useState('');
  const [summary, setSummary] = useState('');
  const [message, setMessage] = useState('');
  if (!hasFeature('customTemplates')) return <p className="hint">Saving your own templates is part of Pro.</p>;
  return (
    <div className="stack-gap">
      <Field label="Template name">{(id) => <input id={id} value={name} maxLength={120} placeholder={project.name} onChange={(e) => setName(e.target.value)} />}</Field>
      <Field label="Description (optional)">{(id) => <input id={id} value={summary} maxLength={300} onChange={(e) => setSummary(e.target.value)} />}</Field>
      <div className="row wrap">
        <button type="button" className="btn small" onClick={() => {
          const template = templateFromProject(project, name, summary);
          setMessage(saveTemplates([template]) ? `Saved “${template.name}”. It appears under “Your templates” when you start a project.` : 'The template could not be saved: storage is full, blocked, or you have reached the limit of 50.');
        }}><Save size={14} aria-hidden /> Save as template</button>
        <button type="button" className="btn small" onClick={() => {
          const template = templateFromProject(project, name, summary);
          saveFile(serialiseTemplates([template]), `${template.name.replace(/[^a-z0-9]+/gi, '-').toLowerCase() || 'template'}.naviqo-template.json`, 'application/json');
        }}><Download size={14} aria-hidden /> Download as file</button>
      </div>
      <div role="status">{message && <p className="notice">{message}</p>}</div>
      <p className="hint">A template keeps the structure, design and layout. Items stay fully editable in every project made from it.</p>
    </div>
  );
}

function DesignSystems() {
  const project = useStore((s) => s.project)!;
  const { applyDesignTokens } = useStore.getState();
  const [systems, setSystems] = useState(loadDesignSystems);
  const [name, setName] = useState('');
  const [pending, setPending] = useState<{ name: string; parsed: Extract<TokenParse, { ok: true }> } | null>(null);
  const [message, setMessage] = useState('');
  const saved = hasFeature('designSystems');

  async function read(file: File | undefined) {
    if (!file) return;
    setPending(null);
    if (file.size > MAX_TOKEN_BYTES) return setMessage('That file is too large for a design token file.');
    const parsed = parseTokens(await file.text());
    if (!parsed.ok) return setMessage(`Import failed. ${parsed.error}`);
    setMessage('');
    setPending({ name: parsed.name, parsed });
  }

  const summary = (p: Extract<TokenParse, { ok: true }>) => {
    const groups = Object.keys(p.set.groups);
    return [p.set.theme && 'theme', ...groups, p.set.icons && 'icons', p.set.breakpoints && 'breakpoints'].filter(Boolean).join(', ');
  };

  return (
    <div className="stack-gap">
      <p className="hint">Tokens are the look only: colours, type, spacing, borders, icons and breakpoints. Applying them never changes your navigation content.</p>
      <div className="row wrap">
        <button type="button" className="btn small" onClick={() => saveFile(serialiseTokens(tokenFileFor(project, name || project.name)), `${(name || project.name).replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.naviqo-tokens.json`, 'application/json')}>
          <Download size={14} aria-hidden /> Export tokens
        </button>
        <label className="btn small file-btn">
          <Upload size={14} aria-hidden /> Import tokens
          <input type="file" accept=".json,application/json" data-testid="tokens-input" onChange={(e) => { void read(e.target.files?.[0]); e.target.value = ''; }} />
        </label>
      </div>
      {pending && (
        <div className="notice" role="group" aria-label="Apply imported tokens">
          <div>
            <strong>{pending.name}</strong>
            <p className="hint">Will change: {summary(pending.parsed) || 'nothing'}. Your menu items stay as they are.</p>
          </div>
          <button type="button" className="btn small primary" onClick={() => { applyDesignTokens(pending.parsed.set); setMessage(`Applied “${pending.name}”. You can undo this.`); setPending(null); }}>Apply</button>
          <button type="button" className="btn small" onClick={() => setPending(null)}>Cancel</button>
        </div>
      )}
      <div role="status">{message && <p className={`notice ${message.startsWith('Import failed') ? 'error' : ''}`}>{message}</p>}</div>

      {saved ? (
        <>
          <div className="row wrap">
            <div className="grow"><Field label="Save this look as a design system">{(id) => <input id={id} value={name} maxLength={80} placeholder="Brand 2026" onChange={(e) => setName(e.target.value)} />}</Field></div>
            <button type="button" className="btn small" onClick={() => {
              const file = tokenFileFor(project, name || project.name);
              const ok = saveDesignSystem({ id: newId('system'), name: file.name, savedAt: new Date().toISOString(), file });
              setMessage(ok ? `Saved “${file.name}”.` : 'Could not save: storage is full, blocked, or the limit of 30 is reached.');
              setSystems(loadDesignSystems());
            }}>Save</button>
          </div>
          {systems.length > 0 && (
            <ul className="versions" aria-label="Saved design systems">
              {systems.map((s) => (
                <li key={s.id}>
                  <strong>{s.name}</strong>
                  <div className="row wrap">
                    <button type="button" className="btn small" aria-label={`Apply ${s.name}`} onClick={() => {
                      const parsed = parseTokenDocument(s.file as TokenFile);
                      if (parsed.ok) { applyDesignTokens(parsed.set); setMessage(`Applied “${s.name}”. You can undo this.`); }
                    }}>Apply</button>
                    <button type="button" className="icon-btn" aria-label={`Delete ${s.name}`} onClick={() => { deleteDesignSystem(s.id); setSystems(loadDesignSystems()); }}><Trash2 size={14} aria-hidden /></button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      ) : <p className="hint">Saving a library of design systems is part of Pro.</p>}
    </div>
  );
}

export function ProjectPanel() {
  const project = useStore((s) => s.project)!;
  const { setMeta } = useStore.getState();
  return (
    <div className="project-panel">
      <Section title="Details" defaultOpen>
        <div className="stack-gap">
          <Field label="Description">{(id) => <textarea id={id} rows={2} value={project.description} maxLength={300} onChange={(e) => setMeta({ description: e.target.value })} />}</Field>
          <Tags value={project.tags} onChange={(tags) => setMeta({ tags })} />
          <dl className="meta">
            <dt>Created</dt><dd>{new Date(project.createdAt).toLocaleString()}</dd>
            <dt>Last edited</dt><dd>{new Date(project.updatedAt).toLocaleString()}</dd>
            <dt>Stored</dt><dd>In this browser only. Export JSON to back it up.</dd>
          </dl>
        </div>
      </Section>
      <Section title={`Version history${isProPreview('versionHistory') ? ' (Pro preview)' : ''}`} defaultOpen><VersionHistory /></Section>
      <Section title={`Design system${isProPreview('designSystems') ? ' (Pro preview)' : ''}`}><DesignSystems /></Section>
      <Section title={`Templates${isProPreview('customTemplates') ? ' (Pro preview)' : ''}`}><SaveAsTemplate /></Section>
    </div>
  );
}
