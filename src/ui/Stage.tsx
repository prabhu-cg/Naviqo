import { ExternalLink, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { headerBehaviour } from '../export/react-template/utils';
import type { LayoutSettings, NavItem, Pattern, Project, Viewport } from '../model/types';
import { isPlaceholder, schemeOf } from '../model/url';
import { effectivePattern, NavRenderer } from '../renderers/NavRenderer';
import { NavContext } from '../renderers/shared';
import { resolveTokens, tokenStyle } from '../theme/themes';

export const VIEWPORT_WIDTHS: Record<Viewport, number> = { desktop: 1120, tablet: 768, mobile: 375 };

type Clicked = Pick<NavItem, 'id' | 'label' | 'url' | 'linkType' | 'target'>;

function describe(item: Clicked) {
  if (isPlaceholder(item.url)) return `“${item.label}” is a placeholder link: no destination is set yet.`;
  const where = item.target === 'blank' ? 'in a new tab' : 'in the same tab';
  return item.linkType === 'anchor' ? `“${item.label}” would scroll to ${item.url}.` : `“${item.label}” would open ${item.url} ${where}.`;
}

/** A device-sized, scaled-to-fit canvas running the real renderer. */
export function Stage({ project, viewport, label, height: HEIGHT = 620, width: customWidth }: {
  project: { pattern: Pattern; tree: NavItem[]; design: Project['design']; layout: LayoutSettings };
  viewport: Viewport;
  label: string;
  height?: number;
  /** Overrides the preset width for the viewport, in pixels. */
  width?: number;
}) {
  const width = customWidth ?? VIEWPORT_WIDTHS[viewport];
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
  const behaviour = shown === 'horizontal' || shown === 'mega' ? headerBehaviour(resolveTokens(project.design).headerPosition) : undefined;

  return (
    <div className="stage-wrap">
      <div ref={frame} className="stage-frame" style={{ height: HEIGHT * scale }}>
        <div className={`stage nv-root shows-${shown}`} role="region" aria-label={label}
          style={{ ...tokenStyle(project.design), width, height: HEIGHT, transform: `scale(${scale})`, left: `calc(50% - ${(width * scale) / 2}px)` }}>
          <NavContext.Provider value={{ activeId: clicked?.id ?? null, onNavigate: setClicked, persistent: true, headerBehaviour: behaviour }}>
            <NavRenderer key={`${project.pattern}-${viewport}`} pattern={project.pattern} tree={project.tree} layout={project.layout} viewport={viewport} />
          </NavContext.Provider>
          {behaviour === 'transparent' && <div className="fake-hero" aria-hidden="true"><i /><i /><b /></div>}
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
