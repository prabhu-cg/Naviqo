import { FinalCta } from '../components/blocks';
import { Band, SectionHead } from '../components/ui';
import { LiveDemo, Shot, SHOTS } from '../components/visuals';
import { StepSketch } from '../components/sketches';
import { templateUrl } from '../content/site';

const STAGES: { title: string; body: string; shot?: keyof typeof SHOTS }[] = [
  { title: 'Create a project', body: 'Name it, choose a pattern, and start blank, from an example, or from a template you saved yourself. There is nothing to sign up for.', shot: 'templates' },
  { title: 'Build the hierarchy', body: 'Add items in the form editor or drag them in the visual editor. Right-click an item in the layers panel for its actions. Set each destination and add descriptions where they help.', shot: 'form-editor' },
  { title: 'Choose a navigation pattern', body: 'Switch between horizontal, mega menu, sidebar and mobile. Your content stays the same.', shot: 'visual-editor' },
  { title: 'Generate alternatives', body: 'Say where your visitors are and what matters most. The rules suggest up to three patterns and explain why.', shot: 'workspace' },
  { title: 'Compare variations', body: 'See suggestions or saved designs side by side and pick one.', shot: 'compare' },
  { title: 'Customise the design', body: 'Start from a theme, then adjust colours, type and spacing. For a mega menu, arrange its columns by moving groups between them.', shot: 'builder' },
  { title: 'Test responsive interactions', body: 'Switch between desktop, tablet and mobile in the live preview and use the menus with a mouse or keyboard. The preview stays open while you edit, so changes show at once.' },
  { title: 'Check accessibility and health', body: 'The audit explains each problem and how to fix it. The Health tab scores the structure against named rules and ranks what costs the most points.', shot: 'checks' },
  { title: 'Save versions and compare', body: 'Work is saved in your browser as you go. Save named versions, compare one with the current project in words, and restore it if you change your mind.', shot: 'history' },
  { title: 'Export it', body: 'Export JSON to keep a backup. Export code to get HTML, CSS and JavaScript, or React components with TypeScript, checked and ready as a ZIP.', shot: 'export' },
];

export function HowItWorks() {
  return (
    <>
      <Band tone="desk" labelledBy="how-h">
        <SectionHead level={1} id="how-h" title="From a list of pages to a navigation you can try">
          <p>The workflow in Naviqo, from a new project to a saved design.</p>
        </SectionHead>
        <div className="steps compact" aria-hidden="true">{[0, 1, 2, 3].map((i) => <div key={i}><StepSketch step={i} /></div>)}</div>
      </Band>
      <Band labelledBy="stages-h">
        <h2 id="stages-h" className="sr">Workflow</h2>
        <ol className="timeline">
          {STAGES.map((stage) => (
            <li key={stage.title}>
              <h3>{stage.title}</h3>
              <p>{stage.body}</p>
              {stage.shot && <Shot name={stage.shot} />}
            </li>
          ))}
        </ol>
      </Band>
      <Band tone="desk" labelledBy="try-h">
        <SectionHead id="try-h" title="Try a finished example">
          <p><a href={templateUrl('business')}>Open this small business menu in the app</a> and change it.</p>
        </SectionHead>
        <LiveDemo template="business" pattern="horizontal" height={440} label="Example menu" />
      </Band>
      <FinalCta />
    </>
  );
}
