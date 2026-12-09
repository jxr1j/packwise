import { useLiveQuery } from 'dexie-react-hooks';
import { Check } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { db } from '../db/db';
import { createTrip } from '../db/repo';
import type { Place } from '../db/types';
import { useTemplates } from '../hooks/data';
import { addDays, formatNightsDays, todayISO, tripLength } from '../logic/dates';
import { mergeTemplateItems } from '../logic/merge';
import { normalizeName } from '../logic/normalize';
import { Button } from '../ui/Button';
import { Chip, Field, TextInput } from '../ui/Controls';
import { Header } from '../ui/Header';
import { PlaceSearch } from '../ui/PlaceSearch';

export function NewTripPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const fromId = params.get('from');
  const templates = useTemplates();
  const source = useLiveQuery(async () => {
    if (!fromId) return null;
    const trip = await db.trips.get(fromId);
    const items = await db.tripItems.where('tripId').equals(fromId).toArray();
    return trip ? { trip, items } : null;
  }, [fromId]);
  const allTemplateItems = useLiveQuery(() => db.templateItems.toArray(), []);

  const today = todayISO();
  const [name, setName] = useState('');
  const [destination, setDestination] = useState<Place | null>(null);
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(addDays(today, 2));
  const [selected, setSelected] = useState<string[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [prefilled, setPrefilled] = useState(false);

  // Beim Duplizieren: Name/Ziel übernehmen (einmalig)
  if (source && !prefilled) {
    setPrefilled(true);
    setName(source.trip.name);
    setDestination(source.trip.destination);
  }

  const selectedIds = selected ?? (fromId ? [] : templates?.filter((t) => t.id === 'tpl-basics').map((t) => t.id) ?? []);
  const len = tripLength(startDate, endDate);

  const preview = useMemo(() => {
    if (!allTemplateItems || !len) return 0;
    const sources = selectedIds.flatMap((tid) =>
      allTemplateItems
        .filter((i) => i.templateId === tid)
        .map((i) => ({ templateId: tid, name: i.name, categoryId: i.categoryId, rule: i.rule, luggageId: i.luggageId, lastMinute: i.lastMinute })),
    );
    const merged = mergeTemplateItems(sources, len.nights);
    if (!source) return merged.length;
    const keys = new Set(source.items.map((i) => normalizeName(i.name)));
    return source.items.length + merged.filter((m) => !keys.has(normalizeName(m.name))).length;
  }, [allTemplateItems, selectedIds, len, source]);

  const toggle = (id: string) => setSelected(selectedIds.includes(id) ? selectedIds.filter((x) => x !== id) : [...selectedIds, id]);
  const valid = !!len;

  const submit = async () => {
    if (!valid || busy) return;
    setBusy(true);
    const id = await createTrip({
      name: name.trim() || (destination ? destination.name : 'Reise'),
      destination,
      startDate,
      endDate,
      templateIds: selectedIds,
      copyFromTripId: fromId,
    });
    navigate(`/trip/${id}`, { replace: true });
  };

  return (
    <div className="pb-32">
      <Header title={fromId ? 'Reise duplizieren' : 'Neue Reise'} back="/" />
      <form
        className="space-y-5 px-4 pt-4"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <Field label="Name">
          <TextInput value={name} onChange={(e) => setName(e.target.value)} placeholder={destination ? destination.name : 'z. B. Skiferien Arosa'} enterKeyHint="next" />
        </Field>
        <Field label="Reiseziel" group>
          <PlaceSearch value={destination} onChange={setDestination} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Hinreise">
            <TextInput
              type="date"
              value={startDate}
              onChange={(e) => {
                const v = e.target.value;
                setStartDate(v);
                if (v && endDate && v > endDate) setEndDate(v);
              }}
            />
          </Field>
          <Field label="Rückreise">
            <TextInput type="date" value={endDate} min={startDate} onChange={(e) => setEndDate(e.target.value)} />
          </Field>
        </div>
        <p className={len ? 'text-sm text-muted' : 'text-sm text-danger'}>{len ? formatNightsDays(len) : 'Die Rückreise muss nach der Hinreise liegen.'}</p>

        {source && (
          <div className="rounded-xl border border-line bg-surface p-3 text-sm">
            {source.items.length} Gegenstände aus «{source.trip.name}» werden übernommen (Häkchen zurückgesetzt, Mengen neu berechnet).
          </div>
        )}

        <Field label={source ? 'Zusätzliche Vorlagen' : 'Vorlagen kombinieren'} group>
          <div className="flex flex-wrap gap-2">
            {templates?.map((t) => (
              <Chip key={t.id} active={selectedIds.includes(t.id)} onClick={() => toggle(t.id)}>
                {selectedIds.includes(t.id) && <Check size={14} className="-ml-1 mr-1 inline" />}
                {t.name}
              </Chip>
            ))}
          </div>
        </Field>

        <div className="pb-safe-bar fixed inset-x-0 bottom-0 z-30 border-t border-line bg-bg/95 px-4 pt-3 backdrop-blur">
          <div className="mx-auto max-w-xl">
            <Button variant="primary" type="submit" className="w-full" disabled={!valid || busy}>
              Reise erstellen · {preview} Gegenstände
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
