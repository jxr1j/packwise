import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useRef, useState } from 'react';
import { db } from '../db/db';
import type { CacheEntry, Trip } from '../db/types';
import { currencyForCountry, HOME_CURRENCY, isRateSupported } from '../logic/currency';
import { todayISO } from '../logic/dates';
import { forecastWindow } from '../logic/weather';
import { fetchRate, type RateData } from '../services/rates';
import { fetchWeather, type WeatherData } from '../services/weather';
import { useOnline } from './data';

const WEATHER_MAX_AGE = 3 * 60 * 60 * 1000;
const RATE_MAX_AGE = 12 * 60 * 60 * 1000;

export interface SyncState {
  loading: boolean;
  error: string | null;
  refresh: () => void;
}

/**
 * Lädt Online-Daten (Wetter/Kurs), wenn sie fehlen, veraltet sind oder sich die Parameter
 * geändert haben, und speichert sie im Cache. Offline bleibt der letzte Stand sichtbar.
 */
function useCachedSync<T>(key: string | null, params: string | null, maxAge: number, load: (signal: AbortSignal) => Promise<T>) {
  const online = useOnline();
  const entry = useLiveQuery(() => (key ? db.cache.get(key) : undefined), [key]) as CacheEntry<T> | undefined;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const loadRef = useRef(load);
  loadRef.current = load;
  const checked = useRef<string | null>(null);

  useEffect(() => {
    if (!key || !params || !online) return;
    const marker = `${key}|${params}|${tick}`;
    if (checked.current === marker) return;
    let cancelled = false;
    const ctrl = new AbortController();
    (async () => {
      const current = await db.cache.get(key);
      const fresh = current && current.params === params && Date.now() - current.fetchedAt < maxAge;
      checked.current = marker;
      if (fresh && tick === 0) return;
      setLoading(true);
      setError(null);
      try {
        const data = await loadRef.current(ctrl.signal);
        if (!cancelled) await db.cache.put({ key, data, params, fetchedAt: Date.now() });
      } catch (e) {
        if (!cancelled && !ctrl.signal.aborted) setError(e instanceof Error ? e.message : 'Laden fehlgeschlagen');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
      ctrl.abort();
    };
  }, [key, params, online, maxAge, tick]);

  return { entry, loading, error, online, refresh: () => setTick((t) => t + 1) };
}

export function useWeather(trip: Trip | null | undefined) {
  const place = trip?.destination ?? null;
  const win = trip ? forecastWindow(trip.startDate, trip.endDate, todayISO()) : null;
  const params = place && win?.status === 'ok' ? `${place.latitude.toFixed(3)},${place.longitude.toFixed(3)},${place.timezone},${win.from},${win.to}` : null;
  const sync = useCachedSync<WeatherData>(trip ? `weather:${trip.id}` : null, params, WEATHER_MAX_AGE, (signal) => fetchWeather(place!, (win as { from: string }).from, (win as { to: string }).to, signal));
  // Gecachte Daten nur zeigen, wenn sie zum aktuellen Ort passen
  const placeKey = place ? `${place.latitude.toFixed(3)},${place.longitude.toFixed(3)}` : null;
  const valid = sync.entry && placeKey && sync.entry.params?.startsWith(placeKey) ? sync.entry : undefined;
  return { ...sync, entry: valid, window: win };
}

export function useRate(countryCode: string | null | undefined) {
  const currency = countryCode ? currencyForCountry(countryCode) : null;
  const supported = !!currency && currency !== HOME_CURRENCY && isRateSupported(currency);
  const sync = useCachedSync<RateData | null>(supported ? `fx:${currency}` : null, supported ? currency : null, RATE_MAX_AGE, (signal) => fetchRate(currency!, signal));
  return { ...sync, currency, supported };
}
