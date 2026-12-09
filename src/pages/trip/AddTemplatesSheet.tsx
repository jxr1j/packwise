import { Check } from 'lucide-react';
import { useEffect, useState } from 'react';
import { addTemplatesToTrip } from '../../db/repo';
import type { Trip } from '../../db/types';
import { useTemplates } from '../../hooks/data';
import { Button } from '../../ui/Button';
import { Chip } from '../../ui/Controls';
import { useDialogs } from '../../ui/Dialogs';
import { Sheet } from '../../ui/Sheet';

export function AddTemplatesSheet({ trip, open, onClose }: { trip: Trip; open: boolean; onClose: () => void }) {
  const templates = useTemplates();
  const { toast } = useDialogs();
  const [selected, setSelected] = useState<string[]>([]);
  useEffect(() => {
    if (open) setSelected([]);
  }, [open]);

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Vorlage hinzufügen"
      footer={
        <Button
          variant="primary"
          className="w-full"
          disabled={selected.length === 0}
          onClick={async () => {
            const n = await addTemplatesToTrip(trip.id, selected);
            toast(n === 1 ? '1 Gegenstand hinzugefügt' : `${n} Gegenstände hinzugefügt`);
            onClose();
          }}
        >
          Übernehmen
        </Button>
      }
    >
      <p className="pb-3 text-sm text-muted">Doppelte Gegenstände werden zusammengeführt, die höhere Menge gilt. Die Vorlage selbst bleibt unverändert.</p>
      <div className="flex flex-wrap gap-2">
        {templates?.map((t) => {
          const used = trip.templateIds.includes(t.id);
          const on = selected.includes(t.id);
          return (
            <Chip key={t.id} active={on} onClick={() => setSelected(on ? selected.filter((x) => x !== t.id) : [...selected, t.id])}>
              {on && <Check size={14} className="-ml-1 mr-1 inline" />}
              {t.name}
              {used && <span className="ml-1 text-xs text-muted">(schon drin)</span>}
            </Chip>
          );
        })}
      </div>
    </Sheet>
  );
}
