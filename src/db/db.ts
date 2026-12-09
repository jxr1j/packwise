import Dexie, { type EntityTable } from 'dexie';
import { buildSeedTemplates, DEFAULT_CATEGORIES, DEFAULT_HOUSE_CHECKLIST, DEFAULT_LUGGAGE } from './seed';
import type { CacheEntry, Category, Luggage, Settings, Template, TemplateItem, Trip, TripItem } from './types';

export class PackwiseDB extends Dexie {
  categories!: EntityTable<Category, 'id'>;
  luggage!: EntityTable<Luggage, 'id'>;
  templates!: EntityTable<Template, 'id'>;
  templateItems!: EntityTable<TemplateItem, 'id'>;
  trips!: EntityTable<Trip, 'id'>;
  tripItems!: EntityTable<TripItem, 'id'>;
  settings!: EntityTable<Settings, 'key'>;
  cache!: EntityTable<CacheEntry, 'key'>;

  constructor(name = 'packwise') {
    super(name);
    this.version(1).stores({
      categories: 'id, order',
      luggage: 'id, order',
      templates: 'id, order',
      templateItems: 'id, templateId',
      trips: 'id, status, startDate',
      tripItems: 'id, tripId',
      settings: 'key',
      cache: 'key',
    });
    this.on('populate', (tx) => {
      const { templates, items } = buildSeedTemplates();
      tx.table('categories').bulkAdd(DEFAULT_CATEGORIES);
      tx.table('luggage').bulkAdd(DEFAULT_LUGGAGE);
      tx.table('templates').bulkAdd(templates);
      tx.table('templateItems').bulkAdd(items);
      tx.table('settings').add(defaultSettings());
    });
  }
}

export function defaultSettings(): Settings {
  return { key: 'main', houseChecklist: DEFAULT_HOUSE_CHECKLIST.map((e) => ({ ...e })), theme: 'dark', lastBackupAt: null };
}

export const db = new PackwiseDB();
