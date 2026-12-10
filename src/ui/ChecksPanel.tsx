import { CircleAlert, CircleCheck, Info, TriangleAlert } from 'lucide-react';
import { runChecks } from '../checks/accessibility';
import { useStore } from '../state/store';

const ICON = { error: CircleAlert, warning: TriangleAlert, info: Info };

export function ChecksPanel({ onOpenItem }: { onOpenItem(): void }) {
  const project = useStore((s) => s.project)!;
  const select = useStore((s) => s.select);
  const issues = runChecks(project);
  return (
    <div className="stack-gap">
      <h3>Accessibility and content checks</h3>
      {issues.length === 0 ? (
        <p className="notice ok"><CircleCheck size={16} aria-hidden /> No problems found by the basic checks.</p>
      ) : (
        <ul className="issues">
          {issues.map((issue) => {
            const Icon = ICON[issue.severity];
            return (
              <li key={issue.id} className={issue.severity}>
                <Icon size={16} aria-label={issue.severity} />
                <div>
                  <strong>{issue.title}</strong>
                  <p>{issue.detail}</p>
                  {issue.itemId && (
                    <button type="button" className="link-btn" onClick={() => { select(issue.itemId!); onOpenItem(); }}>Fix this item</button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <p className="muted small-text">Automated checks catch only some problems. Test with a keyboard and a screen reader before launch.</p>
    </div>
  );
}
