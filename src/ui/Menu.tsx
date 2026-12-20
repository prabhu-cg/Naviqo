import { ChevronDown, Ellipsis, type LucideIcon } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export interface MenuItem {
  label: string;
  icon: LucideIcon;
  danger?: boolean;
  disabled?: boolean;
  run(): void;
}

/** Moves focus between the enabled items of a menu with the arrow keys, Home and End. */
function moveFocus(root: HTMLElement, key: string): boolean {
  const nodes = Array.from(root.querySelectorAll<HTMLElement>('[role="menuitem"]:not([disabled])'));
  if (!nodes.length || !['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(key)) return false;
  const at = nodes.indexOf(document.activeElement as HTMLElement);
  const next = key === 'Home' ? 0 : key === 'End' ? nodes.length - 1 : (at + (key === 'ArrowDown' ? 1 : -1) + nodes.length) % nodes.length;
  nodes[next]?.focus();
  return true;
}

function Items({ items, onPick }: { items: MenuItem[]; onPick(item: MenuItem): void }) {
  return (
    <>
      {items.map((item) => (
        <button key={item.label} type="button" role="menuitem" disabled={item.disabled} className={item.danger ? 'danger' : ''} onClick={() => onPick(item)}>
          <item.icon size={16} aria-hidden /> {item.label}
        </button>
      ))}
    </>
  );
}

export interface MenuTrigger {
  text: string;
  icon?: LucideIcon;
  /** Extra classes for the button. */
  className?: string;
}

/**
 * A dropdown menu: arrow keys move, Escape or an outside press closes. By default the button is a "more actions"
 * icon; give `trigger` for a labelled button with a chevron.
 */
export function Menu({ label, items, trigger: custom }: { label: string; items: MenuItem[]; trigger?: MenuTrigger }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    ref.current?.querySelector<HTMLElement>('[role="menuitem"]:not([disabled])')?.focus();
    const outside = (e: Event) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
    };
  }, [open]);

  return (
    <div
      ref={ref}
      className="menu-wrap"
      onKeyDown={(e) => {
        if (!open) return;
        if (e.key === 'Escape') {
          setOpen(false);
          trigger.current?.focus();
        } else if (moveFocus(ref.current!, e.key)) e.preventDefault();
      }}
    >
      {custom ? (
        <button ref={trigger} type="button" className={`btn ${custom.className ?? ''}`} aria-label={label} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>
          {custom.icon && <custom.icon size={16} aria-hidden />} <span className="menu-label">{custom.text}</span> <ChevronDown size={14} aria-hidden />
        </button>
      ) : (
        <button ref={trigger} type="button" className="icon-btn" aria-label={label} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>
          <Ellipsis size={18} aria-hidden />
        </button>
      )}
      {open && (
        <div role="menu" className="menu" aria-label={label}>
          <Items items={items} onPick={(item) => {
            setOpen(false);
            // Focus returns to the trigger first so a dialog opened by `run` can restore it.
            trigger.current?.focus();
            item.run();
          }} />
        </div>
      )}
    </div>
  );
}

/** A right-click menu opened at a point. Also opened by the keyboard's Menu key, which supplies the item's own position. */
export function ContextMenu({ label, items, at, onClose }: { label: string; items: MenuItem[]; at: { x: number; y: number }; onClose(): void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState(at);
  const opener = useRef<HTMLElement | null>(document.activeElement as HTMLElement | null);

  // Keep the menu on screen.
  useLayoutEffect(() => {
    const box = ref.current?.getBoundingClientRect();
    if (!box) return;
    setPlace({
      x: Math.max(4, Math.min(at.x, window.innerWidth - box.width - 4)),
      y: Math.max(4, Math.min(at.y, window.innerHeight - box.height - 4)),
    });
  }, [at.x, at.y]);

  useEffect(() => {
    ref.current?.querySelector<HTMLElement>('[role="menuitem"]:not([disabled])')?.focus();
    const outside = (e: Event) => !ref.current?.contains(e.target as Node) && onClose();
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    window.addEventListener('blur', onClose);
    window.addEventListener('resize', onClose);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
      window.removeEventListener('blur', onClose);
      window.removeEventListener('resize', onClose);
    };
    // The handlers only need the latest onClose, which closes over nothing that changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return createPortal(
    <div
      ref={ref}
      role="menu"
      aria-label={label}
      className="menu context-menu"
      style={{ left: place.x, top: place.y }}
      onKeyDown={(e) => {
        if (e.key === 'Escape' || e.key === 'Tab') {
          e.preventDefault();
          e.stopPropagation();
          onClose();
          opener.current?.focus?.();
        } else if (moveFocus(ref.current!, e.key)) e.preventDefault();
      }}
      onContextMenu={(e) => e.preventDefault()}
    >
      <Items items={items} onPick={(item) => { onClose(); opener.current?.focus?.(); item.run(); }} />
    </div>,
    document.body,
  );
}
