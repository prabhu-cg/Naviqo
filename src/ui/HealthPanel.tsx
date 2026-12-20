import { useDeferredValue, useMemo, useState } from 'react';
import { hasFeature } from '../config/entitlements';
import { computeHealth, loadHealthHistory, recordHealth, type HealthPoint } from '../intelligence/health';
import { PATTERN_LABELS } from '../model/types';
import { recommend, WEIGHTS } from '../recommend/engine';
import { useStore } from '../state/store';

const DIMENSIONS: Record<string, string> = { hierarchy: 'Hierarchy', itemCount: 'Item count', density: 'Density', responsive: 'Responsive', requirements: 'Your priorities' };
const pct = (n: number) => `${Math.round(n * 100)}`;

function Trend({ points }: { points: HealthPoint[] }) {
  if (points.length < 2) return <p className="hint">Record readings over time to see whether the structure is improving.</p>;
  const w = 240;
  const h = 48;
  const path = points.map((p, i) => `${(i / (points.length - 1)) * (w - 8) + 4},${h - 4 - (p.score / 100) * (h - 8)}`).join(' ');
  const change = points[points.length - 1].score - points[0].score;
  return (
    <>
      <p className="hint">{change === 0 ? 'No change' : `${change > 0 ? 'Up' : 'Down'} ${Math.abs(change)} points`} since the first of {points.length} readings.</p>
      <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={`Health scores over time: ${points.map((p) => p.score).join(', ')}`} className="sparkline">
        <polyline points={path} fill="none" stroke="var(--primary)" strokeWidth="2" strokeLinejoin="round" />
      </svg>
    </>
  );
}

export function HealthPanel() {
  const project = useStore((s) => s.project)!;
  const deferred = useDeferredValue(project);
  const report = useMemo(() => computeHealth(deferred), [deferred]);
  const ranked = useMemo(() => recommend(deferred), [deferred]);
  const [history, setHistory] = useState(() => loadHealthHistory(project.id));
  const detailed = hasFeature('healthReports');
  const top = report.contributions.slice(0, detailed ? 6 : 3);

  return (
    <div className="stack-gap health">
      <section aria-labelledby="health-score">
        <h3 id="health-score" className="sr-only">Overall score</h3>
        <p className={`score band-${report.band.replace(' ', '-').toLowerCase()}`}>
          <strong>{report.score}</strong><span>/100</span> <em>{report.band}</em>
        </p>
        <p className="hint">{report.disclaimer}</p>
      </section>

      <section aria-labelledby="health-costs">
        <h3 id="health-costs">What costs the most points</h3>
        {top.length === 0 ? <p className="hint">Nothing is costing points.</p> : (
          <ol className="costs">
            {top.map((c) => (
              <li key={c.rule.id}>
                <strong>{c.rule.label}</strong> <span className="muted">−{c.lost.toFixed(1)} · {c.category}</span>
                <p>{c.rule.detail}</p>
                {detailed && c.rule.items.length > 0 && <p className="hint">{c.rule.items.join(' · ')}</p>}
                {detailed && c.rule.advice && <p className="hint">{c.rule.advice}</p>}
              </li>
            ))}
          </ol>
        )}
      </section>

      <section aria-labelledby="health-cats">
        <h3 id="health-cats">Scores by area</h3>
        {report.categories.map((c) => (
          <details key={c.id}>
            <summary>
              <span>{c.label}</span> <span className="muted">{pct(c.score)} · weight {pct(c.weight)}%</span>
              <span className="meter" aria-hidden="true"><i style={{ width: `${c.score * 100}%` }} /></span>
            </summary>
            {detailed ? (
              <ul className="rules">
                {c.rules.map((r) => (
                  <li key={r.id}>
                    <strong>{r.label}</strong> <span className="muted">{pct(r.score)} · weight {r.weight}</span>
                    <p>{r.detail}</p>
                    {r.items.length > 0 && <p className="hint">{r.items.join(' · ')}</p>}
                    {r.advice && <p className="hint">{r.advice}</p>}
                  </li>
                ))}
              </ul>
            ) : <p className="hint">Rule-by-rule detail is part of Pro.</p>}
          </details>
        ))}
      </section>

      <details>
        <summary>Pattern comparison</summary>
        {ranked.length === 0 ? <p className="hint">Add some items to compare patterns.</p> : (
          <table className="compare-table">
            <caption className="sr-only">How well each pattern fits this structure, by factor</caption>
            <thead><tr><th scope="col">Pattern</th><th scope="col">Fit</th>{Object.keys(WEIGHTS).map((d) => <th key={d} scope="col">{DIMENSIONS[d]}</th>)}</tr></thead>
            <tbody>
              {ranked.map((r) => (
                <tr key={r.pattern}>
                  <th scope="row">{PATTERN_LABELS[r.pattern]}{r.pattern === project.pattern ? ' (current)' : ''}</th>
                  <td>{pct(r.score)}</td>
                  {Object.keys(WEIGHTS).map((d) => <td key={d}>{pct(r.parts[d as keyof typeof WEIGHTS])}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <p className="hint">Fit is a rule-based estimate from item counts, depth and your priorities. It is not measured behaviour.</p>
      </details>

      <section aria-labelledby="health-history">
        <h3 id="health-history">History</h3>
        <button type="button" className="btn small" onClick={() => setHistory(recordHealth(project, 'Recorded manually', report))}>Record this reading</button>
        <Trend points={history} />
        {history.length > 0 && (
          <details>
            <summary>Readings ({history.length})</summary>
            <table className="compare-table">
              <thead><tr><th scope="col">When</th><th scope="col">Score</th><th scope="col">Note</th></tr></thead>
              <tbody>{[...history].reverse().map((p) => <tr key={p.at}><td>{new Date(p.at).toLocaleString()}</td><td>{p.score}</td><td>{p.note}</td></tr>)}</tbody>
            </table>
          </details>
        )}
      </section>
    </div>
  );
}
