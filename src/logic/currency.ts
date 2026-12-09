import countryToCurrency from 'country-to-currency';

export const HOME_CURRENCY = 'CHF';

/**
 * Von der Frankfurter API (EZB-Referenzkurse) unterstützte Währungen.
 * https://frankfurter.dev – Liste: /v1/currencies
 */
export const FRANKFURTER_CURRENCIES = new Set([
  'AUD', 'BGN', 'BRL', 'CAD', 'CHF', 'CNY', 'CZK', 'DKK', 'EUR', 'GBP', 'HKD', 'HUF', 'IDR', 'ILS', 'INR', 'ISK',
  'JPY', 'KRW', 'MXN', 'MYR', 'NOK', 'NZD', 'PHP', 'PLN', 'RON', 'SEK', 'SGD', 'THB', 'TRY', 'USD', 'ZAR',
]);

/** Landeswährung (ISO 4217) aus dem Ländercode – statische Tabelle aus «country-to-currency». */
export function currencyForCountry(countryCode: string): string | null {
  const map = countryToCurrency as Record<string, string>;
  return map[countryCode.toUpperCase()] ?? null;
}

let names: Intl.DisplayNames | null = null;
export function currencyName(code: string): string {
  try {
    names ??= new Intl.DisplayNames(['de-CH', 'de'], { type: 'currency' });
    return names.of(code) ?? code;
  } catch {
    return code;
  }
}

export function isRateSupported(code: string): boolean {
  return FRANKFURTER_CURRENCIES.has(code.toUpperCase());
}

/** rate = Einheiten Fremdwährung pro 1 CHF */
export function fromChf(amountChf: number, rate: number): number {
  return amountChf * rate;
}

export function toChf(amountForeign: number, rate: number): number {
  return rate > 0 ? amountForeign / rate : Number.NaN;
}

/** Betrag aus Benutzereingabe lesen: "12,50", "1'234.5", " 3 " → Zahl; ungültig → null */
export function parseAmount(input: string): number | null {
  const s = input.trim().replace(/['’\s]/g, '');
  if (!s) return null;
  // Punkt und Komma gemischt ist mehrdeutig (1.234,5 vs. 1,234.5) → ablehnen
  if (s.includes('.') && s.includes(',')) return null;
  const normalized = s.replace(',', '.');
  if (!/^-?\d*\.?\d+$/.test(normalized) && !/^-?\d+\.?$/.test(normalized)) return null;
  const n = Number(normalized);
  return Number.isFinite(n) ? n : null;
}

/** Für Eingabefelder: auf 2 Stellen, ohne Tausender-Trennzeichen */
export function formatInput(n: number): string {
  if (!Number.isFinite(n)) return '';
  return (Math.round(n * 100) / 100).toString();
}

export function formatMoney(n: number, currency: string): string {
  try {
    return new Intl.NumberFormat('de-CH', { style: 'currency', currency }).format(n);
  } catch {
    return `${n.toFixed(2)} ${currency}`;
  }
}

export function formatRate(rate: number): string {
  return rate >= 100 ? rate.toFixed(2) : rate >= 1 ? rate.toFixed(4) : rate.toPrecision(4);
}
