import { FinalCta } from '../components/blocks';
import { Band, Bullets, SectionHead } from '../components/ui';
import { LiveDemo } from '../components/visuals';
import { PATTERN_INFO } from '../content/patterns';
import { templateUrl } from '../content/site';

export function Patterns() {
  return (
    <>
      <Band tone="desk" labelledBy="pat-h">
        <SectionHead level={1} id="pat-h" title="Website navigation patterns, and when to use each">
          <p>No pattern is best everywhere. Match it to how much content you have, how deep it goes and how people reach it.</p>
        </SectionHead>
        <nav aria-label="On this page" className="jump">
          {PATTERN_INFO.map((p) => <a key={p.id} className="btn small" href={`#${p.id}`}>{p.name}</a>)}
        </nav>
      </Band>
      {PATTERN_INFO.map((p, i) => (
        <Band key={p.id} id={p.id} tone={i % 2 ? 'desk' : 'paper'} labelledBy={`${p.id}-h`}>
          <SectionHead id={`${p.id}-h`} title={p.name}><p>{p.what}</p></SectionHead>
          <div className={p.id === 'mobile' ? 'phone' : ''}>
            <LiveDemo template={p.template} pattern={p.id} viewport={p.id === 'mobile' ? 'mobile' : 'desktop'} height={p.id === 'mobile' ? 580 : 460} label={`${p.name} example`} />
          </div>
          <div className="facts">
            <div><h3>When to use it</h3><Bullets items={p.use} /></div>
            <div><h3>When to avoid it</h3><Bullets items={p.avoid} /></div>
            <div><h3>Benefits</h3><Bullets items={p.benefits} /></div>
            <div><h3>Limitations</h3><Bullets items={p.limits} /></div>
            <div><h3>Responsive considerations</h3><p>{p.responsive}</p></div>
            <div><h3>Example use cases</h3><p>{p.examples}</p></div>
          </div>
          <a className="btn" href={templateUrl(p.template)}>Try this example in the app</a>
        </Band>
      ))}
      <FinalCta />
    </>
  );
}
