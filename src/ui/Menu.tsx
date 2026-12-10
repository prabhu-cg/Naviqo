import { Ellipsis, type LucideIcon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

export interface MenuItem {
  label: string;
  icon: LucideIcon;
  danger?: boolean;
  run(): void;
}

/** A "more actions" menu: arrow keys move, Escape or an outside press closes. */
export function Menu({ label, items }: { label: string; items: MenuItem[] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    ref.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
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
        const nodes = Array.from(ref.current!.querySelectorAll<HTMLElement>('[role="menuitem"]'));
        const at = nodes.indexOf(document.activeElement as HTMLElement);
        if (e.key === 'Escape') {
          setOpen(false);
          trigger.current?.focus();
        } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault();
          nodes[(at + (e.key === 'ArrowDown' ? 1 : -1) + nodes.length) % nodes.length]?.focus();
        }
      }}
    >
      <button ref={trigger} type="button" className="icon-btn" aria-label={label} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>
        <Ellipsis size={18} aria-hidden />
      </button>
      {open && (
        <div role="menu" className="menu" aria-label={label}>
          {items.map(({ label: text, icon: Icon, danger, run }) => (
            <button key={text} type="button" role="menuitem" className={danger ? 'danger' : ''}
              onClick={() => {
                setOpen(false);
                // Focus returns to the trigger first so a dialog opened by `run` can restore it.
                trigger.current?.focus();
                run();
              }}>
              <Icon size={16} aria-hidden /> {text}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
