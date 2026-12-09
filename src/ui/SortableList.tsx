import { closestCenter, DndContext, KeyboardSensor, PointerSensor, TouchSensor, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { restrictToVerticalAxis } from './dndModifiers';
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Card, TextInput } from './Controls';
import { useDialogs } from './Dialogs';
import { cn } from './cn';

export interface SortableEntry {
  id: string;
  label: string;
}

/** Sortierbare Liste mit Griff (Drag & Drop), Umbenennen per Tipp, Löschen und Hinzufügen. */
export function SortableList({
  entries,
  onReorder,
  onRename,
  onDelete,
  onAdd,
  addPlaceholder,
  deleteConfirm,
  minEntries = 0,
}: {
  entries: SortableEntry[];
  onReorder: (ids: string[]) => void;
  onRename: (id: string, label: string) => void;
  onDelete: (id: string) => void;
  onAdd: (label: string) => void;
  addPlaceholder: string;
  deleteConfirm?: (e: SortableEntry) => string | null;
  minEntries?: number;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 120, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const { prompt, confirm } = useDialogs();
  const [newLabel, setNewLabel] = useState('');

  const handleDragEnd = (e: DragEndEvent) => {
    if (!e.over || e.active.id === e.over.id) return;
    const ids = entries.map((x) => x.id);
    onReorder(arrayMove(ids, ids.indexOf(String(e.active.id)), ids.indexOf(String(e.over.id))));
  };

  return (
    <Card className="overflow-hidden">
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd} modifiers={[restrictToVerticalAxis]}>
        <SortableContext items={entries.map((e) => e.id)} strategy={verticalListSortingStrategy}>
          <ul>
            {entries.map((entry) => (
              <Row
                key={entry.id}
                entry={entry}
                canDelete={entries.length > minEntries}
                onRename={async () => {
                  const label = await prompt({ title: 'Umbenennen', initial: entry.label });
                  if (label) onRename(entry.id, label);
                }}
                onDelete={async () => {
                  const msg = deleteConfirm?.(entry);
                  if (msg && !(await confirm({ title: `«${entry.label}» löschen?`, message: msg, confirmLabel: 'Löschen', danger: true }))) return;
                  onDelete(entry.id);
                }}
              />
            ))}
          </ul>
        </SortableContext>
      </DndContext>
      <form
        className="flex gap-2 border-t border-line/60 p-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (!newLabel.trim()) return;
          onAdd(newLabel.trim());
          setNewLabel('');
        }}
      >
        <TextInput value={newLabel} onChange={(e) => setNewLabel(e.target.value)} placeholder={addPlaceholder} enterKeyHint="done" />
        <button type="submit" aria-label="Hinzufügen" disabled={!newLabel.trim()} className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-surface-2 text-accent disabled:opacity-40">
          <Plus size={22} />
        </button>
      </form>
    </Card>
  );
}

function Row({ entry, canDelete, onRename, onDelete }: { entry: SortableEntry; canDelete: boolean; onRename: () => void; onDelete: () => void }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: entry.id });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn('flex items-stretch border-b border-line/60 bg-surface last:border-0', isDragging && 'relative z-10 bg-surface-2 shadow-xl')}
    >
      <button
        type="button"
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
        aria-label={`${entry.label} verschieben`}
        className="flex w-12 shrink-0 touch-none items-center justify-center text-muted"
      >
        <GripVertical size={20} />
      </button>
      <button type="button" onClick={onRename} className="min-h-14 min-w-0 flex-1 truncate text-left active:bg-surface-2">
        {entry.label}
      </button>
      {canDelete && (
        <button type="button" aria-label={`${entry.label} löschen`} onClick={onDelete} className="flex w-12 shrink-0 items-center justify-center text-muted active:bg-surface-2">
          <Trash2 size={18} />
        </button>
      )}
    </li>
  );
}
