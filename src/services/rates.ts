import { HOME_CURRENCY } from '../logic/currency';

/**
 * Frankfurter API – Referenzkurse der Europäischen Zentralbank, ohne Schlüssel.
 * https://frankfurter.dev
 */
const ENDPOINTS = [
  (cur: string) => `https://api.frankfurter.dev/v1/latest?base=${HOME_CURRENCY}&symbols=${cur}`,
  (cur: string) => `https://api.frankfurter.app/latest?from=${HOME_CURRENCY}&to=${cur}`,
];

export interface RateData {
  currency: string;
  /** Einheiten Fremdwährung pro 1 CHF */
  rate: number;
  /** Datum des EZB-Referenzkurses */
  date: string;
}

export function parseRate(json: unknown, currency: string): RateData | null {
  const j = json as { rates?: Record<string, unknown>; date?: unknown } | null;
  const rate = j?.rates?.[currency];
  if (typeof rate !== 'number' || !(rate > 0)) return null;
  return { currency, rate, date: typeof j?.date === 'string' ? j.date : '' };
}

export async function fetchRate(currency: string, signal?: AbortSignal): Promise<RateData | null> {
  let lastError: unknown = null;
  for (const url of ENDPOINTS) {
    try {
      const res = await fetch(url(currency), { signal });
      if (res.status === 404 || res.status === 422) return null; // Währung nicht unterstützt
      if (!res.ok) throw new Error(`Kurs nicht verfügbar (${res.status})`);
      return parseRate(await res.json(), currency);
    } catch (e) {
      if (signal?.aborted) throw e;
      lastError = e;
    }
  }
  throw lastError ?? new Error('Kurs nicht verfügbar');
}
