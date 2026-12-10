import { ExternalLink, Maximize2, Minimize2, Monitor, Smartphone, Tablet, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { LayoutSettings, NavItem, Pattern, Project, Viewport } from '../model/types';
import { PATTERN_LABELS, VIEWPORTS } from '../model/types';
import { isPlaceholder, schemeOf } from '../model/url';
import { effectivePattern, NavRenderer } from '../renderers/NavRenderer';
import { NavContext } from '../renderers/shared';
import { useStore } from '../state/store';
import { tokenStyle } from '../theme/themes';

export const VIEWPORT_WIDTHS: Record<Viewport, number> = { desktop: 1120, tablet: 768, mobile: 375 };
const HEIGHT = 620;
const ICONS = { desktop: Monitor, tablet: Tablet, mobile: Smartphone };

type Clicked = Pick<NavItem, 'id' | 'label' | 'url' | 'linkType' | 'target'>;

function describe(item: Clicked) {
  if (isPlaceholder(item.url)) return `“${item.label}” is a placeholder link: no destination is set yet.`;
  const where = item.target === 'blank' ? 'in a new tab' : 'in the same tab';
  return item.linkType === 'anchor' ? `“${item.label}” would scroll to ${item.url}.` : `“${item.label}” would open ${item.url} ${where}.`;
}

/** A device-sized, scaled-to-fit canvas running the real renderer. */
export function Stage({ project, viewport, label }: {
  project: { pattern: Pattern; tree: NavItem[]; design: Project['design']; layout: LayoutSettings };
  viewport: Viewport;
  label: string;
}) {
  const width = VIEWPORT_WIDTHS[viewport];
  const frame = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [clicked, setClicked] = useState<Clicked | null>(null);

  useEffect(() => {
    const el = frame.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([entry]) => setScale(Math.min(1, entry.contentRect.width / width) || 1));
    observer.observe(el);
    return () => observer.disconnect();
  }, [width]);

  const scheme = clicked ? schemeOf(clicked.url) : null;
  const openable = scheme && ['http', 'https', 'mailto', 'tel'].includes(scheme);
  const shown = effectivePattern(project.pattern, viewport);

  return (
    <div className="stage-wrap">
      <div ref={frame} className="stage-frame" style={{ height: HEIGHT * scale }}>
        <div className={`stage nv-root shows-${shown}`} role="region" aria-label={label}
          style={{ ...tokenStyle(project.design), width, height: HEIGHT, transform: `scale(${scale})`, left: `calc(50% - ${(width * scale) / 2}px)` }}>
          <NavContext.Provider value={{ activeId: clicked?.id ?? null, onNavigate: setClicked }}>
            <NavRenderer key={`${project.pattern}-${viewport}`} pattern={project.pattern} tree={project.tree} layout={project.layout} viewport={viewport} />
          </NavContext.Provider>
          <div className="fake-page" aria-hidden="true">
            <i className="h" /><i /><i /><i className="s" />
            <div><b /><b /><b /></div>
          </div>
        </div>
      </div>
      {clicked && (
        <div className="toast" role="status">
          <span>{describe(clicked)}</span>
          {openable && (
            <a href={clicked.url.trim()} target="_blank" rel="noopener noreferrer">Test link <ExternalLink size={13} aria-hidden /></a>
          )}
          <button type="button" className="icon-btn" aria-label="Dismiss link message" onClick={() => setClicked(null)}><X size={14} aria-hidden /></button>
        </div>
      )}
    </div>
  );
}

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
