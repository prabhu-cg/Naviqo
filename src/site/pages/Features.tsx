import { FinalCta, Recommendations } from '../components/blocks';
import { Band, Bullets, MoreLink, SectionHead, Tag } from '../components/ui';
import { LiveDemo, Shot, SHOTS } from '../components/visuals';
import { FEATURES, statusLabel, type Feature } from '../content/features';

const AREAS: { title: string; text: string; points: string[]; shot?: keyof typeof SHOTS }[] = [
  { title: 'Navigation hierarchy editor', text: 'A layers panel holds the whole structure.', points: ['Add, duplicate, delete and reorder', 'Right-click an item for every action', 'Drag to nest and unnest', 'Expand and collapse levels', 'Item types and child counts', 'Undo and redo'], shot: 'workspace' },
  { title: 'Form editor', text: 'Fill in fields, one item at a time.', points: ['Names and descriptions', 'Link types and addresses', 'Inline messages when something is missing or unsafe'], shot: 'form-editor' },
  { title: 'Visual editor', text: 'Arrange the structure as columns of items.', points: ['Drop on a gap to move between groups', 'Drop on an item to nest', 'Rename in place'], shot: 'visual-editor' },
  { title: 'Mega menu builder', text: 'Arrange a mega menu by moving groups between columns.', points: ['Two, three or four columns with relative widths', 'Drag a group to another column, or use its arrows', 'Featured links, image cards, a banner and a call to action'], shot: 'builder' },
  { title: 'Header and utility bar', text: 'Set how the top of the page behaves, on desktop.', points: ['Static, sticky or floating', 'Hide on scroll, shrink on scroll, or transparent over a hero picture', 'An optional utility bar for languages, sign in and other links', 'Current-page marker and icon placement for the top bar', 'Included in the HTML and React exports'], shot: 'header' },
  { title: 'Variation management', text: 'Save a pattern, theme and layout without touching your content.', points: ['Twelve saved variations per project in Free', 'Five one-click visual styles', 'Compare side by side', 'Apply or delete at any time'], shot: 'compare' },
  { title: 'Navigation Insights', text: 'Checks point to the item that needs attention, and explain why it matters.', points: ['Labels, links and structure', 'Theme contrast, focus and text size', 'Every finding has a reason and a fix'], shot: 'checks' },
  { title: 'Navigation health', text: 'A score out of 100 that shows its working. Pro preview, open to everyone for now.', points: ['Six areas: hierarchy, label clarity, links, grouping, phones and accessibility', 'The rules that cost the most points, ranked, with the items concerned', 'A pattern comparison, and readings over time', 'Rule-based, not measured user behaviour: the screen says so'], shot: 'health' },
  { title: 'Code export', text: 'Take the design to the page. Pro preview, open to everyone for now.', points: ['HTML, CSS and JavaScript, typed React components, or JSON', 'Choose a saved design, wide screens, phones, CSS variables or fixed values', 'Semantic, keyboard-accessible output with reduced-motion support', 'Checked before the ZIP is offered'], shot: 'export' },
  { title: 'Templates and design tokens', text: 'Start faster, and keep the look separate from the content. Pro preview, open to everyone for now.', points: ['Corporate, editorial, portfolio and enterprise templates, plus the five examples', 'Save your own templates and share them as JSON', 'Design tokens as a file: restyle a project without touching its menu', 'A saved library of design systems'], shot: 'templates' },
  { title: 'Version history and projects', text: 'See what changed, and go back. Pro preview, open to everyone for now.', points: ['Named versions, plus automatic snapshots when you close a project', 'Compare any version with the current one, in words', 'Restore with one undoable step', 'Search, tags, duplicate and archive projects (free)'], shot: 'history' },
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
            <h3>JSON and code export</h3>
            <p>Export a project as a file to back it up or move it; imports are validated and added as new projects. Export code to get HTML, CSS and JavaScript or React components.</p>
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
