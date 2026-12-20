/** Turns the app's icons into plain SVG shape data, so exported code needs no icon library. */
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ArrowLeft, ChevronDown, ChevronRight, Menu, PanelLeftClose, PanelLeftOpen, X, type LucideIcon } from 'lucide-react';
import { ICONS } from '../renderers/icons';

export type SvgNode = [tag: string, attrs: Record<string, string>];

/** Icons the navigation machinery itself needs. They are always included. */
export const STRUCTURAL_ICONS: Record<string, LucideIcon> = {
  'ui-chevron-down': ChevronDown,
  'ui-chevron-right': ChevronRight,
  'ui-menu': Menu,
  'ui-close': X,
  'ui-back': ArrowLeft,
  'ui-panel-close': PanelLeftClose,
  'ui-panel-open': PanelLeftOpen,
};

const SHAPE = /<(path|circle|rect|line|polyline|polygon|ellipse)((?:\s+[\w:-]+="[^"]*")*)\s*(?:\/>|><\/\1>)/g;
const ATTR = /([\w:-]+)="([^"]*)"/g;

export function nodesOf(Icon: LucideIcon): SvgNode[] {
  const markup = renderToStaticMarkup(createElement(Icon));
  const nodes: SvgNode[] = [];
  for (const match of markup.matchAll(SHAPE)) {
    const attrs: Record<string, string> = {};
    for (const a of match[2].matchAll(ATTR)) attrs[a[1]] = a[2];
    nodes.push([match[1], attrs]);
  }
  return nodes;
}

/** Shape data for the structural icons and for each requested item icon key that exists. */
export function collectIcons(keys: Iterable<string>, includeItemIcons: boolean): Record<string, SvgNode[]> {
  const out: Record<string, SvgNode[]> = {};
  for (const [key, Icon] of Object.entries(STRUCTURAL_ICONS)) out[key] = nodesOf(Icon);
  if (includeItemIcons) for (const key of keys) if (ICONS[key] && !out[key]) out[key] = nodesOf(ICONS[key]);
  return out;
}

export const escapeAttr = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** One SVG element as an HTML string. */
export function svgMarkup(nodes: SvgNode[], size: number, className = ''): string {
  const shapes = nodes.map(([tag, attrs]) => `<${tag} ${Object.entries(attrs).map(([k, v]) => `${k}="${escapeAttr(v)}"`).join(' ')}/>`).join('');
  return `<svg${className ? ` class="${className}"` : ''} width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${shapes}</svg>`;
}

export const camel = (name: string) => name.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());
