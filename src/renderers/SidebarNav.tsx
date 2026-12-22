import { ChevronRight, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { NavItem } from '../model/types';
import { ICONS } from './icons';
import { UtilityStack } from './Utility';
import { containsId, ItemContent, NavLink, useNav, type RendererProps } from './shared';

interface ListProps {
  items: NavItem[];
  open: ReadonlySet<string>;
  toggle(id: string): void;
  props: RendererProps;
}

function List({ items, open, toggle, props }: ListProps) {
  const { activeId } = useNav();
  const { showIcons, showDescriptions } = props.layout;
  return (
    <ul className="nv-list">
      {items.map((item) => {
        const hasChildren = item.children.length > 0;
        const expanded = item.isGroupHeading || open.has(item.id);
        const current = hasChildren && containsId(item, activeId) ? 'is-current' : '';
        const separate = item.behaviour === 'link' && item.linkType !== 'none';
        const listId = `nv-side-${item.id}`;
        const chevron = <ChevronRight size={16} className="nv-turn" aria-hidden />;
        return (
          <li key={item.id}>
            <div className="nv-side-row">
              {item.isGroupHeading ? (
                <NavLink item={item} icons={showIcons} className="nv-heading" />
              ) : !hasChildren ? (
                <NavLink item={item} icons={showIcons} description={showDescriptions} />
              ) : separate ? (
                <>
                  <NavLink item={item} icons={showIcons} className={current} />
                  <button type="button" className="nv-chevron" aria-expanded={expanded} aria-controls={listId}
                    aria-label={`${item.label} section`} onClick={() => toggle(item.id)}>
                    {chevron}
                  </button>
                </>
              ) : (
                <button type="button" className={`nv-link nv-trigger ${current}`} aria-expanded={expanded}
                  aria-controls={listId} onClick={() => toggle(item.id)}>
                  <ItemContent item={item} icons={showIcons} />
                  {chevron}
                </button>
              )}
            </div>
            {hasChildren && expanded && (
              <div id={listId} className="nv-branch">
                <List items={item.children} open={open} toggle={toggle} props={props} />
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function SidebarNav(props: RendererProps) {
  const { layout, viewport, tree } = props;
  const [collapsed, setCollapsed] = useState(layout.sidebarCollapsed);
  useEffect(() => setCollapsed(layout.sidebarCollapsed), [layout.sidebarCollapsed, viewport]);
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  const toggle = (id: string) =>
    setOpen((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  return (
    <aside className={`nv-sidebar ${collapsed ? 'is-rail' : ''}`}>
      <div className="nv-side-head">
        {!collapsed && <span className="nv-brand">{layout.brand}</span>}
        <button type="button" className="nv-iconbtn" aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-expanded={!collapsed} onClick={() => setCollapsed(!collapsed)}>
          {collapsed ? <PanelLeftOpen size={18} aria-hidden /> : <PanelLeftClose size={18} aria-hidden />}
        </button>
      </div>
      {!collapsed && <UtilityStack layout={layout} />}
      <nav aria-label="Sidebar">
        {collapsed ? (
          <ul className="nv-list">
            {tree.map((item) => {
              const Icon = ICONS[item.icon];
              const mark = Icon ? <Icon size={18} aria-hidden /> : <span aria-hidden>{item.label.slice(0, 1).toUpperCase() || '·'}</span>;
              const name = <>{mark}<span className="nv-sr">{item.label}</span></>;
              return (
                <li key={item.id} title={item.label}>
                  {item.children.length ? (
                    <button type="button" className="nv-link nv-trigger" aria-expanded={false}
                      onClick={() => { setCollapsed(false); setOpen(new Set(open).add(item.id)); }}>
                      {name}
                    </button>
                  ) : (
                    <NavLink item={item}>{name}</NavLink>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <List items={tree} open={open} toggle={toggle} props={props} />
        )}
      </nav>
    </aside>
  );
}
