import { Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { addTemplateItem, deleteTemplateItem, updateTemplateItem } from '../../db/repo';
import { FALLBACK_CATEGORY_ID } from '../../db/seed';
import type { Category, Luggage, RuleKind, TemplateItem } from '../../db/types';
import { computeQuantity } from '../../logic/quantity';
import { Button } from '../../ui/Button';
import { Field, Segmented, Stepper, TextInput, Toggle } from '../../ui/Controls';
import { useDialogs } from '../../ui/Dialogs';
import { Select } from '../../ui/Select';
import { Sheet } from '../../ui/Sheet';

export function TemplateItemSheet({
  open,
  item,
  defaultCategoryId,
  templateId,
  categories,
  luggage,
  onClose,
}: {
  open: boolean;
  item?: TemplateItem;
  defaultCategoryId?: string;
  templateId: string;
  categories: Category[];
  luggage: Luggage[];
  onClose: () => void;
}) {
  const { toast } = useDialogs();
  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState(FALLBACK_CATEGORY_ID);
  const [kind, setKind] = useState<RuleKind>('fixed');
  const [amount, setAmount] = useState(1);
  const [hasMax, setHasMax] = useState(false);
  const [max, setMax] = useState(7);
  const [luggageId, setLuggageId] = useState('');
  const [lastMinute, setLastMinute] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName(item?.name ?? '');
    setCategoryId(item?.categoryId ?? defaultCategoryId ?? FALLBACK_CATEGORY_ID);
    setKind(item?.rule.kind ?? 'fixed');
    setAmount(item?.rule.amount && item.rule.amount >= 1 ? Math.round(item.rule.amount) : 1);
    setHasMax(item?.rule.max != null && item.rule.max > 0);
    setMax(item?.rule.max && item.rule.max > 0 ? item.rule.max : 7);
    setLuggageId(item?.luggageId ?? '');
    setLastMinute(item?.lastMinute ?? false);
  }, [open, item, defaultCategoryId]);

  // Bruchteile (z. B. 0.5 pro Nacht aus den Start-Vorlagen) beibehalten, solange nicht geändert
  const keepFraction = item && item.rule.amount < 1 && item.rule.kind === kind && amount === 1;
  const rule = { kind, amount: keepFraction ? item!.rule.amount : amount, max: hasMax ? max : null };

  const save = async () => {
    if (!name.trim()) return;
    const data = { name, categoryId, rule, luggageId: luggageId || null, lastMinute };
    if (item) await updateTemplateItem(item.id, data);
    else {
      await addTemplateItem(templateId, data);
      toast(`«${name.trim()}» hinzugefügt`);
    }
    onClose();
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={item ? 'Gegenstand bearbeiten' : 'Gegenstand hinzufügen'}
      footer={
        <div className="flex gap-3">
          {item && (
            <Button
              variant="danger"
              icon={<Trash2 size={18} />}
              onClick={async () => {
                await deleteTemplateItem(item.id);
                onClose();
                toast(`«${item.name}» gelöscht`, { action: { label: 'Rückgängig', onClick: () => addTemplateItem(templateId, item) } });
              }}
            >
              Löschen
            </Button>
          )}
          <Button variant="primary" className="flex-1" disabled={!name.trim()} onClick={save}>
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
          <TextInput value={name} onChange={(e) => setName(e.target.value)} autoFocus={!item} placeholder="z. B. Socken" enterKeyHint="done" />
        </Field>
        <Field group label="Mengenregel" hint={`Beispiel: 3 Nächte → ${computeQuantity(rule, 3)} · 7 Nächte → ${computeQuantity(rule, 7)}`}>
          <Segmented
            value={kind}
            onChange={setKind}
            options={[
              { value: 'fixed', label: 'Fix' },
              { value: 'perNight', label: '/ Nacht' },
              { value: 'nightsPlusOne', label: 'Nächte+1' },
              { value: 'perDay', label: '/ Tag' },
            ]}
          />
        </Field>
        {kind !== 'nightsPlusOne' && (
          <Field group label={kind === 'fixed' ? 'Anzahl' : kind === 'perNight' ? 'Anzahl pro Nacht' : 'Anzahl pro Tag'}>
            <Stepper value={keepFraction ? 1 : amount} onChange={setAmount} />
          </Field>
        )}
        {kind !== 'fixed' && (
          <div className="space-y-2">
            <Toggle checked={hasMax} onChange={setHasMax} label="Maximum" description="z. B. Socken höchstens 7 – wird dann gewaschen" />
            {hasMax && <Stepper value={max} onChange={setMax} />}
          </div>
        )}
        <div className="grid grid-cols-2 gap-3">
          <Field label="Kategorie">
            <Select value={categoryId} onChange={setCategoryId} options={categories.map((c) => ({ value: c.id, label: c.name }))} />
          </Field>
          <Field label="Gepäckstück">
            <Select value={luggageId} onChange={setLuggageId} options={[{ value: '', label: '—' }, ...luggage.map((l) => ({ value: l.id, label: l.name }))]} />
          </Field>
        </div>
        <Toggle checked={lastMinute} onChange={setLastMinute} label="Kurz vor Abfahrt" description="Erscheint in der Reise im Bereich «Kurz vor Abfahrt»" />
        <button type="submit" hidden />
      </form>
    </Sheet>
  );
}
