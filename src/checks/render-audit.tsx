import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import type { Project, Viewport } from '../model/types';
import { NavRenderer } from '../renderers/NavRenderer';
import { NavContext } from '../renderers/shared';
import { tokenStyle } from '../theme/themes';
import type { Issue } from './accessibility';
import { auditMarkup } from './markup';

/** Renders the real navigation off-screen with every panel open, then audits the resulting DOM. */
export function auditRendered(project: Project, viewports: Viewport[] = ['desktop', 'mobile']): Issue[] {
  const seen = new Set<string>();
  const out: Issue[] = [];
  for (const viewport of viewports) {
    const host = document.createElement('div');
    host.style.cssText = 'position:absolute;left:-9999px;width:1120px';
    Object.assign(host.style, tokenStyle(project.design));
    document.body.appendChild(host);
    const root = createRoot(host);
    try {
      flushSync(() =>
        root.render(
          <NavContext.Provider value={{ activeId: null, auditOpen: true, onNavigate: () => {} }}>
            <NavRenderer pattern={project.pattern} tree={project.tree} layout={project.layout} viewport={viewport} />
          </NavContext.Provider>,
        ),
      );
      for (const issue of auditMarkup(host)) {
        const key = `${issue.rule}|${issue.detail}`;
        if (!seen.has(key)) {
          seen.add(key);
          out.push({ ...issue, id: `r${out.length}` });
        }
      }
    } finally {
      root.unmount();
      host.remove();
    }
  }
  return out;
}
