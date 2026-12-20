import { createElement, type ReactElement } from 'react';

type SvgNode = [tag: string, attrs: Record<string, string>];

/** Only the icons this navigation uses, as plain SVG shapes. Add your own by name. */
const NODES: Record<string, SvgNode[]> = /* @naviqo-icons */ {};

export const hasIcon = (name: string) => name in NODES;

export function Icon({ name, size = 18, className }: { name: string; size?: number; className?: string }): ReactElement | null {
  const nodes = NODES[name];
  if (!nodes) return null;
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {nodes.map(([tag, attrs], index) => createElement(tag, { key: index, ...attrs }))}
    </svg>
  );
}
