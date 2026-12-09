import { ChevronRight, PartyPopper, Zap } from 'lucide-react';
import type { ReactNode } from 'react';
import { togglePacked } from '../../db/repo';
import type { Category, Luggage, TripItem } from '../../db/types';
import { groupItems, type GroupMode } from '../../logic/grouping';
import { Card, EmptyState } from '../../ui/Controls';
import { ItemRow } from './ItemRow';
import { GroupHeader, ListToolbar } from './shared';

export function PackTab({
  items,
  categories,
  luggage,
  mode,
  onMode,
  hideDone,
  onHideDone,
  onEdit,
  onGoDeparture,
  suggestions,
}: {
  items: TripItem[];
  categories: Category[];
  luggage: Luggage[];
  mode: GroupMode;
  onMode: (m: GroupMode) => void;
  hideDone: boolean;
  onHideDone: (v: boolean) => void;
  onEdit: (item: TripItem) => void;
  onGoDeparture: () => void;
  suggestions?: ReactNode;
}) {
  const regular = items.filter((i) => !i.lastMinute);
  const last = items.filter((i) => i.lastMinute);
  const lastDone = last.filter((i) => i.packed).length;
  const groups = groupItems(regular, mode, categories, luggage);
  const catName = new Map(categories.map((c) => [c.id, c.name]));
  const lugName = new Map(luggage.map((l) => [l.id, l.name]));
  const visibleGroups = groups
    .map((g) => ({ ...g, visible: hideDone ? g.items.filter((i) => !i.packed) : g.items }))
    .filter((g) => g.visible.length > 0);

  return (
    <div className="px-4">
      {suggestions}
      {last.length > 0 && (
        <button type="button" onClick={onGoDeparture} className="mt-3 block w-full text-left">
          <Card className="flex items-center gap-3 border-warn/50 bg-warn-soft/60 p-3">
            <Zap className="shrink-0 text-warn" size={22} />
            <div className="min-w-0 flex-1">
              <div className="font-semibold text-warn">Kurz vor Abfahrt</div>
              <div className="truncate text-sm text-muted">
                {lastDone} von {last.length} · {last.filter((i) => !i.packed).map((i) => i.name).join(', ') || 'alles drin'}
              </div>
            </div>
            <ChevronRight className="shrink-0 text-muted" size={20} />
          </Card>
        </button>
      )}
      <ListToolbar mode={mode} onMode={onMode} hideDone={hideDone} onHideDone={onHideDone} />
      {regular.length === 0 && <EmptyState title="Die Liste ist leer">Füge Gegenstände hinzu oder übernimm eine Vorlage (Menü oben rechts).</EmptyState>}
      {regular.length > 0 && visibleGroups.length === 0 && (
        <EmptyState icon={<PartyPopper size={44} />} title="Alles eingepackt!">
          {last.some((i) => !i.packed) ? 'Fehlt nur noch, was kurz vor Abfahrt kommt.' : 'Gute Reise!'}
        </EmptyState>
      )}
      {visibleGroups.map((g) => (
        <section key={g.id}>
          <GroupHeader title={g.title} done={g.items.filter((i) => i.packed).length} total={g.items.length} />
          <Card>
            <ul>
              {g.visible.map((it) => (
                <ItemRow
                  key={it.id}
                  name={it.name}
                  quantity={it.quantity}
                  checked={it.packed}
                  onToggle={() => togglePacked(it.id)}
                  onMore={() => onEdit(it)}
                  meta={mode === 'category' ? (it.luggageId ? lugName.get(it.luggageId) : undefined) : catName.get(it.categoryId)}
                />
              ))}
            </ul>
          </Card>
        </section>
      ))}
    </div>
  );
}
