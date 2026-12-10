import {
  DndContext, KeyboardSensor, PointerSensor, pointerWithin, rectIntersection, useDraggable, useDroppable, useSensor, useSensors,
  type CollisionDetection, type DragEndEvent,
} from '@dnd-kit/core';
import { Copy, GripVertical, Plus, Trash2 } from 'lucide-react';
import { createContext, useContext, useState } from 'react';
import { findEntry, findItem } from '../model/tree';
import type { NavItem } from '../model/types';
import { ICONS } from '../renderers/icons';
import { useStore } from '../state/store';

type Drop = { parentId: string | null; index?: number };
/** IDs that cannot receive the item being dragged: itself and its descendants. */
const Blocked = createContext<ReadonlySet<string> | null>(null);

const collision: CollisionDetection = (args) => {
  const hits = pointerWithin(args);
  return hits.length ? hits : rectIntersection(args);
};

/** A gap between cards: dropping here reorders or moves between groups. */
function Gap({ parentId, index, vertical }: { parentId: string | null; index: number; vertical?: boolean }) {
  const blocked = useContext(Blocked);
  const off = !blocked || (parentId !== null && blocked.has(parentId));
  const { setNodeRef, isOver } = useDroppable({ id: `gap:${parentId}:${index}`, data: { parentId, index } satisfies Drop, disabled: off });
  return <div ref={setNodeRef} className={`gap ${vertical ? 'vertical' : ''} ${off ? '' : 'is-live'} ${isOver ? 'is-over' : ''}`} />;
}

function Card({ item }: { item: NavItem }) {
  const selected = useStore((s) => s.selectedId === item.id);
  const { select, patchItem, addItem, duplicate, requestDelete } = useStore.getState();
  const blocked = useContext(Blocked);
  const [renaming, setRenaming] = useState(false);
  const drag = useDraggable({ id: item.id });
  const drop = useDroppable({ id: `into:${item.id}`, data: { parentId: item.id } satisfies Drop, disabled: !blocked || blocked.has(item.id) });
  const name = item.label || 'Untitled';
  const Icon = ICONS[item.icon];

  return (
    <div ref={(node) => { drag.setNodeRef(node); drop.setNodeRef(node); }} data-item={item.id}
      className={`vcard ${selected ? 'is-selected' : ''} ${drag.isDragging ? 'is-dragging' : ''} ${drop.isOver ? 'is-over' : ''}`}
      style={drag.transform ? { transform: `translate(${drag.transform.x}px, ${drag.transform.y}px)` } : undefined}
      onClick={() => select(item.id)}>
      <button type="button" className="grip" ref={drag.setActivatorNodeRef} {...drag.attributes} {...drag.listeners} aria-label={`Move ${name}`}>
        <GripVertical size={14} aria-hidden />
      </button>
      {Icon && <Icon size={14} aria-hidden />}
      {renaming ? (
        <input autoFocus aria-label={`Rename ${name}`} defaultValue={item.label} maxLength={120}
          onBlur={(e) => { patchItem(item.id, { label: e.target.value }); setRenaming(false); }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') e.currentTarget.value = item.label;
            if (e.key === 'Enter' || e.key === 'Escape') e.currentTarget.blur();
          }} />
      ) : (
        <button type="button" className="vcard-name" title="Double-click or press F2 to rename" onDoubleClick={() => setRenaming(true)}
          onKeyDown={(e) => e.key === 'F2' && setRenaming(true)}>
          {name}
        </button>
      )}
      {item.badge && <span className="chip">{item.badge}</span>}
      <span className="vcard-tools">
        <button type="button" className="icon-btn" aria-label={`Add inside ${name}`} onClick={(e) => { e.stopPropagation(); addItem(item.id); }}><Plus size={14} aria-hidden /></button>
        <button type="button" className="icon-btn" aria-label={`Duplicate ${name}`} onClick={(e) => { e.stopPropagation(); duplicate(item.id); }}><Copy size={14} aria-hidden /></button>
        <button type="button" className="icon-btn" aria-label={`Delete ${name}`} onClick={(e) => { e.stopPropagation(); requestDelete(item.id); }}><Trash2 size={14} aria-hidden /></button>
      </span>
    </div>
  );
}

function Stack({ parent }: { parent: NavItem }) {
  return (
    <div className="stack">
      {parent.children.map((child, index) => (
        <div key={child.id}>
          <Gap parentId={parent.id} index={index} />
          <Card item={child} />
          {child.children.length > 0 && <div className="substack"><Stack parent={child} /></div>}
        </div>
      ))}
      {parent.children.length > 0 && <Gap parentId={parent.id} index={parent.children.length} />}
    </div>
  );
}

export function VisualEditor() {
  const tree = useStore((s) => s.project!.tree);
  const { addItem, move, select } = useStore.getState();
  const [activeId, setActiveId] = useState<string | null>(null);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor));

  const active = activeId ? findItem(tree, activeId) : undefined;
  const blocked = active ? new Set<string>() : null;
  if (active) {
    const walk = (item: NavItem) => { blocked!.add(item.id); item.children.forEach(walk); };
    walk(active);
  }

  function onDragEnd({ active, over }: DragEndEvent) {
    setActiveId(null);
    const drop = over?.data.current as Drop | undefined;
    const id = String(active.id);
    const from = findEntry(tree, id);
    if (!drop || !from) return;
    let index = drop.index ?? findItem(tree, drop.parentId!)?.children.filter((c) => c.id !== id).length ?? 0;
    // Gap indexes are counted with the dragged card still in place.
    if (drop.index !== undefined && drop.parentId === from.parentId && from.index < drop.index) index -= 1;
    move(id, drop.parentId, index);
  }

  return (
    <div className="visual" role="region" aria-label="Visual editor">
      <DndContext sensors={sensors} collisionDetection={collision} onDragStart={({ active }) => { setActiveId(String(active.id)); select(String(active.id)); }}
        onDragEnd={onDragEnd} onDragCancel={() => setActiveId(null)}>
        <Blocked.Provider value={blocked}>
          <div className="board">
            {tree.map((item, index) => (
              <div key={item.id} className="board-slot">
                <Gap parentId={null} index={index} vertical />
                <div className="column">
                  <Card item={item} />
                  <Stack parent={item} />
                </div>
              </div>
            ))}
            <Gap parentId={null} index={tree.length} vertical />
            <button type="button" className="btn column-add" onClick={() => addItem(null)}><Plus size={16} aria-hidden /> Add top-level item</button>
          </div>
        </Blocked.Provider>
      </DndContext>
      <p className="muted small-text">Drop on a gap to reorder or change group. Drop on a card to nest inside it. Double-click a name to rename.</p>
    </div>
  );
}
