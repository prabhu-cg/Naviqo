import type { CSSProperties } from 'react';
import type { LayoutSettings, NavItem } from '../model/types';
import { splitMega } from '../export/react-template/utils';
import { NavLink, SafeImage, type RendererProps } from './shared';
import { TopBar } from './TopBar';

const isGroup = (item: NavItem) => item.isGroupHeading || item.children.length > 0;

function Links({ items, layout, close }: { items: NavItem[]; layout: LayoutSettings; close: () => void }) {
  return (
    <ul className="nv-list">
      {items.map((item) => (
        <li key={item.id}>
          {item.isGroupHeading
            ? <NavLink item={item} icons={false} onFollow={close} className="nv-heading" />
            : <NavLink item={item} icons={layout.showIcons} description={layout.showDescriptions} onFollow={close} />}
          {item.children.length > 0 && <Links items={item.children} layout={layout} close={close} />}
        </li>
      ))}
    </ul>
  );
}

/**
 * Spread groups over the columns. A group with a saved placement goes to that column (clamped to the columns
 * shown); the rest fill whichever column is currently shortest, so content stays balanced as it changes.
 */
export function distributeGroups(groups: NavItem[], columns: number, placement: Record<string, number>): NavItem[][] {
  const lanes: NavItem[][] = Array.from({ length: columns }, () => []);
  const weight = (g: NavItem) => 1 + g.children.length;
  const load = lanes.map(() => 0);
  const unplaced: NavItem[] = [];
  for (const group of groups) {
    const wanted = placement[group.id];
    if (wanted) {
      const at = Math.min(Math.max(wanted, 1), columns) - 1;
      lanes[at].push(group);
      load[at] += weight(group);
    } else unplaced.push(group);
  }
  for (const group of unplaced) {
    const at = load.indexOf(Math.min(...load));
    lanes[at].push(group);
    load[at] += weight(group);
  }
  // Keep each column in tree order.
  const order = new Map(groups.map((g, i) => [g.id, i]));
  lanes.forEach((lane) => lane.sort((a, b) => order.get(a.id)! - order.get(b.id)!));
  return lanes;
}

export function Banner({ layout, close, item }: { layout: LayoutSettings; close: () => void; item: NavItem }) {
  const banner = layout.mega.banner;
  if (!banner.enabled || !(banner.title || banner.text || banner.label)) return null;
  return (
    <div className={`nv-banner tone-${banner.tone}`}>
      <SafeImage src={banner.image} />
      <div className="nv-banner-copy">
        {banner.title && <strong>{banner.title}</strong>}
        {banner.text && <p>{banner.text}</p>}
      </div>
      {banner.label && (
        <NavLink className="nv-button" onFollow={close}
          item={{ ...item, id: `${item.id}-banner`, label: banner.label, url: banner.url, linkType: 'custom', target: 'self' }}>
          {banner.label}
        </NavLink>
      )}
    </div>
  );
}

function FeaturedCard({ child, layout, close }: { child: NavItem; layout: LayoutSettings; close: () => void }) {
  const card = layout.mega.featuredStyle === 'cards' ? 'is-card' : '';
  // A featured group keeps its heading and links, with its picture above them.
  if (isGroup(child)) {
    return (
      <div className={`nv-feature-item is-group pos-top ${card}`}>
        <SafeImage src={child.image} />
        <NavLink item={child} icons={layout.showIcons} onFollow={close} className="nv-heading" />
        <Links items={child.children} layout={layout} close={close} />
      </div>
    );
  }
  return (
    <div className={`nv-feature-item pos-${layout.mega.imagePosition} ${card}`}>
      <SafeImage src={child.image} />
      <NavLink item={child} icons={layout.showIcons} description onFollow={close} />
    </div>
  );
}

function Panel({ item, layout, close }: { item: NavItem; layout: LayoutSettings; close: () => void }) {
  const { mega } = layout;
  const { featured, groups, loose } = splitMega(item.children, isGroup);
  const columns = layout.megaColumns;
  const { cta } = layout;
  const hasCta = cta.enabled && (cta.title || cta.text || cta.label || cta.image);
  const aside = featured.length > 0 || hasCta || item.image;
  const lanes = distributeGroups(groups, columns, mega.placement);
  const template = mega.widths.slice(0, columns).map((w) => `minmax(0, ${w}fr)`).join(' ');
  const banner = <Banner layout={layout} close={close} item={item} />;
  const style: CSSProperties = { ['--aside' as string]: `${mega.asideWidth}px` };

  return (
    <div className={`nv-mega-inner style-${mega.itemStyle} align-${mega.contentAlign} ${aside ? `has-aside aside-${mega.asidePosition}` : ''}`} style={style}>
      {mega.banner.position === 'top' && <div className="nv-span">{banner}</div>}
      <div className="nv-columns" style={{ gridTemplateColumns: template }}>
        {lanes.map((lane, at) => (
          <div key={at} className="nv-lane" data-column={at + 1}>
            {lane.map((group) => (
              <section key={group.id} className="nv-column">
                <NavLink item={group} icons={layout.showIcons} onFollow={close} className="nv-heading" />
                {layout.showDescriptions && group.description && <p className="nv-desc">{group.description}</p>}
                <Links items={group.children} layout={layout} close={close} />
              </section>
            ))}
          </div>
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
          {featured.map((child) => <FeaturedCard key={child.id} child={child} layout={layout} close={close} />)}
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
      {mega.banner.position === 'bottom' && <div className="nv-span">{banner}</div>}
    </div>
  );
}

export function MegaMenu(props: RendererProps) {
  const { layout } = props;
  return (
    <TopBar {...props}
      className={`nv-megabar width-${layout.megaWidth} panel-${layout.alignment}`}
      panelStyle={{ ['--mega-max' as string]: `${layout.mega.maxWidth}px` }}
      renderPanel={(item, close) => <Panel item={item} layout={layout} close={close} />} />
  );
}
