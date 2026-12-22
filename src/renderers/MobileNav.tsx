import { ArrowLeft, ChevronDown, ChevronRight, Menu, X } from 'lucide-react';
import { useEffect, useId, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import type { NavItem } from '../model/types';
import { UtilityStack } from './Utility';
import { ItemContent, NavLink, useNav, type RendererProps } from './shared';

function findIn(items: NavItem[], id: string): NavItem | undefined {
  for (const item of items) {
    if (item.id === id) return item;
    const found = findIn(item.children, id);
    if (found) return found;
  }
}

/** Accordion list: sections expand in place, to any depth. */
function Accordion({ items, props, close }: { items: NavItem[]; props: RendererProps; close(): void }) {
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  const { showIcons, showDescriptions } = props.layout;
  return (
    <ul className="nv-list">
      {items.map((item) => {
        const hasChildren = item.children.length > 0;
        const expanded = item.isGroupHeading || open.has(item.id);
        const toggle = () => {
          const next = new Set(open);
          if (!next.delete(item.id)) next.add(item.id);
          setOpen(next);
        };
        const listId = `nv-acc-${item.id}`;
        const chevron = <ChevronDown size={18} className="nv-turn" aria-hidden />;
        return (
          <li key={item.id}>
            <div className="nv-side-row">
              {item.isGroupHeading ? (
                <NavLink item={item} icons={showIcons} className="nv-heading" onFollow={close} />
              ) : !hasChildren ? (
                <NavLink item={item} icons={showIcons} description={showDescriptions} onFollow={close} />
              ) : item.behaviour === 'link' && item.linkType !== 'none' ? (
                <>
                  <NavLink item={item} icons={showIcons} onFollow={close} />
                  <button type="button" className="nv-chevron" aria-expanded={expanded} aria-controls={listId}
                    aria-label={`${item.label} section`} onClick={toggle}>{chevron}</button>
                </>
              ) : (
                <button type="button" className="nv-link nv-trigger" aria-expanded={expanded} aria-controls={listId} onClick={toggle}>
                  <ItemContent item={item} icons={showIcons} />
                  {chevron}
                </button>
              )}
            </div>
            {hasChildren && expanded && (
              <div id={listId} className="nv-branch">
                <Accordion items={item.children} props={props} close={close} />
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** Drawer / full-screen content: one level at a time with a back button. */
function DrillDown({ props, close }: { props: RendererProps; close(): void }) {
  const [path, setPath] = useState<string[]>([]);
  const { tree, layout } = props;
  const current = path.length ? findIn(tree, path[path.length - 1]) : undefined;
  const items = current ? current.children : tree;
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
            <ArrowLeft size={18} aria-hidden /> Back
          </button>
          <strong>{current.label}</strong>
        </div>
      )}
      <ul className="nv-list" ref={listRef}>
        {current && current.linkType !== 'none' && (
          <li><NavLink item={current} onFollow={close}>All {current.label}</NavLink></li>
        )}
        {items.map((item) => (
          <li key={item.id}>
            {item.children.length ? (
              <button type="button" className="nv-link nv-trigger" onClick={() => go([...path, item.id])}>
                <ItemContent item={item} icons={layout.showIcons} />
                <ChevronRight size={18} aria-hidden />
              </button>
            ) : (
              <NavLink item={item} icons={layout.showIcons} description={layout.showDescriptions} onFollow={close}
                className={item.isGroupHeading ? 'nv-heading' : ''} />
            )}
          </li>
        ))}
      </ul>
      {!current && <UtilityStack layout={layout} close={close} />}
    </>
  );
}

export function MobileNav(props: RendererProps) {
  const { layout, viewport } = props;
  const variant = layout.mobileVariant;
  const { auditOpen } = useNav();
  const uid = useId();
  const panelId = `nv-mobile-${uid.replace(/:/g, '')}`;
  const [open, setOpen] = useState(!!auditOpen);
  const openerRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const overlay = variant !== 'accordion';

  useEffect(() => setOpen(!!auditOpen), [variant, viewport, auditOpen]);
  useEffect(() => {
    if (open && overlay) closeRef.current?.focus({ preventScroll: true });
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
    } else if (event.key === 'Tab' && overlay) {
      const nodes = Array.from(dialogRef.current!.querySelectorAll<HTMLElement>('a[href], button'));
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
        <span className="nv-brand">{layout.brand}</span>
        <button ref={openerRef} type="button" className="nv-iconbtn" aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open} aria-controls={panelId} onClick={() => setOpen(!open)}>
          {open && !overlay ? <X size={22} aria-hidden /> : <Menu size={22} aria-hidden />}
        </button>
      </header>
      {open && !overlay && (
        <nav id={panelId} aria-label="Mobile" className="nv-inline">
          <Accordion items={props.tree} props={props} close={close} />
          <UtilityStack layout={layout} close={close} />
        </nav>
      )}
      {open && overlay && (
        <div className="nv-overlay">
          {variant === 'drawer' && <div className="nv-scrim" onClick={close} data-testid="scrim" />}
          <div ref={dialogRef} className="nv-sheet" id={panelId} role="dialog" aria-modal="true" aria-label="Menu">
            <div className="nv-sheet-head">
              <span className="nv-brand">{layout.brand}</span>
              <button ref={closeRef} type="button" className="nv-iconbtn" aria-label="Close menu" onClick={close}>
                <X size={22} aria-hidden />
              </button>
            </div>
            <nav aria-label="Mobile">
              <DrillDown props={props} close={close} />
            </nav>
          </div>
        </div>
      )}
    </div>
  );
}
