import { Link } from 'react-router';
import type { CSSProperties } from 'react';
import { Faq, FinalCta, Plans, Recommendations, Transformer, Viewports } from '../components/blocks';
import { Organiser } from '../components/Organiser';
import { Band, Bullets, MoreLink, SectionHead, StartButton, Tag } from '../components/ui';
import { Device, Shot } from '../components/visuals';
import { PATTERN_INFO } from '../content/patterns';
import { APP_URL, templateUrl } from '../content/site';
import { Glyph, PatternSketch } from '../components/sketches';

const PROBLEMS = [
  ['crowd', 'Too many links', 'Long rows with unclear groupings make people read everything to find one thing.'],
  ['tangle', 'Complex architecture', 'Pages accumulate until nobody can say where a new one belongs.'],
  ['columns', 'Shapeless mega menus', 'A big panel without headings is just a bigger list.'],
  ['phone', 'Awkward on phones', 'What works across a desktop turns into taps, dead ends and lost places.'],
  ['split', 'No way to compare', 'Trying a second layout usually means building it.'],
  ['gap', 'Different assumptions', 'Design and development picture different behaviour until it is built.'],
] as const;

const order = (i: number) => ({ '--i': i }) as CSSProperties;

export function Home() {
  return (
    <>
      <section className="hero" aria-labelledby="hero-h">
        <div className="hero-top">
          <div className="wrap">
            <h1 id="hero-h">
              <span className="word">Structure. </span>
              <span className="word">Design. </span>
              <span className="word accent">Navigate.</span>
            </h1>
            <p className="hero-sub">Better website navigation starts here.</p>
            <p className="hero-text">Design, organise and explore website navigation visually. Build everything from simple menus to complex mega menus, compare different approaches and preview responsive experiences — all without writing code.</p>
            <div className="actions">
              <StartButton large />
              <Link className="btn large" to="/features/">Explore Features</Link>
            </div>
            <p className="small muted">Free to start. No coding required. No AI required.</p>
          </div>
        </div>
        <figure className="hero-figure">
          <div className="wrap">
            <Device />
            <figcaption>A real screen of Naviqo with example data. <a href={templateUrl('saas')}>Open this example</a></figcaption>
          </div>
        </figure>
      </section>

      <Band labelledBy="problem-h">
        <SectionHead id="problem-h" title="Navigation looks simple. Getting it right isn't." />
        <ul className="rows">
          {PROBLEMS.map(([glyph, title, text], i) => (
            <li key={title} data-reveal style={order(i % 3)}>
              <Glyph kind={glyph} />
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ul>
        <p className="conclusion" data-reveal>Naviqo brings structure, design and preview together in one workspace.</p>
      </Band>

      <Band tone="desk" labelledBy="steps-h" className="organise-band">
        <SectionHead id="steps-h" title="From content structure to navigation design in four steps.">
          <p>Scroll, and watch the same twelve pages get organised.</p>
        </SectionHead>
        <Organiser />
        <MoreLink to="/how-it-works/">See the whole workflow</MoreLink>
      </Band>

      <Band labelledBy="intro-h">
        <SectionHead id="intro-h" title="One structure. Multiple possibilities.">
          <p>Start with your website content and hierarchy. Naviqo helps you explore different ways to present that information through interactive navigation patterns. They will not all suit you equally: the right one depends on your information architecture and what your visitors need.</p>
        </SectionHead>
        <Transformer />
      </Band>

      <Band tone="desk" labelledBy="patterns-h">
        <SectionHead id="patterns-h" title="Explore the right way to navigate." />
        <div className="zigzag">
          {PATTERN_INFO.map((p) => (
            <article key={p.id}>
              <div className="zig-copy" data-reveal>
                <h3>{p.name}</h3>
                <p>{p.short}</p>
                <Bullets items={p.capabilities} />
                <MoreLink to={`/patterns/#${p.id}`}>About {p.name.toLowerCase()}</MoreLink>
              </div>
              <div className="zig-visual" data-reveal>
                <PatternSketch pattern={p.id} />
              </div>
            </article>
          ))}
        </div>
      </Band>

      <Band labelledBy="editors-h">
        <SectionHead id="editors-h" title="Your structure. Your workflow.">
          <p>Both editors work from the same navigation structure. Switch between them without losing your work.</p>
        </SectionHead>
        <div className="split">
          <article data-reveal>
            <Shot name="form-editor" />
            <h3>Form-based editor</h3>
            <p>For people who prefer structured editing.</p>
            <Bullets check items={['Add and edit menu items', 'Configure destinations', 'Create nested items', 'Add descriptions, with icons set in the properties panel', 'Organise navigation groups']} />
          </article>
          <article data-reveal style={order(1)}>
            <Shot name="visual-editor" />
            <h3>Visual editor</h3>
            <p>For people who prefer working directly with the hierarchy.</p>
            <Bullets check items={['Drag and drop items', 'Rearrange navigation', 'Create nested structures', 'Inspect the selected item', 'Preview changes instantly']} />
          </article>
        </div>
      </Band>

      <Band tone="desk" labelledBy="intel-h">
        <SectionHead id="intel-h" title="Don't just create navigation. Make better navigation decisions.">
          <p>Explore different approaches and understand their strengths and limitations. Navigation Intelligence is rule-based and explainable: it looks at item count, hierarchy depth, content density and where your visitors are.</p>
        </SectionHead>
        <Recommendations />
        <Shot name="compare" caption="In the app, suggested patterns can be previewed side by side." />
      </Band>

      <Band tone="desk" labelledBy="header-h">
        <SectionHead id="header-h" title="A header that suits the page.">
          <p>Decide how the header behaves as people scroll, and add a utility bar for languages, sign in and support links. Both come with the exported code.</p>
        </SectionHead>
        <div className="insights">
          <Shot name="header" caption="A transparent header over a picture, with the utility bar switched on." />
          <div className="stack ticks" data-reveal>
            <h3>Header position</h3>
            <Bullets check items={['Static, sticky or floating', 'Hide on the way down, return on the way up', 'Shrink once you scroll', 'Transparent over a hero picture, then solid']} />
            <h3>Utility bar</h3>
            <Bullets items={['Links and small menus on the left and right', 'Moves inside the menu on tablets and phones']} />
          </div>
        </div>
      </Band>

      <Band labelledBy="code-h">
        <SectionHead id="code-h" title="Take the design all the way to the page.">
          <p>When the navigation is right, export it. You get plain HTML, CSS and JavaScript, or typed React components, with the menus, keyboard support and responsive switching already working.</p>
        </SectionHead>
        <div className="insights">
          <Shot name="export" caption="Code export, with the generated files checked before download." />
          <div className="stack ticks" data-reveal>
            <h3>Code export <Tag status="preview">Pro preview</Tag></h3>
            <Bullets check items={['HTML, CSS and JavaScript, React with TypeScript, or JSON', 'Dropdowns, mega menu, sidebar, drawer and accordion', 'Utility bar and header behaviour', 'Keyboard access, focus handling and reduced motion', 'Your saved design, wide screens and phones, or just one', 'Checked for errors before the ZIP is offered']} />
            <h3>Templates, tokens and history <Tag status="preview">Pro preview</Tag></h3>
            <Bullets items={['Industry templates, and your own saved ones', 'Design tokens as a file, apart from your content', 'Named versions you can compare and restore']} />
            <MoreLink to="/features/">See every feature</MoreLink>
          </div>
        </div>
      </Band>

      <Band tone="desk" labelledBy="responsive-h">
        <SectionHead id="responsive-h" title="See how your navigation works on every screen.">
          <p>A navigation design should work beyond the desktop canvas. Open the menus in each size below.</p>
        </SectionHead>
        <Viewports />
      </Band>

      <Band tone="desk" labelledBy="insights-h">
        <SectionHead id="insights-h" title="Find the gaps before your users do.">
          <p>Basic checks are free. A detailed, explainable health report is in Pro preview, open to everyone for now.</p>
        </SectionHead>
        <div className="insights">
          <Shot name="checks" caption="Basic checks, available now in Free." />
          <div className="stack ticks" data-reveal>
            <h3>Checked today <Tag status="available">Free</Tag></h3>
            <Bullets check items={['Empty labels', 'Duplicate labels among neighbours', 'Excessive nesting and too many primary items', 'Missing, placeholder and unsafe links', 'Theme colour contrast and small text']} />
            <h3>Health report <Tag status="preview">Pro preview</Tag></h3>
            <Bullets items={['A score you can trace to named rules', 'Duplicate destinations', 'Vague and long labels', 'Items that may sit in the wrong section', 'Phone taps and complexity', 'Health readings over time']} />
            <p className="small muted">Naviqo does not audit your live website, and automated checks do not replace testing with people.</p>
          </div>
        </div>
      </Band>

      <Band labelledBy="who-h">
        <SectionHead id="who-h" title="Built for everyone who works with website navigation." />
        <div className="columns">
          <article data-reveal>
            <h3 className="audience">For designers and developers</h3>
            <Bullets check items={['Explore navigation patterns', 'Test information architecture', 'Create responsive layouts', 'Compare alternatives', 'Communicate design decisions']} />
            <a className="btn" href={APP_URL}>Explore Naviqo Studio</a>
          </article>
          <article data-reveal style={order(1)}>
            <h3 className="audience">For business owners and teams</h3>
            <Bullets check items={['Organise website content', 'Create website menus', 'Understand navigation patterns', 'Preview the result', 'Make better structural decisions without coding']} />
            <a className="btn" href={APP_URL}>Start creating for free</a>
          </article>
        </div>
      </Band>

      <Band tone="desk" labelledBy="plans-h">
        <SectionHead id="plans-h" title="Start free. Go further when you're ready.">
          <p>The core of Naviqo is free. Pro is in preview and AI credits are planned, optional additions.</p>
        </SectionHead>
        <Plans />
      </Band>

      <Band labelledBy="faq-h" className="split-band">
        <SectionHead id="faq-h" title="Frequently asked questions" />
        <Faq />
      </Band>

      <FinalCta />
    </>
  );
}
