import { TriangleAlert, X } from 'lucide-react';
import { useStore } from '../state/store';
import { ConfirmDialog } from './common';
import { Dashboard } from './Dashboard';
import { Workspace } from './Workspace';
import { countDescendants, findItem } from '../model/tree';

export function App() {
  const project = useStore((s) => s.project);
  const warnings = useStore((s) => s.warnings);
  const dismiss = useStore((s) => s.dismissWarnings);
  const pendingId = useStore((s) => s.pendingDeleteId);
  const { requestDelete, confirmDelete } = useStore.getState();
  const pending = pendingId && project ? findItem(project.tree, pendingId) : null;
  const nested = pending ? countDescendants(pending) : 0;

  return (
    <>
      {warnings.length > 0 && (
        <div className="banner" role="alert">
          <TriangleAlert size={18} aria-hidden />
          <div>{warnings.map((w, i) => <p key={i}>{w}</p>)}</div>
          <button type="button" className="icon-btn" aria-label="Dismiss warning" onClick={dismiss}><X size={16} aria-hidden /></button>
        </div>
      )}
      {project ? <Workspace key={project.id} /> : <Dashboard />}
      {pending && (
        <ConfirmDialog
          title={`Delete “${pending.label || 'Untitled'}”?`}
          body={nested ? `This also deletes its ${nested} nested item${nested === 1 ? '' : 's'}. You can undo this.` : 'You can undo this.'}
          confirmLabel="Delete"
          onConfirm={confirmDelete}
          onCancel={() => requestDelete(null)}
        />
      )}
    </>
  );
}
