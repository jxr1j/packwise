import type { Place } from '../db/types';

/** Open-Meteo Geocoding API (frei, ohne Schlüssel): https://open-meteo.com/en/docs/geocoding-api */
const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';

interface GeoResult {
  name?: string;
  admin1?: string;
  country?: string;
  country_code?: string;
  latitude?: number;
  longitude?: number;
  timezone?: string;
}

export function parseGeocoding(json: unknown): Place[] {
  const results = (json as { results?: GeoResult[] } | null)?.results ?? [];
  return results
    .filter((r) => r.name && typeof r.latitude === 'number' && typeof r.longitude === 'number')
    .map((r) => ({
      name: r.name!,
      admin1: r.admin1 || undefined,
      country: r.country ?? '',
      countryCode: (r.country_code ?? '').toUpperCase(),
      latitude: r.latitude!,
      longitude: r.longitude!,
      timezone: r.timezone || 'UTC',
    }));
}

export async function searchPlaces(query: string, signal?: AbortSignal): Promise<Place[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  const url = `${GEOCODING_URL}?name=${encodeURIComponent(q)}&count=8&language=de&format=json`;
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`Ortssuche fehlgeschlagen (${res.status})`);
  return parseGeocoding(await res.json());
}
