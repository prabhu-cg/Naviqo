import { useEffect, useRef, useState, type CSSProperties } from 'react';

const STEPS = [
  { title: 'Start with your content', text: 'Create a project and add your navigation items. At this point it is only a pile of pages.' },
  { title: 'Organise your hierarchy', text: 'Build groups, nested items and destinations, until every page has one obvious home.' },
  { title: 'Explore different patterns', text: 'Generate and compare navigation approaches. Here the groups become a mega menu.' },
  { title: 'Preview and refine', text: 'Test responsive behaviour and improve the design. The same structure folds into a phone menu.' },
];

/** [x, y, rotation] in percent of the canvas. `null` means folded away at that stage. */
type Spot = [number, number, number?] | null;

const PAGES: { name: string; top?: boolean; at: [Spot, Spot, Spot, Spot] }[] = [
  { name: 'Product', top: true, at: [[38, 44, -6], [2, 6], [4, 15], [34, 20]] },
  { name: 'Pricing', top: true, at: [[8, 12, 8], [50, 6], [52, 15], [34, 44]] },
  { name: 'Solutions', top: true, at: [[66, 70, -3], [26, 6], [28, 15], [34, 32]] },
  { name: 'Docs', top: true, at: [[18, 74, 11], [74, 6], [76, 15], [34, 56]] },
  { name: 'Analytics', at: [[62, 14, -12], [2, 22], [6, 39], null] },
  { name: 'Security', at: [[4, 46, 5], [2, 58], [39.5, 39], null] },
  { name: 'For startups', at: [[44, 4, 6], [26, 22], null, null] },
  { name: 'Automation', at: [[70, 40, 10], [2, 34], [6, 51], null] },
  { name: 'Status', at: [[28, 24, -9], [2, 70], [39.5, 51], null] },
  { name: 'Release notes', at: [[46, 82, 4], [2, 82], [39.5, 63], null] },
  { name: 'Integrations', at: [[10, 60, -5], [2, 46], [6, 63], null] },
  { name: 'For enterprise', at: [[52, 58, -8], [26, 34], null, null] },
];

const CAPTIONS = [
  'Twelve pages scattered with no order.',
  'The pages sorted into four groups: Product, Solutions, Pricing and Docs.',
  'The groups as a menu bar with the Product panel open in columns.',
  'The four primary items stacked in a phone menu.',
];

/** The signature moment: scrolling through the steps sorts the same pages into a navigation. */
export function Organiser() {
  const [stage, setStage] = useState(0);
  const list = useRef<HTMLOListElement>(null);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    // Whichever step crosses the middle of the screen sets the stage.
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setStage(Number((e.target as HTMLElement).dataset.step))),
      { rootMargin: '-55% 0px -40% 0px' },
    );
    list.current?.querySelectorAll('li').forEach((li) => observer.observe(li));
    return () => observer.disconnect();
  }, []);

  return (
    <div className="organiser">
      <ol ref={list} className="organiser-steps">
        {STEPS.map((step, i) => (
          <li key={step.title} data-step={i} className={stage === i ? 'is-current' : ''}>
            <h3>
              <button type="button" aria-current={stage === i ? 'step' : undefined}
                onClick={() => {
                  setStage(i);
                  list.current?.children[i]?.scrollIntoView({ block: 'center' });
                }}>
                {step.title}
              </button>
            </h3>
            <p>{step.text}</p>
          </li>
        ))}
      </ol>
      <div className="organiser-visual">
        <div className={`canvas stage-${stage}`} role="img" aria-label={CAPTIONS[stage]}>
          <svg className="links" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <path d="M5 13V86M29 13V38M5 25H8M5 37H8M5 49H8M5 61H8M5 73H8M5 85H8M29 25H32M29 37H32" />
          </svg>
          <span className="chrome bar" aria-hidden="true" />
          <span className="chrome panel" aria-hidden="true" />
          <span className="chrome handset" aria-hidden="true" />
          {PAGES.map((page, i) => {
            const spot = page.at[stage];
            const [x, y, r = 0] = spot ?? page.at[1]!;
            return (
              <span key={page.name} aria-hidden="true" className={`page-chip ${page.top ? 'top' : ''} ${spot ? '' : 'gone'}`}
                style={{ left: `${x}%`, top: `${y}%`, rotate: `${r}deg`, '--i': i } as CSSProperties}>
                {page.name}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}
