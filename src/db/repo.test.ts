import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { exportBackup, importBackup } from './backupIO';
import { db } from './db';
import { addTemplatesToTrip, addTripItem, createTrip, deleteCategory, setTripItemQuantity, togglePacked, toggleReturnPacked, updateTrip } from './repo';
import { parseBackup } from '../logic/backup';

beforeEach(async () => {
  await db.delete();
  await db.open();
});

const itemsOf = (tripId: string) => db.tripItems.where('tripId').equals(tripId).toArray();
const byName = async (tripId: string, name: string) => (await itemsOf(tripId)).find((i) => i.name === name)!;

describe('Datenbank (Start-Vorlagen und Reisen)', () => {
  it('legt beim ersten Start Kategorien, Gepäckstücke und 6 Start-Vorlagen an', async () => {
    expect((await db.categories.orderBy('order').toArray()).map((c) => c.name)).toEqual(['Kleidung', 'Hygiene', 'Elektronik', 'Dokumente', 'Medikamente', 'Sport', 'Sonstiges']);
    expect((await db.templates.orderBy('order').toArray()).map((t) => t.name)).toEqual(['Basics', 'Wochenende', 'Skiferien', 'Strandferien', 'Gym-Tasche', 'Geschäftsreise']);
    expect((await db.settings.get('main'))!.houseChecklist.map((h) => h.text)).toContain('Herd aus');
  });

  it('erstellt eine Reise aus mehreren Vorlagen mit berechneten Mengen', async () => {
    const id = await createTrip({ name: 'Arosa', destination: null, startDate: '2026-12-20', endDate: '2026-12-27', templateIds: ['tpl-basics', 'tpl-ski', 'tpl-gym'] });
    const items = await itemsOf(id);
    // Duplikate zusammengeführt
    expect(items.filter((i) => i.name === 'Duschgel')).toHaveLength(1);
    expect((await byName(id, 'Duschgel')).sourceTemplateIds).toEqual(['tpl-basics', 'tpl-gym']);
    expect(items.filter((i) => i.name === 'Kopfhörer')).toHaveLength(1);
    // 7 Nächte: Socken Nächte+1 max 7 → 7, Unterhosen Nächte+1 max 10 → 8, Skisocken pro Tag max 5 → 5
    expect((await byName(id, 'Socken')).quantity).toBe(7);
    expect((await byName(id, 'Unterhosen')).quantity).toBe(8);
    expect((await byName(id, 'Skisocken')).quantity).toBe(5);
    const trip = (await db.trips.get(id))!;
    expect(trip.houseChecks).toHaveLength(5);
  });

  it('rechnet Mengen bei geänderten Daten neu – ausser manuell geänderte', async () => {
    const id = await createTrip({ name: 'Kurz', destination: null, startDate: '2026-12-20', endDate: '2026-12-27', templateIds: ['tpl-basics'] });
    await setTripItemQuantity((await byName(id, 'T-Shirts')).id, 2);
    await updateTrip(id, { endDate: '2026-12-22' });
    expect((await byName(id, 'Unterhosen')).quantity).toBe(3);
    expect((await byName(id, 'T-Shirts')).quantity).toBe(2);
  });

  it('Gegenstand nur für diese Reise hinzufügen, ohne die Vorlage zu ändern; Duplikate erkennen', async () => {
    const id = await createTrip({ name: 'X', destination: null, startDate: '2026-12-20', endDate: '2026-12-21', templateIds: ['tpl-basics'] });
    const before = await db.templateItems.where('templateId').equals('tpl-basics').count();
    expect((await addTripItem(id, { name: 'Powerbank', quantity: 1, categoryId: 'cat-elektronik', luggageId: null, lastMinute: false })).existed).toBe(false);
    expect((await addTripItem(id, { name: ' powerbank', quantity: 1, categoryId: 'cat-elektronik', luggageId: null, lastMinute: false })).existed).toBe(true);
    expect(await db.templateItems.where('templateId').equals('tpl-basics').count()).toBe(before);
  });

  it('Vorlage nachträglich hinzufügen: höhere Menge gewinnt', async () => {
    const id = await createTrip({ name: 'X', destination: null, startDate: '2026-12-20', endDate: '2026-12-22', templateIds: ['tpl-wochenende'] });
    const added = await addTemplatesToTrip(id, ['tpl-basics', 'tpl-strand']);
    expect(added).toBeGreaterThan(20);
    expect((await itemsOf(id)).filter((i) => i.name === 'Buch')).toHaveLength(1);
    expect((await db.trips.get(id))!.templateIds).toEqual(['tpl-wochenende', 'tpl-basics', 'tpl-strand']);
  });

  it('Packen und Rückreise-Check sind getrennte Zustände', async () => {
    const id = await createTrip({ name: 'X', destination: null, startDate: '2026-12-20', endDate: '2026-12-22', templateIds: ['tpl-gym'] });
    const item = (await itemsOf(id))[0];
    await togglePacked(item.id);
    await toggleReturnPacked(item.id);
    await toggleReturnPacked(item.id);
    const after = (await db.tripItems.get(item.id))!;
    expect(after.packed).toBe(true);
    expect(after.returnPacked).toBe(false);
  });

  it('Kategorie löschen verschiebt Gegenstände nach «Sonstiges»', async () => {
    await deleteCategory('cat-sport');
    expect(await db.templateItems.filter((i) => i.categoryId === 'cat-sport').count()).toBe(0);
    expect((await db.templateItems.get('tpl-gym-0'))!.categoryId).toBe('cat-sonstiges');
  });

  it('Backup: Export → Löschen → Import stellt alles wieder her', async () => {
    const id = await createTrip({ name: 'Backup-Test', destination: null, startDate: '2026-12-20', endDate: '2026-12-22', templateIds: ['tpl-basics'] });
    const exported = await exportBackup();
    const parsed = parseBackup(JSON.stringify(exported));
    expect(parsed.ok).toBe(true);
    await db.trips.clear();
    await db.tripItems.clear();
    if (parsed.ok) await importBackup(parsed.backup);
    expect((await db.trips.get(id))!.name).toBe('Backup-Test');
    expect(await db.tripItems.where('tripId').equals(id).count()).toBe(exported.data.tripItems.length);
  });
});
