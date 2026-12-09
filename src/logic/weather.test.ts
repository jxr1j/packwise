import { describe, expect, it } from 'vitest';
import { forecastWindow, parseForecast, weatherSuggestions, type WeatherDay } from './weather';

const day = (over: Partial<WeatherDay> = {}): WeatherDay => ({
  date: '2026-12-20',
  tMin: 8,
  tMax: 18,
  precipProbability: 10,
  snowfallCm: 0,
  snowDepthCm: 0,
  uvMax: 2,
  sunrise: '08:00',
  sunset: '17:00',
  ...over,
});
const names = (days: WeatherDay[]) => weatherSuggestions(days).map((s) => s.name);

describe('weatherSuggestions', () => {
  it('mildes Wetter: keine Vorschläge', () => {
    expect(names([day()])).toEqual([]);
  });

  it('Regen ≥ 50 % → Regenjacke und Schirm (Grenzwert inklusive)', () => {
    expect(names([day({ precipProbability: 50 })])).toEqual(['Regenjacke', 'Schirm']);
    expect(names([day({ precipProbability: 49 })])).toEqual([]);
    expect(weatherSuggestions([day({ precipProbability: 80 })])[0].reason).toMatch(/80 %/);
  });

  it('Min < 5 °C → Mütze, Handschuhe, warme Jacke (5 °C selbst noch nicht)', () => {
    expect(names([day({ tMin: 4.9 })])).toEqual(['Mütze', 'Handschuhe', 'Warme Jacke']);
    expect(names([day({ tMin: 5 })])).toEqual([]);
  });

  it('Schneefall oder Schneehöhe → Winterschuhe', () => {
    expect(names([day({ snowfallCm: 2 })])).toEqual(['Winterschuhe']);
    expect(names([day({ snowDepthCm: 40 })])).toEqual(['Winterschuhe']);
    expect(weatherSuggestions([day({ snowDepthCm: 40 })])[0].reason).toMatch(/40 cm/);
  });

  it('UV ≥ 6 → Sonnencreme und Sonnenbrille', () => {
    expect(names([day({ uvMax: 6 })])).toEqual(['Sonnencreme', 'Sonnenbrille']);
    expect(names([day({ uvMax: 5.9 })])).toEqual([]);
  });

  it('Max > 25 °C → leichte Kleidung (25 °C selbst noch nicht)', () => {
    expect(names([day({ tMax: 25.1 })])).toEqual(['Leichte Kleidung']);
    expect(names([day({ tMax: 25 })])).toEqual([]);
  });

  it('kombiniert mehrere Tage, fehlende Werte werden ignoriert', () => {
    const s = names([day({ tMin: -6, snowfallCm: 10 }), day({ date: '2026-12-21', uvMax: 7, precipProbability: null, tMin: null })]);
    expect(s).toEqual(['Mütze', 'Handschuhe', 'Warme Jacke', 'Winterschuhe', 'Sonnencreme', 'Sonnenbrille']);
  });
});

describe('forecastWindow (16 Tage)', () => {
  const today = '2026-12-09';
  it('Reise innerhalb der Vorhersage', () => {
    expect(forecastWindow('2026-12-12', '2026-12-14', today)).toEqual({ status: 'ok', from: '2026-12-12', to: '2026-12-14', partial: false, restFrom: null });
  });
  it('Reise zu weit weg → «Wetter verfügbar ab»', () => {
    expect(forecastWindow('2027-01-10', '2027-01-17', today)).toEqual({ status: 'later', availableFrom: '2026-12-26' });
  });
  it('letzter Vorhersagetag ist heute + 15', () => {
    expect(forecastWindow('2026-12-24', '2026-12-24', today).status).toBe('ok');
    expect(forecastWindow('2026-12-25', '2026-12-25', today).status).toBe('later');
  });
  it('teilweise in der Vorhersage', () => {
    expect(forecastWindow('2026-12-20', '2026-12-30', today)).toEqual({ status: 'ok', from: '2026-12-20', to: '2026-12-24', partial: true, restFrom: '2026-12-15' });
  });
  it('laufende Reise ab heute, vergangene Reise', () => {
    expect(forecastWindow('2026-12-05', '2026-12-11', today)).toMatchObject({ status: 'ok', from: '2026-12-09', to: '2026-12-11' });
    expect(forecastWindow('2026-12-01', '2026-12-08', today)).toEqual({ status: 'past' });
  });
});

describe('parseForecast', () => {
  it('liest Tageswerte und die höchste Schneehöhe pro Tag (m → cm)', () => {
    const days = parseForecast({
      daily: {
        time: ['2026-12-20', '2026-12-21'],
        temperature_2m_min: [-4.2, -6],
        temperature_2m_max: [2.1, 0.5],
        precipitation_probability_max: [60, 10],
        snowfall_sum: [3.5, 0],
        uv_index_max: [1.5, 2],
        sunrise: ['2026-12-20T08:05', '2026-12-21T08:06'],
        sunset: ['2026-12-20T16:41', '2026-12-21T16:41'],
      },
      hourly: { time: ['2026-12-20T00:00', '2026-12-20T12:00', '2026-12-21T00:00'], snow_depth: [0.42, 0.45, null] },
    });
    expect(days[0]).toEqual({
      date: '2026-12-20',
      tMin: -4.2,
      tMax: 2.1,
      precipProbability: 60,
      snowfallCm: 3.5,
      snowDepthCm: 45,
      uvMax: 1.5,
      sunrise: '08:05',
      sunset: '16:41',
    });
    expect(days[1].snowDepthCm).toBeNull();
  });

  it('leere/fehlerhafte Antwort → keine Tage', () => {
    expect(parseForecast(null)).toEqual([]);
    expect(parseForecast({})).toEqual([]);
  });
});
