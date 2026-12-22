import type { ReactNode } from 'react';
import { useNavigation } from './context';
import { Icon, hasIcon } from './icons';
import type { NavigationItem } from './types';

/** Attributes that let the stylesheet hide an item at a screen size. */
export const hideAttributes = (item: NavigationItem) => ({
  'data-hide-desktop': item.show.desktop ? undefined : '',
  'data-hide-tablet': item.show.tablet ? undefined : '',
});

/** The same, inside the compact menu that tablets and phones share. */
export const compactHideAttributes = (item: NavigationItem) => ({
  'data-hide-tablet': item.show.tablet ? undefined : '',
  'data-hide-mobile': item.show.mobile ? undefined : '',
});

export function ItemContent({ item, icons = true, description = false }: { item: NavigationItem; icons?: boolean; description?: boolean }) {
  const { config } = useNavigation();
  const showIcon = icons && config.showIcons && hasIcon(item.icon);
  return (
    <span className="nv-content">
      {showIcon && <Icon name={item.icon} className="nv-icon" />}
      <span className="nv-text">
        <span className="nv-label">
          {item.label}
          {item.badge && <span className="nv-badge">{item.badge}</span>}
        </span>
        {description && item.description && <span className="nv-desc">{item.description}</span>}
      </span>
    </span>
  );
}

export function NavImage({ src }: { src: string }) {
  return src ? <img className="nv-image" src={src} alt="" loading="lazy" referrerPolicy="no-referrer" /> : null;
}

export function NavLink({ item, className = '', icons, description, children, onFollow }: {
  item: NavigationItem; className?: string; icons?: boolean; description?: boolean; children?: ReactNode; onFollow?: () => void;
}) {
  const { isCurrent } = useNavigation();
  const content = children ?? <ItemContent item={item} icons={icons} description={description} />;
  if (item.noLink) return <span className={`nv-link is-static ${className}`}>{content}</span>;
  const current = isCurrent(item.href);
  return (
    <a
      className={`nv-link ${current ? 'is-active' : ''} ${className}`}
      href={item.href}
      target={item.blank ? '_blank' : undefined}
      rel={item.blank ? 'noopener noreferrer' : undefined}
      aria-current={current ? 'page' : undefined}
      onClick={onFollow}
    >
      {content}
      {item.blank && <> <span className="nv-sr">(opens in a new tab)</span></>}
    </a>
  );
}

/** A link built from plain text, for banners and calls to action. */
export function PromoLink({ label, href, onFollow }: { label: string; href: string; onFollow?: () => void }) {
  return <a className="nv-link nv-button" href={href} onClick={onFollow}>{label}</a>;
}

export const hasSeparateLink = (item: NavigationItem) => item.children.length > 0 && item.behaviour === 'link' && !item.noLink;
