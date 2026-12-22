import { ArrowDown, ArrowLeftRight, ArrowUp, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { newId } from '../model/factory';
import { MAX_UTILITY_LINKS, MAX_UTILITY_SUBLINKS, type UtilityLink, type UtilityNav } from '../model/types';
import { ICONS } from '../renderers/icons';
import { useStore } from '../state/store';
import { Field, Toggle, UrlInput } from './common';
import { IconPicker, iconLabel } from './IconPicker';

type Side = 'left' | 'right';

const sub = (label: string, url: string) => ({ id: newId('utility'), label, url });
const link = (label = 'New link', url = '', icon = ''): UtilityLink => ({ ...sub(label, url), icon, links: [] });
const languages = (): UtilityLink => ({
  ...link('English', '', 'globe'),
  links: [sub('English', '/en'), sub('Français', '/fr'), sub('Deutsch', '/de')],
});
const signIn = () => link('Sign in', '/login', 'user');

/** What the bar holds the first time it is switched on, so there is something to see and edit. */
const starter = (): UtilityNav => ({ enabled: true, left: [link('Support', '/support', 'help')], right: [languages(), signIn()] });

function Entry({ entry, side, at, count, full, change, move, swap, remove }: {
  entry: UtilityLink; side: Side; at: number; count: number; full: boolean;
  change(patch: Partial<UtilityLink>): void; move(step: number): void; swap(): void; remove(): void;
}) {
  const [picking, setPicking] = useState(false);
  const Icon = ICONS[entry.icon];
  const name = entry.label || 'Untitled';
  const changeSub = (id: string, patch: Partial<UtilityLink['links'][number]>) =>
    change({ links: entry.links.map((l) => (l.id === id ? { ...l, ...patch } : l)) });

  return (
    <fieldset className="stack-gap utility-entry">
      <legend>{name}</legend>
      <Field label="Label">{(f) => <input id={f} value={entry.label} maxLength={40} onChange={(e) => change({ label: e.target.value })} />}</Field>
      {!entry.links.length && <Field label="URL">{(f) => <UrlInput id={f} value={entry.url} onChange={(url) => change({ url })} />}</Field>}
      <Field label="Icon">
        {(f) => (
          <button id={f} type="button" className="btn icon-trigger" aria-haspopup="dialog" onClick={() => setPicking(true)}>
            {Icon ? <Icon size={16} aria-hidden /> : null}<span>{iconLabel(entry.icon)}</span>
          </button>
        )}
      </Field>
      {picking && <IconPicker value={entry.icon} onPick={(icon) => change({ icon })} onClose={() => setPicking(false)} />}
      {entry.links.map((l, i) => (
        <div key={l.id} className="stack-gap">
          <div className="two">
            <Field label={`Option ${i + 1}`}>{(f) => <input id={f} value={l.label} maxLength={40} onChange={(e) => changeSub(l.id, { label: e.target.value })} />}</Field>
            <Field label={`Option ${i + 1} URL`}>{(f) => <UrlInput id={f} value={l.url} onChange={(url) => changeSub(l.id, { url })} />}</Field>
          </div>
          <button type="button" className="btn small" onClick={() => change({ links: entry.links.filter((x) => x.id !== l.id) })}>
            Remove option {i + 1}
          </button>
        </div>
      ))}
      <div className="row wrap">
        <button type="button" className="btn small" disabled={entry.links.length >= MAX_UTILITY_SUBLINKS}
          onClick={() => change({ links: [...entry.links, sub('New option', '')] })}>Add option</button>
        <button type="button" className="icon-btn" aria-label={`Move ${name} earlier`} title="Move earlier" disabled={at === 0} onClick={() => move(-1)}><ArrowUp size={15} aria-hidden /></button>
        <button type="button" className="icon-btn" aria-label={`Move ${name} later`} title="Move later" disabled={at === count - 1} onClick={() => move(1)}><ArrowDown size={15} aria-hidden /></button>
        <button type="button" className="icon-btn" aria-label={`Move ${name} to the ${side === 'left' ? 'right' : 'left'} side`} title="Move to the other side" disabled={full} onClick={swap}><ArrowLeftRight size={15} aria-hidden /></button>
        <button type="button" className="icon-btn" aria-label={`Remove ${name}`} title="Remove" onClick={remove}><Trash2 size={15} aria-hidden /></button>
      </div>
    </fieldset>
  );
}

export function UtilityPanel() {
  const utility = useStore((s) => s.project!.layout.utility);
  const { setLayout } = useStore.getState();
  const set = (next: UtilityNav) => setLayout({ utility: next });
  const enabled = !!utility?.enabled;

  return (
    <>
      <Toggle label="Show utility bar" checked={enabled} onChange={(on) => set(utility ? { ...utility, enabled: on } : starter())}
        help="A thin strip above the menu for languages, sign in and similar links. On tablets and phones, and in the sidebar pattern, they sit inside the menu." />
      {utility && enabled && (['left', 'right'] as const).map((side) => {
        const other: Side = side === 'left' ? 'right' : 'left';
        const entries = utility[side];
        const update = (next: UtilityLink[]) => set({ ...utility, [side]: next });
        const full = entries.length >= MAX_UTILITY_LINKS;
        const title = side === 'left' ? 'Left side' : 'Right side';
        return (
          <div key={side} className="stack-gap" role="group" aria-label={title}>
            <h4>{title}</h4>
            {entries.map((entry, at) => (
              <Entry key={entry.id} entry={entry} side={side} at={at} count={entries.length} full={utility[other].length >= MAX_UTILITY_LINKS}
                change={(patch) => update(entries.map((e) => (e.id === entry.id ? { ...e, ...patch } : e)))}
                move={(step) => {
                  const next = [...entries];
                  next.splice(at, 1);
                  next.splice(at + step, 0, entry);
                  update(next);
                }}
                swap={() => set({ ...utility, [side]: entries.filter((e) => e.id !== entry.id), [other]: [...utility[other], entry] })}
                remove={() => update(entries.filter((e) => e.id !== entry.id))} />
            ))}
            <div className="row wrap">
              <button type="button" className="btn small" disabled={full} onClick={() => update([...entries, link()])}>Add link</button>
              <button type="button" className="btn small" disabled={full} onClick={() => update([...entries, languages()])}>Add languages</button>
              <button type="button" className="btn small" disabled={full} onClick={() => update([...entries, signIn()])}>Add sign in</button>
            </div>
          </div>
        );
      })}
    </>
  );
}
