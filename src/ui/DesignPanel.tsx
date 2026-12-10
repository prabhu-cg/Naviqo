import {
  FONTS, MOBILE_VARIANTS, PATTERN_LABELS, PATTERNS, SHADOWS, THEME_IDS,
  type DesignTokens, type FontChoice, type LayoutSettings, type MobileVariant, type Pattern, type ShadowChoice,
} from '../model/types';
import { useStore } from '../state/store';
import { FONT_LABELS, resolveTokens, THEMES } from '../theme/themes';
import { Field, Toggle, UrlInput } from './common';

const COLOURS = [
  ['background', 'Background'], ['text', 'Text'], ['accent', 'Accent'], ['panelBackground', 'Menu panel'], ['borderColor', 'Border colour'],
] as const;

const RANGES: [keyof DesignTokens, string, number, number, number][] = [
  ['fontSize', 'Font size', 12, 22, 1],
  ['fontWeight', 'Font weight', 300, 800, 100],
  ['spacing', 'Spacing', 4, 28, 1],
  ['radius', 'Corner radius', 0, 24, 1],
  ['borderWidth', 'Border width', 0, 4, 1],
];

export function DesignPanel() {
  const project = useStore((s) => s.project)!;
  const { setMeta, setTheme, setToken, setLayout, setCta } = useStore.getState();
  const { design, layout, pattern } = project;
  const t = resolveTokens(design);

  return (
    <div className="stack-gap">
      <Field label="Navigation pattern">
        {(f) => (
          <select id={f} value={pattern} onChange={(e) => setMeta({ pattern: e.target.value as Pattern })}>
            {PATTERNS.map((p) => <option key={p} value={p}>{PATTERN_LABELS[p]}</option>)}
          </select>
        )}
      </Field>
      <Field label="Project description">
        {(f) => <textarea id={f} rows={2} maxLength={300} value={project.description} onChange={(e) => setMeta({ description: e.target.value })} />}
      </Field>

      <h3>Layout</h3>
      <Field label="Brand name">{(f) => <input id={f} value={layout.brand} maxLength={60} onChange={(e) => setLayout({ brand: e.target.value })} />}</Field>
      {(pattern === 'horizontal' || pattern === 'mega') && (
        <Field label="Alignment">
          {(f) => (
            <select id={f} value={layout.alignment} onChange={(e) => setLayout({ alignment: e.target.value as LayoutSettings['alignment'] })}>
              <option value="start">Left</option><option value="center">Centre</option><option value="end">Right</option>
            </select>
          )}
        </Field>
      )}
      {pattern === 'mega' && (
        <div className="two">
          <Field label="Columns">
            {(f) => (
              <select id={f} value={layout.megaColumns} onChange={(e) => setLayout({ megaColumns: Number(e.target.value) as 2 | 3 | 4 })}>
                <option value={2}>2</option><option value={3}>3</option><option value={4}>4</option>
              </select>
            )}
          </Field>
          <Field label="Panel width">
            {(f) => (
              <select id={f} value={layout.megaWidth === 'content' ? 'content' : 'full'} onChange={(e) => setLayout({ megaWidth: e.target.value as LayoutSettings['megaWidth'] })}>
                <option value="full">Full width</option><option value="content">Compact</option>
              </select>
            )}
          </Field>
        </div>
      )}
      {pattern === 'sidebar' && <Toggle label="Start collapsed" checked={layout.sidebarCollapsed} onChange={(sidebarCollapsed) => setLayout({ sidebarCollapsed })} />}
      <Field label={pattern === 'mobile' ? 'Mobile style' : 'Menu style on phones'}>
        {(f) => (
          <select id={f} value={layout.mobileVariant} onChange={(e) => setLayout({ mobileVariant: e.target.value as MobileVariant })}>
            {MOBILE_VARIANTS.map((v) => <option key={v} value={v}>{{ drawer: 'Drawer', fullscreen: 'Full screen', accordion: 'Accordion' }[v]}</option>)}
          </select>
        )}
      </Field>
      <Toggle label="Show icons" checked={layout.showIcons} onChange={(showIcons) => setLayout({ showIcons })} />
      <Toggle label="Show descriptions" checked={layout.showDescriptions} onChange={(showDescriptions) => setLayout({ showDescriptions })} />

      {pattern === 'mega' && (
        <>
          <h3>Featured call to action</h3>
          <Toggle label="Show call to action" checked={layout.cta.enabled} onChange={(enabled) => setCta({ enabled })} />
          {layout.cta.enabled && (
            <>
              <Field label="Heading">{(f) => <input id={f} value={layout.cta.title} maxLength={80} onChange={(e) => setCta({ title: e.target.value })} />}</Field>
              <Field label="Text">{(f) => <input id={f} value={layout.cta.text} maxLength={200} onChange={(e) => setCta({ text: e.target.value })} />}</Field>
              <Field label="Button label">{(f) => <input id={f} value={layout.cta.label} maxLength={40} onChange={(e) => setCta({ label: e.target.value })} />}</Field>
              <Field label="Button URL">{(f) => <UrlInput id={f} value={layout.cta.url} onChange={(url) => setCta({ url })} />}</Field>
              <Field label="Feature image URL">{(f) => <UrlInput id={f} isImage value={layout.cta.image} onChange={(image) => setCta({ image })} />}</Field>
            </>
          )}
        </>
      )}

      <h3>Theme</h3>
      <div className="themes" role="group" aria-label="Theme">
        {THEME_IDS.map((id) => {
          const theme = THEMES[id];
          return (
            <button key={id} type="button" className="theme" aria-pressed={design.themeId === id} onClick={() => setTheme(id)}>
              <span className="swatch" style={{ background: theme.tokens.background }}>
                <i style={{ background: theme.tokens.text }} /><i style={{ background: theme.tokens.accent }} />
              </span>
              {theme.name}
            </button>
          );
        })}
      </div>

      <h3>Customise</h3>
      <div className="two">
        {COLOURS.map(([key, label]) => (
          <Field key={key} label={label}>{(f) => <input id={f} type="color" value={t[key]} onChange={(e) => setToken(key, e.target.value)} />}</Field>
        ))}
      </div>
      <div className="two">
        <Field label="Typography">
          {(f) => (
            <select id={f} value={t.font} onChange={(e) => setToken('font', e.target.value as FontChoice)}>
              {FONTS.map((v) => <option key={v} value={v}>{FONT_LABELS[v]}</option>)}
            </select>
          )}
        </Field>
        <Field label="Shadow">
          {(f) => (
            <select id={f} value={t.shadow} onChange={(e) => setToken('shadow', e.target.value as ShadowChoice)}>
              {SHADOWS.map((v) => <option key={v} value={v}>{v[0].toUpperCase() + v.slice(1)}</option>)}
            </select>
          )}
        </Field>
      </div>
      {RANGES.map(([key, label, min, max, step]) => (
        <Field key={key} label={`${label}: ${t[key]}`}>
          {(f) => <input id={f} type="range" min={min} max={max} step={step} value={t[key] as number} onChange={(e) => setToken(key, Number(e.target.value))} />}
        </Field>
      ))}
      <button type="button" className="btn small" disabled={!Object.keys(design.overrides).length} onClick={() => setTheme(design.themeId)}>
        Reset to theme defaults
      </button>
    </div>
  );
}
