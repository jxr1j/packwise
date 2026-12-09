export const HOME_TIMEZONE = 'Europe/Zurich';

/** UTC-Offset einer Zeitzone zu einem Zeitpunkt in Minuten (z. B. Asia/Kolkata → 330). */
export function tzOffsetMinutes(timeZone: string, at: Date): number {
  try {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'longOffset' }).formatToParts(at);
    const name = parts.find((p) => p.type === 'timeZoneName')?.value ?? 'GMT';
    const m = /GMT([+-−])(\d{1,2})(?::?(\d{2}))?/.exec(name);
    if (!m) return 0;
    const sign = m[1] === '+' ? 1 : -1;
    return sign * (Number(m[2]) * 60 + Number(m[3] ?? 0));
  } catch {
    return 0;
  }
}

/** Zeitverschiebung des Ziels gegenüber der Schweiz in Minuten (positiv = Ziel ist voraus). */
export function offsetToHome(timeZone: string, at: Date, home = HOME_TIMEZONE): number {
  return tzOffsetMinutes(timeZone, at) - tzOffsetMinutes(home, at);
}

export function formatOffset(minutes: number): string {
  if (minutes === 0) return 'Keine Zeitverschiebung';
  const sign = minutes > 0 ? '+' : '−';
  const abs = Math.abs(minutes);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  return `${sign}${h} h${m ? ` ${m} min` : ''}`;
}

export function formatClock(at: Date, timeZone: string): string {
  try {
    return new Intl.DateTimeFormat('de-CH', { timeZone, hour: '2-digit', minute: '2-digit' }).format(at);
  } catch {
    return '';
  }
}

/** Mittag (UTC) eines ISO-Datums – stabiler Zeitpunkt für Offset-Berechnungen pro Tag. */
export function middayUTC(iso: string): Date {
  return new Date(`${iso}T12:00:00Z`);
}
