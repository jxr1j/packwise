import { PartyPopper, RotateCcw } from 'lucide-react';
import { resetReturnPacked, toggleReturnPacked } from '../../db/repo';
import type { Category, Luggage, TripItem } from '../../db/types';
import { groupItems, type GroupMode } from '../../logic/grouping';
import { Button } from '../../ui/Button';
import { Card, EmptyState } from '../../ui/Controls';
import { useDialogs } from '../../ui/Dialogs';
import { ItemRow } from './ItemRow';
import { GroupHeader, ListToolbar } from './shared';

export function ReturnTab({
  tripId,
  items,
  categories,
  luggage,
  mode,
  onMode,
  hideDone,
  onHideDone,
}: {
  tripId: string;
  items: TripItem[];
  categories: Category[];
  luggage: Luggage[];
  mode: GroupMode;
  onMode: (m: GroupMode) => void;
  hideDone: boolean;
  onHideDone: (v: boolean) => void;
}) {
  const { confirm } = useDialogs();
  const groups = groupItems(items, mode, categories, luggage)
    .map((g) => ({ ...g, visible: hideDone ? g.items.filter((i) => !i.returnPacked) : g.items }))
    .filter((g) => g.visible.length > 0);
  const any = items.some((i) => i.returnPacked);

  return (
    <div className="px-4">
      <p className="pt-3 text-sm text-muted">Vor der Heimreise: Ist alles wieder im Gepäck? Dein Häkchen-Stand vom Packen bleibt dabei erhalten.</p>
      <ListToolbar mode={mode} onMode={onMode} hideDone={hideDone} onHideDone={onHideDone} />
      {items.length > 0 && groups.length === 0 && (
        <EmptyState icon={<PartyPopper size={44} />} title="Nichts vergessen!">
          Alles ist wieder eingepackt. Gute Heimreise!
        </EmptyState>
      )}
      {groups.map((g) => (
        <section key={g.id}>
          <GroupHeader title={g.title} done={g.items.filter((i) => i.returnPacked).length} total={g.items.length} />
          <Card>
            <ul>
              {g.visible.map((it) => (
                <ItemRow key={it.id} name={it.name} quantity={it.quantity} checked={it.returnPacked} tone="info" onToggle={() => toggleReturnPacked(it.id)} lastMinute={it.lastMinute} />
              ))}
            </ul>
          </Card>
        </section>
      ))}
      {any && (
        <div className="pt-6 text-center">
          <Button
            variant="ghost"
            className="text-muted"
            icon={<RotateCcw size={16} />}
            onClick={async () => {
              if (await confirm({ title: 'Rückreise-Check zurücksetzen?', message: 'Alle Häkchen des Rückreise-Checks werden entfernt.', confirmLabel: 'Zurücksetzen' })) resetReturnPacked(tripId);
            }}
          >
            Rückreise-Check zurücksetzen
          </Button>
        </div>
      )}
    </div>
  );
}
