import { describe, expect, it } from 'vitest';
import { addDays, formatNightsDays, isValidISODate, tripDays, tripLength, tripTiming } from './dates';

describe('tripLength', () => {
  it('zählt Nächte zwischen Hin- und Rückreise, Tage = Nächte + 1', () => {
    expect(tripLength('2026-12-11', '2026-12-13')).toEqual({ nights: 2, days: 3 });
  });

  it('Tagesausflug: 0 Nächte, 1 Tag', () => {
    expect(tripLength('2026-12-11', '2026-12-11')).toEqual({ nights: 0, days: 1 });
  });

  it('über Monats- und Jahreswechsel', () => {
    expect(tripLength('2026-12-28', '2027-01-04')).toEqual({ nights: 7, days: 8 });
    expect(tripLength('2028-02-27', '2028-03-01')).toEqual({ nights: 3, days: 4 }); // Schaltjahr
  });

  it('ist unabhängig von der Sommerzeit-Umstellung', () => {
    expect(tripLength('2026-03-28', '2026-03-30')).toEqual({ nights: 2, days: 3 });
    expect(tripLength('2026-10-24', '2026-10-26')).toEqual({ nights: 2, days: 3 });
  });

  it('Rückreise vor Hinreise oder ungültiges Datum → null', () => {
    expect(tripLength('2026-12-13', '2026-12-11')).toBeNull();
    expect(tripLength('', '2026-12-11')).toBeNull();
    expect(tripLength('2026-02-30', '2026-03-02')).toBeNull();
  });
});

describe('Hilfsfunktionen', () => {
  it('addDays und tripDays', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(tripDays('2026-12-30', '2027-01-01')).toEqual(['2026-12-30', '2026-12-31', '2027-01-01']);
  });

  it('isValidISODate', () => {
    expect(isValidISODate('2026-12-09')).toBe(true);
    expect(isValidISODate('2026-13-01')).toBe(false);
  });

  it('formatNightsDays mit Einzahl/Mehrzahl', () => {
    expect(formatNightsDays({ nights: 1, days: 2 })).toBe('1 Nacht · 2 Tage');
    expect(formatNightsDays({ nights: 0, days: 1 })).toBe('0 Nächte · 1 Tag');
  });

  it('tripTiming', () => {
    expect(tripTiming('2026-12-20', '2026-12-22', '2026-12-09')).toBe('in 11 Tagen');
    expect(tripTiming('2026-12-10', '2026-12-12', '2026-12-09')).toBe('morgen');
    expect(tripTiming('2026-12-08', '2026-12-12', '2026-12-09')).toBe('unterwegs');
    expect(tripTiming('2026-12-01', '2026-12-05', '2026-12-09')).toBe('vorbei');
  });
});
