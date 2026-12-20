import { useNavigation } from './context';
import { hideAttributes, NavLink } from './NavLink';
import type { NavigationItem } from './types';

/** Deeper levels are indented inside the dropdown, so nothing is dropped. */
export function DropdownPanel({ items, close }: { items: NavigationItem[]; close: () => void }) {
  const { config } = useNavigation();
  return (
    <ul className="nv-list">
      {items.map((item) => (
        <li key={item.key} {...hideAttributes(item)}>
          {item.heading
            ? <NavLink item={item} icons={false} onFollow={close} className="nv-heading" />
            : <NavLink item={item} icons description={config.showDescriptions} onFollow={close} />}
          {item.children.length > 0 && <DropdownPanel items={item.children} close={close} />}
        </li>
      ))}
    </ul>
  );
}
