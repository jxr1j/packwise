import { ShieldAlert } from 'lucide-react';
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSettings } from '../../hooks/data';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { Card } from '../../ui/Controls';

const DAY = 86_400_000;
const REMIND_AFTER = 30 * DAY;

/** Dezenter Hinweis auf der Startseite, wenn lange kein Backup gemacht wurde. */
export function BackupReminder({ hasData }: { hasData: boolean }) {
  const settings = useSettings();
  const navigate = useNavigate();
  const [snoozedUntil, setSnoozedUntil] = useLocalStorage<number>('packwise-backup-snooze', 0);
  const [firstSeen, setFirstSeen] = useLocalStorage<number>('packwise-first-seen', 0);

  // Erst nach einer Woche Nutzung erinnern
  useEffect(() => {
    if (!firstSeen) setFirstSeen(Date.now());
  }, [firstSeen, setFirstSeen]);

  if (!firstSeen) return null;
  const now = Date.now();
  const due = settings.lastBackupAt ? now - settings.lastBackupAt > REMIND_AFTER : now - firstSeen > 7 * DAY;
  if (!hasData || !due || now < snoozedUntil) return null;

  return (
    <Card className="mt-3 flex items-center gap-3 border-warn/40 p-3">
      <ShieldAlert size={22} className="shrink-0 text-warn" />
      <div className="min-w-0 flex-1 text-sm">
        <div className="font-semibold">Backup empfohlen</div>
        <div className="text-muted">{settings.lastBackupAt ? 'Dein letztes Backup ist über einen Monat alt.' : 'Deine Daten liegen nur auf diesem Gerät.'}</div>
      </div>
      <div className="flex shrink-0 flex-col">
        <button type="button" className="min-h-9 px-2 text-sm font-semibold text-accent" onClick={() => navigate('/settings', { state: { scrollTo: 'backup' } })}>
          Sichern
        </button>
        <button type="button" className="min-h-9 px-2 text-xs text-muted" onClick={() => setSnoozedUntil(now + 14 * DAY)}>
          Später
        </button>
      </div>
    </Card>
  );
}
