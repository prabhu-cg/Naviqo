import { useState } from 'react';
import { findItem } from '../model/tree';
import { BEHAVIOURS, LINK_TYPES, VIEWPORTS, type Behaviour, type LinkType, type Target } from '../model/types';
import { ICONS } from '../renderers/icons';
import { ImageField } from './ImageField';
import { IconPicker, iconLabel } from './IconPicker';
import { useStore } from '../state/store';
import { Field, Toggle, UrlInput } from './common';
import { LINK_TYPE_LABELS, URL_HINTS } from './FormEditor';

const BEHAVIOUR_LABELS: Record<Behaviour, string> = { link: 'Normal link', dropdown: 'Opens a dropdown', accordion: 'Expands in place' };

export function ItemPanel() {
  const tree = useStore((s) => s.project!.tree);
  const id = useStore((s) => s.selectedId);
  const { patchItem, addItem, addSibling, duplicate, requestDelete } = useStore.getState();
  const item = id ? findItem(tree, id) : undefined;
  const [picking, setPicking] = useState(false);

  if (!item) return <p className="empty">Select an item in the layers or an editor to see its properties.</p>;
  const patch = (p: Parameters<typeof patchItem>[1]) => patchItem(item.id, p);

  return (
    // Keyed so half-typed values never carry over to another item.
    <div key={item.id} className="stack-gap">
      <h3>Content</h3>
      <Field label="Label">{(f) => <input id={f} value={item.label} maxLength={120} onChange={(e) => patch({ label: e.target.value })} />}</Field>
      <Field label="Description">{(f) => <textarea id={f} rows={2} maxLength={300} value={item.description} onChange={(e) => patch({ description: e.target.value })} />}</Field>
      <div className="two">
        <Field label="Icon">
          {(f) => {
            const Icon = ICONS[item.icon];
            return (
              <button id={f} type="button" className="btn icon-trigger" aria-haspopup="dialog" onClick={() => setPicking(true)}>
                {Icon ? <Icon size={16} aria-hidden /> : null}<span>{iconLabel(item.icon)}</span>
              </button>
            );
          }}
        </Field>
        <Field label="Badge">{(f) => <input id={f} value={item.badge} maxLength={24} placeholder="New" onChange={(e) => patch({ badge: e.target.value })} />}</Field>
      </div>
      {picking && <IconPicker value={item.icon} onPick={(icon) => patch({ icon })} onClose={() => setPicking(false)} />}
      <ImageField label="Image" value={item.image} onChange={(image) => patch({ image })}
        hint="Shown on featured cards and in the panel’s side area. Uploads are resized in your browser." />
      <Toggle label="Featured" checked={item.featured} onChange={(featured) => patch({ featured })} />
      <Toggle label="Use as group heading" checked={item.isGroupHeading} onChange={(isGroupHeading) => patch({ isGroupHeading })} />

      <h3>Link</h3>
      <Field label="Link type">
        {(f) => (
          <select id={f} value={item.linkType} onChange={(e) => patch({ linkType: e.target.value as LinkType })}>
            {LINK_TYPES.map((t) => <option key={t} value={t}>{LINK_TYPE_LABELS[t]}</option>)}
          </select>
        )}
      </Field>
      {item.linkType !== 'none' && (
        <>
          <Field label="Destination URL">
            {(f) => <UrlInput id={f} value={item.url} linkType={item.linkType} placeholder={URL_HINTS[item.linkType]} onChange={(url) => patch({ url })} />}
          </Field>
          <Field label="Opens in">
            {(f) => (
              <select id={f} value={item.target} onChange={(e) => patch({ target: e.target.value as Target })}>
                <option value="self">Same tab</option>
                <option value="blank">New tab</option>
              </select>
            )}
          </Field>
        </>
      )}

      <h3>Behaviour and visibility</h3>
      <Field label="Behaviour" hint={<p className="hint">Applies when the item has children.</p>}>
        {(f) => (
          <select id={f} value={item.behaviour} onChange={(e) => patch({ behaviour: e.target.value as Behaviour })}>
            {BEHAVIOURS.map((b) => <option key={b} value={b}>{BEHAVIOUR_LABELS[b]}</option>)}
          </select>
        )}
      </Field>
      <fieldset className="inline">
        <legend>Show on</legend>
        {VIEWPORTS.map((v) => (
          <Toggle key={v} label={v} checked={item.visibility[v]} onChange={(on) => patch({ visibility: { ...item.visibility, [v]: on } })} />
        ))}
      </fieldset>

      <div className="row wrap">
        <button type="button" className="btn small" onClick={() => addItem(item.id)}>Add child item</button>
        <button type="button" className="btn small" onClick={() => addSibling(item.id)}>Add sibling item</button>
        <button type="button" className="btn small" onClick={() => duplicate(item.id)}>Duplicate item</button>
        <button type="button" className="btn small danger" onClick={() => requestDelete(item.id)}>Delete item</button>
      </div>
    </div>
  );
}
