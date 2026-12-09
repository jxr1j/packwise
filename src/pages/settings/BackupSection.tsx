import { useLiveQuery } from 'dexie-react-hooks';
import { Download, ShieldCheck, ShieldAlert, Upload } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { exportBackup, importBackup, markBackupDone } from '../../db/backupIO';
import { db } from '../../db/db';
import { backupFileName, backupSummary, parseBackup } from '../../logic/backup';
import { formatTimestamp } from '../../logic/dates';
import { Button } from '../../ui/Button';
import { Card, SectionTitle } from '../../ui/Controls';
import { useDialogs } from '../../ui/Dialogs';

async function saveFile(file: File): Promise<boolean> {
  const mobile = window.matchMedia('(pointer: coarse)').matches;
  if (mobile && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: file.name });
      return true;
    } catch (e) {
      if ((e as Error).name === 'AbortError') return false;
    }
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 5000);
  return true;
}

export function BackupSection() {
  const { confirm, toast } = useDialogs();
  const settings = useLiveQuery(() => db.settings.get('main'), []);
  const input = useRef<HTMLInputElement>(null);
  const [persisted, setPersisted] = useState<boolean | null>(null);

  useEffect(() => {
    navigator.storage?.persisted?.().then(setPersisted).catch(() => setPersisted(null));
  }, []);

  const doExport = async () => {
    const backup = await exportBackup();
    const file = new File([JSON.stringify(backup, null, 2)], backupFileName(), { type: 'application/json' });
    if (await saveFile(file)) {
      await markBackupDone();
      toast('Backup erstellt');
    }
  };

  const doImport = async (f: File) => {
    const res = parseBackup(await f.text());
    if (!res.ok) {
      toast(res.error, { duration: 5000 });
      return;
    }
    const ok = await confirm({
      title: 'Backup wiederherstellen?',
      message: (
        <>
          Backup vom {formatTimestamp(Date.parse(res.backup.exportedAt))}: {backupSummary(res.backup)}.<br />
          <strong>Alle aktuellen Daten auf diesem Gerät werden ersetzt.</strong>
        </>
      ),
      confirmLabel: 'Wiederherstellen',
      danger: true,
    });
    if (!ok) return;
    await importBackup(res.backup);
    toast('Backup wiederhergestellt');
  };

  return (
    <>
      <SectionTitle>Daten & Backup</SectionTitle>
      <Card className="space-y-3 p-4" >
        <div id="backup" className="scroll-mt-24 text-sm text-muted">
          Alle Daten liegen nur auf diesem Gerät. Ein Backup (JSON) schützt vor Verlust und ermöglicht den Umzug auf ein neues Handy.
        </div>
        <div className="text-sm">{settings?.lastBackupAt ? `Letztes Backup: ${formatTimestamp(settings.lastBackupAt)}` : 'Noch kein Backup erstellt.'}</div>
        <div className="grid grid-cols-2 gap-3">
          <Button variant="primary" icon={<Download size={18} />} onClick={doExport}>
            Exportieren
          </Button>
          <Button icon={<Upload size={18} />} onClick={() => input.current?.click()}>
            Importieren
          </Button>
        </div>
        <input
          ref={input}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f) doImport(f);
          }}
        />
        {persisted !== null && (
          <div className="flex items-start gap-2 text-xs text-muted">
            {persisted ? <ShieldCheck size={16} className="shrink-0 text-accent" /> : <ShieldAlert size={16} className="shrink-0 text-warn" />}
            <span>
              {persisted
                ? 'Speicher ist geschützt: Der Browser löscht die Daten nicht automatisch.'
                : 'Speicher ist nicht dauerhaft geschützt. Installiere die App auf dem Homebildschirm und mach regelmässig ein Backup.'}
            </span>
          </div>
        )}
      </Card>
    </>
  );
}
