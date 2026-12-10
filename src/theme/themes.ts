import type { CSSProperties } from 'react';
import type { DesignSettings, DesignTokens, FontChoice, ShadowChoice, ThemeId } from '../model/types';

export const THEMES: Record<ThemeId, { name: string; tokens: DesignTokens }> = {
  minimal: {
    name: 'Minimal',
    tokens: { background: '#ffffff', text: '#222222', accent: '#292929', panelBackground: '#ffffff', borderColor: '#e6e6e6', font: 'inter', fontSize: 15, fontWeight: 500, spacing: 12, radius: 6, borderWidth: 1, shadow: 'soft' },
  },
  corporate: {
    name: 'Corporate',
    tokens: { background: '#10243e', text: '#f4f7fb', accent: '#8cc2ff', panelBackground: '#17304f', borderColor: '#2c476b', font: 'inter', fontSize: 15, fontWeight: 500, spacing: 14, radius: 4, borderWidth: 1, shadow: 'soft' },
  },
  saas: {
    name: 'Modern SaaS',
    tokens: { background: '#ffffff', text: '#1d1b33', accent: '#4f3fd1', panelBackground: '#ffffff', borderColor: '#e7e5f5', font: 'manrope', fontSize: 15, fontWeight: 600, spacing: 12, radius: 12, borderWidth: 1, shadow: 'strong' },
  },
  editorial: {
    name: 'Editorial',
    tokens: { background: '#fbf8f2', text: '#1f1b16', accent: '#9a3412', panelBackground: '#fffdf9', borderColor: '#d9d0c1', font: 'serif', fontSize: 17, fontWeight: 400, spacing: 16, radius: 0, borderWidth: 1, shadow: 'none' },
  },
  ecommerce: {
    name: 'E-commerce',
    tokens: { background: '#ffffff', text: '#18261f', accent: '#0f6b47', panelBackground: '#ffffff', borderColor: '#dde7e1', font: 'manrope', fontSize: 15, fontWeight: 600, spacing: 12, radius: 8, borderWidth: 1, shadow: 'soft' },
  },
  enterprise: {
    name: 'Enterprise',
    tokens: { background: '#f5f6f7', text: '#1f2933', accent: '#1d4f91', panelBackground: '#ffffff', borderColor: '#cfd4da', font: 'inter', fontSize: 14, fontWeight: 500, spacing: 10, radius: 3, borderWidth: 1, shadow: 'none' },
  },
};

export const FONT_STACKS: Record<FontChoice, string> = {
  inter: "'Inter Variable', system-ui, sans-serif",
  manrope: "'Manrope Variable', system-ui, sans-serif",
  serif: "Georgia, 'Times New Roman', serif",
  system: 'system-ui, -apple-system, sans-serif',
};

export const FONT_LABELS: Record<FontChoice, string> = { inter: 'Inter', manrope: 'Manrope', serif: 'Georgia serif', system: 'System' };

const SHADOW_VALUES: Record<ShadowChoice, string> = {
  none: 'none',
  soft: '0 6px 20px rgba(0,0,0,.10)',
  strong: '0 18px 48px rgba(0,0,0,.20)',
};

export const resolveTokens = (design: DesignSettings): DesignTokens => ({ ...THEMES[design.themeId].tokens, ...design.overrides });

function luminance(hex: string): number {
  const channels = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

/** WCAG 2.x contrast ratio between two #rrggbb colours. */
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

export const readableOn = (hex: string) => (contrastRatio(hex, '#ffffff') >= contrastRatio(hex, '#111111') ? '#ffffff' : '#111111');

export function tokenStyle(design: DesignSettings): CSSProperties {
  const t = resolveTokens(design);
  return {
    '--nv-bg': t.background,
    '--nv-text': t.text,
    '--nv-accent': t.accent,
    '--nv-on-accent': readableOn(t.accent),
    '--nv-panel': t.panelBackground,
    '--nv-border': t.borderColor,
    '--nv-border-width': `${t.borderWidth}px`,
    '--nv-font': FONT_STACKS[t.font],
    '--nv-size': `${t.fontSize}px`,
    '--nv-weight': t.fontWeight,
    '--nv-space': `${t.spacing}px`,
    '--nv-radius': `${t.radius}px`,
    '--nv-shadow': SHADOW_VALUES[t.shadow],
  } as CSSProperties;
}
