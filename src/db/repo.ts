import { db, defaultSettings } from './db';
import { uid } from './ids';
import { FALLBACK_CATEGORY_ID } from './seed';
import type { CheckEntry, ListEntry, Place, QuantityRule, Settings, Template, TemplateItem, Trip, TripItem } from './types';
import { tripLength } from '../logic/dates';
import { mergeTemplateItems } from '../logic/merge';
import { normalizeName } from '../logic/normalize';
import { computeMaxQuantity, computeQuantity } from '../logic/quantity';
import type { ReviewSuggestion } from '../logic/review';

// ---------- Einstellungen ----------

export async function getSettings(): Promise<Settings> {
  return (await db.settings.get('main')) ?? defaultSettings();
}

export async function updateSettings(patch: Partial<Omit<Settings, 'key'>>): Promise<void> {
  const current = await getSettings();
  await db.settings.put({ ...current, ...patch, key: 'main' });
}

// ---------- Sortierbare Listen (Kategorien, Gepäckstücke) ----------

async function nextOrder(table: typeof db.categories | typeof db.luggage | typeof db.templates): Promise<number> {
  const last = await table.orderBy('order').last();
  return last ? last.order + 1 : 0;
}

export async function addCategory(name: string): Promise<string> {
  const id = uid();
  await db.categories.add({ id, name: name.trim(), order: await nextOrder(db.categories) });
  return id;
}

export async function renameCategory(id: string, name: string): Promise<void> {
  await db.categories.update(id, { name: name.trim() });
}

/** Kategorie löschen; Gegenstände wandern nach "Sonstiges" (bzw. in die erste verbleibende Kategorie). */
export async function deleteCategory(id: string): Promise<void> {
  await db.transaction('rw', [db.categories, db.templateItems, db.tripItems], async () => {
    const all = await db.categories.orderBy('order').toArray();
    const remaining = all.filter((c) => c.id !== id);
    if (remaining.length === 0) throw new Error('Mindestens eine Kategorie muss bleiben.');
    const target = remaining.find((c) => c.id === FALLBACK_CATEGORY_ID) ?? remaining[remaining.length - 1];
    await db.templateItems.filter((i) => i.categoryId === id).modify({ categoryId: target.id });
    await db.tripItems.filter((i) => i.categoryId === id).modify({ categoryId: target.id });
    await db.categories.delete(id);
  });
}

export async function reorderCategories(ids: string[]): Promise<void> {
  await db.transaction('rw', db.categories, async () => {
    await Promise.all(ids.map((id, order) => db.categories.update(id, { order })));
  });
}

export async function addLuggage(name: string): Promise<string> {
  const id = uid();
  await db.luggage.add({ id, name: name.trim(), order: await nextOrder(db.luggage) });
  return id;
}

export async function renameLuggage(id: string, name: string): Promise<void> {
  await db.luggage.update(id, { name: name.trim() });
}

export async function deleteLuggage(id: string): Promise<void> {
  await db.transaction('rw', [db.luggage, db.templateItems, db.tripItems], async () => {
    await db.templateItems.filter((i) => i.luggageId === id).modify({ luggageId: null });
    await db.tripItems.filter((i) => i.luggageId === id).modify({ luggageId: null });
    await db.luggage.delete(id);
  });
}

export async function reorderLuggage(ids: string[]): Promise<void> {
  await db.transaction('rw', db.luggage, async () => {
    await Promise.all(ids.map((id, order) => db.luggage.update(id, { order })));
  });
}

// ---------- Haus-Checkliste (Standard) ----------

export async function setHouseChecklist(list: ListEntry[]): Promise<void> {
  await updateSettings({ houseChecklist: list });
}

// ---------- Vorlagen ----------

export async function createTemplate(name: string): Promise<string> {
  const id = uid();
  await db.templates.add({ id, name: name.trim(), order: await nextOrder(db.templates), createdAt: Date.now() });
  return id;
}

export async function renameTemplate(id: string, name: string): Promise<void> {
  await db.templates.update(id, { name: name.trim() });
}

export async function duplicateTemplate(id: string): Promise<string> {
  const tpl = await db.templates.get(id);
  if (!tpl) throw new Error('Vorlage nicht gefunden');
  const newId = uid();
  await db.transaction('rw', [db.templates, db.templateItems], async () => {
    const items = await db.templateItems.where('templateId').equals(id).toArray();
    await db.templates.add({ id: newId, name: `${tpl.name} (Kopie)`, order: await nextOrder(db.templates), createdAt: Date.now() });
    await db.templateItems.bulkAdd(items.map((it) => ({ ...it, id: uid(), templateId: newId, rule: { ...it.rule } })));
  });
  return newId;
}

export async function deleteTemplate(id: string): Promise<void> {
  await db.transaction('rw', [db.templates, db.templateItems], async () => {
    await db.templateItems.where('templateId').equals(id).delete();
    await db.templates.delete(id);
  });
}

export type TemplateItemInput = Omit<TemplateItem, 'id' | 'templateId' | 'order'>;

export async function addTemplateItem(templateId: string, input: TemplateItemInput): Promise<string> {
  const id = uid();
  const count = await db.templateItems.where('templateId').equals(templateId).count();
  await db.templateItems.add({ ...input, name: input.name.trim(), id, templateId, order: count });
  return id;
}

export async function updateTemplateItem(id: string, patch: Partial<TemplateItemInput>): Promise<void> {
  await db.templateItems.update(id, patch.name ? { ...patch, name: patch.name.trim() } : patch);
}

export async function deleteTemplateItem(id: string): Promise<void> {
  await db.templateItems.delete(id);
}

// ---------- Reisen ----------

export interface NewTripInput {
  name: string;
  destination: Place | null;
  startDate: string;
  endDate: string;
  templateIds: string[];
  /** Gegenstände einer früheren Reise übernehmen (Archiv → als neue Reise). */
  copyFromTripId?: string | null;
}

function nightsOf(trip: Pick<Trip, 'startDate' | 'endDate'>): number {
  return tripLength(trip.startDate, trip.endDate)?.nights ?? 0;
}

function freshItem(tripId: string, order: number, data: Partial<TripItem> & Pick<TripItem, 'name' | 'categoryId'>): TripItem {
  return {
    id: uid(),
    tripId,
    quantity: 1,
    rules: [],
    manualQuantity: false,
    luggageId: null,
    lastMinute: false,
    packed: false,
    returnPacked: false,
    notNeeded: false,
    sourceTemplateIds: [],
    addedManually: false,
    order,
    ...data,
  };
}

async function itemsFromTemplates(templateIds: string[]): Promise<Parameters<typeof mergeTemplateItems>[0]> {
  const result: Parameters<typeof mergeTemplateItems>[0] = [];
  for (const tid of templateIds) {
    const items = await db.templateItems.where('templateId').equals(tid).sortBy('order');
    for (const it of items) result.push({ templateId: tid, name: it.name, categoryId: it.categoryId, rule: it.rule, luggageId: it.luggageId, lastMinute: it.lastMinute });
  }
  return result;
}

export async function createTrip(input: NewTripInput): Promise<string> {
  const id = uid();
  const settings = await getSettings();
  const nights = tripLength(input.startDate, input.endDate)?.nights ?? 0;
  await db.transaction('rw', [db.trips, db.tripItems, db.templateItems, db.settings], async () => {
    const trip: Trip = {
      id,
      name: input.name.trim() || 'Reise',
      destination: input.destination,
      startDate: input.startDate,
      endDate: input.endDate,
      templateIds: [...input.templateIds],
      status: 'active',
      houseChecks: settings.houseChecklist.map((e) => ({ id: uid(), text: e.text, done: false })),
      dismissedSuggestions: [],
      missing: [],
      decided: {},
      reviewDone: false,
      createdAt: Date.now(),
      archivedAt: null,
    };
    let items: TripItem[] = [];
    if (input.copyFromTripId) {
      const src = await db.tripItems.where('tripId').equals(input.copyFromTripId).sortBy('order');
      items = src.map((s, i) =>
        freshItem(id, i, {
          name: s.name,
          categoryId: s.categoryId,
          rules: s.rules.map((r) => ({ ...r })),
          manualQuantity: s.manualQuantity,
          quantity: s.manualQuantity ? s.quantity : computeMaxQuantity(s.rules, nights),
          luggageId: s.luggageId,
          lastMinute: s.lastMinute,
          sourceTemplateIds: [...s.sourceTemplateIds],
          addedManually: s.addedManually,
        }),
      );
    }
    const fromTemplates = await itemsFromTemplates(input.templateIds);
    const existingKeys = new Map(items.map((i) => [normalizeName(i.name), i]));
    for (const m of mergeTemplateItems(fromTemplates, nights)) {
      const hit = existingKeys.get(normalizeName(m.name));
      if (hit) {
        hit.rules.push(...m.rules);
        hit.sourceTemplateIds = [...new Set([...hit.sourceTemplateIds, ...m.sourceTemplateIds])];
        if (!hit.manualQuantity) hit.quantity = computeMaxQuantity(hit.rules, nights);
        continue;
      }
      items.push(freshItem(id, items.length, { ...m }));
    }
    await db.trips.add(trip);
    await db.tripItems.bulkAdd(items);
  });
  return id;
}

export async function updateTrip(id: string, patch: Partial<Pick<Trip, 'name' | 'destination' | 'startDate' | 'endDate'>>): Promise<void> {
  await db.transaction('rw', [db.trips, db.tripItems], async () => {
    const trip = await db.trips.get(id);
    if (!trip) return;
    const next = { ...trip, ...patch };
    await db.trips.put(next);
    if (patch.startDate !== undefined || patch.endDate !== undefined) {
      const nights = nightsOf(next);
      const items = await db.tripItems.where('tripId').equals(id).toArray();
      for (const it of items) {
        if (it.manualQuantity || it.rules.length === 0) continue;
        const q = computeMaxQuantity(it.rules, nights);
        if (q !== it.quantity) await db.tripItems.update(it.id, { quantity: q });
      }
    }
  });
}

/** Weitere Vorlagen in eine bestehende Reise übernehmen (Doppelte werden zusammengeführt). */
export async function addTemplatesToTrip(tripId: string, templateIds: string[]): Promise<number> {
  let added = 0;
  await db.transaction('rw', [db.trips, db.tripItems, db.templateItems], async () => {
    const trip = await db.trips.get(tripId);
    if (!trip) return;
    const nights = nightsOf(trip);
    const existing = await db.tripItems.where('tripId').equals(tripId).toArray();
    const byKey = new Map(existing.map((i) => [normalizeName(i.name), i]));
    let order = existing.reduce((m, i) => Math.max(m, i.order), -1) + 1;
    for (const m of mergeTemplateItems(await itemsFromTemplates(templateIds), nights)) {
      const hit = byKey.get(normalizeName(m.name));
      if (hit) {
        const rules = [...hit.rules, ...m.rules];
        await db.tripItems.update(hit.id, {
          rules,
          sourceTemplateIds: [...new Set([...hit.sourceTemplateIds, ...m.sourceTemplateIds])],
          quantity: hit.manualQuantity ? hit.quantity : computeMaxQuantity(rules, nights),
        });
      } else {
        await db.tripItems.add(freshItem(tripId, order++, { ...m }));
        added++;
      }
    }
    await db.trips.update(tripId, { templateIds: [...new Set([...trip.templateIds, ...templateIds])] });
  });
  return added;
}

export interface TripItemInput {
  name: string;
  categoryId: string;
  quantity: number;
  luggageId: string | null;
  lastMinute: boolean;
}

/** Gegenstand nur für diese Reise hinzufügen. Existiert er schon (Name normalisiert), wird er zurückgegeben. */
export async function addTripItem(tripId: string, input: TripItemInput): Promise<{ id: string; existed: boolean }> {
  const existing = await db.tripItems.where('tripId').equals(tripId).toArray();
  const key = normalizeName(input.name);
  const hit = existing.find((i) => normalizeName(i.name) === key);
  if (hit) return { id: hit.id, existed: true };
  const order = existing.reduce((m, i) => Math.max(m, i.order), -1) + 1;
  const item = freshItem(tripId, order, {
    name: input.name.trim(),
    categoryId: input.categoryId,
    quantity: Math.max(1, Math.round(input.quantity)),
    manualQuantity: true,
    luggageId: input.luggageId,
    lastMinute: input.lastMinute,
    addedManually: true,
  });
  await db.tripItems.add(item);
  return { id: item.id, existed: false };
}

export async function updateTripItem(id: string, patch: Partial<Omit<TripItem, 'id' | 'tripId'>>): Promise<void> {
  await db.tripItems.update(id, patch.name ? { ...patch, name: patch.name.trim() } : patch);
}

export async function setTripItemQuantity(id: string, quantity: number): Promise<void> {
  await db.tripItems.update(id, { quantity: Math.max(1, Math.round(quantity)), manualQuantity: true });
}

/** Manuelle Menge verwerfen und wieder aus den Regeln berechnen. */
export async function resetTripItemQuantity(id: string): Promise<void> {
  const item = await db.tripItems.get(id);
  if (!item) return;
  const trip = await db.trips.get(item.tripId);
  if (!trip || item.rules.length === 0) return;
  await db.tripItems.update(id, { manualQuantity: false, quantity: computeMaxQuantity(item.rules, nightsOf(trip)) });
}

export async function deleteTripItem(id: string): Promise<TripItem | undefined> {
  const item = await db.tripItems.get(id);
  await db.tripItems.delete(id);
  return item;
}

export async function restoreTripItem(item: TripItem): Promise<void> {
  await db.tripItems.put(item);
}

export async function togglePacked(id: string): Promise<void> {
  const it = await db.tripItems.get(id);
  if (it) await db.tripItems.update(id, { packed: !it.packed });
}

export async function toggleReturnPacked(id: string): Promise<void> {
  const it = await db.tripItems.get(id);
  if (it) await db.tripItems.update(id, { returnPacked: !it.returnPacked });
}

export async function toggleNotNeeded(id: string): Promise<void> {
  const it = await db.tripItems.get(id);
  if (it) await db.tripItems.update(id, { notNeeded: !it.notNeeded });
}

export async function resetPacked(tripId: string): Promise<void> {
  await db.tripItems.where('tripId').equals(tripId).modify({ packed: false });
}

export async function resetReturnPacked(tripId: string): Promise<void> {
  await db.tripItems.where('tripId').equals(tripId).modify({ returnPacked: false });
}

async function mutateTrip(tripId: string, fn: (t: Trip) => Partial<Trip>): Promise<void> {
  await db.transaction('rw', db.trips, async () => {
    const t = await db.trips.get(tripId);
    if (t) await db.trips.update(tripId, fn(t));
  });
}

export async function toggleHouseCheck(tripId: string, checkId: string): Promise<void> {
  await mutateTrip(tripId, (t) => ({ houseChecks: t.houseChecks.map((c) => (c.id === checkId ? { ...c, done: !c.done } : c)) }));
}

export async function addHouseCheck(tripId: string, text: string): Promise<void> {
  const entry: CheckEntry = { id: uid(), text: text.trim(), done: false };
  await mutateTrip(tripId, (t) => ({ houseChecks: [...t.houseChecks, entry] }));
}

export async function removeHouseCheck(tripId: string, checkId: string): Promise<void> {
  await mutateTrip(tripId, (t) => ({ houseChecks: t.houseChecks.filter((c) => c.id !== checkId) }));
}

export async function resetHouseChecks(tripId: string): Promise<void> {
  await mutateTrip(tripId, (t) => ({ houseChecks: t.houseChecks.map((c) => ({ ...c, done: false })) }));
}

export async function dismissSuggestion(tripId: string, key: string): Promise<void> {
  await mutateTrip(tripId, (t) => ({ dismissedSuggestions: [...new Set([...t.dismissedSuggestions, key])] }));
}

export async function archiveTrip(tripId: string): Promise<void> {
  await db.trips.update(tripId, { status: 'archived', archivedAt: Date.now() });
}

export async function unarchiveTrip(tripId: string): Promise<void> {
  await db.trips.update(tripId, { status: 'active', archivedAt: null });
}

export async function deleteTrip(tripId: string): Promise<void> {
  await db.transaction('rw', [db.trips, db.tripItems, db.cache], async () => {
    await db.tripItems.where('tripId').equals(tripId).delete();
    await db.trips.delete(tripId);
    await db.cache.delete(`weather:${tripId}`);
  });
}

/** Reise als neue Vorlage speichern. Manuelle Mengen werden zu fixen Mengen. */
export async function saveTripAsTemplate(tripId: string, name: string): Promise<string> {
  const trip = await db.trips.get(tripId);
  if (!trip) throw new Error('Reise nicht gefunden');
  const nights = nightsOf(trip);
  const items = await db.tripItems.where('tripId').equals(tripId).sortBy('order');
  const id = uid();
  await db.transaction('rw', [db.templates, db.templateItems], async () => {
    await db.templates.add({ id, name: name.trim() || trip.name, order: await nextOrder(db.templates), createdAt: Date.now() });
    await db.templateItems.bulkAdd(
      items.map((it, i): TemplateItem => {
        let rule: QuantityRule = { kind: 'fixed', amount: it.quantity, max: null };
        if (!it.manualQuantity && it.rules.length > 0) {
          rule = it.rules.reduce((best, r) => (computeQuantity(r, nights) > computeQuantity(best, nights) ? r : best));
        }
        return { id: uid(), templateId: id, name: it.name, categoryId: it.categoryId, rule: { ...rule }, luggageId: it.luggageId, lastMinute: it.lastMinute, order: i };
      }),
    );
  });
  return id;
}

// ---------- Rückblick ----------

export async function addMissing(tripId: string, name: string, categoryId: string, templateId: string | null): Promise<void> {
  await mutateTrip(tripId, (t) => ({ missing: [...t.missing, { id: uid(), name: name.trim(), categoryId, templateId }] }));
}

export async function removeMissing(tripId: string, missingId: string): Promise<void> {
  await mutateTrip(tripId, (t) => ({ missing: t.missing.filter((m) => m.id !== missingId) }));
}

/** Vorschlag annehmen (Vorlage ändern) oder ablehnen. */
export async function decideSuggestion(tripId: string, s: ReviewSuggestion, accept: boolean): Promise<void> {
  await db.transaction('rw', [db.trips, db.templateItems], async () => {
    if (accept) {
      const items = await db.templateItems.where('templateId').equals(s.templateId).toArray();
      const key = normalizeName(s.itemName);
      if (s.kind === 'remove') {
        const ids = items.filter((i) => normalizeName(i.name) === key).map((i) => i.id);
        await db.templateItems.bulkDelete(ids);
      } else if (!items.some((i) => normalizeName(i.name) === key)) {
        await db.templateItems.add({
          id: uid(),
          templateId: s.templateId,
          name: s.itemName,
          categoryId: s.categoryId,
          rule: { kind: 'fixed', amount: 1, max: null },
          luggageId: null,
          lastMinute: false,
          order: items.length,
        });
      }
    }
    const t = await db.trips.get(tripId);
    if (t) await db.trips.update(tripId, { decided: { ...t.decided, [s.key]: accept ? 'accepted' : 'rejected' } });
  });
}

export async function finishReview(tripId: string): Promise<void> {
  await db.trips.update(tripId, { reviewDone: true, status: 'archived', archivedAt: Date.now() });
}

export type { Template };
