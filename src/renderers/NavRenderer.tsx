import { useMemo } from 'react';
import type { LayoutSettings, NavItem, Pattern, Viewport } from '../model/types';
import { HorizontalNav } from './HorizontalNav';
import { MegaMenu } from './MegaMenu';
import { MobileNav } from './MobileNav';
import { visibleTree } from './shared';
import { SidebarNav } from './SidebarNav';
import './renderers.css';

const RENDERERS = { horizontal: HorizontalNav, mega: MegaMenu, sidebar: SidebarNav, mobile: MobileNav };

/** Any navigation model can be shown with any pattern. Tablets and phones always use the mobile renderer. */
export const effectivePattern = (pattern: Pattern, viewport: Viewport): Pattern => (viewport === 'desktop' ? pattern : 'mobile');

export function NavRenderer({ pattern, tree, layout, viewport }: { pattern: Pattern; tree: NavItem[]; layout: LayoutSettings; viewport: Viewport }) {
  const visible = useMemo(() => visibleTree(tree, viewport), [tree, viewport]);
  const Renderer = RENDERERS[effectivePattern(pattern, viewport)];
  return (
    <div className="nv-scope" data-icons={layout.iconPlacement}>
      <Renderer tree={visible} layout={layout} viewport={viewport} />
    </div>
  );
}
