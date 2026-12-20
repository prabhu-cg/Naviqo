import { Check, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { FEATURES, isProPreview, variationLimit, type Feature } from '../config/entitlements';
import { PATTERN_LABELS, VIEWPORTS, type Project, type Viewport } from '../model/types';
import { DEFAULT_PREFERENCES, recommend, type Preferences, type Recommendation } from '../recommend/engine';
import { useStore } from '../state/store';
import { PRESETS } from '../theme/presets';
import { ConfirmDialog, Field, Modal } from './common';
import { Stage } from './Stage';

const PRO_LABELS: Partial<Record<Feature, string>> = {
  unlimitedVariations: 'More saved variations',
  advancedRecommendations: 'Advanced recommendations',
  advancedStyling: 'Advanced styling',
  healthReports: 'Detailed health reports',
  aiReview: 'Optional AI review',
  urlAnalysis: 'Website URL analysis',
  codeExport: 'Code export',
  advancedTemplates: 'Advanced templates',
  customTemplates: 'Save and share your own templates',
  designSystems: 'Saved design systems',
  versionHistory: 'Version history',
  sharePreviews: 'Shareable previews',
  designTokenFiles: 'Design token files',
  projectOrganisation: 'Project organisation',
};

interface Candidate {
  key: string;
  title: string;
  view: Pick<Project, 'pattern' | 'tree' | 'design' | 'layout'>;
  use(): void;
}

function Compare({ candidates, onClose }: { candidates: Candidate[]; onClose(): void }) {
  const [viewport, setViewport] = useState<Viewport>('desktop');
  return (
    <Modal label="Compare variations" onClose={onClose} wide>
      <div className="row between">
        <h2>Compare</h2>
        <div className="segmented" role="group" aria-label="Comparison viewport">
          {VIEWPORTS.map((v) => <button key={v} type="button" aria-pressed={viewport === v} onClick={() => setViewport(v)}>{v}</button>)}
        </div>
        <button type="button" className="icon-btn" aria-label="Close comparison" data-autofocus onClick={onClose}><X size={18} aria-hidden /></button>
      </div>
      <div className="compare" style={{ gridTemplateColumns: `repeat(${candidates.length}, minmax(0, 1fr))` }}>
        {candidates.map((c) => (
          <article key={c.key}>
            <h3>{c.title}</h3>
            <p className="muted small-text">{PATTERN_LABELS[c.view.pattern]}</p>
            <Stage project={c.view} viewport={viewport} label={`Preview of ${c.title}`} />
            <button type="button" className="btn primary" onClick={() => { c.use(); onClose(); }}>Use this one</button>
          </article>
        ))}
      </div>
    </Modal>
  );
}

export function VariationsPanel() {
  const project = useStore((s) => s.project)!;
  const { saveVariation, saveVariationFromPreset, applyPreset, applyVariation, renameVariation, removeVariation, applyRecommendation, saveRecommendation } = useStore.getState();
  const [preferences, setPreferences] = useState<Preferences>(DEFAULT_PREFERENCES);
  const [generated, setGenerated] = useState(false);
  const [comparing, setComparing] = useState<'ideas' | 'saved' | null>(null);
  const [doomed, setDoomed] = useState<string | null>(null);
  const limit = variationLimit();
  const full = project.variations.length >= limit;
  // Derived from current content, so ideas never go stale after edits.
  const ideas: Recommendation[] = generated ? recommend(project, preferences) : [];

  const ideaCandidates: Candidate[] = ideas.map((r) => ({
    key: r.pattern,
    title: PATTERN_LABELS[r.pattern],
    view: { pattern: r.pattern, tree: project.tree, design: project.design, layout: { ...project.layout, ...r.layout } },
    use: () => applyRecommendation(r),
  }));
  const savedCandidates: Candidate[] = project.variations.map((v) => ({
    key: v.id,
    title: v.name,
    view: { pattern: v.pattern, tree: project.tree, design: v.design, layout: v.layout },
    use: () => applyVariation(v.id),
  }));

  return (
    <div className="stack-gap">
      <h3>Visual styles</h3>
      <p className="muted small-text">One-click looks for the same menu. They change colour, type, spacing and layout, never your labels, hierarchy or URLs.</p>
      <ul className="presets">
        {PRESETS.map((preset) => (
          <li key={preset.id}>
            <div><strong>{preset.name}</strong><span className="muted small-text">{preset.summary}</span></div>
            <div className="row wrap">
              <button type="button" className="btn small" aria-label={`Apply ${preset.name} style`} onClick={() => applyPreset(preset.id)}>Apply</button>
              <button type="button" className="btn small" aria-label={`Save as variation, ${preset.name} style`} disabled={full} onClick={() => saveVariationFromPreset(preset.id)}>Save as variation</button>
            </div>
          </li>
        ))}
      </ul>

      <h3>Saved variations ({project.variations.length} of {limit})</h3>
      <p className="muted small-text">A variation saves the pattern, theme and layout. Your menu items are shared and never changed.</p>
      <ul className="variations">
        {project.variations.map((v) => (
          <li key={v.id} className={project.activeVariationId === v.id ? 'is-active' : ''}>
            <input aria-label="Variation name" value={v.name} maxLength={80} onChange={(e) => renameVariation(v.id, e.target.value)} />
            <button type="button" className="btn small" onClick={() => applyVariation(v.id)}>
              {project.activeVariationId === v.id ? <><Check size={14} aria-hidden /> In use</> : 'Apply'}
            </button>
            <button type="button" className="icon-btn" aria-label={`Delete variation ${v.name}`} onClick={() => setDoomed(v.id)}><Trash2 size={14} aria-hidden /></button>
          </li>
        ))}
      </ul>
      <div className="row wrap">
        <button type="button" className="btn small" disabled={full} onClick={() => saveVariation()}>Save current design</button>
        <button type="button" className="btn small" disabled={project.variations.length < 2} onClick={() => setComparing('saved')}>Compare saved</button>
      </div>
      {full && <p className="hint">The Free plan keeps {limit} variations per project. Delete one to save another.</p>}

      <h3>Navigation Intelligence</h3>
      <p className="muted small-text">Rule-based suggestions from your structure. No AI, and the weighting is a starting hypothesis rather than a proven standard.</p>
      <Field label="Visitors mostly use">
        {(f) => (
          <select id={f} value={preferences.primaryDevice} onChange={(e) => setPreferences({ ...preferences, primaryDevice: e.target.value as Preferences['primaryDevice'] })}>
            <option value="balanced">A mix of devices</option><option value="desktop">Desktop computers</option><option value="mobile">Phones</option>
          </select>
        )}
      </Field>
      <Field label="Most important">
        {(f) => (
          <select id={f} value={preferences.priority} onChange={(e) => setPreferences({ ...preferences, priority: e.target.value as Preferences['priority'] })}>
            <option value="simplicity">Keeping it simple</option><option value="discovery">Showing what we offer</option><option value="depth">Organising lots of content</option>
          </select>
        )}
      </Field>
      <div className="row wrap">
        <button type="button" className="btn primary small" disabled={project.tree.length === 0} onClick={() => setGenerated(true)}>Suggest patterns</button>
        {ideas.length > 1 && <button type="button" className="btn small" onClick={() => setComparing('ideas')}>Compare suggestions</button>}
      </div>
      {project.tree.length === 0 && <p className="hint">Add some items first.</p>}
      {generated && ideas.length > 0 && ideas.length < 3 && (
        <p className="hint">Only {ideas.length} patterns suit this structure. Add nested or more primary items to unlock others.</p>
      )}
      {ideas.map((r) => (
        <article key={r.pattern} className="idea" aria-label={`Suggestion: ${PATTERN_LABELS[r.pattern]}`}>
          <header><strong>{PATTERN_LABELS[r.pattern]}</strong><span title="Relative fit from the rule weights">Fit {r.score}/100</span></header>
          <p>{r.why}</p>
          <dl>
            <dt>Strengths</dt><dd><ul>{r.strengths.map((s) => <li key={s}>{s}</li>)}</ul></dd>
            <dt>Limitations</dt><dd><ul>{r.limitations.map((s) => <li key={s}>{s}</li>)}</ul></dd>
            <dt>On smaller screens</dt><dd>{r.responsive}</dd>
          </dl>
          <div className="row wrap">
            <button type="button" className="btn small" onClick={() => applyRecommendation(r)}>Use this pattern</button>
            <button type="button" className="btn small" disabled={full} onClick={() => saveRecommendation(r, `${PATTERN_LABELS[r.pattern]} idea`)}>Save as variation</button>
          </div>
        </article>
      ))}

      <details>
        <summary>Pro features</summary>
        <p className="muted small-text">Open to everyone while Pro is in preview:</p>
        <ul className="muted small-text">
          {(Object.keys(FEATURES) as Feature[]).filter((f) => isProPreview(f)).map((f) => <li key={f}>{PRO_LABELS[f] ?? f}</li>)}
        </ul>
        <p className="muted small-text">Planned for Pro. These need accounts and a server, and are not available yet:</p>
        <ul className="muted small-text">
          {(Object.keys(FEATURES) as Feature[]).filter((f) => FEATURES[f] === 'pro' && !isProPreview(f)).map((f) => <li key={f}>{PRO_LABELS[f] ?? f}</li>)}
        </ul>
      </details>

      {comparing && <Compare candidates={comparing === 'ideas' ? ideaCandidates : savedCandidates} onClose={() => setComparing(null)} />}
      {doomed && (
        <ConfirmDialog title="Delete this variation?" body="Your menu items are not affected. You can undo this." confirmLabel="Delete variation"
          onCancel={() => setDoomed(null)} onConfirm={() => { removeVariation(doomed); setDoomed(null); }} />
      )}
    </div>
  );
}
