import { describe, expect, it } from 'vitest';
import { buildSeedTemplates, DEFAULT_CATEGORIES, DEFAULT_LUGGAGE } from '../db/seed';
import { backupFileName, backupSummary, createBackup, parseBackup, SCHEMA_VERSION, type BackupData } from './backup';

const sample = (): BackupData => {
  const { templates, items } = buildSeedTemplates(0);
  return {
    categories: DEFAULT_CATEGORIES,
    luggage: DEFAULT_LUGGAGE,
    templates,
    templateItems: items,
    trips: [],
    tripItems: [],
    settings: [{ key: 'main', houseChecklist: [{ id: 'h1', text: 'Herd aus' }], theme: 'dark', lastBackupAt: null }],
  };
};

describe('Backup', () => {
  it('Export → Import ergibt dieselben Daten (mit Schema-Version)', () => {
    const file = createBackup(sample(), new Date('2026-12-09T10:00:00Z'));
    expect(file.schemaVersion).toBe(SCHEMA_VERSION);
    expect(file.app).toBe('packwise');
    const res = parseBackup(JSON.stringify(file));
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.backup.data.templates).toEqual(file.data.templates);
      expect(res.backup.data.templateItems).toEqual(file.data.templateItems);
      expect(res.backup.exportedAt).toBe('2026-12-09T10:00:00.000Z');
    }
  });

  it('lehnt kaputte oder fremde Dateien ab', () => {
    expect(parseBackup('kein json')).toMatchObject({ ok: false });
    expect(parseBackup(JSON.stringify({ app: 'andere-app', schemaVersion: 1, data: {} }))).toEqual({ ok: false, error: 'Das ist kein Packwise-Backup.' });
    expect(parseBackup(JSON.stringify({ app: 'packwise', schemaVersion: 0, data: sample() }))).toMatchObject({ ok: false });
  });

  it('lehnt Backups aus einer neueren Schema-Version ab', () => {
    const res = parseBackup(JSON.stringify({ app: 'packwise', schemaVersion: SCHEMA_VERSION + 1, exportedAt: '', data: sample() }));
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error).toMatch(/neueren App-Version/);
  });

  it('meldet fehlende Tabellen und ungültige Einträge', () => {
    const data = sample() as Partial<BackupData>;
    delete data.trips;
    expect(parseBackup(JSON.stringify({ app: 'packwise', schemaVersion: 1, data }))).toEqual({ ok: false, error: 'Im Backup fehlt «trips».' });
    const bad = { ...sample(), templates: [{ name: 'ohne id' }] };
    expect(parseBackup(JSON.stringify({ app: 'packwise', schemaVersion: 1, data: bad }))).toMatchObject({ ok: false });
  });

  it('ergänzt fehlende optionale Felder bei Reisen und Gegenständen', () => {
    const data = {
      ...sample(),
      trips: [{ id: 't1', name: 'Alt', startDate: '2026-01-01', endDate: '2026-01-03' }],
      tripItems: [{ id: 'i1', tripId: 't1', name: 'Socken', categoryId: 'cat-kleidung' }],
    };
    const res = parseBackup(JSON.stringify({ app: 'packwise', schemaVersion: 1, data }));
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.backup.data.trips[0]).toMatchObject({ status: 'active', houseChecks: [], missing: [], decided: {}, destination: null });
      expect(res.backup.data.tripItems[0]).toMatchObject({ quantity: 1, packed: false, returnPacked: false, rules: [], luggageId: null });
    }
  });

  it('Zusammenfassung mit Einzahl/Mehrzahl', () => {
    const data = { ...sample(), trips: [{ id: 't', name: 'X', startDate: '2026-01-01', endDate: '2026-01-02' }] } as unknown as BackupData;
    expect(backupSummary(createBackup(data))).toMatch(/^6 Vorlagen, 1 Reise, \d+ Gegenstände$/);
  });

  it('Dateiname mit Datum', () => {
    expect(backupFileName(new Date(2026, 11, 9))).toBe('packwise-backup-2026-12-09.json');
  });
});
