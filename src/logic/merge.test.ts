import { describe, expect, it } from 'vitest';
import { mergeTemplateItems, type MergeSourceItem } from './merge';
import { normalizeName } from './normalize';

const item = (templateId: string, name: string, extra: Partial<MergeSourceItem> = {}): MergeSourceItem => ({
  templateId,
  name,
  categoryId: 'cat-sonstiges',
  rule: { kind: 'fixed', amount: 1 },
  luggageId: null,
  lastMinute: false,
  ...extra,
});

describe('normalizeName', () => {
  it('ignoriert Gross/klein, Leerzeichen, Bindestriche, Akzente und ß', () => {
    expect(normalizeName('  T-Shirts ')).toBe('t shirts');
    expect(normalizeName('t  shirts')).toBe('t shirts');
    expect(normalizeName('Après-Ski')).toBe('apres ski');
    expect(normalizeName('Fußball')).toBe(normalizeName('Fussball'));
  });
});

describe('mergeTemplateItems', () => {
  it('kombiniert mehrere Vorlagen und führt Doppelte zusammen', () => {
    const merged = mergeTemplateItems(
      [
        item('basics', 'Zahnbürste'),
        item('basics', 'Sonnencreme'),
        item('ski', 'sonnencreme '),
        item('ski', 'Skibrille'),
        item('gym', 'Duschgel'),
        item('basics', 'duschgel'),
      ],
      3,
    );
    expect(merged.map((m) => m.name)).toEqual(['Zahnbürste', 'Sonnencreme', 'Skibrille', 'Duschgel']);
    expect(merged.find((m) => m.name === 'Sonnencreme')!.sourceTemplateIds).toEqual(['basics', 'ski']);
  });

  it('bei unterschiedlichen Mengen gilt die höhere', () => {
    const merged = mergeTemplateItems(
      [
        item('basics', 'Socken', { rule: { kind: 'nightsPlusOne', amount: 1, max: 7 } }),
        item('ski', 'Socken', { rule: { kind: 'fixed', amount: 3 } }),
      ],
      4,
    );
    expect(merged).toHaveLength(1);
    expect(merged[0].quantity).toBe(5);
    expect(merged[0].rules).toHaveLength(2);

    const shortTrip = mergeTemplateItems(
      [
        item('basics', 'Socken', { rule: { kind: 'nightsPlusOne', amount: 1, max: 7 } }),
        item('ski', 'Socken', { rule: { kind: 'fixed', amount: 3 } }),
      ],
      1,
    );
    expect(shortTrip[0].quantity).toBe(3);
  });

  it('übernimmt Gepäckstück vom ersten gesetzten und "Kurz vor Abfahrt" von irgendeiner Vorlage', () => {
    const merged = mergeTemplateItems(
      [item('a', 'Ladekabel'), item('b', 'Ladekabel', { luggageId: 'lug-handgepaeck', lastMinute: true })],
      2,
    );
    expect(merged[0].luggageId).toBe('lug-handgepaeck');
    expect(merged[0].lastMinute).toBe(true);
  });

  it('dieselbe Vorlage wird nur einmal als Quelle geführt; leere Namen fallen weg', () => {
    const merged = mergeTemplateItems([item('a', 'Buch'), item('a', 'buch'), item('a', '  ')], 2);
    expect(merged).toHaveLength(1);
    expect(merged[0].sourceTemplateIds).toEqual(['a']);
  });
});
