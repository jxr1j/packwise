/**
 * Sonnenauf- und -untergang (Sunrise equation, Genauigkeit ±1–2 min).
 * Wird verwendet, wenn (noch) keine Wetterdaten vorliegen.
 */
export interface SunTimes {
  sunrise: Date | null;
  sunset: Date | null;
  /** Polartag (Sonne geht nicht unter) oder Polarnacht (geht nicht auf) */
  polar?: 'day' | 'night';
}

const rad = Math.PI / 180;
const J2000 = 2451545.0;

const fromJulian = (j: number) => new Date((j - 2440587.5) * 86_400_000);

export function sunTimes(isoDate: string, latitude: number, longitude: number): SunTimes {
  const noonUtc = Date.parse(`${isoDate}T12:00:00Z`);
  const jDate = noonUtc / 86_400_000 + 2440587.5;
  const n = Math.round(jDate - J2000);
  const jStar = n - longitude / 360;
  const M = (357.5291 + 0.98560028 * jStar) % 360;
  const C = 1.9148 * Math.sin(M * rad) + 0.02 * Math.sin(2 * M * rad) + 0.0003 * Math.sin(3 * M * rad);
  const lambda = (M + C + 180 + 102.9372) % 360;
  const jTransit = J2000 + jStar + 0.0053 * Math.sin(M * rad) - 0.0069 * Math.sin(2 * lambda * rad);
  const sinDecl = Math.sin(lambda * rad) * Math.sin(23.4397 * rad);
  const cosDecl = Math.cos(Math.asin(sinDecl));
  const cosOmega = (Math.sin(-0.833 * rad) - Math.sin(latitude * rad) * sinDecl) / (Math.cos(latitude * rad) * cosDecl);
  if (cosOmega > 1) return { sunrise: null, sunset: null, polar: 'night' };
  if (cosOmega < -1) return { sunrise: null, sunset: null, polar: 'day' };
  const omega = Math.acos(cosOmega) / rad;
  return { sunrise: fromJulian(jTransit - omega / 360), sunset: fromJulian(jTransit + omega / 360) };
}
