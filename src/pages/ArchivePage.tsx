import { useLiveQuery } from 'dexie-react-hooks';
import { Archive, ArchiveRestore, Copy, MoreHorizontal, Save, Sparkles, Trash2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { db } from '../db/db';
import { deleteTrip, saveTripAsTemplate, unarchiveTrip } from '../db/repo';
import type { Trip } from '../db/types';
import { formatNightsDays, formatRange, tripLength } from '../logic/dates';
import { flagEmoji } from '../logic/flag';
import { Card, EmptyState } from '../ui/Controls';
import { useDialogs } from '../ui/Dialogs';
import { Header } from '../ui/Header';

export function ArchivePage() {
  const navigate = useNavigate();
  const { actions, confirm, prompt, toast } = useDialogs();
  const data = useLiveQuery(async () => {
    const trips = await db.trips.where('status').equals('archived').toArray();
    trips.sort((a, b) => b.endDate.localeCompare(a.endDate));
    const items = await db.tripItems.where('tripId').anyOf(trips.map((t) => t.id)).toArray();
    return trips.map((trip) => ({ trip, count: items.filter((i) => i.tripId === trip.id).length }));
  }, []);

  const menu = (trip: Trip) =>
    actions(trip.name, [
      { label: 'Als neue Reise duplizieren', icon: <Copy size={20} />, onSelect: () => navigate(`/new?from=${trip.id}`) },
      {
        label: 'Als Vorlage speichern',
        icon: <Save size={20} />,
        onSelect: async () => {
          const name = await prompt({ title: 'Als Vorlage speichern', initial: trip.name, confirmLabel: 'Speichern' });
          if (!name) return;
          await saveTripAsTemplate(trip.id, name);
          toast(`Vorlage «${name}» gespeichert`);
        },
      },
      ...(!trip.reviewDone ? [{ label: 'Rückblick nachholen', icon: <Sparkles size={20} />, onSelect: () => navigate(`/trip/${trip.id}/review`) }] : []),
      { label: 'Wiederherstellen', icon: <ArchiveRestore size={20} />, onSelect: () => unarchiveTrip(trip.id).then(() => toast('Reise wiederhergestellt')) },
      {
        label: 'Löschen',
        icon: <Trash2 size={20} />,
        danger: true,
        onSelect: async () => {
          if (await confirm({ title: 'Reise löschen?', message: `«${trip.name}» wird endgültig gelöscht.`, confirmLabel: 'Löschen', danger: true })) await deleteTrip(trip.id);
        },
      },
    ]);

  return (
    <div className="pb-28">
      <Header title="Archiv" subtitle="Vergangene Reisen" />
      <div className="space-y-3 px-4 pt-4">
        {data?.length === 0 && (
          <EmptyState icon={<Archive size={48} />} title="Noch nichts im Archiv">
            Nach dem Rückblick landen Reisen hier. Du kannst sie duplizieren oder als Vorlage speichern.
          </EmptyState>
        )}
        {data?.map(({ trip, count }) => {
          const len = tripLength(trip.startDate, trip.endDate);
          return (
            <Card key={trip.id} className="flex items-stretch overflow-hidden">
              <Link to={`/trip/${trip.id}`} className="min-w-0 flex-1 p-4 active:bg-surface-2">
                <div className="truncate text-lg font-semibold">{trip.name}</div>
                <div className="truncate text-sm text-muted">
                  {trip.destination && `${flagEmoji(trip.destination.countryCode)} ${trip.destination.name} · `}
                  {formatRange(trip.startDate, trip.endDate)}
                </div>
                <div className="text-sm text-muted">
                  {len && formatNightsDays(len)} · {count} Gegenstände
                </div>
              </Link>
              <button type="button" aria-label={`${trip.name}: Aktionen`} onClick={() => menu(trip)} className="flex w-14 shrink-0 items-center justify-center border-l border-line/60 text-muted active:bg-surface-2">
                <MoreHorizontal size={22} />
              </button>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
