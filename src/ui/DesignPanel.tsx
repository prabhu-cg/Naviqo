import {
  ACTIVE_INDICATORS, EASINGS, FOCUS_STYLES, FONTS, HEADER_POSITIONS, ICON_PLACEMENTS, MOBILE_VARIANTS, PATTERN_LABELS, PATTERNS, SHADOWS, THEME_IDS,
  type ActiveIndicator, type DesignTokens, type Easing, type FocusStyle, type FontChoice, type HeaderPosition, type IconPlacement,
  type LayoutSettings, type MobileVariant, type Pattern, type ShadowChoice,
} from '../model/types';
import { useStore } from '../state/store';
import { FONT_LABELS, resolveTokens, THEMES } from '../theme/themes';
import { ColourField, Field, Range, Section, Toggle } from './common';

const COLOURS = [
  ['background', 'Background'], ['text', 'Text'], ['accent', 'Accent'], ['panelBackground', 'Menu panel'], ['borderColor', 'Border colour'],
] as const;

const cap = (v: string) => v[0].toUpperCase() + v.slice(1).replace(/-/g, ' ');

function Select<T extends string>({ label, value, options, onChange, names }: {
  label: string; value: T; options: readonly T[]; onChange(value: T): void; names?: Partial<Record<T, string>>;
}) {
  return (
    <Field label={label}>
      {(f) => (
        <select id={f} value={value} onChange={(e) => onChange(e.target.value as T)}>
          {options.map((o) => <option key={o} value={o}>{names?.[o] ?? cap(o)}</option>)}
        </select>
      )}
    </Field>
  );
}

export function DesignPanel() {
  const project = useStore((s) => s.project)!;
  const { setMeta, setTheme, setToken, setLayout, setBreakpoints, resetTokens } = useStore.getState();
  const { design, layout, pattern } = project;
  const t = resolveTokens(design);
  const set = <K extends keyof DesignTokens>(key: K) => (value: DesignTokens[K]) => setToken(key, value);
  const n = (key: keyof DesignTokens, label: string, min: number, max: number, step = 1, unit = '') => (
    <Range key={key} label={label} min={min} max={max} step={step} unit={unit} value={t[key] as number} onChange={(v) => setToken(key, v as never)} />
  );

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

      <Section title="Layout" defaultOpen>
        <Field label="Brand name">{(f) => <input id={f} value={layout.brand} maxLength={60} onChange={(e) => setLayout({ brand: e.target.value })} />}</Field>
        {(pattern === 'horizontal' || pattern === 'mega') && (
          <Select label="Alignment" value={layout.alignment} options={['start', 'center', 'end'] as const}
            names={{ start: 'Left', center: 'Centre', end: 'Right' }} onChange={(alignment) => setLayout({ alignment: alignment as LayoutSettings['alignment'] })} />
        )}
        {pattern === 'sidebar' && <Toggle label="Start collapsed" checked={layout.sidebarCollapsed} onChange={(sidebarCollapsed) => setLayout({ sidebarCollapsed })} />}
        <Select<MobileVariant> label={pattern === 'mobile' ? 'Mobile style' : 'Menu style on phones'} value={layout.mobileVariant}
          options={MOBILE_VARIANTS} names={{ drawer: 'Drawer', fullscreen: 'Full screen', accordion: 'Accordion' }} onChange={(mobileVariant) => setLayout({ mobileVariant })} />
        <Toggle label="Show icons" checked={layout.showIcons} onChange={(showIcons) => setLayout({ showIcons })} />
        <Toggle label="Show descriptions" checked={layout.showDescriptions} onChange={(showDescriptions) => setLayout({ showDescriptions })} />
        {layout.showIcons && (
          <Select<IconPlacement> label="Icon placement" value={layout.iconPlacement} options={ICON_PLACEMENTS}
            names={{ left: 'Before the label', top: 'Above the label', right: 'After the label' }} onChange={(iconPlacement) => setLayout({ iconPlacement })} />
        )}
      </Section>

      <Section title="Theme" defaultOpen>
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
      </Section>

      <Section title="Colour" defaultOpen>
        <div className="two">
          {COLOURS.map(([key, label]) => <ColourField key={key} label={label} value={t[key]} fallback={t[key]} onChange={set(key)} />)}
        </div>
      </Section>

      <Section title="Typography">
        <Select<FontChoice> label="Typeface" value={t.font} options={FONTS} names={FONT_LABELS} onChange={set('font')} />
        {n('fontSize', 'Font size', 12, 22, 1, 'px')}
        {n('fontWeight', 'Font weight', 300, 800, 100)}
        {n('letterSpacing', 'Letter spacing', -0.05, 0.2, 0.01, 'em')}
        {n('lineHeight', 'Line height', 1.1, 2, 0.05)}
      </Section>

      <Section title="Spacing">
        {n('spacing', 'Item spacing', 4, 28, 1, 'px')}
        {n('itemGap', 'Gap between items', 0, 24, 1, 'px')}
        {n('panelPadding', 'Panel padding', 4, 56, 2, 'px')}
      </Section>

      <Section title="Border and radius">
        {n('radius', 'Corner radius', 0, 28, 1, 'px')}
        {n('borderWidth', 'Border width', 0, 6, 1, 'px')}
      </Section>

      <Section title="Shadow">
        <Select<ShadowChoice> label="Shadow" value={t.shadow} options={SHADOWS} onChange={set('shadow')} />
        {t.shadow === 'custom' && (
          <>
            {n('shadowY', 'Vertical offset', 0, 40, 1, 'px')}
            {n('shadowBlur', 'Blur', 0, 80, 1, 'px')}
            {n('shadowOpacity', 'Opacity', 0, 60, 1, '%')}
          </>
        )}
      </Section>

      <Section title="Hover, focus and active">
        <h4>Hover</h4>
        <div className="two">
          <ColourField auto label="Hover background" value={t.hoverBackground} fallback={t.accent} onChange={set('hoverBackground')} />
          <ColourField auto label="Hover text" value={t.hoverText} fallback={t.text} onChange={set('hoverText')} />
        </div>
        <h4>Keyboard focus</h4>
        <Select<FocusStyle> label="Focus style" value={t.focusStyle} options={FOCUS_STYLES} names={{ ring: 'Ring', underline: 'Underline', none: 'None (not recommended)' }} onChange={set('focusStyle')} />
        {t.focusStyle !== 'none' && (
          <>
            <ColourField auto label="Focus colour" value={t.focusColor} fallback={t.accent} onChange={set('focusColor')} />
            {n('focusWidth', 'Focus width', 1, 6, 1, 'px')}
            {t.focusStyle === 'ring' && n('focusOffset', 'Focus offset', 0, 6, 1, 'px')}
          </>
        )}
        <h4>Active and selected</h4>
        <Select<ActiveIndicator> label="Current page marker" value={t.activeIndicator} options={ACTIVE_INDICATORS}
          names={{ underline: 'Underline', pill: 'Pill', tint: 'Tint', none: 'None' }} onChange={set('activeIndicator')} />
        <div className="two">
          <ColourField auto label="Active colour" value={t.activeColor} fallback={t.accent} onChange={set('activeColor')} />
          {(t.activeIndicator === 'pill' || t.activeIndicator === 'tint') && (
            <ColourField auto label="Active background" value={t.activeBackground} fallback={t.accent} onChange={set('activeBackground')} />
          )}
        </div>
      </Section>

      <Section title="Transitions">
        {n('transitionMs', 'Duration', 0, 600, 10, 'ms')}
        <Select<Easing> label="Easing" value={t.easing} options={EASINGS} names={{ 'ease-out': 'Ease out', 'ease-in-out': 'Ease in and out', linear: 'Linear', spring: 'Springy' }} onChange={set('easing')} />
        <p className="hint">Animation is switched off for visitors who prefer reduced motion.</p>
      </Section>

      <Section title="Header">
        {n('headerHeight', 'Header height', 48, 120, 2, 'px')}
        <Select<HeaderPosition> label="Position" value={t.headerPosition} options={HEADER_POSITIONS}
          names={{ static: 'Static (scrolls away)', sticky: 'Sticky (stays at the top)', floating: 'Floating (inset, rounded)' }} onChange={set('headerPosition')} />
      </Section>

      <Section title="Breakpoints">
        <p className="hint">Pages at or below these widths use the tablet or mobile layout. Test them with the width slider in the preview.</p>
        <Range label="Tablet layout up to" value={layout.breakpoints.tablet} min={700} max={1400} step={10} unit="px" onChange={(tablet) => setBreakpoints({ tablet })} />
        <Range label="Mobile layout up to" value={layout.breakpoints.mobile} min={360} max={900} step={10} unit="px" onChange={(mobile) => setBreakpoints({ mobile })} />
      </Section>

      <button type="button" className="btn small" disabled={!Object.keys(design.overrides).length} onClick={() => resetTokens(Object.keys(design.overrides) as (keyof DesignTokens)[])}>
        Reset to theme defaults
      </button>
    </div>
  );
}
