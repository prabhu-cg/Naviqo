import { ChevronDown } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { PATTERN_LABELS, type Pattern } from '../../model/types';
import { recommend, type Preferences } from '../../recommend/engine';
import { FAQ } from '../content/faq';
import { FEATURES, STATUS_LABELS } from '../content/features';
import { PRICING, AI_FEATURES } from '../content/pricing';
import { demoProject } from '../demo';
import { Bullets, Routes, StartButton, Tag } from './ui';
import { LiveDemo } from './visuals';

const PATTERN_TABS: { id: Pattern; label: string; note: string }[] = [
  { id: 'horizontal', label: 'Horizontal', note: 'Every primary item stays visible. The grouped pages move into dropdowns.' },
  { id: 'mega', label: 'Mega menu', note: 'Groups sit side by side with descriptions. This structure suits it: nested, grouped content.' },
  { id: 'sidebar', label: 'Sidebar', note: 'The whole hierarchy expands in place. Better suited to apps and documentation than a marketing site.' },
  { id: 'mobile', label: 'Mobile', note: 'The same items behind a menu button, one level at a time.' },
];

/** One hierarchy, four presentations: the product's central idea, running live. */
export function Transformer() {
  const [pattern, setPattern] = useState<Pattern>('horizontal');
  // Phones start on the pattern that is legible at their width.
  useEffect(() => {
    if (window.matchMedia?.('(max-width: 600px)').matches) setPattern('mobile');
  }, []);
  const project = demoProject('saas');
  const current = PATTERN_TABS.find((t) => t.id === pattern)!;
  return (
    <div className="transformer">
      <div className="outline">
        <h3>The structure</h3>
        <ul>
          {project.tree.map((item) => (
            <li key={item.id}>
              {item.label}
              {item.children.length > 0 && (
                <ul>
                  {item.children.map((child) => (
                    <li key={child.id}>
                      {child.label}
                      {child.children.length > 0 && <ul>{child.children.map((leaf) => <li key={leaf.id}>{leaf.label}</li>)}</ul>}
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      </div>
      <div className="transformed">
        <div className="segmented" role="group" aria-label="Show the structure as">
          {PATTERN_TABS.map((t) => (
            <button key={t.id} type="button" aria-pressed={pattern === t.id} onClick={() => setPattern(t.id)}>{t.label}</button>
          ))}
        </div>
        <p aria-live="polite">{current.note}</p>
        <div key={pattern} className={`swap ${pattern === 'mobile' ? 'phone' : ''}`}>
          <LiveDemo template="saas" pattern={pattern} viewport={pattern === 'mobile' ? 'mobile' : 'desktop'} height={pattern === 'mobile' ? 560 : 540} label={`${current.label} demo`} />
        </div>
        <p className="small muted">Live: open the menus. Links stay on this page.</p>
      </div>
    </div>
  );
}

/** The application's real rule engine on a sample structure. */
export function Recommendations() {
  const [priority, setPriority] = useState<Preferences['priority']>('discovery');
  const project = demoProject('saas');
  const ideas = useMemo(() => recommend(project, { primaryDevice: 'desktop', priority }), [project, priority]);
  return (
    <div className="stack">
      <div className="control">
        <label htmlFor="priority">What matters most for this sample site?</label>
        <select id="priority" value={priority} onChange={(e) => setPriority(e.target.value as Preferences['priority'])}>
          <option value="simplicity">Keeping it simple</option>
          <option value="discovery">Showing what we offer</option>
          <option value="depth">Organising lots of content</option>
        </select>
      </div>
      <div className="ideas" aria-live="polite" data-reveal>
        {ideas.map((idea) => (
          <article key={idea.pattern}>
            <h3>{PATTERN_LABELS[idea.pattern]}</h3>
            <p className="fit">Rule fit {idea.score} out of 100</p>
            <span className="meter" aria-hidden="true"><i style={{ width: `${idea.score}%` }} /></span>
            <p>{idea.why}</p>
            <h4>Strengths</h4>
            <Bullets items={idea.strengths} />
            <h4>Limitations</h4>
            <Bullets items={idea.limitations} />
            <h4>On smaller screens</h4>
            <p>{idea.responsive}</p>
          </article>
        ))}
      </div>
      <p className="small muted">
        These come from the same rules the app uses: structure size, depth, descriptions and your stated priority. They use no AI and no visitor
        analytics, and the weightings are a starting hypothesis.
      </p>
    </div>
  );
}

export function Viewports() {
  const [pattern, setPattern] = useState<Pattern>('mega');
  const [mobile, setMobile] = useState<'drawer' | 'fullscreen' | 'accordion'>('drawer');
  return (
    <div className="stack">
      <div className="controls">
        <div className="control">
          <label htmlFor="vp-pattern">Desktop and tablet pattern</label>
          <select id="vp-pattern" value={pattern} onChange={(e) => setPattern(e.target.value as Pattern)}>
            <option value="horizontal">Horizontal with dropdowns</option>
            <option value="mega">Mega menu</option>
            <option value="sidebar">Sidebar</option>
          </select>
        </div>
        <div className="control">
          <label htmlFor="vp-mobile">Phone menu</label>
          <select id="vp-mobile" value={mobile} onChange={(e) => setMobile(e.target.value as typeof mobile)}>
            <option value="drawer">Drawer</option>
            <option value="fullscreen">Full screen</option>
            <option value="accordion">Accordion</option>
          </select>
        </div>
      </div>
      <div className="viewports" data-reveal>
        <figure className="vp-desktop">
          <LiveDemo template="saas" pattern={pattern} height={560} label="Desktop preview" />
          <figcaption>Desktop</figcaption>
        </figure>
        <figure className="vp-tablet">
          <LiveDemo template="saas" pattern={pattern} viewport="tablet" height={720} label="Tablet preview" />
          <figcaption>Tablet</figcaption>
        </figure>
        <figure className="vp-mobile">
          <LiveDemo template="saas" pattern={pattern} viewport="mobile" height={640} layout={{ mobileVariant: mobile }} label="Mobile preview" />
          <figcaption>Mobile</figcaption>
        </figure>
      </div>
    </div>
  );
}

export function Plans({ detailed }: { detailed?: boolean }) {
  const free = FEATURES.filter((f) => f.plan === 'free');
  const pro = FEATURES.filter((f) => f.plan === 'pro');
  return (
    <div className="stack">
      <div className="plans">
        <article className="plan featured" id="free">
          <h3>{PRICING.free.name}</h3>
          <p className="price">{PRICING.free.price}</p>
          <p className="muted">{PRICING.free.note}</p>
          <Bullets check items={free.map((f) => f.name)} />
          <StartButton>{PRICING.free.cta}</StartButton>
        </article>
        <article className="plan" id="pro">
          <h3>{PRICING.pro.name}</h3>
          <p className="price">{PRICING.pro.price}</p>
          <p className="muted">{PRICING.pro.note} Everything in Free, plus:</p>
          <ul className="bullets">
            {(detailed ? pro : pro.slice(0, 8)).map((f) => (
              <li key={f.name}><span>{f.name} <Tag status={f.status} /></span></li>
            ))}
          </ul>
          {!detailed && <Link className="btn" to="/pricing/">{PRICING.pro.cta}</Link>}
        </article>
      </div>
      <aside className="addon" aria-labelledby="ai-h">
        <div>
          <h3 id="ai-h">{PRICING.ai.name}</h3>
          <p>AI-powered assistance is planned as a separate, usage-based add-on. AI is not required to use the core product, and no plan includes it.</p>
          <p className="muted">Price: {PRICING.ai.price}. {PRICING.ai.note}</p>
        </div>
        <ul className="bullets">
          {AI_FEATURES.map((f) => <li key={f}><span>{f}</span></li>)}
        </ul>
      </aside>
    </div>
  );
}

export function ComparisonTable() {
  const cell = (included: boolean, status: keyof typeof STATUS_LABELS) =>
    !included ? <span className="muted">Not included</span> : status === 'available' ? 'Included' : <Tag status={status} />;
  return (
    <div className="table-wrap" tabIndex={0} role="region" aria-label="Feature comparison">
      <table>
        <caption className="sr">Features in the Free and Pro plans, and optional AI credits</caption>
        <thead>
          <tr><th scope="col">Feature</th><th scope="col">Free</th><th scope="col">Pro</th><th scope="col">AI credits</th></tr>
        </thead>
        <tbody>
          {FEATURES.map((f) => (
            <tr key={f.name}>
              <th scope="row">{f.name}</th>
              <td>{cell(f.plan === 'free', f.status)}</td>
              <td>{cell(true, f.status)}</td>
              <td><span className="muted">Not included</span></td>
            </tr>
          ))}
          {AI_FEATURES.map((name) => (
            <tr key={name}>
              <th scope="row">{name} (AI)</th>
              <td><span className="muted">Not included</span></td>
              <td><span className="muted">Not included</span></td>
              <td><Tag status="planned" /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Faq() {
  return (
    <div className="faq">
      {FAQ.map(({ q, a }) => (
        <details key={q}>
          <summary>{q}<ChevronDown size={18} aria-hidden /></summary>
          <p>{a}</p>
        </details>
      ))}
    </div>
  );
}

export function FinalCta() {
  return (
    <section className="band ink cta-band" aria-labelledby="cta-h">
      <div className="wrap">
        <Routes />
        <div data-reveal>
          <h2 id="cta-h">Your next navigation starts with a better structure.</h2>
          <p>Bring your content, explore different patterns and create navigation that makes sense.</p>
          <div className="actions">
            <StartButton large />
            <Link className="btn large on-ink" to="/features/">Explore Naviqo</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
