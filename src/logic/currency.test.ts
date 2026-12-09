import { describe, expect, it } from 'vitest';
import { currencyForCountry, currencyName, formatInput, fromChf, isRateSupported, parseAmount, toChf } from './currency';

describe('Währung', () => {
  it('Landeswährung aus dem Ländercode', () => {
    expect(currencyForCountry('DE')).toBe('EUR');
    expect(currencyForCountry('gb')).toBe('GBP');
    expect(currencyForCountry('LI')).toBe('CHF');
    expect(currencyForCountry('JP')).toBe('JPY');
    expect(currencyForCountry('ZZ')).toBeNull();
  });

  it('Währungsname auf Deutsch', () => {
    expect(currencyName('EUR')).toBe('Euro');
    expect(currencyName('USD')).toMatch(/Dollar/);
  });

  it('erkennt von der API nicht unterstützte Währungen', () => {
    expect(isRateSupported('EUR')).toBe(true);
    expect(isRateSupported('VND')).toBe(false);
    expect(isRateSupported('MAD')).toBe(false);
  });

  it('rechnet in beide Richtungen (Kurs = Fremdwährung pro 1 CHF)', () => {
    expect(fromChf(100, 1.0634)).toBeCloseTo(106.34, 6);
    expect(toChf(106.34, 1.0634)).toBeCloseTo(100, 6);
    expect(fromChf(50, 185.2)).toBeCloseTo(9260, 6); // JPY
    expect(toChf(10, 0)).toBeNaN();
  });

  it('liest Eingaben mit Komma, Apostroph und Leerzeichen', () => {
    expect(parseAmount('12,50')).toBe(12.5);
    expect(parseAmount("1'234.5")).toBe(1234.5);
    expect(parseAmount(' 3 ')).toBe(3);
    expect(parseAmount('1.234,5')).toBeNull();
    expect(parseAmount('')).toBeNull();
    expect(parseAmount('abc')).toBeNull();
  });

  it('formatInput rundet auf 2 Stellen', () => {
    expect(formatInput(106.3412)).toBe('106.34');
    expect(formatInput(Number.NaN)).toBe('');
  });
});
