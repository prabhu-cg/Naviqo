import type { NavItem } from '../model/types';
import { NavLink, type RendererProps } from './shared';
import { TopBar } from './TopBar';

/** Deeper levels are listed indented inside the dropdown, so nothing is dropped. */
function DropdownList({ items, props, close }: { items: NavItem[]; props: RendererProps; close: () => void }) {
  const { showDescriptions, showIcons } = props.layout;
  return (
    <ul className="nv-list">
      {items.map((item) => (
        <li key={item.id}>
          {item.isGroupHeading ? (
            <NavLink item={item} icons={false} onFollow={close} className="nv-heading" />
          ) : (
            <NavLink item={item} icons={showIcons} description={showDescriptions} onFollow={close} />
          )}
          {item.children.length > 0 && <DropdownList items={item.children} props={props} close={close} />}
        </li>
      ))}
    </ul>
  );
}

export function HorizontalNav(props: RendererProps) {
  return (
    <TopBar {...props} className="nv-horizontal"
      renderPanel={(item, close) => <DropdownList items={item.children} props={props} close={close} />} />
  );
}
