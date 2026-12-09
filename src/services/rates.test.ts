import { describe, expect, it } from 'vitest';
import { parseRate } from './rates';

describe('parseRate', () => {
  it('liest den Kurs CHF → Fremdwährung', () => {
    expect(parseRate({ amount: 1, base: 'CHF', date: '2026-12-09', rates: { EUR: 1.0634 } }, 'EUR')).toEqual({ currency: 'EUR', rate: 1.0634, date: '2026-12-09' });
  });
  it('fehlender Kurs → null (Währung nicht unterstützt)', () => {
    expect(parseRate({ rates: {} }, 'VND')).toBeNull();
    expect(parseRate(null, 'EUR')).toBeNull();
  });
});
