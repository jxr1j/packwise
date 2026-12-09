import type { Category, Luggage, Settings, Template, TemplateItem, Trip, TripItem } from '../db/types';

export const BACKUP_APP = 'packwise';
/** Bei Änderungen am Datenformat erhöhen und in migrate() nachziehen. */
export const SCHEMA_VERSION = 1;

export interface BackupData {
  categories: Category[];
  luggage: Luggage[];
  templates: Template[];
  templateItems: TemplateItem[];
  trips: Trip[];
  tripItems: TripItem[];
  settings: Settings[];
}

export interface BackupFile {
  app: typeof BACKUP_APP;
  schemaVersion: number;
  exportedAt: string;
  data: BackupData;
}

export type ParseResult = { ok: true; backup: BackupFile } | { ok: false; error: string };

const TABLES: (keyof BackupData)[] = ['categories', 'luggage', 'templates', 'templateItems', 'trips', 'tripItems', 'settings'];

export function createBackup(data: BackupData, now: Date = new Date()): BackupFile {
  return { app: BACKUP_APP, schemaVersion: SCHEMA_VERSION, exportedAt: now.toISOString(), data };
}

export function backupFileName(now: Date = new Date()): string {
  const d = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  return `packwise-backup-${d}.json`;
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const hasId = (v: unknown, key = 'id') => isObj(v) && typeof v[key] === 'string' && (v[key] as string).length > 0;

/** Ältere Backups auf die aktuelle Schema-Version heben (v1 ist die erste Version). */
function migrate(file: BackupFile): BackupFile {
  return { ...file, schemaVersion: SCHEMA_VERSION };
}

/** Fehlende optionale Felder ergänzen, damit auch ältere/handbearbeitete Backups funktionieren. */
function normalize(data: BackupData): BackupData {
  return {
    ...data,
    trips: data.trips.map((t) => ({
      ...t,
      destination: t.destination ?? null,
      templateIds: t.templateIds ?? [],
      status: t.status === 'archived' ? 'archived' : 'active',
      houseChecks: t.houseChecks ?? [],
      dismissedSuggestions: t.dismissedSuggestions ?? [],
      missing: t.missing ?? [],
      decided: t.decided ?? {},
      reviewDone: t.reviewDone ?? false,
      createdAt: t.createdAt ?? Date.now(),
      archivedAt: t.archivedAt ?? null,
    })),
    tripItems: data.tripItems.map((i) => ({
      ...i,
      quantity: typeof i.quantity === 'number' && i.quantity > 0 ? i.quantity : 1,
      rules: i.rules ?? [],
      manualQuantity: i.manualQuantity ?? false,
      luggageId: i.luggageId ?? null,
      lastMinute: i.lastMinute ?? false,
      packed: i.packed ?? false,
      returnPacked: i.returnPacked ?? false,
      notNeeded: i.notNeeded ?? false,
      sourceTemplateIds: i.sourceTemplateIds ?? [],
      addedManually: i.addedManually ?? false,
      order: i.order ?? 0,
    })),
    templateItems: data.templateItems.map((i) => ({
      ...i,
      rule: i.rule ?? { kind: 'fixed', amount: 1, max: null },
      luggageId: i.luggageId ?? null,
      lastMinute: i.lastMinute ?? false,
      order: i.order ?? 0,
    })),
  };
}

export function parseBackup(text: string): ParseResult {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return { ok: false, error: 'Die Datei ist keine gültige JSON-Datei.' };
  }
  if (!isObj(json) || json.app !== BACKUP_APP) return { ok: false, error: 'Das ist kein Packwise-Backup.' };
  const version = json.schemaVersion;
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) return { ok: false, error: 'Unbekannte Schema-Version im Backup.' };
  if (version > SCHEMA_VERSION) return { ok: false, error: `Das Backup stammt aus einer neueren App-Version (Schema ${version}). Bitte die App aktualisieren.` };
  if (!isObj(json.data)) return { ok: false, error: 'Das Backup enthält keine Daten.' };
  const data = json.data as Record<string, unknown>;
  for (const t of TABLES) {
    const rows = data[t];
    if (!Array.isArray(rows)) return { ok: false, error: `Im Backup fehlt «${t}».` };
    const key = t === 'settings' ? 'key' : 'id';
    if (!rows.every((r) => hasId(r, key))) return { ok: false, error: `Ungültige Einträge in «${t}».` };
  }
  const tripsOk = (data.trips as unknown[]).every((t) => isObj(t) && typeof t.startDate === 'string' && typeof t.endDate === 'string');
  if (!tripsOk) return { ok: false, error: 'Ungültige Reisedaten im Backup.' };
  const file = migrate(json as unknown as BackupFile);
  return { ok: true, backup: { ...file, data: normalize(file.data) } };
}

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export function backupSummary(b: BackupFile): string {
  const d = b.data;
  return [count(d.templates.length, 'Vorlage', 'Vorlagen'), count(d.trips.length, 'Reise', 'Reisen'), count(d.tripItems.length + d.templateItems.length, 'Gegenstand', 'Gegenstände')].join(', ');
}
