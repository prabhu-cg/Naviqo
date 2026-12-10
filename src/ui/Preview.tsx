import { Maximize2, Minimize2, Monitor, Smartphone, Tablet } from 'lucide-react';
import { PATTERN_LABELS, VIEWPORTS } from '../model/types';
import { useStore } from '../state/store';
import { Stage, VIEWPORT_WIDTHS } from './Stage';

const ICONS = { desktop: Monitor, tablet: Tablet, mobile: Smartphone };

export function Preview({ full, onToggleFull }: { full?: boolean; onToggleFull?: () => void }) {
  const project = useStore((s) => s.project)!;
  const viewport = useStore((s) => s.viewport);
  const setViewport = useStore((s) => s.setViewport);
  const fallback = viewport === 'mobile' && project.pattern !== 'mobile';

  return (
    <div className="preview">
      <div className="preview-bar">
        <h2>Live preview</h2>
        <div className="segmented" role="group" aria-label="Viewport">
          {VIEWPORTS.map((v) => {
            const Icon = ICONS[v];
            return (
              <button key={v} type="button" aria-pressed={viewport === v} onClick={() => setViewport(v)}>
                <Icon size={15} aria-hidden /> {v[0].toUpperCase() + v.slice(1)}
              </button>
            );
          })}
        </div>
        <span className="muted small-text">
          {fallback ? `Phones use the ${project.layout.mobileVariant} menu` : PATTERN_LABELS[project.pattern]} · {VIEWPORT_WIDTHS[viewport]}px
        </span>
        {onToggleFull && (
          <button type="button" className="icon-btn" aria-label="Full-screen canvas" aria-pressed={full} title="Full-screen canvas ( F )" onClick={onToggleFull}>
            {full ? <Minimize2 size={16} aria-hidden /> : <Maximize2 size={16} aria-hidden />}
          </button>
        )}
      </div>
      {project.tree.length === 0 && <p className="empty">Add an item to see it appear here.</p>}
      <Stage project={project} viewport={viewport} label="Navigation preview" />
    </div>
  );
}
