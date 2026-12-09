import type { Category, ListEntry, Luggage, QuantityRule, Template, TemplateItem } from './types';

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'cat-kleidung', name: 'Kleidung', order: 0 },
  { id: 'cat-hygiene', name: 'Hygiene', order: 1 },
  { id: 'cat-elektronik', name: 'Elektronik', order: 2 },
  { id: 'cat-dokumente', name: 'Dokumente', order: 3 },
  { id: 'cat-medikamente', name: 'Medikamente', order: 4 },
  { id: 'cat-sport', name: 'Sport', order: 5 },
  { id: 'cat-sonstiges', name: 'Sonstiges', order: 6 },
];

export const FALLBACK_CATEGORY_ID = 'cat-sonstiges';

export const DEFAULT_LUGGAGE: Luggage[] = [
  { id: 'lug-koffer', name: 'Koffer', order: 0 },
  { id: 'lug-handgepaeck', name: 'Handgepäck', order: 1 },
  { id: 'lug-rucksack', name: 'Rucksack', order: 2 },
];

export const DEFAULT_HOUSE_CHECKLIST: ListEntry[] = [
  { id: 'house-fenster', text: 'Fenster zu' },
  { id: 'house-herd', text: 'Herd aus' },
  { id: 'house-pflanzen', text: 'Pflanzen giessen' },
  { id: 'house-abfall', text: 'Abfall raus' },
  { id: 'house-heizung', text: 'Heizung runter' },
];

type Cat = 'kleidung' | 'hygiene' | 'elektronik' | 'dokumente' | 'medikamente' | 'sport' | 'sonstiges';
type Lug = 'koffer' | 'handgepaeck' | 'rucksack' | null;

interface SeedItem {
  name: string;
  cat: Cat;
  rule?: QuantityRule;
  lug?: Lug;
  last?: boolean;
}

const f = (amount = 1, max?: number): QuantityRule => ({ kind: 'fixed', amount, max: max ?? null });
const night = (amount = 1, max?: number): QuantityRule => ({ kind: 'perNight', amount, max: max ?? null });
const np1 = (max?: number): QuantityRule => ({ kind: 'nightsPlusOne', amount: 1, max: max ?? null });
const day = (amount = 1, max?: number): QuantityRule => ({ kind: 'perDay', amount, max: max ?? null });

const SEED_TEMPLATES: { id: string; name: string; items: SeedItem[] }[] = [
  {
    id: 'tpl-basics',
    name: 'Basics',
    items: [
      { name: 'Unterhosen', cat: 'kleidung', rule: np1(10), lug: 'koffer' },
      { name: 'Socken', cat: 'kleidung', rule: np1(7), lug: 'koffer' },
      { name: 'T-Shirts', cat: 'kleidung', rule: day(1, 7), lug: 'koffer' },
      { name: 'Hosen', cat: 'kleidung', rule: night(0.5, 3), lug: 'koffer' },
      { name: 'Pullover', cat: 'kleidung', rule: f(1), lug: 'koffer' },
      { name: 'Pyjama', cat: 'kleidung', rule: f(1), lug: 'koffer' },
      { name: 'Zahnbürste', cat: 'hygiene', lug: 'koffer', last: true },
      { name: 'Zahnpasta', cat: 'hygiene', lug: 'koffer' },
      { name: 'Deo', cat: 'hygiene', lug: 'koffer' },
      { name: 'Duschgel', cat: 'hygiene', lug: 'koffer' },
      { name: 'Shampoo', cat: 'hygiene', lug: 'koffer' },
      { name: 'Kamm / Bürste', cat: 'hygiene', lug: 'koffer' },
      { name: 'Handy', cat: 'elektronik', lug: 'handgepaeck', last: true },
      { name: 'Handy-Ladekabel', cat: 'elektronik', lug: 'handgepaeck', last: true },
      { name: 'Kopfhörer', cat: 'elektronik', lug: 'handgepaeck' },
      { name: 'ID / Pass', cat: 'dokumente', lug: 'handgepaeck' },
      { name: 'Krankenkassenkarte', cat: 'dokumente', lug: 'handgepaeck' },
      { name: 'Portemonnaie', cat: 'dokumente', lug: 'handgepaeck', last: true },
      { name: 'Hausschlüssel', cat: 'sonstiges', lug: 'handgepaeck', last: true },
      { name: 'Persönliche Medikamente', cat: 'medikamente', lug: 'handgepaeck' },
      { name: 'Pflaster', cat: 'medikamente', lug: 'koffer' },
    ],
  },
  {
    id: 'tpl-wochenende',
    name: 'Wochenende',
    items: [
      { name: 'Regenjacke', cat: 'kleidung', lug: 'rucksack' },
      { name: 'Bequeme Schuhe', cat: 'kleidung', lug: 'rucksack' },
      { name: 'Buch', cat: 'sonstiges', lug: 'rucksack' },
      { name: 'Trinkflasche', cat: 'sonstiges', lug: 'rucksack' },
      { name: 'Snacks', cat: 'sonstiges', lug: 'rucksack', last: true },
    ],
  },
  {
    id: 'tpl-ski',
    name: 'Skiferien',
    items: [
      { name: 'Skijacke', cat: 'kleidung', lug: 'koffer' },
      { name: 'Skihose', cat: 'kleidung', lug: 'koffer' },
      { name: 'Skiunterwäsche', cat: 'kleidung', rule: day(1, 4), lug: 'koffer' },
      { name: 'Skisocken', cat: 'kleidung', rule: day(1, 5), lug: 'koffer' },
      { name: 'Fleece / Midlayer', cat: 'kleidung', rule: f(2), lug: 'koffer' },
      { name: 'Handschuhe', cat: 'kleidung', lug: 'koffer' },
      { name: 'Mütze', cat: 'kleidung', lug: 'koffer' },
      { name: 'Buff / Halstuch', cat: 'kleidung', lug: 'koffer' },
      { name: 'Winterschuhe', cat: 'kleidung', lug: 'koffer' },
      { name: 'Skibrille', cat: 'sport', lug: 'koffer' },
      { name: 'Helm', cat: 'sport', lug: 'koffer' },
      { name: 'Skischuhe', cat: 'sport', lug: 'koffer' },
      { name: 'Skipass', cat: 'dokumente', lug: 'handgepaeck', last: true },
      { name: 'Sonnencreme', cat: 'hygiene', lug: 'koffer' },
      { name: 'Lippenpflege mit UV-Schutz', cat: 'hygiene', lug: 'koffer' },
      { name: 'Wärmepads', cat: 'sonstiges', rule: f(4), lug: 'koffer' },
    ],
  },
  {
    id: 'tpl-strand',
    name: 'Strandferien',
    items: [
      { name: 'Badehose / Bikini', cat: 'kleidung', rule: f(2), lug: 'koffer' },
      { name: 'Leichte Kleidung', cat: 'kleidung', rule: day(1, 5), lug: 'koffer' },
      { name: 'Sonnenhut', cat: 'kleidung', lug: 'koffer' },
      { name: 'Flip-Flops', cat: 'kleidung', lug: 'koffer' },
      { name: 'Strandtuch', cat: 'sonstiges', lug: 'koffer' },
      { name: 'Strandtasche', cat: 'sonstiges', lug: 'koffer' },
      { name: 'Sonnencreme', cat: 'hygiene', lug: 'koffer' },
      { name: 'After-Sun', cat: 'hygiene', lug: 'koffer' },
      { name: 'Sonnenbrille', cat: 'sonstiges', lug: 'handgepaeck' },
      { name: 'Insektenschutz', cat: 'medikamente', lug: 'koffer' },
      { name: 'Buch', cat: 'sonstiges', lug: 'handgepaeck' },
    ],
  },
  {
    id: 'tpl-gym',
    name: 'Gym-Tasche',
    items: [
      { name: 'Sportschuhe', cat: 'sport', lug: 'rucksack' },
      { name: 'Sportshirt', cat: 'sport', rule: f(2), lug: 'rucksack' },
      { name: 'Sporthose', cat: 'sport', lug: 'rucksack' },
      { name: 'Sportsocken', cat: 'sport', rule: f(2), lug: 'rucksack' },
      { name: 'Handtuch', cat: 'sport', lug: 'rucksack' },
      { name: 'Trinkflasche', cat: 'sport', lug: 'rucksack' },
      { name: 'Duschgel', cat: 'hygiene', lug: 'rucksack' },
      { name: 'Kopfhörer', cat: 'elektronik', lug: 'rucksack' },
      { name: 'Vorhängeschloss', cat: 'sport', lug: 'rucksack' },
    ],
  },
  {
    id: 'tpl-business',
    name: 'Geschäftsreise',
    items: [
      { name: 'Anzug / Blazer', cat: 'kleidung', lug: 'koffer' },
      { name: 'Hemden / Blusen', cat: 'kleidung', rule: day(1, 5), lug: 'koffer' },
      { name: 'Business-Schuhe', cat: 'kleidung', lug: 'koffer' },
      { name: 'Gürtel', cat: 'kleidung', lug: 'koffer' },
      { name: 'Laptop', cat: 'elektronik', lug: 'handgepaeck', last: true },
      { name: 'Laptop-Ladegerät', cat: 'elektronik', lug: 'handgepaeck', last: true },
      { name: 'USB-C-/HDMI-Adapter', cat: 'elektronik', lug: 'handgepaeck' },
      { name: 'Notizblock & Stift', cat: 'sonstiges', lug: 'handgepaeck' },
      { name: 'Visitenkarten', cat: 'dokumente', lug: 'handgepaeck' },
    ],
  },
];

export function buildSeedTemplates(now = Date.now()): { templates: Template[]; items: TemplateItem[] } {
  const templates: Template[] = [];
  const items: TemplateItem[] = [];
  SEED_TEMPLATES.forEach((t, ti) => {
    templates.push({ id: t.id, name: t.name, order: ti, createdAt: now + ti });
    t.items.forEach((it, ii) => {
      items.push({
        id: `${t.id}-${ii}`,
        templateId: t.id,
        name: it.name,
        categoryId: `cat-${it.cat}`,
        rule: it.rule ?? f(1),
        luggageId: it.lug === undefined ? null : it.lug === null ? null : `lug-${it.lug}`,
        lastMinute: it.last ?? false,
        order: ii,
      });
    });
  });
  return { templates, items };
}
