import { useNavigation } from './context';
import { hideAttributes, NavImage, NavLink, PromoLink } from './NavLink';
import type { NavigationItem } from './types';
import { distributeGroups, inheritShow, isGroup, splitMega } from './utils';

function Links({ items, close }: { items: NavigationItem[]; close: () => void }) {
  const { config } = useNavigation();
  return (
    <ul className="nv-list">
      {items.map((item) => (
        <li key={item.key} {...hideAttributes(item)}>
          {item.heading
            ? <NavLink item={item} icons={false} onFollow={close} className="nv-heading" />
            : <NavLink item={item} icons description={config.showDescriptions} onFollow={close} />}
          {item.children.length > 0 && <Links items={item.children} close={close} />}
        </li>
      ))}
    </ul>
  );
}

export function MegaPanel({ item, close }: { item: NavigationItem; close: () => void }) {
  const { config } = useNavigation();
  const { mega, cta } = config;
  const { featured, groups, loose } = splitMega(item.children, isGroup, inheritShow);
  const hasCta = cta.enabled && !!(cta.title || cta.text || cta.label || cta.image);
  const aside = featured.length > 0 || hasCta || !!item.image;
  const lanes = distributeGroups(groups, config.megaColumns, mega.placement);
  const { banner } = mega;
  const bannerNode = banner.enabled && (banner.title || banner.text || banner.label) ? (
    <div className={`nv-banner tone-${banner.tone}`}>
      <NavImage src={banner.image} />
      <div className="nv-banner-copy">
        {banner.title && <strong>{banner.title}</strong>}
        {banner.text && <p>{banner.text}</p>}
      </div>
      {banner.label && <PromoLink label={banner.label} href={banner.url || '#'} onFollow={close} />}
    </div>
  ) : null;

  return (
    <div className={`nv-mega-inner style-${mega.itemStyle} align-${mega.contentAlign} ${aside ? `has-aside aside-${mega.asidePosition}` : ''}`}>
      {banner.position === 'top' && <div className="nv-span">{bannerNode}</div>}
      <div className="nv-columns">
        {lanes.map((lane, at) => (
          <div key={at} className="nv-lane" data-column={at + 1}>
            {lane.map((group) => (
              <section key={group.key} className="nv-column" {...hideAttributes(group)}>
                <NavLink item={group} icons onFollow={close} className="nv-heading" />
                {config.showDescriptions && group.description && <p className="nv-desc">{group.description}</p>}
                <Links items={group.children} close={close} />
              </section>
            ))}
          </div>
        ))}
        {loose.length > 0 && (
          <section className={`nv-column ${groups.length ? '' : 'nv-wide'}`}>
            <div className={groups.length ? undefined : 'nv-loose'}><Links items={loose} close={close} /></div>
          </section>
        )}
      </div>
      {aside && (
        <aside className="nv-feature" aria-label="Featured">
          <NavImage src={item.image} />
          {featured.map((child) => (
            <div key={child.key} className={`nv-feature-item ${isGroup(child) ? 'is-group pos-top' : `pos-${mega.imagePosition}`} ${mega.featuredStyle === 'cards' ? 'is-card' : ''}`} {...hideAttributes(child)}>
              <NavImage src={child.image} />
              {isGroup(child) ? (
                <>
                  <NavLink item={child} icons onFollow={close} className="nv-heading" />
                  <Links items={child.children} close={close} />
                </>
              ) : <NavLink item={child} icons description onFollow={close} />}
            </div>
          ))}
          {hasCta && (
            <div className="nv-cta">
              <NavImage src={cta.image} />
              {cta.title && <strong>{cta.title}</strong>}
              {cta.text && <p>{cta.text}</p>}
              {cta.label && <PromoLink label={cta.label} href={cta.url || '#'} onFollow={close} />}
            </div>
          )}
        </aside>
      )}
      {banner.position === 'bottom' && <div className="nv-span">{bannerNode}</div>}
    </div>
  );
}
