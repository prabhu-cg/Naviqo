import type { LayoutSettings, NavItem, Viewport } from '../model/types';
import { NavLink, SafeImage, type RendererProps } from './shared';
import { TopBar } from './TopBar';

const isGroup = (item: NavItem) => item.isGroupHeading || item.children.length > 0;

function Links({ items, layout, close }: { items: NavItem[]; layout: LayoutSettings; close: () => void }) {
  return (
    <ul className="nv-list">
      {items.map((item) => (
        <li key={item.id}>
          <NavLink item={item} icons={layout.showIcons} description={layout.showDescriptions} onFollow={close} />
          {item.children.length > 0 && <Links items={item.children} layout={layout} close={close} />}
        </li>
      ))}
    </ul>
  );
}

function Panel({ item, layout, viewport, close }: { item: NavItem; layout: LayoutSettings; viewport: Viewport; close: () => void }) {
  const featured = item.children.filter((child) => child.featured && !isGroup(child));
  const rest = item.children.filter((child) => !featured.includes(child));
  const groups = rest.filter(isGroup);
  const loose = rest.filter((child) => !isGroup(child));
  const columns = viewport === 'tablet' ? 2 : layout.megaColumns;
  const { cta } = layout;
  const hasCta = cta.enabled && (cta.title || cta.text || cta.label || cta.image);
  const aside = featured.length > 0 || hasCta || item.image;

  return (
    <div className={`nv-mega-inner ${aside ? 'has-aside' : ''}`}>
      <div className="nv-columns" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
        {groups.map((group) => (
          <section key={group.id} className="nv-column">
            <NavLink item={group} icons={layout.showIcons} onFollow={close} className="nv-heading" />
            {layout.showDescriptions && group.description && <p className="nv-desc">{group.description}</p>}
            <Links items={group.children} layout={layout} close={close} />
          </section>
        ))}
        {loose.length > 0 && (
          <section className="nv-column" style={groups.length ? undefined : { gridColumn: '1 / -1' }}>
            <div className={groups.length ? '' : 'nv-loose'} style={{ ['--cols' as string]: columns }}>
              <Links items={loose} layout={layout} close={close} />
            </div>
          </section>
        )}
      </div>
      {aside && (
        <aside className="nv-feature" aria-label="Featured">
          <SafeImage src={item.image} />
          {featured.map((child) => (
            <div key={child.id} className="nv-feature-item">
              <SafeImage src={child.image} />
              <NavLink item={child} icons={layout.showIcons} description onFollow={close} />
            </div>
          ))}
          {hasCta && (
            <div className="nv-cta">
              <SafeImage src={cta.image} />
              {cta.title && <strong>{cta.title}</strong>}
              {cta.text && <p>{cta.text}</p>}
              {cta.label && (
                <NavLink className="nv-button" onFollow={close}
                  item={{ ...item, id: `${item.id}-cta`, label: cta.label, url: cta.url, linkType: 'custom', target: 'self' }}>
                  {cta.label}
                </NavLink>
              )}
            </div>
          )}
        </aside>
      )}
    </div>
  );
}

export function MegaMenu(props: RendererProps) {
  return (
    <TopBar {...props} className={`nv-megabar width-${props.layout.megaWidth} panel-${props.layout.alignment}`}
      renderPanel={(item, close) => <Panel item={item} layout={props.layout} viewport={props.viewport} close={close} />} />
  );
}
