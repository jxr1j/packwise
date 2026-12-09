import { Loader2, MapPin, Search, WifiOff, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { Place } from '../db/types';
import { useOnline } from '../hooks/data';
import { flagEmoji } from '../logic/flag';
import { searchPlaces } from '../services/geocoding';
import { IconButton } from './Button';
import { TextInput } from './Controls';

export function placeLabel(p: Place): string {
  return [p.name, p.admin1 && p.admin1 !== p.name ? p.admin1 : null, p.country].filter(Boolean).join(', ');
}

export function PlaceSearch({ value, onChange }: { value: Place | null; onChange: (p: Place | null) => void }) {
  const online = useOnline();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Place[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (value || query.trim().length < 2 || !online) {
      setResults([]);
      return;
    }
    const ctrl = new AbortController();
    const t = window.setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        setResults(await searchPlaces(query, ctrl.signal));
      } catch (e) {
        if (!ctrl.signal.aborted) setError('Ortssuche nicht erreichbar.');
      } finally {
        if (!ctrl.signal.aborted) setLoading(false);
      }
    }, 300);
    return () => {
      ctrl.abort();
      window.clearTimeout(t);
    };
  }, [query, value, online]);

  if (value) {
    return (
      <div className="flex min-h-12 items-center gap-3 rounded-xl border border-accent/50 bg-accent/10 pl-3">
        <span className="text-xl">{flagEmoji(value.countryCode) || <MapPin size={18} />}</span>
        <span className="min-w-0 flex-1 truncate">{placeLabel(value)}</span>
        <IconButton label="Reiseziel entfernen" onClick={() => onChange(null)}>
          <X size={20} />
        </IconButton>
      </div>
    );
  }

  return (
    <div>
      <div className="relative">
        <Search size={18} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
        <TextInput
          className="pl-10"
          placeholder={online ? 'Ort suchen, z. B. Zermatt' : 'Offline – Ortssuche nicht verfügbar'}
          value={query}
          disabled={!online}
          onChange={(e) => setQuery(e.target.value)}
          autoComplete="off"
          enterKeyHint="search"
        />
        {loading && <Loader2 size={18} className="absolute top-1/2 right-3 -translate-y-1/2 animate-spin text-muted" />}
      </div>
      {!online && (
        <p className="mt-1.5 flex items-center gap-1.5 text-xs text-muted">
          <WifiOff size={14} /> Das Reiseziel kannst du später festlegen.
        </p>
      )}
      {error && <p className="mt-1.5 text-xs text-danger">{error}</p>}
      {results.length > 0 && (
        <ul className="mt-2 overflow-hidden rounded-xl border border-line bg-surface-2">
          {results.map((p, i) => (
            <li key={`${p.latitude},${p.longitude},${i}`} className="border-b border-line last:border-0">
              <button
                type="button"
                className="flex min-h-14 w-full items-center gap-3 px-3 text-left active:bg-line"
                onClick={() => {
                  onChange(p);
                  setQuery('');
                }}
              >
                <span className="text-xl">{flagEmoji(p.countryCode)}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{p.name}</span>
                  <span className="block truncate text-xs text-muted">{[p.admin1, p.country].filter(Boolean).join(', ')}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {!loading && !error && online && query.trim().length >= 2 && results.length === 0 && (
        <p className="mt-1.5 text-xs text-muted">Kein Ort gefunden.</p>
      )}
    </div>
  );
}
