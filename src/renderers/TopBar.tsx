import { ChevronDown } from 'lucide-react';
import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { watchHeader } from '../export/react-template/utils';
import type { NavItem } from '../model/types';
import { hasUtility, UtilityBar } from './Utility';
import { containsId, ItemContent, NavLink, useMenuBar, useNav, type RendererProps } from './shared';

/** The row shared by the horizontal and mega menu patterns. */
export function TopBar({
  tree, layout, className, renderPanel, panelStyle,
}: RendererProps & { className: string; panelStyle?: CSSProperties; renderPanel: (item: NavItem, close: () => void) => ReactNode }) {
  const menu = useMenuBar();
  const { activeId, auditOpen, headerBehaviour } = useNav();
  const head = useRef<HTMLDivElement>(null);
  useEffect(() => (headerBehaviour && head.current ? watchHeader(head.current, headerBehaviour) : undefined), [headerBehaviour]);
  const close = () => menu.setOpenId(null);

  const bar = (
    <header className={`nv-bar ${className}`} style={panelStyle}>
      <span className="nv-brand">{layout.brand}</span>
      <nav aria-label="Primary" className={`nv-primary align-${layout.alignment}`} ref={menu.ref} onKeyDown={menu.onKeyDown}>
        <ul className="nv-row">
          {tree.map((item) => {
            const hasChildren = item.children.length > 0;
            const open = (auditOpen || menu.openId === item.id) && hasChildren;
            const panelId = `nv-panel-${item.id}`;
            const current = hasChildren && containsId(item, activeId) ? 'is-current' : '';
            const toggle = () => menu.setOpenId(open ? null : item.id);
            const separate = hasChildren && item.behaviour === 'link' && item.linkType !== 'none';
            return (
              <li key={item.id} className="nv-top" data-top={item.id}>
                {!hasChildren && <NavLink item={item} icons={layout.showIcons} onFollow={close} />}
                {separate && (
                  <>
                    <NavLink item={item} icons={layout.showIcons} onFollow={close} className={current} />
                    <button type="button" className="nv-chevron" data-trigger aria-expanded={open} aria-controls={panelId}
                      aria-label={`${item.label} submenu`} onClick={toggle}>
                      <ChevronDown size={16} aria-hidden />
                    </button>
                  </>
                )}
                {hasChildren && !separate && (
                  <button type="button" className={`nv-link nv-trigger ${current}`} data-trigger aria-expanded={open}
                    aria-controls={panelId} onClick={toggle}>
                    <ItemContent item={item} icons={layout.showIcons} />
                    <ChevronDown size={16} aria-hidden />
                  </button>
                )}
                {open && (
                  <div id={panelId} className="nv-panel" data-panel>
                    {renderPanel(item, close)}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </nav>
    </header>
  );
  return hasUtility(layout) || headerBehaviour
    ? <div ref={head} className="nv-head" data-nv-scroll={headerBehaviour}><UtilityBar layout={layout} />{bar}</div>
    : bar;
}
