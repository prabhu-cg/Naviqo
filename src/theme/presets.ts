/**
 * Style presets for visual variations. A preset changes presentation only (theme, tokens, layout);
 * it never touches the navigation tree, so labels, hierarchy and URLs stay exactly as they were.
 */
import type { DesignSettings, DesignTokens, LayoutSettings, MegaSettings, ThemeId } from '../model/types';

export interface StylePreset {
  id: string;
  name: string;
  summary: string;
  themeId: ThemeId;
  overrides: Partial<DesignTokens>;
  layout: Partial<Omit<LayoutSettings, 'mega'>> & { mega?: Partial<MegaSettings> };
}

export const PRESETS: StylePreset[] = [
  {
    id: 'corporate', name: 'Corporate', summary: 'Dark navy bar, tight corners, labelled icons and a structured panel.',
    themeId: 'corporate',
    overrides: { activeIndicator: 'underline', headerHeight: 72, transitionMs: 150, letterSpacing: 0.01 },
    layout: { showIcons: true, showDescriptions: true, iconPlacement: 'left', mega: { itemStyle: 'rich', featuredStyle: 'cards', contentAlign: 'start' } },
  },
  {
    id: 'minimal', name: 'Minimal', summary: 'Light, quiet, no icons or descriptions; only the words.',
    themeId: 'minimal',
    overrides: { shadow: 'none', activeIndicator: 'none', headerHeight: 56, transitionMs: 120 },
    layout: { showIcons: false, showDescriptions: false, mega: { itemStyle: 'list', featuredStyle: 'list' } },
  },
  {
    id: 'saas', name: 'Modern SaaS', summary: 'Soft radius, pill indicator, rich panel items and a floating header.',
    themeId: 'saas',
    overrides: { activeIndicator: 'pill', headerPosition: 'floating', headerHeight: 64, transitionMs: 200, easing: 'spring' },
    layout: { showIcons: true, showDescriptions: true, iconPlacement: 'left', mega: { itemStyle: 'rich', featuredStyle: 'cards', imagePosition: 'top' } },
  },
  {
    id: 'ecommerce', name: 'E-commerce', summary: 'Image cards, a promotional banner and icons above labels.',
    themeId: 'ecommerce',
    overrides: { activeIndicator: 'tint', headerPosition: 'sticky', headerHeight: 68 },
    layout: {
      showIcons: true, showDescriptions: false, iconPlacement: 'left',
      mega: { itemStyle: 'list', featuredStyle: 'cards', imagePosition: 'cover', banner: { enabled: true, title: 'Free delivery over £50', text: 'On every order this month.', label: 'Shop now', url: '/shop', image: '', position: 'bottom', tone: 'accent' } },
    },
  },
  {
    id: 'enterprise', name: 'Enterprise', summary: 'Dense, neutral and flat, with four balanced columns.',
    themeId: 'enterprise',
    overrides: { activeIndicator: 'underline', headerHeight: 56, transitionMs: 100, itemGap: 2, spacing: 9 },
    layout: { showIcons: false, showDescriptions: true, mega: { itemStyle: 'list', featuredStyle: 'list', widths: [1, 1, 1, 1] } },
  },
];

export const findPreset = (id: string) => PRESETS.find((p) => p.id === id);

/** The design and layout a preset produces on top of an existing layout. Content is not an input. */
export function applyPresetTo(preset: StylePreset, layout: LayoutSettings): { design: DesignSettings; layout: LayoutSettings } {
  const { mega, ...rest } = preset.layout;
  const next: LayoutSettings = {
    ...layout,
    ...rest,
    mega: {
      ...layout.mega,
      ...mega,
      banner: { ...layout.mega.banner, ...(mega?.banner ?? {}) },
    },
  };
  return { design: { themeId: preset.themeId, overrides: structuredClone(preset.overrides) }, layout: next };
}
