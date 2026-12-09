/** Datums-Hilfen. Reisedaten sind lokale Kalendertage als ISO-Strings (YYYY-MM-DD). */

const DAY_MS = 86_400_000;

function parseISO(iso: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return Number.NaN;
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

export function isValidISODate(iso: string): boolean {
  const t = parseISO(iso);
  if (Number.isNaN(t)) return false;
  return toISODateUTC(new Date(t)) === iso;
}

function toISODateUTC(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/** Heutiges Datum in lokaler Zeit als ISO-String. */
export function todayISO(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(iso: string, days: number): string {
  return toISODateUTC(new Date(parseISO(iso) + days * DAY_MS));
}

/** Differenz in Kalendertagen (b − a). */
export function diffDays(a: string, b: string): number {
  return Math.round((parseISO(b) - parseISO(a)) / DAY_MS);
}

export interface TripLength {
  nights: number;
  days: number;
}

/**
 * Nächte = Kalendertage zwischen Hin- und Rückreise, Tage = Nächte + 1.
 * Gibt null zurück, wenn ein Datum fehlt/ungültig ist oder die Rückreise vor der Hinreise liegt.
 */
export function tripLength(startDate: string, endDate: string): TripLength | null {
  if (!isValidISODate(startDate) || !isValidISODate(endDate)) return null;
  const nights = diffDays(startDate, endDate);
  if (nights < 0) return null;
  return { nights, days: nights + 1 };
}

/** Alle Reisetage (inklusive Hin- und Rückreisetag). */
export function tripDays(startDate: string, endDate: string): string[] {
  const len = tripLength(startDate, endDate);
  if (!len) return [];
  return Array.from({ length: len.days }, (_, i) => addDays(startDate, i));
}

export function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

export function formatNightsDays(len: TripLength): string {
  return `${plural(len.nights, 'Nacht', 'Nächte')} · ${plural(len.days, 'Tag', 'Tage')}`;
}

const dateFmt = new Intl.DateTimeFormat('de-CH', { timeZone: 'UTC', day: '2-digit', month: '2-digit', year: 'numeric' });
const shortFmt = new Intl.DateTimeFormat('de-CH', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'numeric' });
const weekdayFmt = new Intl.DateTimeFormat('de-CH', { timeZone: 'UTC', weekday: 'short' });

export function formatDate(iso: string): string {
  const t = parseISO(iso);
  return Number.isNaN(t) ? iso : dateFmt.format(t);
}

/** z. B. "Sa, 12.12." */
export function formatShortDate(iso: string): string {
  const t = parseISO(iso);
  return Number.isNaN(t) ? iso : shortFmt.format(t);
}

export function formatWeekday(iso: string): string {
  const t = parseISO(iso);
  return Number.isNaN(t) ? '' : weekdayFmt.format(t);
}

export function formatRange(start: string, end: string): string {
  if (start === end) return formatDate(start);
  const s = formatDate(start);
  const e = formatDate(end);
  // gleiches Jahr → Jahr beim Start weglassen
  if (s.slice(-4) === e.slice(-4)) return `${s.slice(0, -4)} – ${e}`;
  return `${s} – ${e}`;
}

/** "Stand: 09.12.2026, 18:20" */
export function formatTimestamp(ms: number): string {
  return new Intl.DateTimeFormat('de-CH', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(ms);
}

/** Relative Beschreibung einer Reise aus Sicht von heute. */
export function tripTiming(startDate: string, endDate: string, today: string = todayISO()): string {
  const toStart = diffDays(today, startDate);
  const toEnd = diffDays(today, endDate);
  if (toStart > 1) return `in ${toStart} Tagen`;
  if (toStart === 1) return 'morgen';
  if (toStart === 0) return 'heute';
  if (toEnd >= 0) return 'unterwegs';
  return 'vorbei';
}
