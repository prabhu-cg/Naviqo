import { CircleAlert, CircleCheck, Info, TriangleAlert } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { countBySeverity, groupIssues, runChecks, type Issue, type Severity } from '../checks/accessibility';
import { auditRendered } from '../checks/render-audit';
import { useStore } from '../state/store';

const ICON = { error: CircleAlert, warning: TriangleAlert, info: Info };
const LABEL: Record<Severity, string> = { error: 'Errors', warning: 'Warnings', info: 'Suggestions' };

function IssueRow({ issue, onOpenItem }: { issue: Issue; onOpenItem(id: string): void }) {
  const Icon = ICON[issue.severity];
  return (
    <li className={issue.severity}>
      <Icon size={16} aria-label={issue.severity} />
      <div>
        <strong>{issue.title}</strong>
        <p>{issue.detail}</p>
        <details className="why">
          <summary>Why it matters and how to fix it</summary>
          <p><b>Why it matters.</b> {issue.why}</p>
          <p><b>Suggested fix.</b> {issue.fix}</p>
          {issue.wcag && <p className="muted small-text">WCAG 2.2 success criterion {issue.wcag}</p>}
        </details>
        {issue.itemId && <button type="button" className="link-btn" onClick={() => onOpenItem(issue.itemId!)}>Fix this item</button>}
      </div>
    </li>
  );
}

export function ChecksPanel({ onOpenItem }: { onOpenItem(): void }) {
  const project = useStore((s) => s.project)!;
  const select = useStore((s) => s.select);
  const [filter, setFilter] = useState<Severity | 'all'>('all');
  const model = useMemo(() => runChecks(project), [project]);
  // Rendering the real menu with every panel open catches problems the data cannot show, such as nesting.
  // It mounts a second React tree, which React forbids during render, so it runs after commit.
  const [rendered, setRendered] = useState<Issue[]>([]);
  useEffect(() => {
    const timer = setTimeout(() => setRendered(auditRendered(project)), 0);
    return () => clearTimeout(timer);
  }, [project]);
  const issues = useMemo(() => [...model, ...rendered], [model, rendered]);
  const counts = countBySeverity(issues);
  const shown = filter === 'all' ? issues : issues.filter((i) => i.severity === filter);
  const open = (id: string) => {
    select(id);
    onOpenItem();
  };

  return (
    <div className="stack-gap">
      <h3>Accessibility audit</h3>
      <p className="muted small-text" role="status">
        {issues.length === 0 ? 'No problems found.' : `${counts.error} error${counts.error === 1 ? '' : 's'}, ${counts.warning} warning${counts.warning === 1 ? '' : 's'}, ${counts.info} suggestion${counts.info === 1 ? '' : 's'}.`}
      </p>
      {issues.length > 0 && (
        <div className="segmented small scroll-x" role="group" aria-label="Show">
          {(['all', 'error', 'warning', 'info'] as const).map((f) => (
            <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)}>{f === 'all' ? 'All' : `${LABEL[f]} ${counts[f]}`}</button>
          ))}
        </div>
      )}
      {issues.length === 0 ? (
        <p className="notice ok"><CircleCheck size={16} aria-hidden /> No problems found by the automated checks.</p>
      ) : (
        groupIssues(shown).map(([category, list]) => (
          <section key={category} aria-label={category}>
            <h4>{category} <span className="muted">({list.length})</span></h4>
            <ul className="issues">{list.map((issue) => <IssueRow key={issue.id} issue={issue} onOpenItem={open} />)}</ul>
          </section>
        ))
      )}
      <p className="muted small-text">The audit reads your settings and the rendered menu with every panel open. It cannot judge everything: test with a keyboard and a screen reader before launch.</p>
    </div>
  );
}
