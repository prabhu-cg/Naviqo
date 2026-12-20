import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';

export const focusables = (root: Element) =>
  Array.from(root.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')).filter((el) => !el.closest('[hidden]'));

/**
 * Disclosure behaviour for a menu bar: one panel open at a time; Escape and clicks outside close it;
 * Arrow keys move between top-level items and inside an open panel.
 */
export function useMenuBar() {
  const [openId, setOpenId] = useState<string | null>(null);
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!openId) return;
    const outside = (event: Event) => {
      if (!ref.current?.contains(event.target as Node)) setOpenId(null);
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
    };
  }, [openId]);

  function onKeyDown(event: ReactKeyboardEvent) {
    const root = ref.current;
    const target = event.target as HTMLElement;
    const top = target.closest('[data-top]');
    if (!root || !top) return;
    const trigger = top.querySelector<HTMLElement>('[data-trigger]');
    const panel = top.querySelector('[data-panel]');
    const inPanel = !!panel?.contains(target);
    const move = (list: HTMLElement[], step: number) => {
      list[(list.indexOf(target) + step + list.length) % list.length]?.focus();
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
      setOpenId(top.getAttribute('data-top'));
      requestAnimationFrame(() => {
        const opened = top.querySelector('[data-panel]');
        if (opened) focusables(opened)[0]?.focus();
      });
    } else if ((event.key === 'ArrowRight' || event.key === 'ArrowLeft') && !inPanel) {
      move(focusables(root).filter((el) => !el.closest('[data-panel]') && el.closest('[data-top]')), event.key === 'ArrowRight' ? 1 : -1);
    }
  }

  return { openId, setOpenId, ref, onKeyDown };
}

/** A set of open section keys, for sidebar and accordion lists. */
export function useOpenSet(initial: Iterable<string> = []) {
  const [open, setOpen] = useState<ReadonlySet<string>>(() => new Set(initial));
  const toggle = (key: string) =>
    setOpen((current) => {
      const next = new Set(current);
      if (!next.delete(key)) next.add(key);
      return next;
    });
  return { open, toggle, add: (key: string) => setOpen((current) => new Set(current).add(key)) };
}
