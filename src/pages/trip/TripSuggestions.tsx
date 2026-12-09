import { Lightbulb, Plug, X } from 'lucide-react';
import { addTripItem, dismissSuggestion } from '../../db/repo';
import { FALLBACK_CATEGORY_ID } from '../../db/seed';
import type { Category, Trip, TripItem } from '../../db/types';
import { normalizeName } from '../../logic/normalize';
import { adapterAdvice } from '../../logic/plugs';
import { weatherSuggestions, type WeatherDay } from '../../logic/weather';
import { Card } from '../../ui/Controls';
import { useDialogs } from '../../ui/Dialogs';

interface Suggestion {
  key: string;
  name: string;
  categoryId: string;
  reason: string;
  kind: 'weather' | 'adapter';
}

export function buildTripSuggestions(trip: Trip, items: TripItem[], weatherDays: WeatherDay[] | undefined): Suggestion[] {
  const list: Suggestion[] = (weatherDays ? weatherSuggestions(weatherDays) : []).map((s) => ({ ...s, kind: 'weather' as const }));
  if (trip.destination) {
    const advice = adapterAdvice(trip.destination.countryCode);
    if (advice.needsAdapter && advice.adapterName) {
      list.push({
        key: `adapter:${advice.adapterTypes.join('')}`,
        name: advice.adapterName,
        categoryId: 'cat-elektronik',
        reason: `Steckdosen in ${trip.destination.country}: Typ ${advice.types.join(', ')}`,
        kind: 'adapter',
      });
    }
  }
  const have = new Set(items.map((i) => normalizeName(i.name)));
  return list.filter((s) => !trip.dismissedSuggestions.includes(s.key) && !have.has(normalizeName(s.name)));
}

export function TripSuggestions({
  trip,
  items,
  categories,
  weatherDays,
  limit,
}: {
  trip: Trip;
  items: TripItem[];
  categories: Category[];
  weatherDays?: WeatherDay[];
  limit?: number;
}) {
  const { toast } = useDialogs();
  const all = buildTripSuggestions(trip, items, weatherDays);
  if (all.length === 0) return null;
  const shown = limit ? all.slice(0, limit) : all;
  const validCategory = (id: string) => (categories.some((c) => c.id === id) ? id : (categories.find((c) => c.id === FALLBACK_CATEGORY_ID)?.id ?? categories[0]?.id ?? id));

  return (
    <Card className="mt-3 overflow-hidden border-info/40">
      <div className="flex items-center gap-2 bg-info/10 px-4 py-2.5">
        <Lightbulb size={18} className="text-info" />
        <h2 className="flex-1 text-sm font-semibold">Vorschläge fürs Reiseziel</h2>
        <span className="text-xs text-muted">{all.length}</span>
      </div>
      <ul>
        {shown.map((s) => (
          <li key={s.key} className="flex items-center gap-2 border-t border-line/60 py-2 pr-1 pl-4">
            {s.kind === 'adapter' && <Plug size={16} className="shrink-0 text-muted" />}
            <div className="min-w-0 flex-1">
              <div className="truncate font-medium">{s.name}</div>
              <div className="truncate text-xs text-muted">{s.reason}</div>
            </div>
            <button
              type="button"
              className="min-h-10 shrink-0 rounded-lg bg-accent/15 px-3 text-sm font-semibold text-accent active:bg-accent/25"
              onClick={async () => {
                await addTripItem(trip.id, { name: s.name, quantity: 1, categoryId: validCategory(s.categoryId), luggageId: null, lastMinute: false });
                toast(`«${s.name}» hinzugefügt`);
              }}
            >
              Hinzufügen
            </button>
            <button type="button" aria-label={`${s.name} ausblenden`} className="flex h-11 w-11 shrink-0 items-center justify-center text-muted active:bg-surface-2" onClick={() => dismissSuggestion(trip.id, s.key)}>
              <X size={18} />
            </button>
          </li>
        ))}
      </ul>
      {limit && all.length > limit && <div className="border-t border-line/60 px-4 py-2 text-xs text-muted">+{all.length - limit} weitere im Tab «Reiseziel»</div>}
    </Card>
  );
}
