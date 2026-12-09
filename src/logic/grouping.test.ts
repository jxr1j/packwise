import { describe, expect, it } from 'vitest';
import { groupItems } from './grouping';

const cats = [
  { id: 'k', name: 'Kleidung' },
  { id: 'h', name: 'Hygiene' },
];
const lugs = [{ id: 'koffer', name: 'Koffer' }];
const items = [
  { id: '1', name: 'Zahnbürste', categoryId: 'h', luggageId: null, order: 0 },
  { id: '2', name: 'Socken', categoryId: 'k', luggageId: 'koffer', order: 1 },
  { id: '3', name: 'Ding', categoryId: 'geloescht', luggageId: 'weg', order: 2 },
];

describe('groupItems', () => {
  it('nach Kategorie in Kategorien-Reihenfolge, Unbekanntes zuletzt', () => {
    expect(groupItems(items, 'category', cats, lugs).map((g) => [g.title, g.items.map((i) => i.id)])).toEqual([
      ['Kleidung', ['2']],
      ['Hygiene', ['1']],
      ['Ohne Kategorie', ['3']],
    ]);
  });

  it('nach Gepäckstück, ohne Gepäckstück zuletzt', () => {
    expect(groupItems(items, 'luggage', cats, lugs).map((g) => [g.title, g.items.map((i) => i.id)])).toEqual([
      ['Koffer', ['2']],
      ['Ohne Gepäckstück', ['1', '3']],
    ]);
  });
});
