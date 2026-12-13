import { Ban, Search, X } from 'lucide-react';
import { useDeferredValue, useId, useState } from 'react';
import { ICONS, searchIcons } from '../renderers/icons';
import { Modal } from './common';

/** Searchable icon library in a dialog. The current icon is marked; “No icon” clears it. */
export function IconPicker({ value, onPick, onClose }: { value: string; onPick(key: string): void; onClose(): void }) {
  const [query, setQuery] = useState('');
  const deferred = useDeferredValue(query);
  const results = searchIcons(deferred);
  const status = useId();
  return (
    <Modal label="Choose an icon" onClose={onClose}>
      <div className="row between">
        <h2>Choose an icon</h2>
        <button type="button" className="icon-btn" aria-label="Close icon picker" onClick={onClose}><X size={18} aria-hidden /></button>
      </div>
      <div className="search-field">
        <Search size={16} aria-hidden />
        <input type="search" data-autofocus aria-label="Search icons" aria-describedby={status} placeholder="Search, for example “cart” or “team”"
          value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>
      <p id={status} className="muted small-text" role="status">{results.length === 0 ? 'No icons match.' : `${results.length} icon${results.length === 1 ? '' : 's'}`}</p>
      <ul className="icon-grid" aria-label="Icons">
        <li>
          <button type="button" className="icon-choice" aria-pressed={value === ''} onClick={() => { onPick(''); onClose(); }}>
            <Ban size={20} aria-hidden /><span>No icon</span>
          </button>
        </li>
        {results.map(({ key, label, Icon }) => (
          <li key={key}>
            <button type="button" className="icon-choice" aria-pressed={value === key} aria-label={label} title={label}
              onClick={() => { onPick(key); onClose(); }}>
              <Icon size={20} aria-hidden /><span>{label}</span>
            </button>
          </li>
        ))}
      </ul>
    </Modal>
  );
}

export const iconLabel = (key: string) => (key && ICONS[key] ? key.replace(/-/g, ' ') : 'No icon');
