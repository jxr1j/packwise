import { Home, Plus, X, Zap } from 'lucide-react';
import { useState } from 'react';
import { addHouseCheck, removeHouseCheck, togglePacked, toggleHouseCheck } from '../../db/repo';
import type { Trip, TripItem } from '../../db/types';
import { Card, TextInput } from '../../ui/Controls';
import { cn } from '../../ui/cn';
import { CheckCircle, ItemRow } from './ItemRow';

export function DepartureTab({ trip, items, onEdit, onAdd }: { trip: Trip; items: TripItem[]; onEdit: (i: TripItem) => void; onAdd: () => void }) {
  const last = items.filter((i) => i.lastMinute).sort((a, b) => a.order - b.order);
  const lastDone = last.filter((i) => i.packed).length;
  const houseDone = trip.houseChecks.filter((c) => c.done).length;
  const [newCheck, setNewCheck] = useState('');

  return (
    <div className="space-y-5 px-4 pt-4">
      <section>
        <Card className="overflow-hidden border-2 border-warn/70">
          <div className="flex items-center gap-2 bg-warn-soft px-4 py-3">
            <Zap size={22} className="text-warn" />
            <h2 className="flex-1 text-lg font-bold text-warn">Kurz vor Abfahrt</h2>
            <span className="text-sm font-semibold tabular-nums text-warn">
              {lastDone}/{last.length}
            </span>
          </div>
          {last.length === 0 ? (
            <p className="px-4 py-4 text-sm text-muted">Markiere Gegenstände als «Kurz vor Abfahrt», damit sie hier erscheinen.</p>
          ) : (
            <ul>
              {last.map((it) => (
                <ItemRow key={it.id} name={it.name} quantity={it.quantity} checked={it.packed} tone="warn" onToggle={() => togglePacked(it.id)} onMore={() => onEdit(it)} />
              ))}
            </ul>
          )}
          <button type="button" onClick={onAdd} className="flex min-h-12 w-full items-center gap-2 border-t border-line/60 px-4 text-sm font-medium text-warn active:bg-surface-2">
            <Plus size={18} /> Gegenstand hinzufügen
          </button>
        </Card>
      </section>

      <section>
        <Card className="overflow-hidden">
          <div className="flex items-center gap-2 border-b border-line/60 px-4 py-3">
            <Home size={20} className="text-accent" />
            <h2 className="flex-1 text-lg font-bold">Haus-Checkliste</h2>
            <span className={cn('text-sm font-semibold tabular-nums', houseDone === trip.houseChecks.length && trip.houseChecks.length > 0 ? 'text-accent' : 'text-muted')}>
              {houseDone}/{trip.houseChecks.length}
            </span>
          </div>
          <ul>
            {trip.houseChecks.map((c) => (
              <li key={c.id} className="flex items-stretch border-b border-line/60 last:border-0">
                <button type="button" aria-pressed={c.done} onClick={() => toggleHouseCheck(trip.id, c.id)} className="flex min-h-14 flex-1 items-center gap-3 pl-3 text-left active:bg-surface-2">
                  <CheckCircle checked={c.done} />
                  <span className={cn('flex-1', c.done && 'text-muted line-through')}>{c.text}</span>
                </button>
                <button type="button" aria-label={`${c.text} entfernen`} onClick={() => removeHouseCheck(trip.id, c.id)} className="flex w-12 items-center justify-center text-muted active:bg-surface-2">
                  <X size={18} />
                </button>
              </li>
            ))}
          </ul>
          <form
            className="flex gap-2 border-t border-line/60 p-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (!newCheck.trim()) return;
              addHouseCheck(trip.id, newCheck);
              setNewCheck('');
            }}
          >
            <TextInput value={newCheck} onChange={(e) => setNewCheck(e.target.value)} placeholder="Punkt für diese Reise …" enterKeyHint="done" />
            <button type="submit" aria-label="Punkt hinzufügen" disabled={!newCheck.trim()} className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-surface-2 text-accent disabled:opacity-40">
              <Plus size={22} />
            </button>
          </form>
        </Card>
        <p className="px-1 pt-2 text-xs text-muted">Die Standardpunkte bearbeitest du in den Einstellungen.</p>
      </section>
    </div>
  );
}
