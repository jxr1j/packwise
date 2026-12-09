/**
 * Schwellenwerte und Gegenstände für wetterbasierte Vorschläge.
 * Vorschläge werden NIE automatisch hinzugefügt – sie erscheinen als Karte mit «Hinzufügen».
 */
export interface SuggestedThing {
  name: string;
  /** ID der Kategorie (Standard-Kategorien aus seed.ts); fehlt sie, wird «Sonstiges» genommen */
  categoryId: string;
}

export const WEATHER_RULES = {
  /** Regenwahrscheinlichkeit an mindestens einem Tag ≥ … % */
  rain: {
    minProbabilityPct: 50,
    items: [
      { name: 'Regenjacke', categoryId: 'cat-kleidung' },
      { name: 'Schirm', categoryId: 'cat-sonstiges' },
    ],
  },
  /** Tiefsttemperatur an mindestens einem Tag < … °C */
  cold: {
    minTempBelowC: 5,
    items: [
      { name: 'Mütze', categoryId: 'cat-kleidung' },
      { name: 'Handschuhe', categoryId: 'cat-kleidung' },
      { name: 'Warme Jacke', categoryId: 'cat-kleidung' },
    ],
  },
  /** Schneefall (Summe/Tag) > … cm oder Schneehöhe > … cm */
  snow: {
    snowfallAboveCm: 0,
    snowDepthAboveCm: 0,
    items: [{ name: 'Winterschuhe', categoryId: 'cat-kleidung' }],
  },
  /** UV-Index-Maximum an mindestens einem Tag ≥ … */
  uv: {
    minUvIndex: 6,
    items: [
      { name: 'Sonnencreme', categoryId: 'cat-hygiene' },
      { name: 'Sonnenbrille', categoryId: 'cat-sonstiges' },
    ],
  },
  /** Höchsttemperatur an mindestens einem Tag > … °C */
  hot: {
    maxTempAboveC: 25,
    items: [{ name: 'Leichte Kleidung', categoryId: 'cat-kleidung' }],
  },
} satisfies Record<string, { items: SuggestedThing[] } & Record<string, unknown>>;

export type WeatherRulesConfig = typeof WEATHER_RULES;
