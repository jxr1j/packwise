import { createBackup, type BackupFile } from '../logic/backup';
import { db } from './db';
import { updateSettings } from './repo';

export async function exportBackup(): Promise<BackupFile> {
  const [categories, luggage, templates, templateItems, trips, tripItems, settings] = await Promise.all([
    db.categories.toArray(),
    db.luggage.toArray(),
    db.templates.toArray(),
    db.templateItems.toArray(),
    db.trips.toArray(),
    db.tripItems.toArray(),
    db.settings.toArray(),
  ]);
  return createBackup({ categories, luggage, templates, templateItems, trips, tripItems, settings });
}

export async function markBackupDone(): Promise<void> {
  await updateSettings({ lastBackupAt: Date.now() });
}

/** Ersetzt alle Daten (ausser dem Cache für Wetter/Kurse) durch das Backup. */
export async function importBackup(file: BackupFile): Promise<void> {
  const d = file.data;
  await db.transaction('rw', [db.categories, db.luggage, db.templates, db.templateItems, db.trips, db.tripItems, db.settings], async () => {
    await Promise.all([db.categories.clear(), db.luggage.clear(), db.templates.clear(), db.templateItems.clear(), db.trips.clear(), db.tripItems.clear(), db.settings.clear()]);
    await db.categories.bulkAdd(d.categories);
    await db.luggage.bulkAdd(d.luggage);
    await db.templates.bulkAdd(d.templates);
    await db.templateItems.bulkAdd(d.templateItems);
    await db.trips.bulkAdd(d.trips);
    await db.tripItems.bulkAdd(d.tripItems);
    await db.settings.bulkAdd(d.settings);
  });
}
