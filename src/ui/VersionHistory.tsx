import { GitCompare, History, RotateCcw, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { hasFeature } from '../config/entitlements';
import { diffProjects, diffSummary, type ProjectDiff } from '../history/diff';
import { deleteVersion, listVersions, restoreVersion, saveVersion, type Version } from '../history/versions';
import { recordHealth } from '../intelligence/health';
import { parseProject } from '../model/schema';
import { useStore } from '../state/store';
import { ConfirmDialog, Field } from './common';

const KIND: Record<Version['kind'], string> = { manual: 'Saved', auto: 'Automatic', restore: 'Before restore', import: 'Import' };

function Diff({ diff }: { diff: ProjectDiff }) {
  if (diff.identical) return <p className="hint">This version is the same as the current project.</p>;
  const line = (title: string, items: string[]) => items.length > 0 && (
    <li><strong>{title}</strong> <ul>{items.slice(0, 12).map((t, i) => <li key={i}>{t}</li>)}{items.length > 12 && <li>…and {items.length - 12} more</li>}</ul></li>
  );
  return (
    <ul className="diff">
      {line('Added since', diff.added.map((a) => `${a.label}${a.path ? ` in ${a.path}` : ''}`))}
      {line('Removed since', diff.removed.map((a) => `${a.label}${a.path ? ` from ${a.path}` : ''}`))}
      {line('Renamed', diff.renamed.map((a) => `“${a.from}” → “${a.label}”`))}
      {line('Moved', diff.moved.map((a) => `${a.label}: ${a.from} → ${a.path || 'top level'}`))}
      {line('Links changed', diff.relinked.map((a) => `${a.label}: ${a.from || '(none)'} → ${a.to || '(none)'}`))}
      {line('Other edits', diff.otherEdits.map((a) => a.label))}
      {line('Settings', diff.settings)}
    </ul>
  );
}

export function VersionHistory() {
  const project = useStore((s) => s.project)!;
  const { restoreProject } = useStore.getState();
  const [versions, setVersions] = useState(() => listVersions(project.id));
  const [label, setLabel] = useState('');
  const [message, setMessage] = useState('');
  const [comparing, setComparing] = useState<{ id: string; diff: ProjectDiff } | null>(null);
  const [restoring, setRestoring] = useState<Version | null>(null);
  const [deleting, setDeleting] = useState<Version | null>(null);
  const allowed = hasFeature('versionHistory');
  const refresh = () => setVersions(listVersions(project.id));

  if (!allowed) return <p className="hint">Version history is part of Pro.</p>;

  function save() {
    const result = saveVersion(project, label, 'manual');
    if (result.ok) {
      recordHealth(project, `Saved version “${result.version.label}”`);
      setLabel('');
      setMessage(`Saved “${result.version.label}”.`);
    } else setMessage(result.error);
    refresh();
  }

  function compare(v: Version) {
    if (comparing?.id === v.id) return setComparing(null);
    const parsed = parseProject(v.project);
    if (!parsed.ok) return setMessage(`This version could not be opened (${parsed.error}).`);
    setComparing({ id: v.id, diff: diffProjects(parsed.project, project) });
  }

  function restore(v: Version) {
    const result = restoreVersion(v, project.id);
    setRestoring(null);
    if (!result.ok) return setMessage(result.error);
    // Keep what is being replaced, so a restore can itself be reversed.
    saveVersion(project, `Before restoring “${v.label}”`, 'restore');
    restoreProject(result.project);
    setMessage(`Restored “${v.label}”. You can undo this, and the previous state is in the list.`);
    refresh();
  }

  return (
    <div className="stack-gap">
      <form className="row wrap" onSubmit={(e) => { e.preventDefault(); save(); }}>
        <div className="grow"><Field label="Name this version (optional)">{(id) => <input id={id} value={label} maxLength={80} placeholder="Before the redesign" onChange={(e) => setLabel(e.target.value)} />}</Field></div>
        <button type="submit" className="btn small"><History size={14} aria-hidden /> Save version</button>
      </form>
      <p className="hint">The project is also snapshotted automatically when you close it, at most every ten minutes, and only if something changed.</p>
      <div role="status">{message && <p className="notice">{message}</p>}</div>
      {versions.length === 0 ? <p className="hint">No versions yet.</p> : (
        <ul className="versions">
          {versions.map((v) => (
            <li key={v.id}>
              <div>
                <strong>{v.label}</strong>
                <span className="muted small-text"> {KIND[v.kind]} · {new Date(v.createdAt).toLocaleString()} · {v.items} items{v.score !== null ? ` · health ${v.score}` : ''}</span>
              </div>
              <div className="row wrap">
                <button type="button" className="btn small" aria-pressed={comparing?.id === v.id} aria-label={`Compare ${v.label} with the current project`} onClick={() => compare(v)}><GitCompare size={14} aria-hidden /> Compare</button>
                <button type="button" className="btn small" aria-label={`Restore ${v.label}`} onClick={() => setRestoring(v)}><RotateCcw size={14} aria-hidden /> Restore</button>
                <button type="button" className="icon-btn" aria-label={`Delete ${v.label}`} onClick={() => setDeleting(v)}><Trash2 size={14} aria-hidden /></button>
              </div>
              {comparing?.id === v.id && (
                <div role="region" aria-label={`Changes since ${v.label}`}>
                  <p className="hint">Current project compared with this version: {diffSummary(comparing.diff)}.</p>
                  <Diff diff={comparing.diff} />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {restoring && (
        <ConfirmDialog title={`Restore “${restoring.label}”?`} confirmLabel="Restore"
          body="The project's content and design are replaced by this version. What you have now is saved as a version first, and you can also undo."
          onCancel={() => setRestoring(null)} onConfirm={() => restore(restoring)} />
      )}
      {deleting && (
        <ConfirmDialog title={`Delete “${deleting.label}”?`} confirmLabel="Delete version" body="This version is removed from history. The project itself is not affected."
          onCancel={() => setDeleting(null)} onConfirm={() => { deleteVersion(project.id, deleting.id); setDeleting(null); setComparing(null); refresh(); }} />
      )}
    </div>
  );
}
