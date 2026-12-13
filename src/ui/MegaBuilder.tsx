import { DndContext, KeyboardSensor, PointerSensor, useDraggable, useDroppable, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, GripVertical, Star, X } from 'lucide-react';
import { useState } from 'react';
import { distributeGroups } from '../renderers/MegaMenu';
import { flatten } from '../model/tree';
import type { NavItem } from '../model/types';
import { useStore } from '../state/store';
import { Field, Modal } from './common';

/** A moved card is rebuilt in its new place, so put keyboard focus back on the control that was used (or its opposite at the edge). */
function keepFocus(id: string, dir: 'prev' | 'next' | 'up' | 'down') {
  const opposite = { prev: 'next', next: 'prev', up: 'down', down: 'up' }[dir];
  requestAnimationFrame(() => {
    const card = document.querySelector(`[data-group="${id}"]`);
    const pick = (d: string) => card?.querySelector<HTMLButtonElement>(`[data-move="${d}"]:not([disabled])`);
    (pick(dir) ?? pick(opposite) ?? card?.querySelector<HTMLElement>('.mb-name'))?.focus();
  });
}

const isGroup = (item: NavItem) => item.isGroupHeading || item.children.length > 0;

function GroupCard({ group, parentId, siblings, column, columns, index, count, lane }: {
  group: NavItem; parentId: string; siblings: NavItem[]; column: number; columns: number; index: number; count: number; lane: NavItem[];
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: group.id });
  const { placeGroup, move, select } = useStore.getState();
  const style = transform ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` } : undefined;
  return (
    <li ref={setNodeRef} style={style} className={`mb-group ${isDragging ? 'is-dragging' : ''}`} data-group={group.id}>
      <div className="mb-group-head">
        <button type="button" className="icon-btn grip" aria-label={`Drag ${group.label || 'untitled group'} to another column`} {...listeners} {...attributes}>
          <GripVertical size={16} aria-hidden />
        </button>
        <button type="button" className="mb-name" onClick={() => select(group.id)}>{group.label || <em>Untitled</em>}</button>
        <span className="muted small-text">{group.children.length} item{group.children.length === 1 ? '' : 's'}</span>
      </div>
      <ul className="mb-links">
        {group.children.slice(0, 4).map((c) => <li key={c.id}>{c.label || 'Untitled'}</li>)}
        {group.children.length > 4 && <li className="muted">+{group.children.length - 4} more</li>}
      </ul>
      <div className="mb-actions" role="group" aria-label={`Arrange ${group.label || 'group'}`}>
        <button type="button" className="icon-btn" aria-label={`Move ${group.label} to the previous column`} data-move="prev" disabled={column <= 1} onClick={() => { placeGroup(group.id, column - 1); keepFocus(group.id, 'prev'); }}><ArrowLeft size={14} aria-hidden /></button>
        <button type="button" className="icon-btn" aria-label={`Move ${group.label} to the next column`} data-move="next" disabled={column >= columns} onClick={() => { placeGroup(group.id, column + 1); keepFocus(group.id, 'next'); }}><ArrowRight size={14} aria-hidden /></button>
        <button type="button" className="icon-btn" aria-label={`Move ${group.label} up`} data-move="up" disabled={index === 0} onClick={() => { keepFocus(group.id, 'up'); move(group.id, parentId, siblings.findIndex((c) => c.id === lane[index - 1].id)); }}><ArrowUp size={14} aria-hidden /></button>
        <button type="button" className="icon-btn" aria-label={`Move ${group.label} down`} data-move="down" disabled={index === count - 1} onClick={() => { keepFocus(group.id, 'down'); move(group.id, parentId, siblings.findIndex((c) => c.id === lane[index + 1].id)); }}><ArrowDown size={14} aria-hidden /></button>
      </div>
    </li>
  );
}

function Lane({ column, columns, groups, parentId, siblings }: { column: number; columns: number; groups: NavItem[]; parentId: string; siblings: NavItem[] }) {
  const { setNodeRef, isOver } = useDroppable({ id: `col-${column}` });
  const weight = useStore((s) => s.project!.layout.mega.widths[column - 1]);
  const { setColumnWidth } = useStore.getState();
  return (
    <section ref={setNodeRef} className={`mb-lane ${isOver ? 'is-over' : ''}`} aria-label={`Column ${column}`} style={{ flexGrow: weight }}>
      <header>
        <h3>Column {column}</h3>
        <label className="mb-width">
          <span className="sr-only">Width of column {column}</span>
          <input type="range" min={1} max={6} value={weight} aria-label={`Width of column ${column}`} aria-valuetext={`${weight} of 6`} onChange={(e) => setColumnWidth(column - 1, Number(e.target.value))} />
        </label>
      </header>
      <ul>
        {groups.map((g, i) => <GroupCard key={g.id} group={g} parentId={parentId} siblings={siblings} column={column} columns={columns} index={i} count={groups.length} lane={groups} />)}
        {groups.length === 0 && <li className="mb-empty">Drop a group here</li>}
      </ul>
    </section>
  );
}

/** Visual arrangement of one mega menu panel: groups sit in columns that can be dragged, resized and reordered. */
export function MegaBuilder({ onClose }: { onClose(): void }) {
  const project = useStore((s) => s.project)!;
  const { placeGroup, patchItem, select } = useStore.getState();
  const parents = project.tree.filter((i) => i.children.some(isGroup));
  const [parentId, setParentId] = useState(parents[0]?.id ?? '');
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(KeyboardSensor));
  const parent = parents.find((p) => p.id === parentId) ?? parents[0];
  const columns = project.layout.megaColumns;

  if (!parent) {
    return (
      <Modal label="Mega menu builder" onClose={onClose} wide>
        <div className="row between"><h2>Mega menu builder</h2><button type="button" className="icon-btn" aria-label="Close builder" data-autofocus onClick={onClose}><X size={18} aria-hidden /></button></div>
        <p className="empty">Add a top-level item with grouped children to arrange its panel. A group is a child that has its own items, or is marked as a group heading.</p>
      </Modal>
    );
  }

  const featured = parent.children.filter((c) => c.featured && !isGroup(c));
  const groups = parent.children.filter((c) => !featured.includes(c) && isGroup(c));
  const loose = parent.children.filter((c) => !featured.includes(c) && !isGroup(c));
  const lanes = distributeGroups(groups, columns, project.layout.mega.placement);
  const placed = new Set(flatten(parent.children).map((f) => f.item.id));
  const stale = Object.keys(project.layout.mega.placement).filter((id) => !placed.has(id) && !flatten(project.tree).some((f) => f.item.id === id));

  function onDragEnd({ active, over }: DragEndEvent) {
    const match = /^col-(\d)$/.exec(String(over?.id ?? ''));
    if (match) placeGroup(String(active.id), Number(match[1]));
  }

  return (
    <Modal label="Mega menu builder" onClose={onClose} wide>
      <div className="row between">
        <h2>Mega menu builder</h2>
        <button type="button" className="icon-btn" aria-label="Close builder" data-autofocus onClick={onClose}><X size={18} aria-hidden /></button>
      </div>
      <p className="muted small-text">Drag a group to another column, or use its arrows. Column sliders set relative widths. Changes appear in the live preview and belong to the current design, not to your menu content, except reordering within a column, which changes the order of your items.</p>
      <div className="row wrap">
        <Field label="Panel to arrange">
          {(f) => <select id={f} value={parent.id} onChange={(e) => setParentId(e.target.value)}>{parents.map((p) => <option key={p.id} value={p.id}>{p.label || 'Untitled'}</option>)}</select>}
        </Field>
        <button type="button" className="btn small" disabled={!Object.keys(project.layout.mega.placement).length}
          onClick={() => groups.forEach((g) => placeGroup(g.id, null))}>Arrange automatically</button>
      </div>
      <DndContext sensors={sensors} onDragEnd={onDragEnd}>
        <div className="mb-board">
          {lanes.map((lane, i) => <Lane key={i} column={i + 1} columns={columns} groups={lane} parentId={parent.id} siblings={parent.children} />)}
        </div>
      </DndContext>
      <div className="mb-extra">
        <section aria-label="Featured links">
          <h3>Featured links</h3>
          {featured.length === 0 ? <p className="muted small-text">None. Mark a child “Featured” to show it as a card beside the columns.</p> : (
            <ul>{featured.map((f) => (
              <li key={f.id}><Star size={14} aria-hidden /> <button type="button" className="mb-name" onClick={() => select(f.id)}>{f.label || 'Untitled'}</button>
                <button type="button" className="btn small" onClick={() => patchItem(f.id, { featured: false })}>Unfeature</button></li>
            ))}</ul>
          )}
        </section>
        <section aria-label="Loose links">
          <h3>Links outside any group</h3>
          {loose.length === 0 ? <p className="muted small-text">None.</p> : (
            <ul>{loose.map((l) => (
              <li key={l.id}><button type="button" className="mb-name" onClick={() => select(l.id)}>{l.label || 'Untitled'}</button>
                <button type="button" className="btn small" onClick={() => patchItem(l.id, { featured: true })}>Feature</button></li>
            ))}</ul>
          )}
        </section>
      </div>
      {stale.length > 0 && <p className="hint warning">{stale.length} saved placement(s) refer to items that no longer exist. They are ignored.</p>}
    </Modal>
  );
}
