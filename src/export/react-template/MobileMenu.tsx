import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { useNavigation } from './context';
import { focusables, useOpenSet } from './hooks';
import { Icon } from './icons';
import { compactHideAttributes, hasSeparateLink, ItemContent, NavLink } from './NavLink';
import type { NavigationItem } from './types';
import { UtilityStack } from './Utility';
import { find } from './utils';

/** Sections expand in place, to any depth. */
function Accordion({ items, close }: { items: NavigationItem[]; close: () => void }) {
  const { config, uid } = useNavigation();
  const sections = useOpenSet();
  return (
    <ul className="nv-list">
      {items.map((item) => {
        const hasChildren = item.children.length > 0;
        const expanded = item.heading || sections.open.has(item.key);
        const id = `${uid}-acc-${item.key}`;
        const chevron = <Icon name="ui-chevron-down" className="nv-turn" />;
        return (
          <li key={item.key} {...compactHideAttributes(item)}>
            <div className="nv-side-row">
              {item.heading ? (
                <NavLink item={item} icons className="nv-heading" onFollow={close} />
              ) : !hasChildren ? (
                <NavLink item={item} icons description={config.showDescriptions} onFollow={close} />
              ) : hasSeparateLink(item) ? (
                <>
                  <NavLink item={item} icons onFollow={close} />
                  <button type="button" className="nv-chevron" aria-expanded={expanded} aria-controls={id}
                    aria-label={`${item.label} section`} onClick={() => sections.toggle(item.key)}>{chevron}</button>
                </>
              ) : (
                <button type="button" className="nv-link nv-trigger" aria-expanded={expanded} aria-controls={id} onClick={() => sections.toggle(item.key)}>
                  <ItemContent item={item} />
                  {chevron}
                </button>
              )}
            </div>
            {hasChildren && expanded && <div id={id} className="nv-branch"><Accordion items={item.children} close={close} /></div>}
          </li>
        );
      })}
    </ul>
  );
}

/** Drawer and full-screen content: one level at a time with a back button. */
function DrillDown({ items, close }: { items: NavigationItem[]; close: () => void }) {
  const { config } = useNavigation();
  const [path, setPath] = useState<string[]>([]);
  const current = path.length ? find(items, path[path.length - 1]) : undefined;
  const shown = current ? current.children : items;
  const backRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const moved = useRef(false);

  useEffect(() => {
    if (!moved.current) return;
    (backRef.current ?? listRef.current?.querySelector<HTMLElement>('a, button'))?.focus({ preventScroll: true });
  }, [path.length]);

  const go = (next: string[]) => {
    moved.current = true;
    setPath(next);
  };

  return (
    <>
      {current && (
        <div className="nv-drill-head">
          <button ref={backRef} type="button" className="nv-link nv-back" onClick={() => go(path.slice(0, -1))}>
            <Icon name="ui-back" /> Back
          </button>
          <strong>{current.label}</strong>
        </div>
      )}
      <ul className="nv-list" ref={listRef}>
        {current && !current.noLink && <li><NavLink item={current} onFollow={close}>All {current.label}</NavLink></li>}
        {shown.map((item) => (
          <li key={item.key} {...compactHideAttributes(item)}>
            {item.children.length ? (
              <button type="button" className="nv-link nv-trigger" onClick={() => go([...path, item.key])}>
                <ItemContent item={item} />
                <Icon name="ui-chevron-right" />
              </button>
            ) : (
              <NavLink item={item} icons description={config.showDescriptions} onFollow={close} className={item.heading ? 'nv-heading' : ''} />
            )}
          </li>
        ))}
      </ul>
      {!current && <UtilityStack close={close} />}
    </>
  );
}

export function MobileMenu({ items }: { items: NavigationItem[] }) {
  const { config, uid } = useNavigation();
  const variant = config.mobileVariant;
  const overlay = variant !== 'accordion';
  const [open, setOpen] = useState(false);
  const panelId = `${uid}-mobile`;
  const openerRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (open && overlay) closeRef.current?.focus({ preventScroll: true });
  }, [open, overlay]);

  // Stop the page behind a modal menu from scrolling.
  useEffect(() => {
    if (!open || !overlay) return;
    const before = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    return () => { document.documentElement.style.overflow = before; };
  }, [open, overlay]);

  const close = () => {
    setOpen(false);
    openerRef.current?.focus({ preventScroll: true });
  };

  function onKeyDown(event: ReactKeyboardEvent) {
    if (!open) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      close();
    } else if (event.key === 'Tab' && overlay && dialogRef.current) {
      const nodes = focusables(dialogRef.current);
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  }

  return (
    <div className={`nv-mobile variant-${variant}`} onKeyDown={onKeyDown}>
      <header className="nv-bar">
        <span className="nv-brand">{config.brand}</span>
        <button ref={openerRef} type="button" className="nv-iconbtn" aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open} aria-controls={panelId} onClick={() => (open ? close() : setOpen(true))}>
          <Icon name={open && !overlay ? 'ui-close' : 'ui-menu'} size={22} />
        </button>
      </header>
      {open && !overlay && (
        <nav id={panelId} aria-label="Mobile" className="nv-inline"><Accordion items={items} close={close} /><UtilityStack close={close} /></nav>
      )}
      {open && overlay && (
        <div className="nv-overlay">
          {variant === 'drawer' && <div className="nv-scrim" onClick={close} />}
          <div ref={dialogRef} className="nv-sheet" id={panelId} role="dialog" aria-modal="true" aria-label="Menu">
            <div className="nv-sheet-head">
              <span className="nv-brand">{config.brand}</span>
              <button ref={closeRef} type="button" className="nv-iconbtn" aria-label="Close menu" onClick={close}>
                <Icon name="ui-close" size={22} />
              </button>
            </div>
            <nav aria-label="Mobile"><DrillDown items={items} close={close} /></nav>
          </div>
        </div>
      )}
    </div>
  );
}
