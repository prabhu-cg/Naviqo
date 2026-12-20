import { Link, useParams } from 'react-router';
import { ComparisonTable, Faq, FinalCta, Plans } from '../components/blocks';
import { ContactForm } from '../components/ContactForm';
import { Band, Bullets, MoreLink, Routes, SectionHead, StartButton } from '../components/ui';
import { ARTICLES, CATEGORIES } from '../content/articles';

export function Pricing() {
  return (
    <>
      <Band tone="desk" labelledBy="price-h">
        <SectionHead level={1} id="price-h" title="Free today. Clear about what comes later.">
          <p>Everything you need to build and preview navigation is free. Pro cannot be bought yet and its price is not set; while it is in preview, its browser-based features, such as code export, templates, version history and detailed health reports, are open to everyone. AI help, when it arrives, is a separate usage-based add-on.</p>
        </SectionHead>
        <h2 className="sr">Plans</h2>
        <Plans detailed />
      </Band>
      <Band labelledBy="compare-h">
        <SectionHead id="compare-h" title="Compare plans" />
        <ComparisonTable />
      </Band>
      <Band tone="desk" labelledBy="pfaq-h">
        <SectionHead id="pfaq-h" title="Questions" />
        <Faq />
      </Band>
      <FinalCta />
    </>
  );
}

export function Resources() {
  return (
    <>
      <Band tone="desk" labelledBy="res-h">
        <SectionHead level={1} id="res-h" title="Guides for clearer navigation">
          <p>Short, practical articles on menus and information architecture.</p>
        </SectionHead>
      </Band>
      <Band labelledBy="topics-h">
        <h2 id="topics-h" className="sr">Articles by topic</h2>
        <div className="topics">
          {CATEGORIES.map((category) => (
            <section key={category}>
              <h3>{category}</h3>
              <ul>
                {ARTICLES.filter((a) => a.category === category).map((a) => (
                  <li key={a.slug}>
                    <Link to={`/resources/${a.slug}/`}>{a.title}</Link>
                    <p>{a.summary}</p>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </Band>
      <FinalCta />
    </>
  );
}

export function ArticlePage() {
  const { slug } = useParams();
  const article = ARTICLES.find((a) => a.slug === slug);
  if (!article) return <NotFound />;
  return (
    <article className="band paper">
      <div className="wrap prose">
        <MoreLink to="/resources/">All resources</MoreLink>
        <h1>{article.title}</h1>
        <p className="lede">{article.summary}</p>
        {article.sections.map((s) => (
          <section key={s.heading}>
            <h2>{s.heading}</h2>
            {s.paragraphs?.map((p) => <p key={p}>{p}</p>)}
            {s.list && <Bullets items={s.list} />}
          </section>
        ))}
        <p className="after">Try it on your own menu.</p>
        <StartButton />
      </div>
    </article>
  );
}

export function About() {
  return (
    <>
      <Band tone="desk" labelledBy="about-h">
        <div className="about-top">
          <SectionHead level={1} id="about-h" title="Navigation is how information is organised">
            <p>Good navigation is not just about displaying links. It is about organising information in a way that helps people understand where they are and where they can go.</p>
          </SectionHead>
          <Routes className="wide" />
        </div>
      </Band>
      <Band labelledBy="believe-h">
        <div className="prose">
          <h2 id="believe-h">What that means for the product</h2>
          <p>Naviqo is a practical tool for better navigation decisions. It puts the structure first, because a menu can only be as clear as the hierarchy behind it.</p>
          <h3>Structure before style</h3>
          <p>You build the hierarchy once, then try different presentations of it. Changing the look never rewrites your content.</p>
          <h3>Try it before you build it</h3>
          <p>A preview you can click tells you more than a picture of a menu.</p>
          <h3>Explain, do not dictate</h3>
          <p>Suggestions come with their reasons and their limitations, so you can disagree.</p>
          <h3>Say what is not done</h3>
          <p>Planned features are labelled as planned.</p>
        </div>
      </Band>
      <FinalCta />
    </>
  );
}

export function Contact() {
  return (
    <Band tone="desk" labelledBy="contact-h">
      <div className="contact">
        <SectionHead level={1} id="contact-h" title="Get in touch">
          <p>Questions, feedback or a problem with the app.</p>
          <p className="small muted">What you send is used to reply to you. See the <Link to="/privacy/">Privacy Policy</Link>.</p>
        </SectionHead>
        <ContactForm />
      </div>
    </Band>
  );
}

export function NotFound() {
  return (
    <Band tone="desk" labelledBy="nf-h">
      <SectionHead level={1} id="nf-h" title="That page does not exist">
        <p>The address may be wrong, or the page may have moved.</p>
      </SectionHead>
      <div className="actions"><Link className="btn" to="/">Go to the home page</Link><StartButton /></div>
    </Band>
  );
}
