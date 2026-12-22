import { useEffect, useRef, useState } from 'react';
import type { LayoutSettings, Pattern, Viewport } from '../../model/types';
import { Stage, VIEWPORT_WIDTHS } from '../../ui/Stage';
import sizes from '../content/shots.json';
import { asset } from '../content/site';
import { demoProject } from '../demo';

/** Real screenshots of the application. Files and sizes are produced by `npm run capture`. */
export const SHOTS = {
  workspace: 'The Naviqo workspace: a layers panel listing a navigation hierarchy, the form editor above a live preview with an open mega menu, and a properties panel with rule-based pattern suggestions.',
  'form-editor': 'The form editor, with name, destination, address and description fields for nested menu items.',
  'visual-editor': 'The visual editor, showing each primary item as a column of draggable nested items.',
  compare: 'Three suggested patterns previewed side by side, each with a button to choose it.',
  checks: 'The checks panel listing a missing label, a duplicate label and placeholder links.',
  health: 'The Health tab: a score out of 100 with the rules that cost the most points, each with what was found and how to fix it.',
  history: 'The Project tab: a saved version, and a comparison in words showing that one item was renamed.',
  export: 'The Export code dialog with React components selected: a list of generated files, a checked-and-ready message and a preview of Navigation.tsx.',
  templates: 'The New project panel listing starting templates, including four industry templates marked Pro preview.',
  header: 'The desktop preview with a utility bar and a transparent header over a landscape picture.',
  builder: 'The mega menu builder: groups placed in draggable columns with width sliders, plus featured links.',
};

/** The real app in a laptop drawn with CSS. On small screens, the app's live preview set to Mobile with its menu open. */
export function Device() {
  const alt = SHOTS.workspace;
  const phone = sizes['workspace-phone'];
  return (
    <div className="device">
      <div className="lid">
        <div className="screen">
          {(['light', 'dark'] as const).map((theme) => (
            <picture key={theme} className={`on-${theme}`}>
              <source media="(max-width: 600px)" srcSet={asset('media/workspace-phone.webp')} width={phone.width} height={phone.height} />
              <img src={asset(`media/workspace${theme === 'dark' ? '-dark' : ''}.webp`)} width={sizes.workspace.width}
                height={sizes.workspace.height} alt={alt} loading={theme === 'light' ? 'eager' : 'lazy'} decoding="async" />
            </picture>
          ))}
        </div>
      </div>
      <div className="deck" aria-hidden="true" />
    </div>
  );
}

export function Shot({ name, caption, eager }: { name: keyof typeof SHOTS; caption?: string; eager?: boolean }) {
  const { width, height } = sizes[name];
  const alt = SHOTS[name];
  return (
    <figure className="shot">
      <img src={asset(`media/${name}.webp`)} width={width} height={height} alt={alt}
        loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : undefined} decoding="async" />
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}

/**
 * The application's own renderer, mounted when it nears the screen. The box keeps
 * its proportions beforehand so nothing shifts.
 */
export function LiveDemo({ template, pattern, viewport = 'desktop', height = 520, layout, label }: {
  template: string; pattern: Pattern; viewport?: Viewport; height?: number; layout?: Partial<LayoutSettings>; label: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const width = VIEWPORT_WIDTHS[viewport];
  const base = demoProject(template);

  useEffect(() => {
    if (!ref.current || typeof IntersectionObserver === 'undefined') return setReady(true);
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && setReady(true), { rootMargin: '300px' });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className="demo" style={{ maxWidth: width, ['--ratio' as string]: `${width} / ${height}` }}>
      {ready ? (
        <Stage project={{ ...base, pattern, layout: { ...base.layout, ...layout } }} viewport={viewport} height={height} label={label} />
      ) : (
        <div className="demo-hold" />
      )}
    </div>
  );
}
