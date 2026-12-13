import { FinalCta, Recommendations } from '../components/blocks';
import { Band, Bullets, MoreLink, SectionHead, Tag } from '../components/ui';
import { LiveDemo, Shot, SHOTS } from '../components/visuals';
import { FEATURES, statusLabel, type Feature } from '../content/features';

const AREAS: { title: string; text: string; points: string[]; shot?: keyof typeof SHOTS }[] = [
  { title: 'Navigation hierarchy editor', text: 'A layers panel holds the whole structure.', points: ['Add, duplicate, delete and reorder', 'Drag to nest and unnest', 'Expand and collapse levels', 'Item types and child counts', 'Undo and redo'], shot: 'workspace' },
  { title: 'Form editor', text: 'Fill in fields, one item at a time.', points: ['Names and descriptions', 'Link types and addresses', 'Inline messages when something is missing or unsafe'], shot: 'form-editor' },
  { title: 'Visual editor', text: 'Arrange the structure as columns of items.', points: ['Drop on a gap to move between groups', 'Drop on an item to nest', 'Rename in place'], shot: 'visual-editor' },
  { title: 'Variation management', text: 'Save a pattern, theme and layout without touching your content.', points: ['Twelve saved variations per project in Free', 'Five one-click visual styles', 'Compare side by side', 'Apply or delete at any time'], shot: 'compare' },
  { title: 'Navigation Insights', text: 'Basic checks point to the item that needs attention.', points: ['Labels, links and structure', 'Theme contrast and text size', 'A detailed health report is coming to Pro'], shot: 'checks' },
];

function Availability({ title, items }: { title: string; items: Feature[] }) {
  return (
    <div>
      <h3>{title}</h3>
      <ul className="bullets">
        {items.map((f) => <li key={f.name}><span>{f.name} <Tag status={f.status}>{statusLabel(f)}</Tag></span></li>)}
      </ul>
    </div>
  );
}

export function Features() {
  return (
    <>
      <Band tone="desk" labelledBy="features-h">
        <SectionHead level={1} id="features-h" title="Everything for planning navigation, in one workspace">
          <p>Organise the structure, try it in four patterns, preview it at three sizes and keep the versions worth comparing.</p>
        </SectionHead>
      </Band>
      {AREAS.map((area, i) => (
        <Band key={area.title} tone={i % 2 ? 'desk' : 'paper'} labelledBy={`area-${i}`}>
          <div className="feature-row">
            <div>
              <h2 id={`area-${i}`}>{area.title}</h2>
              <p>{area.text}</p>
              <Bullets check items={area.points} />
            </div>
            {area.shot && <Shot name={area.shot} />}
          </div>
        </Band>
      ))}
      <Band labelledBy="render-h">
        <SectionHead id="render-h" title="Four renderers and a responsive preview">
          <p>Horizontal, mega menu, sidebar and mobile renderers read the same structure. The preview works: open it below.</p>
        </SectionHead>
        <LiveDemo template="saas" pattern="mega" height={540} label="Mega menu renderer" />
        <MoreLink to="/patterns/">Compare the patterns</MoreLink>
      </Band>
      <Band tone="desk" labelledBy="fi-h">
        <SectionHead id="fi-h" title="Navigation Intelligence">
          <p>Documented rules suggest up to three patterns and explain each one.</p>
        </SectionHead>
        <Recommendations />
      </Band>
      <Band labelledBy="more-h">
        <SectionHead id="more-h" title="Themes and files" />
        <div className="split">
          <article>
            <h3>Theme customisation</h3>
            <p>Six starting themes: Minimal, Corporate, Modern SaaS, Editorial, E-commerce and Enterprise. Adjust colours, type, spacing, corners, borders and shadows.</p>
          </article>
          <article>
            <h3>JSON import and export</h3>
            <p>Export a project as a file to back it up or move it. Imports are validated and added as new projects.</p>
          </article>
        </div>
      </Band>
      <Band tone="desk" labelledBy="avail-h">
        <SectionHead id="avail-h" title="What is available" />
        <div className="split">
          <Availability title="Free" items={FEATURES.filter((f) => f.plan === 'free')} />
          <Availability title="Pro and planned" items={FEATURES.filter((f) => f.plan === 'pro')} />
        </div>
      </Band>
      <FinalCta />
    </>
  );
}
