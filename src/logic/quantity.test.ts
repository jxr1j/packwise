import { describe, expect, it } from 'vitest';
import { computeMaxQuantity, computeQuantity, describeRule } from './quantity';

describe('computeQuantity', () => {
  it('fix', () => {
    expect(computeQuantity({ kind: 'fixed', amount: 1 }, 5)).toBe(1);
    expect(computeQuantity({ kind: 'fixed', amount: 2 }, 0)).toBe(2);
  });

  it('pro Nacht', () => {
    expect(computeQuantity({ kind: 'perNight', amount: 1 }, 4)).toBe(4);
    expect(computeQuantity({ kind: 'perNight', amount: 2 }, 3)).toBe(6);
  });

  it('Nächte + 1', () => {
    expect(computeQuantity({ kind: 'nightsPlusOne', amount: 1 }, 4)).toBe(5);
    expect(computeQuantity({ kind: 'nightsPlusOne', amount: 1 }, 0)).toBe(1);
  });

  it('pro Tag (Tage = Nächte + 1)', () => {
    expect(computeQuantity({ kind: 'perDay', amount: 1 }, 2)).toBe(3);
    expect(computeQuantity({ kind: 'perDay', amount: 2 }, 2)).toBe(6);
  });

  it('Maximum begrenzt die Menge (Socken max. 7)', () => {
    expect(computeQuantity({ kind: 'nightsPlusOne', amount: 1, max: 7 }, 13)).toBe(7);
    expect(computeQuantity({ kind: 'perDay', amount: 1, max: 7 }, 3)).toBe(4);
    expect(computeQuantity({ kind: 'fixed', amount: 3, max: 2 }, 3)).toBe(2);
  });

  it('leeres/0-Maximum wird ignoriert', () => {
    expect(computeQuantity({ kind: 'perNight', amount: 1, max: null }, 10)).toBe(10);
    expect(computeQuantity({ kind: 'perNight', amount: 1, max: 0 }, 10)).toBe(10);
  });

  it('mindestens 1, auch bei 0 Nächten pro Nacht', () => {
    expect(computeQuantity({ kind: 'perNight', amount: 1 }, 0)).toBe(1);
  });

  it('halbe Mengen werden aufgerundet', () => {
    expect(computeQuantity({ kind: 'perDay', amount: 0.5 }, 4)).toBe(3);
  });
});

describe('computeMaxQuantity', () => {
  it('nimmt die höchste Menge aus mehreren Regeln', () => {
    expect(
      computeMaxQuantity(
        [
          { kind: 'fixed', amount: 2 },
          { kind: 'perNight', amount: 1, max: 7 },
        ],
        5,
      ),
    ).toBe(5);
  });
});

describe('describeRule', () => {
  it('beschreibt Regeln auf Deutsch', () => {
    expect(describeRule({ kind: 'nightsPlusOne', amount: 1, max: 7 })).toBe('Nächte + 1 · max. 7');
    expect(describeRule({ kind: 'perDay', amount: 2 })).toBe('2 pro Tag');
    expect(describeRule({ kind: 'fixed', amount: 1 })).toBe('1');
  });
});
