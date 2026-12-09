import { WEATHER_RULES, type WeatherRulesConfig } from '../config/weatherRules';
import { addDays, diffDays, formatShortDate } from './dates';
import { normalizeName } from './normalize';

/** Open-Meteo liefert ca. 16 Tage Vorhersage (heute + 15). */
export const FORECAST_DAYS = 16;

export interface WeatherDay {
  date: string;
  tMin: number | null;
  tMax: number | null;
  precipProbability: number | null;
  snowfallCm: number | null;
  /** Höchste Schneehöhe des Tages (aus Stundenwerten) */
  snowDepthCm: number | null;
  uvMax: number | null;
  /** Lokale Zeit "HH:MM" am Zielort */
  sunrise: string | null;
  sunset: string | null;
}

export type ForecastWindow =
  | { status: 'past' }
  | { status: 'later'; availableFrom: string }
  | { status: 'ok'; from: string; to: string; partial: boolean; restFrom: string | null };

/** Welche Reisetage liegen im Vorhersage-Zeitraum? */
export function forecastWindow(startDate: string, endDate: string, today: string): ForecastWindow {
  const horizon = addDays(today, FORECAST_DAYS - 1);
  if (diffDays(today, endDate) < 0) return { status: 'past' };
  if (diffDays(horizon, startDate) > 0) return { status: 'later', availableFrom: addDays(startDate, -(FORECAST_DAYS - 1)) };
  const from = diffDays(today, startDate) > 0 ? startDate : today;
  const partial = diffDays(horizon, endDate) > 0;
  const to = partial ? horizon : endDate;
  return { status: 'ok', from, to, partial, restFrom: partial ? addDays(endDate, -(FORECAST_DAYS - 1)) : null };
}

const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const clock = (v: unknown): string | null => (typeof v === 'string' && v.length >= 16 ? v.slice(11, 16) : null);

interface ForecastJson {
  daily?: Record<string, unknown[]> & { time?: string[] };
  hourly?: { time?: string[]; snow_depth?: (number | null)[] };
}

/** Antwort der Open-Meteo Forecast API in Tageswerte umwandeln. */
export function parseForecast(json: unknown): WeatherDay[] {
  const { daily, hourly } = (json ?? {}) as ForecastJson;
  const times = daily?.time ?? [];
  const depthByDay = new Map<string, number>();
  hourly?.time?.forEach((t, i) => {
    const v = num(hourly.snow_depth?.[i]);
    if (v === null) return;
    const day = t.slice(0, 10);
    depthByDay.set(day, Math.max(depthByDay.get(day) ?? 0, v));
  });
  return times.map((date, i) => {
    const depthM = depthByDay.get(date);
    return {
      date,
      tMin: num(daily?.temperature_2m_min?.[i]),
      tMax: num(daily?.temperature_2m_max?.[i]),
      precipProbability: num(daily?.precipitation_probability_max?.[i]),
      snowfallCm: num(daily?.snowfall_sum?.[i]),
      snowDepthCm: depthM === undefined ? null : Math.round(depthM * 100),
      uvMax: num(daily?.uv_index_max?.[i]),
      sunrise: clock(daily?.sunrise?.[i]),
      sunset: clock(daily?.sunset?.[i]),
    };
  });
}

export interface WeatherSuggestion {
  /** Stabiler Schlüssel zum Wegklicken, z. B. "weather:regenjacke" */
  key: string;
  name: string;
  categoryId: string;
  reason: string;
}

const dayList = (days: WeatherDay[]) => {
  const labels = days.slice(0, 3).map((d) => formatShortDate(d.date));
  return days.length > 3 ? `${labels.join(', ')} …` : labels.join(', ');
};

const round = (n: number) => Math.round(n);

/** Vorschläge aus den Wetterdaten ableiten (Schwellen aus config/weatherRules.ts). */
export function weatherSuggestions(days: WeatherDay[], rules: WeatherRulesConfig = WEATHER_RULES): WeatherSuggestion[] {
  const out: WeatherSuggestion[] = [];
  const add = (items: { name: string; categoryId: string }[], reason: string) => {
    for (const it of items) {
      const key = `weather:${normalizeName(it.name)}`;
      if (!out.some((o) => o.key === key)) out.push({ key, name: it.name, categoryId: it.categoryId, reason });
    }
  };

  const rainy = days.filter((d) => d.precipProbability !== null && d.precipProbability >= rules.rain.minProbabilityPct);
  if (rainy.length) add(rules.rain.items, `Regen bis ${Math.max(...rainy.map((d) => d.precipProbability!))} % (${dayList(rainy)})`);

  const cold = days.filter((d) => d.tMin !== null && d.tMin < rules.cold.minTempBelowC);
  if (cold.length) add(rules.cold.items, `Tiefstwerte bis ${round(Math.min(...cold.map((d) => d.tMin!)))} °C`);

  const snowfall = days.filter((d) => d.snowfallCm !== null && d.snowfallCm > rules.snow.snowfallAboveCm);
  const snowDepth = days.filter((d) => d.snowDepthCm !== null && d.snowDepthCm > rules.snow.snowDepthAboveCm);
  if (snowfall.length || snowDepth.length) {
    const parts: string[] = [];
    if (snowfall.length) parts.push(`Schneefall (${dayList(snowfall)})`);
    if (snowDepth.length) parts.push(`Schneehöhe bis ${Math.max(...snowDepth.map((d) => d.snowDepthCm!))} cm`);
    add(rules.snow.items, parts.join(' · '));
  }

  const sunny = days.filter((d) => d.uvMax !== null && d.uvMax >= rules.uv.minUvIndex);
  if (sunny.length) add(rules.uv.items, `UV-Index bis ${round(Math.max(...sunny.map((d) => d.uvMax!)))}`);

  const hot = days.filter((d) => d.tMax !== null && d.tMax > rules.hot.maxTempAboveC);
  if (hot.length) add(rules.hot.items, `Höchstwerte bis ${round(Math.max(...hot.map((d) => d.tMax!)))} °C`);

  return out;
}
