import type { Place } from '../db/types';
import { parseForecast, type WeatherDay } from '../logic/weather';

/** Open-Meteo Forecast API (frei, ohne Schlüssel): https://open-meteo.com/en/docs */
const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';

export interface WeatherData {
  from: string;
  to: string;
  days: WeatherDay[];
}

export async function fetchWeather(place: Place, from: string, to: string, signal?: AbortSignal): Promise<WeatherData> {
  const params = new URLSearchParams({
    latitude: place.latitude.toFixed(4),
    longitude: place.longitude.toFixed(4),
    daily: 'temperature_2m_max,temperature_2m_min,precipitation_probability_max,snowfall_sum,uv_index_max,sunrise,sunset',
    hourly: 'snow_depth',
    timezone: place.timezone || 'auto',
    start_date: from,
    end_date: to,
  });
  const res = await fetch(`${FORECAST_URL}?${params}`, { signal });
  if (!res.ok) throw new Error(`Wetter nicht verfügbar (${res.status})`);
  return { from, to, days: parseForecast(await res.json()) };
}
