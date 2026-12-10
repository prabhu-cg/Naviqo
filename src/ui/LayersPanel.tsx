import { closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ChevronDown, ChevronRight, Copy, FolderTree, GripVertical, Heading, Link2, ListPlus, Plus, Trash2,
} from 'lucide-react';
import { useMemo, useState, type KeyboardEvent } from 'react';
import { projectDrop } from '../model/dnd';
import { findEntry, flatten, type FlatItem } from '../model/tree';
import { useStore } from '../state/store';

const INDENT = 18;
const SHIFT_KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowRight: 'in', ArrowLeft: 'out' } as const;

function Row({ entry, depth }: { entry: FlatItem; depth: number }) {
  const { item } = entry;
  const selected = useStore((s) => s.selectedId === item.id);
  const closed = useStore((s) => s.collapsed.has(item.id));
  const { select, toggleCollapsed, shift } = useStore.getState();
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: item.id });
  const name = item.label || 'Untitled';
  const children = item.children.length;
  const Type = item.isGroupHeading ? Heading : children ? FolderTree : Link2;
  const type = item.isGroupHeading ? 'Group heading' : children ? 'Menu' : 'Link';

  function onKeyDown(event: KeyboardEvent) {
    const direction = SHIFT_KEYS[event.key as keyof typeof SHIFT_KEYS];
    if (event.altKey && direction) {
      event.preventDefault();
      shift(item.id, direction);
    }
  }

  return (
    <li ref={setNodeRef} data-item={item.id} className={`layer ${selected ? 'is-selected' : ''} ${isDragging ? 'is-dragging' : ''}`}
      style={{ transform: CSS.Translate.toString(transform), transition, paddingLeft: depth * INDENT }}>
      <button type="button" ref={setActivatorNodeRef} className="grip" {...attributes} {...listeners} aria-label={`Drag ${name}`}>
        <GripVertical size={14} aria-hidden />
      </button>
      {children ? (
        <button type="button" className="twisty" aria-label={`${closed ? 'Expand' : 'Collapse'} ${name}`} aria-expanded={!closed}
          onClick={() => toggleCollapsed(item.id)}>
          {closed ? <ChevronRight size={14} aria-hidden /> : <ChevronDown size={14} aria-hidden />}
        </button>
      ) : <span className="twisty" />}
      <button type="button" className="layer-name" aria-current={selected || undefined} onClick={() => select(item.id)} onKeyDown={onKeyDown}>
        <Type size={14} aria-label={type} />
        <span>{name}</span>
        {children > 0 && <small title={`${children} direct children`}>{children}</small>}
      </button>
    </li>
  );
}

export function LayersPanel() {
  const tree = useStore((s) => s.project!.tree);
  const collapsed = useStore((s) => s.collapsed);
  const selectedId = useStore((s) => s.selectedId);
  const { addItem, addSibling, duplicate, requestDelete, shift, move, setAllCollapsed } = useStore.getState();
  const [drag, setDrag] = useState<{ id: string; over: string; x: number } | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const visible = useMemo(
    () => flatten(tree, drag ? new Set([...collapsed, drag.id]) : collapsed),
    [tree, collapsed, drag?.id],
  );
  const target = drag ? projectDrop(tree, visible, drag.id, drag.over, Math.round(drag.x / INDENT), collapsed) : null;
  const selected = selectedId ? findEntry(tree, selectedId) : undefined;

  function onDragEnd(_: DragEndEvent) {
    if (drag && target) move(drag.id, target.parentId, target.index);
    setDrag(null);
  }

  const actions = [
    { label: 'Add child', icon: ListPlus, run: (id: string) => addItem(id) },
    { label: 'Add sibling', icon: Plus, run: addSibling },
    { label: 'Duplicate', icon: Copy, run: duplicate },
    { label: 'Move up', icon: ArrowUp, run: (id: string) => shift(id, 'up'), off: selected?.index === 0 },
    { label: 'Move down', icon: ArrowDown, run: (id: string) => shift(id, 'down'), off: selected && selected.index === selected.siblingCount - 1 },
    { label: 'Nest', icon: ArrowRight, run: (id: string) => shift(id, 'in'), off: selected?.index === 0 },
    { label: 'Unnest', icon: ArrowLeft, run: (id: string) => shift(id, 'out'), off: selected?.depth === 0 },
    { label: 'Delete', icon: Trash2, run: requestDelete },
  ];

  return (
    <div className="layers">
      <div className="panel-head">
        <h2>Layers</h2>
        <div className="row">
          <button type="button" className="btn ghost small xs" onClick={() => setAllCollapsed(false)}>Expand all</button>
          <button type="button" className="btn ghost small xs" onClick={() => setAllCollapsed(true)}>Collapse all</button>
        </div>
      </div>
      <div className="layer-actions" role="toolbar" aria-label="Selected item actions">
        {actions.map(({ label, icon: Icon, run, off }) => (
          <button key={label} type="button" className="icon-btn" aria-label={label} title={label} disabled={!selected || off}
            onClick={() => run(selected!.item.id)}>
            <Icon size={15} aria-hidden />
          </button>
        ))}
      </div>
      {tree.length === 0 && <p className="empty">No items yet. Add your first one below.</p>}
      <DndContext sensors={sensors} collisionDetection={closestCenter}
        onDragStart={({ active }) => setDrag({ id: String(active.id), over: String(active.id), x: 0 })}
        onDragMove={({ delta }) => setDrag((d) => d && { ...d, x: delta.x })}
        onDragOver={({ over }) => over && setDrag((d) => d && { ...d, over: String(over.id) })}
        onDragEnd={onDragEnd}
        onDragCancel={() => setDrag(null)}>
        <SortableContext items={visible.map((f) => f.item.id)} strategy={verticalListSortingStrategy}>
          <ul className="layer-list">
            {visible.map((entry) => (
              <Row key={entry.item.id} entry={entry} depth={drag?.id === entry.item.id && target ? target.depth : entry.depth} />
            ))}
          </ul>
        </SortableContext>
      </DndContext>
      <button type="button" className="btn add" onClick={() => addItem(null)}><Plus size={16} aria-hidden /> Add item</button>
      <p className="muted small-text">Drag to reorder; drag right or left to nest or unnest. With a name focused, use Alt + arrow keys.</p>
    </div>
  );
}
