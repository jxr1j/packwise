import { RotateCcw, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { addTripItem, deleteTripItem, resetTripItemQuantity, restoreTripItem, setTripItemQuantity, updateTripItem } from '../../db/repo';
import { FALLBACK_CATEGORY_ID } from '../../db/seed';
import type { Category, Luggage, TripItem } from '../../db/types';
import { computeMaxQuantity, describeRule } from '../../logic/quantity';
import { Button } from '../../ui/Button';
import { Field, Stepper, TextInput, Toggle } from '../../ui/Controls';
import { useDialogs } from '../../ui/Dialogs';
import { Select } from '../../ui/Select';
import { Sheet } from '../../ui/Sheet';

export interface ItemSheetState {
  open: boolean;
  item?: TripItem;
  defaults?: Partial<Pick<TripItem, 'categoryId' | 'luggageId' | 'lastMinute'>>;
}

export function ItemSheet({
  state,
  onClose,
  tripId,
  nights,
  categories,
  luggage,
}: {
  state: ItemSheetState;
  onClose: () => void;
  tripId: string;
  nights: number;
  categories: Category[];
  luggage: Luggage[];
}) {
  const { toast } = useDialogs();
  const item = state.item;
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [categoryId, setCategoryId] = useState(FALLBACK_CATEGORY_ID);
  const [luggageId, setLuggageId] = useState<string>('');
  const [lastMinute, setLastMinute] = useState(false);

  useEffect(() => {
    if (!state.open) return;
    setName(item?.name ?? '');
    setQuantity(item?.quantity ?? 1);
    setCategoryId(item?.categoryId ?? state.defaults?.categoryId ?? categories.find((c) => c.id === FALLBACK_CATEGORY_ID)?.id ?? categories[0]?.id ?? FALLBACK_CATEGORY_ID);
    setLuggageId(item?.luggageId ?? state.defaults?.luggageId ?? '');
    setLastMinute(item?.lastMinute ?? state.defaults?.lastMinute ?? false);
  }, [state.open, item, state.defaults, categories]);

  const save = async () => {
    if (!name.trim()) return;
    if (item) {
      await updateTripItem(item.id, { name, categoryId, luggageId: luggageId || null, lastMinute });
      if (quantity !== item.quantity) await setTripItemQuantity(item.id, quantity);
    } else {
      const res = await addTripItem(tripId, { name, quantity, categoryId, luggageId: luggageId || null, lastMinute });
      toast(res.existed ? `«${name.trim()}» ist schon auf der Liste` : `«${name.trim()}» hinzugefügt`);
    }
    onClose();
  };

  const remove = async () => {
    if (!item) return;
    const removed = await deleteTripItem(item.id);
    onClose();
    if (removed) toast(`«${removed.name}» entfernt`, { action: { label: 'Rückgängig', onClick: () => restoreTripItem(removed) } });
  };

  const ruleQty = item && item.rules.length > 0 ? computeMaxQuantity(item.rules, nights) : null;

  return (
    <Sheet
      open={state.open}
      onClose={onClose}
      title={item ? 'Gegenstand bearbeiten' : 'Gegenstand hinzufügen'}
      footer={
        <div className="flex gap-3">
          {item && (
            <Button variant="danger" onClick={remove} icon={<Trash2 size={18} />} aria-label="Entfernen">
              Entfernen
            </Button>
          )}
          <Button variant="primary" className="flex-1" onClick={save} disabled={!name.trim()}>
            {item ? 'Speichern' : 'Hinzufügen'}
          </Button>
        </div>
      }
    >
      <form
        className="space-y-4 pt-2"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <Field label="Name">
          <TextInput value={name} onChange={(e) => setName(e.target.value)} autoFocus={!item} placeholder="z. B. Powerbank" enterKeyHint="done" />
        </Field>
        <Field
          group
          label="Menge"
          hint={
            item && item.rules.length > 0 ? (
              <span>
                Regel: {item.rules.map(describeRule).join(' / ')} → {ruleQty}
                {item.manualQuantity && ' · von Hand geändert'}
              </span>
            ) : undefined
          }
        >
          <div className="flex items-center gap-3">
            <Stepper value={quantity} onChange={setQuantity} />
            {item?.manualQuantity && item.rules.length > 0 && (
              <Button
                variant="ghost"
                className="text-sm text-muted"
                icon={<RotateCcw size={16} />}
                onClick={async () => {
                  await resetTripItemQuantity(item.id);
                  setQuantity(ruleQty ?? quantity);
                }}
              >
                Regel
              </Button>
            )}
          </div>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Kategorie">
            <Select value={categoryId} onChange={setCategoryId} options={categories.map((c) => ({ value: c.id, label: c.name }))} />
          </Field>
          <Field label="Gepäckstück">
            <Select value={luggageId} onChange={setLuggageId} options={[{ value: '', label: '—' }, ...luggage.map((l) => ({ value: l.id, label: l.name }))]} />
          </Field>
        </div>
        <Toggle checked={lastMinute} onChange={setLastMinute} label="Kurz vor Abfahrt" description="Wird zuletzt eingepackt (z. B. Ladekabel, Zahnbürste)" />
        <button type="submit" hidden />
      </form>
    </Sheet>
  );
}
