import { ChevronDown } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { createItem } from '../model/factory';
import type { LayoutSettings, UtilityLink, UtilitySubLink } from '../model/types';
import { ItemContent, NavLink, useNav } from './shared';

/** A utility entry dressed as a navigation item, so it follows the same link rules as the rest of the menu. */
const asItem = (link: UtilitySubLink, icon = '') => ({
  ...createItem({ label: link.label, url: link.url, linkType: 'custom', icon }),
  id: link.id,
});

/** The entries to show on each side, or null when the bar is off or has nothing in it. */
function sides(layout: LayoutSettings) {
  const { utility } = layout;
  if (!utility?.enabled) return null;
  const named = (entries: UtilityLink[]) =>
    entries.filter((e) => e.label.trim()).map((e) => ({ ...e, links: e.links.filter((l) => l.label.trim()) }));
  const left = named(utility.left);
  const right = named(utility.right);
  return left.length || right.length ? { left, right } : null;
}

function Menu({ entry, icons }: { entry: UtilityLink; icons: boolean }) {
  const { persistent, auditOpen } = useNav();
  const [isOpen, setOpen] = useState(false);
  const open = isOpen || !!auditOpen;
  const ref = useRef<HTMLLIElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const id = useId();

  useEffect(() => {
    if (!isOpen || persistent) return;
    const outside = (event: Event) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
    };
  }, [isOpen, persistent]);

  return (
    <li className="nv-util-item" ref={ref} onKeyDown={(event) => {
      if (event.key !== 'Escape' || !isOpen) return;
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
      trigger.current?.focus();
    }}>
      <button ref={trigger} type="button" className="nv-link" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!isOpen)}>
        <ItemContent item={asItem(entry, entry.icon)} icons={icons} />
        <ChevronDown size={14} aria-hidden />
      </button>
      {open && (
        <ul id={id} className="nv-list nv-util-menu">
          {entry.links.map((link) => <li key={link.id}><NavLink item={asItem(link)} onFollow={() => setOpen(false)} /></li>)}
        </ul>
      )}
    </li>
  );
}

/** The thin strip above a horizontal or mega menu bar. */
export function UtilityBar({ layout }: { layout: LayoutSettings }) {
  const shown = sides(layout);
  if (!shown) return null;
  const side = (entries: UtilityLink[], className: string) => (
    <ul className={`nv-list nv-util-side ${className}`}>
      {entries.map((entry) => (entry.links.length
        ? <Menu key={entry.id} entry={entry} icons={layout.showIcons} />
        : <li key={entry.id} className="nv-util-item"><NavLink item={asItem(entry, entry.icon)} icons={layout.showIcons} /></li>))}
    </ul>
  );
  return (
    <nav className="nv-utility" aria-label="Utility">
      {side(shown.left, '')}
      {side(shown.right, 'nv-util-end')}
    </nav>
  );
}

/** The same entries as a plain list, for the sidebar and the compact menu. */
export function UtilityStack({ layout, close }: { layout: LayoutSettings; close?: () => void }) {
  const shown = sides(layout);
  if (!shown) return null;
  return (
    <div className="nv-util-stack">
      <ul className="nv-list">
        {[...shown.left, ...shown.right].map((entry) => (
          <li key={entry.id}>
            {entry.links.length ? (
              <>
                <span className="nv-util-menu-name">{entry.label}</span>
                <ul className="nv-list">
                  {entry.links.map((link) => <li key={link.id}><NavLink item={asItem(link)} onFollow={close} /></li>)}
                </ul>
              </>
            ) : <NavLink item={asItem(entry, entry.icon)} icons={layout.showIcons} onFollow={close} />}
          </li>
        ))}
      </ul>
    </div>
  );
}
