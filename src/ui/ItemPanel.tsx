import { useState } from 'react';
import { ancestorIds, findItem } from '../model/tree';
import { BEHAVIOURS, LINK_TYPES, VIEWPORTS, type Behaviour, type LinkType, type NavItem, type Pattern, type Target } from '../model/types';
import { ICONS } from '../renderers/icons';
import { ImageField } from './ImageField';
import { IconPicker, iconLabel } from './IconPicker';
import { InfoTip } from './InfoTip';
import { useStore } from '../state/store';
import { Field, Toggle, UrlInput } from './common';
import { LINK_TYPE_LABELS, URL_HINTS } from './FormEditor';

const BEHAVIOUR_LABELS: Record<Behaviour, string> = { link: 'Normal link', dropdown: 'Opens a dropdown', accordion: 'Expands in place' };

/** Why a switch cannot change anything where this item sits; `note` is empty when it can. */
function switchStates(pattern: Pattern, topLevel: boolean, item: NavItem) {
  const bar = pattern === 'horizontal' || pattern === 'mega';
  const featured =
    pattern !== 'mega' ? 'Only the mega menu pattern has a featured area.'
    : topLevel ? 'Not for a top-level item. Use it on a link or group inside a menu.'
    : '';
  const hasChildren = item.children.length > 0;
  const heading =
    bar && topLevel ? 'Not for a top-level item. Use it on an item inside a menu.'
    : hasChildren ? 'Already a heading, because it has items under it.'
    : '';
  return {
    // A switch that is already on stays usable, so it can always be turned off.
    featured: { note: featured, disabled: !!featured && !item.featured },
    heading: { note: heading, checked: hasChildren || item.isGroupHeading, disabled: hasChildren || (!!heading && !item.isGroupHeading) },
  };
}

export function ItemPanel() {
  const tree = useStore((s) => s.project!.tree);
  const pattern = useStore((s) => s.project!.pattern);
  const id = useStore((s) => s.selectedId);
  const { patchItem, addItem, addSibling, duplicate, requestDelete } = useStore.getState();
  const item = id ? findItem(tree, id) : undefined;
  const [picking, setPicking] = useState(false);

  if (!item) return <p className="empty">Select an item in the layers or an editor to see its properties.</p>;
  const patch = (p: Parameters<typeof patchItem>[1]) => patchItem(item.id, p);

  const switches = switchStates(pattern, ancestorIds(tree, item.id).length === 0, item);

  return (
    // Keyed so half-typed values never carry over to another item.
    <div key={item.id} className="stack-gap">
      <h3>Content</h3>
      <Field label="Label">{(f) => <input id={f} value={item.label} maxLength={120} onChange={(e) => patch({ label: e.target.value })} />}</Field>
      <Field label="Description" help="A short line under the label in menus. It appears when “Show descriptions” is on.">{(f) => <textarea id={f} rows={2} maxLength={300} value={item.description} onChange={(e) => patch({ description: e.target.value })} />}</Field>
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
        <Field label="Badge" help="A small tag beside the label, such as New or Beta.">{(f) => <input id={f} value={item.badge} maxLength={24} placeholder="New" onChange={(e) => patch({ badge: e.target.value })} />}</Field>
      </div>
      {picking && <IconPicker value={item.icon} onPick={(icon) => patch({ icon })} onClose={() => setPicking(false)} />}
      <ImageField label="Image" value={item.image} onChange={(image) => patch({ image })}
        hint="Shown on featured cards and in the panel’s side area. Uploads are resized in your browser." />
      <Toggle label="Featured" checked={item.featured} disabled={switches.featured.disabled} onChange={(featured) => patch({ featured })}
        help="In a mega menu, moves this link or group into a highlighted side area of its menu, with its image. Open the menu in the Desktop preview to see it." />
      {switches.featured.note && <p className="hint">{switches.featured.note}</p>}
      <Toggle label="Use as group heading" checked={switches.heading.checked} disabled={switches.heading.disabled}
        onChange={(isGroupHeading) => patch({ isGroupHeading })}
        help="Shows a link as a small capital heading above the links that follow it." />
      {switches.heading.note && <p className="hint">{switches.heading.note}</p>}

      <h3>Link</h3>
      <Field label="Link type" help="Page: a page on your site. External: another website. Anchor: a section of a page. Custom: any other safe address. No link: a label that only groups.">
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
      <Field label="Behaviour" help="Applies when the item has children. Normal link keeps the item clickable and adds a separate button for its menu. The other two make the whole item open it.">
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
        <InfoTip about="screen sizes" text="Untick a size to leave this item, and everything under it, out of the navigation there." />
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
