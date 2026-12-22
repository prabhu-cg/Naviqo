import { useEffect, useRef, useState } from 'react';
import { useNavigation } from './context';
import { hasIcon, Icon } from './icons';
import type { UtilityEntry } from './types';

function Label({ icon, label }: { icon: string; label: string }) {
  const { config } = useNavigation();
  return (
    <span className="nv-content">
      {config.showIcons && hasIcon(icon) && <Icon name={icon} size={16} className="nv-icon" />}
      <span className="nv-label">{label}</span>
    </span>
  );
}

function UtilityLink({ href, label, icon = '', onFollow }: { href: string; label: string; icon?: string; onFollow?: () => void }) {
  const { isCurrent } = useNavigation();
  const current = isCurrent(href);
  return (
    <a className={`nv-link ${current ? 'is-active' : ''}`} href={href} aria-current={current ? 'page' : undefined} onClick={onFollow}>
      <Label icon={icon} label={label} />
    </a>
  );
}

function UtilityMenu({ entry }: { entry: UtilityEntry }) {
  const { uid } = useNavigation();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLLIElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const id = `${uid}-util-${entry.key}`;

  useEffect(() => {
    if (!open) return;
    const outside = (event: Event) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
    };
  }, [open]);

  return (
    <li className="nv-util-item" ref={ref} onKeyDown={(event) => {
      if (event.key !== 'Escape' || !open) return;
      event.preventDefault();
      setOpen(false);
      trigger.current?.focus();
    }}>
      <button ref={trigger} type="button" className="nv-link" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
        <Label icon={entry.icon} label={entry.label} />
        <Icon name="ui-chevron-down" size={14} />
      </button>
      {open && (
        <ul id={id} className="nv-list nv-util-menu">
          {entry.links.map((link) => <li key={link.key}><UtilityLink href={link.href} label={link.label} onFollow={() => setOpen(false)} /></li>)}
        </ul>
      )}
    </li>
  );
}

/** The thin strip above the main navigation. */
export function UtilityBar() {
  const { config } = useNavigation();
  if (!config.utility) return null;
  const side = (entries: UtilityEntry[], className: string) => (
    <ul className={`nv-list nv-util-side ${className}`}>
      {entries.map((entry) => (entry.links.length
        ? <UtilityMenu key={entry.key} entry={entry} />
        : <li key={entry.key} className="nv-util-item"><UtilityLink href={entry.href} label={entry.label} icon={entry.icon} /></li>))}
    </ul>
  );
  return (
    <nav className="nv-utility" aria-label="Utility">
      {side(config.utility.left, '')}
      {side(config.utility.right, 'nv-util-end')}
    </nav>
  );
}

/** The same entries as a plain list, for the sidebar and the compact menu. */
export function UtilityStack({ close }: { close?: () => void }) {
  const { config } = useNavigation();
  if (!config.utility) return null;
  return (
    <div className="nv-util-stack">
      <ul className="nv-list">
        {[...config.utility.left, ...config.utility.right].map((entry) => (
          <li key={entry.key}>
            {entry.links.length ? (
              <>
                <span className="nv-util-menu-name">{entry.label}</span>
                <ul className="nv-list">
                  {entry.links.map((link) => <li key={link.key}><UtilityLink href={link.href} label={link.label} onFollow={close} /></li>)}
                </ul>
              </>
            ) : <UtilityLink href={entry.href} label={entry.label} icon={entry.icon} onFollow={close} />}
          </li>
        ))}
      </ul>
    </div>
  );
}
