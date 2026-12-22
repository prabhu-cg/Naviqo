import { Maximize2, Minimize2, Monitor, Smartphone, Tablet } from 'lucide-react';
import { MAX_PREVIEW_WIDTH, MIN_PREVIEW_WIDTH } from '../model/responsive';
import { PATTERN_LABELS, VIEWPORTS } from '../model/types';
import { useStore } from '../state/store';
import { resolveTokens } from '../theme/themes';
import { Stage, VIEWPORT_WIDTHS } from './Stage';

const ICONS = { desktop: Monitor, tablet: Tablet, mobile: Smartphone };

const HEADER_HINTS = {
  static: '', sticky: 'the header stay at the top', floating: 'the floating header stay in place',
  hide: 'the header hide going down and return going up', shrink: 'the header get shorter',
  transparent: 'the transparent header turn solid',
};

export function Preview({ full, onToggleFull }: { full?: boolean; onToggleFull?: () => void }) {
  const project = useStore((s) => s.project)!;
  const viewport = useStore((s) => s.viewport);
  const setViewport = useStore((s) => s.setViewport);
  const previewWidth = useStore((s) => s.previewWidth);
  const setPreviewWidth = useStore((s) => s.setPreviewWidth);
  const position = resolveTokens(project.design).headerPosition;
  const headerMoves = position !== 'static' && viewport === 'desktop' && project.pattern !== 'sidebar' && project.pattern !== 'mobile';
  const fallback = viewport !== 'desktop' && project.pattern !== 'mobile';

  return (
    <div className="preview">
      <div className="preview-bar">
        <div className="preview-title">
          <h2>Live preview</h2>
          <span className="muted small-text">
            {fallback ? `${viewport === 'tablet' ? 'Tablets' : 'Phones'} use the ${project.layout.mobileVariant} menu` : PATTERN_LABELS[project.pattern]} · {previewWidth ?? VIEWPORT_WIDTHS[viewport]}px
          </span>
        </div>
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
        <label className="width-control">
          <span>Width</span>
          <input type="range" min={MIN_PREVIEW_WIDTH} max={MAX_PREVIEW_WIDTH} step={10} value={previewWidth ?? VIEWPORT_WIDTHS[viewport]}
            aria-label="Preview width" aria-valuetext={`${previewWidth ?? VIEWPORT_WIDTHS[viewport]} pixels, ${viewport} layout`}
            onChange={(e) => setPreviewWidth(Number(e.target.value))} />
        </label>
        {onToggleFull && (
          <button type="button" className="icon-btn" aria-label={full ? 'Exit full screen' : 'Full screen preview'} title={full ? 'Exit full screen ( Esc )' : 'Full screen preview ( F )'} onClick={onToggleFull}>
            {full ? <Minimize2 size={16} aria-hidden /> : <Maximize2 size={16} aria-hidden />}
          </button>
        )}
      </div>
      {headerMoves && <p className="muted small-text">The page behind the menu scrolls. Scroll the preview to see {HEADER_HINTS[position]}.</p>}
      {project.tree.length === 0 && <p className="empty">Add an item to see it appear here.</p>}
      <Stage project={project} viewport={viewport} width={previewWidth ?? undefined} label="Navigation preview" />
    </div>
  );
}
