import { useEffect, useRef, type ReactNode } from 'react';
import { useNavigation } from './context';
import { useMenuBar } from './hooks';
import { Icon } from './icons';
import { hasSeparateLink, hideAttributes, ItemContent, NavLink } from './NavLink';
import type { NavigationItem } from './types';
import { watchHeader } from './utils';
import { UtilityBar } from './Utility';

/** The row shared by the horizontal and mega menu patterns. */
export function TopBar({ items, kind, renderPanel }: {
  items: NavigationItem[]; kind: 'horizontal' | 'mega'; renderPanel(item: NavigationItem, close: () => void): ReactNode;
}) {
  const { config, uid } = useNavigation();
  const menu = useMenuBar();
  const head = useRef<HTMLDivElement>(null);
  const behaviour = config.headerBehaviour;
  useEffect(() => (behaviour && head.current ? watchHeader(head.current, behaviour) : undefined), [behaviour]);
  const close = () => menu.setOpenId(null);
  const barClass = kind === 'horizontal' ? 'nv-horizontal' : `nv-megabar width-${config.megaWidth} panel-${config.alignment}`;

  const bar = (
    <header className={`nv-bar ${barClass}`}>
      <span className="nv-brand">{config.brand}</span>
      <nav aria-label="Primary" className={`nv-primary align-${config.alignment}`} ref={menu.ref} onKeyDown={menu.onKeyDown}>
        <ul className="nv-row">
          {items.map((item) => {
            const hasChildren = item.children.length > 0;
            const open = menu.openId === item.key && hasChildren;
            const panelId = `${uid}-panel-${item.key}`;
            const toggle = () => menu.setOpenId(open ? null : item.key);
            return (
              <li key={item.key} className="nv-top" data-top={item.key} {...hideAttributes(item)}>
                {!hasChildren && <NavLink item={item} icons onFollow={close} />}
                {hasSeparateLink(item) && (
                  <>
                    <NavLink item={item} icons onFollow={close} />
                    <button type="button" className="nv-chevron" data-trigger aria-expanded={open} aria-controls={panelId}
                      aria-label={`${item.label} submenu`} onClick={toggle}>
                      <Icon name="ui-chevron-down" size={16} />
                    </button>
                  </>
                )}
                {hasChildren && !hasSeparateLink(item) && (
                  <button type="button" className="nv-link nv-trigger" data-trigger aria-expanded={open} aria-controls={panelId} onClick={toggle}>
                    <ItemContent item={item} />
                    <Icon name="ui-chevron-down" size={16} />
                  </button>
                )}
                {open && <div id={panelId} className="nv-panel" data-panel>{renderPanel(item, close)}</div>}
              </li>
            );
          })}
        </ul>
      </nav>
    </header>
  );
  return config.utility || behaviour
    ? <div ref={head} className="nv-head" data-nv-scroll={behaviour}><UtilityBar />{bar}</div>
    : bar;
}
