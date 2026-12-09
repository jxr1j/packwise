import { describe, expect, it } from 'vitest';
import { PLUG_TYPES } from '../data/plugTypes';
import { adapterAdvice } from './plugs';

describe('adapterAdvice (Heimat Schweiz, Typ J)', () => {
  it('Schweiz und Liechtenstein: kein Adapter', () => {
    expect(adapterAdvice('CH')).toMatchObject({ needsAdapter: false, adapterName: null, euroPlugFits: true });
    expect(adapterAdvice('li').needsAdapter).toBe(false);
  });

  it('Grossbritannien: Adapter Typ G, Euro-Stecker passt nicht', () => {
    expect(adapterAdvice('GB')).toMatchObject({ needsAdapter: true, adapterName: 'Reiseadapter Typ G', euroPlugFits: false });
  });

  it('Deutschland: Adapter Typ F, Euro-Stecker passt', () => {
    expect(adapterAdvice('DE')).toMatchObject({ types: ['C', 'F'], needsAdapter: true, adapterName: 'Reiseadapter Typ F', euroPlugFits: true });
  });

  it('USA: Adapter Typ A/B', () => {
    expect(adapterAdvice('US')).toMatchObject({ adapterName: 'Reiseadapter Typ A/B', euroPlugFits: false });
  });

  it('Italien: mehrere Typen', () => {
    expect(adapterAdvice('IT').adapterName).toBe('Reiseadapter Typ F/L');
  });

  it('Land nur mit Typ C: Adapter Typ C', () => {
    expect(adapterAdvice('PY')).toMatchObject({ adapterName: 'Reiseadapter Typ C', euroPlugFits: true });
  });

  it('Jordanien hat u. a. Typ J: kein Adapter', () => {
    expect(adapterAdvice('JO').needsAdapter).toBe(false);
  });

  it('unbekanntes Land', () => {
    expect(adapterAdvice('ZZ')).toMatchObject({ known: false, needsAdapter: false });
  });

  it('Tabelle enthält nur gültige Typen A–O', () => {
    for (const [cc, types] of Object.entries(PLUG_TYPES)) {
      expect(cc).toMatch(/^[A-Z]{2}$/);
      for (const t of types) expect(t).toMatch(/^[A-O]$/);
    }
  });
});
