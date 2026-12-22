import { createContext, useContext, useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode, type RefObject } from 'react';
import type { HeaderBehaviour } from '../export/react-template/utils';
import type { LayoutSettings, NavItem, Viewport } from '../model/types';
import { isPlaceholder, isSafeImageUrl, safeHref } from '../model/url';
import { ICONS } from './icons';

export interface RendererProps {
  tree: NavItem[];
  layout: LayoutSettings;
  viewport: Viewport;
}

interface NavContextValue {
  activeId: string | null;
  /** Set when the header reacts to scrolling. */
  headerBehaviour?: HeaderBehaviour;
  /** Renders every mega/dropdown panel open. Used only by the accessibility audit. */
  auditOpen?: boolean;
  /**
   * Set by the editor's preview. Menus then stay open while you work in the panels beside it, so edits show up in the
   * open menu at once. Following a link or clicking elsewhere in the preview still closes them, as on a real page.
   */
  persistent?: boolean;
  /** Called instead of navigating: previews never leave the application. */
  onNavigate(item: Pick<NavItem, 'id' | 'label' | 'url' | 'linkType' | 'target'>): void;
}

export const NavContext = createContext<NavContextValue>({ activeId: null, onNavigate: () => {} });
export const useNav = () => useContext(NavContext);

export function visibleTree(items: NavItem[], viewport: Viewport): NavItem[] {
  return items
    .filter((item) => item.visibility[viewport])
    .map((item) => ({ ...item, children: visibleTree(item.children, viewport) }));
}

export const containsId = (item: NavItem, id: string | null): boolean =>
  item.id === id || item.children.some((child) => containsId(child, id));

export function ItemContent({ item, icons = true, description = false }: { item: NavItem; icons?: boolean; description?: boolean }) {
  const Icon = icons ? ICONS[item.icon] : undefined;
  return (
    <span className="nv-content">
      {Icon && <Icon className="nv-icon" size={18} aria-hidden />}
      <span className="nv-text">
        <span className="nv-label">
          {item.label || <em>Untitled</em>}
          {item.badge && <span className="nv-badge">{item.badge}</span>}
        </span>
        {description && item.description && <span className="nv-desc">{item.description}</span>}
      </span>
    </span>
  );
}

export function SafeImage({ src, alt = '' }: { src: string; alt?: string }) {
  const [failed, setFailed] = useState<string | null>(null);
  if (!src || !isSafeImageUrl(src) || failed === src) return null;
  return <img className="nv-image" src={src} alt={alt} referrerPolicy="no-referrer" onError={() => setFailed(src)} />;
}

export function NavLink({
  item, className = '', icons, description, children, onFollow,
}: {
  item: NavItem; className?: string; icons?: boolean; description?: boolean; children?: ReactNode; onFollow?: () => void;
}) {
  const { activeId, onNavigate } = useNav();
  const content = children ?? <ItemContent item={item} icons={icons} description={description} />;
  const active = activeId === item.id;
  const classes = `nv-link ${active ? 'is-active' : ''} ${className}`;
  if (item.linkType === 'none') return <span className={`${classes} is-static`}>{content}</span>;
  const placeholder = safeHref(item.url, item.linkType) === '#' && (isPlaceholder(item.url) || item.url !== '#');
  const blank = item.target === 'blank';
  return (
    <a
      className={`${classes} ${placeholder ? 'is-placeholder' : ''}`}
      href={safeHref(item.url, item.linkType)}
      target={blank ? '_blank' : undefined}
      rel={blank ? 'noopener noreferrer' : undefined}
      aria-current={active ? 'page' : undefined}
      title={placeholder ? 'Placeholder link' : undefined}
      onClick={(event) => {
        event.preventDefault();
        onNavigate(item);
        onFollow?.();
      }}
      onAuxClick={(event) => event.preventDefault()}
    >
      {content}
      {placeholder && <>{' '}<span className="nv-sr">(placeholder link)</span></>}
      {blank && <>{' '}<span className="nv-sr">(opens in a new tab)</span></>}
    </a>
  );
}

const focusables = (root: Element) => Array.from(root.querySelectorAll<HTMLElement>('a[href], button:not([disabled])'));

/** Closes an open menu on a press or focus outside `ref`. In the editor's preview, only one inside the preview counts. */
export function useCloseOutside(open: boolean, ref: RefObject<HTMLElement | null>, close: () => void) {
  const { persistent } = useNav();
  const latest = useRef(close);
  latest.current = close;
  useEffect(() => {
    if (!open) return;
    const outside = (event: Event) => {
      const target = event.target as Node;
      if (ref.current?.contains(target)) return;
      if (persistent && !ref.current?.closest('.stage')?.contains(target)) return;
      latest.current();
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
    };
  }, [open, persistent, ref]);
}

/**
 * Disclosure behaviour for menu bars: one panel open at a time, Escape and
 * outside clicks close it, arrow keys move between triggers and panel links.
 */
export function useMenuBar() {
  const [openId, setOpenId] = useState<string | null>(null);
  const ref = useRef<HTMLElement>(null);

  useCloseOutside(!!openId, ref, () => setOpenId(null));

  function onKeyDown(event: ReactKeyboardEvent) {
    const root = ref.current!;
    const target = event.target as HTMLElement;
    const topItem = target.closest('[data-top]');
    if (!topItem) return;
    const trigger = topItem.querySelector<HTMLElement>('[data-trigger]');
    const panel = topItem.querySelector('[data-panel]');
    const inPanel = !!panel?.contains(target);
    const move = (list: HTMLElement[], step: number) => {
      const at = list.indexOf(target);
      list[(at + step + list.length) % list.length]?.focus();
      event.preventDefault();
    };

    if (event.key === 'Escape' && openId) {
      event.preventDefault();
      event.stopPropagation();
      setOpenId(null);
      trigger?.focus();
    } else if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && inPanel) {
      move(focusables(panel!), event.key === 'ArrowDown' ? 1 : -1);
    } else if (event.key === 'ArrowDown' && trigger && target === trigger) {
      event.preventDefault();
      setOpenId(topItem.getAttribute('data-top'));
      requestAnimationFrame(() => {
        const opened = topItem.querySelector('[data-panel]');
        if (opened) focusables(opened)[0]?.focus();
      });
    } else if ((event.key === 'ArrowRight' || event.key === 'ArrowLeft') && !inPanel) {
      const tops = focusables(root).filter((el) => !el.closest('[data-panel]') && el.closest('[data-top]'));
      move(tops, event.key === 'ArrowRight' ? 1 : -1);
    }
  }

  return { openId, setOpenId, ref, onKeyDown };
}
