import { ChevronDown, ChevronRight, ListPlus, Plus, Trash2 } from 'lucide-react';
import type { LinkType, NavItem } from '../model/types';
import { LINK_TYPES } from '../model/types';
import { useStore } from '../state/store';
import { Field, UrlInput } from './common';

export const LINK_TYPE_LABELS: Record<LinkType, string> = {
  internal: 'Page on this site',
  external: 'Another website',
  anchor: 'Section on this page',
  custom: 'Custom link',
  none: 'No destination',
};

export const URL_HINTS: Record<LinkType, string> = {
  internal: '/pricing',
  external: 'https://example.com',
  anchor: '#features',
  custom: 'mailto:hello@example.com',
  none: '',
};

function ItemForm({ item }: { item: NavItem }) {
  const selected = useStore((s) => s.selectedId === item.id);
  const closed = useStore((s) => s.collapsed.has(item.id));
  const { select, patchItem, addItem, requestDelete, toggleCollapsed } = useStore.getState();
  const name = item.label || 'Untitled';

  return (
    <li>
      <div className={`form-item ${selected ? 'is-selected' : ''}`} data-item={item.id}
        onFocusCapture={() => !selected && select(item.id)}>
        {item.children.length > 0 ? (
          <button type="button" className="twisty" aria-expanded={!closed} aria-label={`${closed ? 'Show' : 'Hide'} items under ${name}`}
            onClick={() => toggleCollapsed(item.id)}>
            {closed ? <ChevronRight size={16} aria-hidden /> : <ChevronDown size={16} aria-hidden />}
          </button>
        ) : <span className="twisty" />}
        <div className="form-fields">
          <Field label="Name" hint={!item.label.trim() && <p className="hint error">Add a name so people know what this is.</p>}>
            {(id) => <input id={id} value={item.label} maxLength={120} placeholder="e.g. Pricing" aria-invalid={!item.label.trim()}
              onChange={(e) => patchItem(item.id, { label: e.target.value })} />}
          </Field>
          <Field label="Goes to">
            {(id) => (
              <select id={id} value={item.linkType} onChange={(e) => patchItem(item.id, { linkType: e.target.value as LinkType })}>
                {LINK_TYPES.map((t) => <option key={t} value={t}>{LINK_TYPE_LABELS[t]}</option>)}
              </select>
            )}
          </Field>
          {item.linkType !== 'none' && (
            <Field label="Address">
              {(id) => <UrlInput id={id} value={item.url} linkType={item.linkType} placeholder={URL_HINTS[item.linkType]}
                onChange={(url) => patchItem(item.id, { url })} />}
            </Field>
          )}
          <Field label="Short description">
            {(id) => <input id={id} value={item.description} maxLength={300} placeholder="Optional"
              onChange={(e) => patchItem(item.id, { description: e.target.value })} />}
          </Field>
        </div>
        <div className="form-actions">
          <button type="button" className="icon-btn" aria-label={`Add item under ${name}`} title="Add item underneath" onClick={() => addItem(item.id)}>
            <ListPlus size={16} aria-hidden />
          </button>
          <button type="button" className="icon-btn" aria-label={`Remove ${name}`} title="Remove" onClick={() => requestDelete(item.id)}>
            <Trash2 size={16} aria-hidden />
          </button>
        </div>
      </div>
      {item.children.length > 0 && !closed && (
        <ul className="form-children">{item.children.map((child) => <ItemForm key={child.id} item={child} />)}</ul>
      )}
    </li>
  );
}

export function FormEditor() {
  const tree = useStore((s) => s.project!.tree);
  const addItem = useStore((s) => s.addItem);
  return (
    <div className="form-editor" aria-label="Form editor" role="region">
      {tree.length === 0 && (
        <p className="empty">Your menu is empty. Add the first thing visitors should be able to reach, such as “Home” or “Pricing”.</p>
      )}
      <ul className="form-list">{tree.map((item) => <ItemForm key={item.id} item={item} />)}</ul>
      <button type="button" className="btn add" onClick={() => addItem(null)}><Plus size={16} aria-hidden /> Add menu item</button>
    </div>
  );
}
