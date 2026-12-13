import { CircleAlert, CircleCheck, History, TriangleAlert } from 'lucide-react';
import { useState } from 'react';
import { parseProject } from '../model/schema';
import { PATTERN_LABELS } from '../model/types';
import { countDescendants } from '../model/tree';
import { addRestorePoint, listRestorePoints, removeRestorePoint, type RestorePoint } from '../persistence/storage';
import { acceptedProjects, inspectImport, MAX_IMPORT_BYTES, type ImportReport } from '../persistence/transfer';
import { useStore } from '../state/store';
import { ConfirmDialog, Field } from './common';
import { Drawer } from './Drawer';

const items = (tree: Parameters<typeof countDescendants>[0][]) => tree.reduce((n, i) => n + 1 + countDescendants(i), 0);

function EntryReport({ label, result }: ImportReport['entries'][number]) {
  if (!result.ok) {
    return (
      <li className="import-entry bad">
        <CircleAlert size={16} aria-label="Cannot be imported" />
        <div>
          <strong>{label}</strong>
          <p>Cannot be imported. Nothing was changed.</p>
          <ul className="import-errors">{result.errors.map((e, i) => <li key={i}>{e}</li>)}</ul>
        </div>
      </li>
    );
  }
  const p = result.project;
  return (
    <li className={`import-entry ${result.warnings.length ? 'warn' : 'good'}`}>
      {result.warnings.length ? <TriangleAlert size={16} aria-label="Imported with notes" /> : <CircleCheck size={16} aria-label="Valid" />}
      <div>
        <strong>{p.name}</strong>
        <p>{PATTERN_LABELS[p.pattern]} · {items(p.tree)} items · {p.variations.length} saved variation{p.variations.length === 1 ? '' : 's'}</p>
        {result.warnings.map((w, i) => <p key={i} className="hint">{w}</p>)}
      </div>
    </li>
  );
}

/** Reads a project or backup file, shows exactly what was found, and applies nothing until confirmed. */
export function ImportDrawer({ onClose }: { onClose(): void }) {
  const open = useStore((s) => s.open);
  const existing = useStore((s) => s.projects);
  const { addProjects } = useStore.getState();
  const [report, setReport] = useState<ImportReport | null>(null);
  const [points, setPoints] = useState<RestorePoint[]>(listRestorePoints);
  const [replaceAsk, setReplaceAsk] = useState(false);
  const [done, setDone] = useState('');

  async function onFile(file: File | undefined) {
    if (!file) return;
    setReport(null);
    setDone('');
    if (file.size > MAX_IMPORT_BYTES) return setReport({ kind: 'project', entries: [], fileError: 'That file is too large (limit 8 MB).' });
    setReport(inspectImport(await file.text()));
  }

  const valid = report ? acceptedProjects(report) : [];
  const keepIds = report ? acceptedProjects(report, true) : [];
  const clashes = keepIds.filter((p) => existing.some((e) => e.id === p.id));
  const isBackup = report?.kind === 'backup';

  function addCopies() {
    if (report?.kind === 'project' && valid[0]) return open(valid[0]);
    const result = addProjects(valid);
    setDone(`${result.added} project${result.added === 1 ? '' : 's'} added.`);
    setReport(null);
  }
  function replace() {
    const result = addProjects(keepIds, { replace: true });
    setDone(`${result.added} added and ${result.replaced} replaced. Replaced projects were kept as restore points below.`);
    setPoints(listRestorePoints());
    setReport(null);
    setReplaceAsk(false);
  }
  function restore(point: RestorePoint) {
    const result = parseProject(point.project);
    if (!result.ok) return setDone(`That restore point could not be read: ${result.error}`);
    const current = existing.find((p) => p.id === result.project.id);
    if (current) addRestorePoint(current, 'Replaced by a restore point');
    addProjects([result.project], { replace: true });
    removeRestorePoint(point.id);
    setPoints(listRestorePoints());
    setDone(`Restored “${result.project.name}”.`);
  }

  return (
    <Drawer title="Import or restore" onClose={onClose} footer={
      <>
        <button type="button" className="btn" onClick={onClose}>Close</button>
        {isBackup && clashes.length > 0 && (
          <button type="button" className="btn" disabled={valid.length === 0} onClick={() => setReplaceAsk(true)}>Replace {clashes.length} existing</button>
        )}
        <button type="button" className="btn primary" disabled={valid.length === 0} onClick={addCopies}>
          {isBackup ? `Add ${valid.length} as new` : 'Add project'}
        </button>
      </>
    }>
      <div className="stack-gap">
        <Field label="Naviqo JSON file" hint={<p className="hint">A project, or a backup of several. Files from V1.0 are upgraded automatically. Nothing is changed until you confirm.</p>}>
          {(id) => <input id={id} type="file" accept=".json,application/json" data-testid="import-input" data-autofocus onChange={(e) => void onFile(e.target.files?.[0])} />}
        </Field>
        {report?.fileError && <p className="notice error" role="alert">Import failed. {report.fileError}</p>}
        {report && !report.fileError && report.entries.some((e) => !e.result.ok) && (
          <p className="notice error" role="alert">Import failed for {report.entries.filter((e) => !e.result.ok).length} of {report.entries.length}. {valid.length ? 'The valid ones can still be added.' : ''}</p>
        )}
        {report && report.entries.length > 0 && <ul className="import-report" aria-label="Import report">{report.entries.map((e, i) => <EntryReport key={i} {...e} />)}</ul>}
        {done && <p className="notice ok" role="status">{done}</p>}

        {points.length > 0 && (
          <section aria-label="Restore points">
            <h3><History size={15} aria-hidden /> Restore points</h3>
            <p className="muted small-text">Copies of projects that a restore replaced. Kept in this browser.</p>
            <ul className="restore-list">
              {points.map((p) => {
                const name = (p.project as { name?: string }).name ?? 'Project';
                return (
                  <li key={p.id}>
                    <div><strong>{name}</strong><span className="muted small-text">{new Date(p.savedAt).toLocaleString()} · {p.reason}</span></div>
                    <button type="button" className="btn small" aria-label={`Restore ${name} from ${new Date(p.savedAt).toLocaleString()}`} onClick={() => restore(p)}>Restore</button>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </div>
      {replaceAsk && (
        <ConfirmDialog title="Replace existing projects?" confirmLabel="Replace"
          body={`${clashes.map((c) => `“${c.name}”`).join(', ')} will be replaced by the versions in this file. The current versions are kept as restore points.`}
          onCancel={() => setReplaceAsk(false)} onConfirm={replace} />
      )}
    </Drawer>
  );
}
