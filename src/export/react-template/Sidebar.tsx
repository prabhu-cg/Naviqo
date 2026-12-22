import { useEffect, useState } from 'react';
import { useNavigation } from './context';
import { useOpenSet } from './hooks';
import { hasIcon, Icon } from './icons';
import { hasSeparateLink, hideAttributes, ItemContent, NavLink } from './NavLink';
import type { NavigationItem } from './types';
import { UtilityStack } from './Utility';

function Branches({ items, open, toggle }: { items: NavigationItem[]; open: ReadonlySet<string>; toggle(key: string): void }) {
  const { config, uid } = useNavigation();
  return (
    <ul className="nv-list">
      {items.map((item) => {
        const hasChildren = item.children.length > 0;
        const expanded = item.heading || open.has(item.key);
        const id = `${uid}-branch-${item.key}`;
        const chevron = <Icon name="ui-chevron-right" size={16} className="nv-turn" />;
        return (
          <li key={item.key} {...hideAttributes(item)}>
            <div className="nv-side-row">
              {item.heading ? (
                <NavLink item={item} icons className="nv-heading" />
              ) : !hasChildren ? (
                <NavLink item={item} icons description={config.showDescriptions} />
              ) : hasSeparateLink(item) ? (
                <>
                  <NavLink item={item} icons />
                  <button type="button" className="nv-chevron" aria-expanded={expanded} aria-controls={id}
                    aria-label={`${item.label} section`} onClick={() => toggle(item.key)}>{chevron}</button>
                </>
              ) : (
                <button type="button" className="nv-link nv-trigger" aria-expanded={expanded} aria-controls={id} onClick={() => toggle(item.key)}>
                  <ItemContent item={item} />
                  {chevron}
                </button>
              )}
              {!(config.showIcons && hasIcon(item.icon)) && <span className="nv-initial" aria-hidden="true">{item.label.slice(0, 1).toUpperCase()}</span>}
            </div>
            {hasChildren && expanded && (
              <div id={id} className="nv-branch"><Branches items={item.children} open={open} toggle={toggle} /></div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function Sidebar({ items }: { items: NavigationItem[] }) {
  const { config } = useNavigation();
  const [rail, setRail] = useState(config.sidebarCollapsed);
  useEffect(() => setRail(config.sidebarCollapsed), [config.sidebarCollapsed]);
  const sections = useOpenSet();

  return (
    <aside className={`nv-sidebar ${rail ? 'is-rail' : ''}`}>
      <div className="nv-side-head">
        <span className="nv-brand">{config.brand}</span>
        <button type="button" className="nv-iconbtn" aria-label={rail ? 'Expand sidebar' : 'Collapse sidebar'} aria-expanded={!rail}
          onClick={() => setRail(!rail)}>
          <Icon name={rail ? 'ui-panel-open' : 'ui-panel-close'} />
        </button>
      </div>
      {!rail && <UtilityStack />}
      <nav aria-label="Sidebar">
        <Branches items={items} open={sections.open} toggle={(key) => { if (rail) { setRail(false); sections.add(key); } else sections.toggle(key); }} />
      </nav>
    </aside>
  );
}
