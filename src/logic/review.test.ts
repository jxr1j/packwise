import { describe, expect, it } from 'vitest';
import { buildReviewSuggestions, suggestionText } from './review';

const templates = [
  { id: 'tpl-basics', name: 'Basics', itemNames: ['Zahnbürste', 'Socken'] },
  { id: 'tpl-we', name: 'Wochenende', itemNames: ['Regenjacke', 'Buch'] },
  { id: 'tpl-ski', name: 'Skiferien', itemNames: ['Regenjacke', 'Skibrille'] },
];

describe('buildReviewSuggestions', () => {
  it('"nicht gebraucht" → aus allen Quell-Vorlagen entfernen', () => {
    const s = buildReviewSuggestions({
      items: [
        { name: 'Regenjacke', categoryId: 'cat-kleidung', notNeeded: true, sourceTemplateIds: ['tpl-we', 'tpl-ski'] },
        { name: 'Socken', categoryId: 'cat-kleidung', notNeeded: false, sourceTemplateIds: ['tpl-basics'] },
      ],
      missing: [],
      templates,
    });
    expect(s.map(suggestionText)).toEqual(['«Regenjacke» aus Wochenende entfernen?', '«Regenjacke» aus Skiferien entfernen?']);
  });

  it('manuell hinzugefügte Gegenstände ohne Vorlage erzeugen keinen Entfernen-Vorschlag', () => {
    const s = buildReviewSuggestions({
      items: [{ name: 'Fotoapparat', categoryId: 'cat-elektronik', notNeeded: true, sourceTemplateIds: [] }],
      missing: [],
      templates,
    });
    expect(s).toEqual([]);
  });

  it('"hat gefehlt" → zur gewählten Vorlage hinzufügen', () => {
    const s = buildReviewSuggestions({
      items: [],
      missing: [{ name: 'Powerbank', categoryId: 'cat-elektronik', templateId: 'tpl-basics' }],
      templates,
    });
    expect(s).toHaveLength(1);
    expect(suggestionText(s[0])).toBe('«Powerbank» zu Basics hinzufügen?');
    expect(s[0]).toMatchObject({ kind: 'add', templateId: 'tpl-basics', categoryId: 'cat-elektronik' });
  });

  it('kein Vorschlag, wenn die Vorlage den Gegenstand schon hat / entfernt wurde / ohne Vorlage', () => {
    const s = buildReviewSuggestions({
      items: [{ name: 'Buch', categoryId: 'cat-sonstiges', notNeeded: true, sourceTemplateIds: ['tpl-geloescht'] }],
      missing: [
        { name: 'socken', categoryId: 'cat-kleidung', templateId: 'tpl-basics' },
        { name: 'Adapter', categoryId: 'cat-elektronik', templateId: null },
      ],
      templates,
    });
    expect(s).toEqual([]);
  });

  it('entfernt nur, was die Vorlage noch enthält (bereits angenommene Vorschläge verschwinden)', () => {
    const s = buildReviewSuggestions({
      items: [{ name: 'Regenjacke', categoryId: 'cat-kleidung', notNeeded: true, sourceTemplateIds: ['tpl-we'] }],
      missing: [],
      templates: [{ id: 'tpl-we', name: 'Wochenende', itemNames: ['Buch'] }],
    });
    expect(s).toEqual([]);
  });

  it('fasst doppelte Fehl-Einträge zusammen', () => {
    const s = buildReviewSuggestions({
      items: [],
      missing: [
        { name: 'Powerbank', categoryId: 'cat-elektronik', templateId: 'tpl-basics' },
        { name: 'powerbank ', categoryId: 'cat-elektronik', templateId: 'tpl-basics' },
      ],
      templates,
    });
    expect(s).toHaveLength(1);
  });
});
