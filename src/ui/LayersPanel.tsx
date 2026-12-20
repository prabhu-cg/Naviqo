import { closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ChevronDown, ChevronRight, Copy, FolderTree, GripVertical, Heading, Link2, ListPlus, Plus, Trash2,
} from 'lucide-react';
import { useMemo, useState, type KeyboardEvent, type MouseEvent } from 'react';
import { projectDrop } from '../model/dnd';
import { findEntry, flatten, type FlatItem } from '../model/tree';
import { useStore } from '../state/store';
import { ContextMenu, type MenuItem } from './Menu';

const INDENT = 18;
const SHIFT_KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowRight: 'in', ArrowLeft: 'out' } as const;

function Row({ entry, depth, onMenu }: { entry: FlatItem; depth: number; onMenu(id: string, x: number, y: number): void }) {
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
      style={{ transform: CSS.Translate.toString(transform), transition, paddingLeft: depth * INDENT }}
      onContextMenu={(event: MouseEvent) => {
        event.preventDefault();
        // The Menu key and Shift+F10 report no pointer position, so open beside the item instead.
        const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
        const fromKeyboard = event.clientX === 0 && event.clientY === 0;
        onMenu(item.id, fromKeyboard ? box.left + 24 : event.clientX, fromKeyboard ? box.bottom : event.clientY);
      }}>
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
  const { addItem, addSibling, duplicate, requestDelete, shift, move, select, setAllCollapsed } = useStore.getState();
  const [drag, setDrag] = useState<{ id: string; over: string; x: number } | null>(null);
  const [menu, setMenu] = useState<{ id: string; x: number; y: number } | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const visible = useMemo(
    () => flatten(tree, drag ? new Set([...collapsed, drag.id]) : collapsed),
    [tree, collapsed, drag?.id],
  );
  const target = drag ? projectDrop(tree, visible, drag.id, drag.over, Math.round(drag.x / INDENT), collapsed) : null;

  function onDragEnd(_: DragEndEvent) {
    if (drag && target) move(drag.id, target.parentId, target.index);
    setDrag(null);
  }

  /** Actions for one item, shown in its right-click menu. */
  function actionsFor(id: string): MenuItem[] {
    const entry = findEntry(tree, id);
    if (!entry) return [];
    const first = entry.index === 0;
    const last = entry.index === entry.siblingCount - 1;
    return [
      { label: 'Add child', icon: ListPlus, run: () => addItem(id) },
      { label: 'Add sibling', icon: Plus, run: () => addSibling(id) },
      { label: 'Duplicate', icon: Copy, run: () => duplicate(id) },
      { label: 'Move up', icon: ArrowUp, disabled: first, run: () => shift(id, 'up') },
      { label: 'Move down', icon: ArrowDown, disabled: last, run: () => shift(id, 'down') },
      { label: 'Nest under previous', icon: ArrowRight, disabled: first, run: () => shift(id, 'in') },
      { label: 'Move out one level', icon: ArrowLeft, disabled: entry.depth === 0, run: () => shift(id, 'out') },
      { label: 'Delete', icon: Trash2, danger: true, run: () => requestDelete(id) },
    ];
  }

  return (
    <div className="layers">
      <div className="panel-head">
        <h2>Layers</h2>
        <div className="row">
          <button type="button" className="btn ghost small xs" onClick={() => setAllCollapsed(false)}>Expand all</button>
          <button type="button" className="btn ghost small xs" onClick={() => setAllCollapsed(true)}>Collapse all</button>
        </div>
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
              <Row key={entry.item.id} entry={entry} depth={drag?.id === entry.item.id && target ? target.depth : entry.depth}
                onMenu={(id, x, y) => { select(id); setMenu({ id, x, y }); }} />
            ))}
          </ul>
        </SortableContext>
      </DndContext>
      <button type="button" className="btn add" onClick={() => addItem(null)}><Plus size={16} aria-hidden /> Add item</button>
      <p className="muted small-text">Right-click an item (or press the Menu key) for its actions. Drag to reorder; drag right or left to nest or unnest. With a name focused, use Alt + arrow keys.</p>
      {menu && <ContextMenu label={`Actions for ${findEntry(tree, menu.id)?.item.label || 'item'}`} items={actionsFor(menu.id)} at={menu} onClose={() => setMenu(null)} />}
    </div>
  );
}
