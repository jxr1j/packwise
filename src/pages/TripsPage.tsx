import { useLiveQuery } from 'dexie-react-hooks';
import { Luggage, MapPin, Plus, Sparkles } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { db } from '../db/db';
import type { Trip } from '../db/types';
import { diffDays, formatNightsDays, formatRange, todayISO, tripLength, tripTiming } from '../logic/dates';
import { flagEmoji } from '../logic/flag';
import { BackupReminder } from './settings/BackupReminder';
import { Card, EmptyState, Fab, ProgressBar, SectionTitle } from '../ui/Controls';
import { Header } from '../ui/Header';
import { cn } from '../ui/cn';

interface TripWithStats {
  trip: Trip;
  total: number;
  packed: number;
}

export function TripsPage() {
  const navigate = useNavigate();
  const today = todayISO();
  const data = useLiveQuery(async () => {
    const trips = await db.trips.where('status').equals('active').toArray();
    trips.sort((a, b) => a.startDate.localeCompare(b.startDate));
    const items = await db.tripItems.where('tripId').anyOf(trips.map((t) => t.id)).toArray();
    return trips.map((trip): TripWithStats => {
      const own = items.filter((i) => i.tripId === trip.id);
      return { trip, total: own.length, packed: own.filter((i) => i.packed).length };
    });
  }, []);

  const reviewDue = (data ?? []).filter((d) => diffDays(d.trip.endDate, today) > 0);
  const current = (data ?? []).filter((d) => diffDays(d.trip.endDate, today) <= 0);

  return (
    <div className="pb-40">
      <Header title="Packwise" subtitle="Deine Reisen" />
      <div className="px-4">
        <BackupReminder hasData={(data?.length ?? 0) > 0} />
        {reviewDue.length > 0 && (
          <>
            <SectionTitle>Rückblick fällig</SectionTitle>
            <div className="space-y-3">
              {reviewDue.map((d) => (
                <Card key={d.trip.id} className="flex items-stretch overflow-hidden border-info/40 bg-info/10">
                  <Link to={`/trip/${d.trip.id}/review`} className="flex min-w-0 flex-1 items-center gap-3 p-4 active:bg-info/15">
                    <Sparkles className="shrink-0 text-info" size={24} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-semibold">{d.trip.name}</div>
                      <div className="text-sm text-muted">Was hast du nicht gebraucht? Was hat gefehlt?</div>
                    </div>
                  </Link>
                  <Link to={`/trip/${d.trip.id}`} className="flex w-16 shrink-0 items-center justify-center border-l border-info/30 text-xs font-semibold text-info active:bg-info/15">
                    Liste
                  </Link>
                </Card>
              ))}
            </div>
          </>
        )}

        {data && data.length === 0 && (
          <EmptyState icon={<Luggage size={48} />} title="Noch keine Reise">
            Tippe auf «Neue Reise» und kombiniere deine Vorlagen.
          </EmptyState>
        )}

        {current.length > 0 && (
          <>
            <SectionTitle>Bevorstehend & unterwegs</SectionTitle>
            <div className="space-y-3">
              {current.map((d) => (
                <TripCard key={d.trip.id} {...d} today={today} />
              ))}
            </div>
          </>
        )}
      </div>
      <Fab label="Neue Reise" icon={<Plus size={22} />} onClick={() => navigate('/new')} />
    </div>
  );
}

function TripCard({ trip, total, packed, today }: TripWithStats & { today: string }) {
  const len = tripLength(trip.startDate, trip.endDate);
  const timing = tripTiming(trip.startDate, trip.endDate, today);
  const done = total > 0 && packed === total;
  return (
    <Link to={`/trip/${trip.id}`} className="block active:opacity-80">
      <Card className="p-4">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <div className="truncate text-lg font-semibold">{trip.name}</div>
            {trip.destination && (
              <div className="flex items-center gap-1 truncate text-sm text-muted">
                <MapPin size={14} /> {flagEmoji(trip.destination.countryCode)} {trip.destination.name}, {trip.destination.country}
              </div>
            )}
            <div className="text-sm text-muted">
              {formatRange(trip.startDate, trip.endDate)}
              {len && ` · ${formatNightsDays(len)}`}
            </div>
          </div>
          <span
            className={cn(
              'shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold',
              timing === 'unterwegs' || timing === 'heute' ? 'bg-accent/15 text-accent' : 'bg-surface-2 text-muted',
            )}
          >
            {timing}
          </span>
        </div>
        <div className="mt-3 flex items-center gap-3">
          <ProgressBar value={packed} max={total} />
          <span className={cn('shrink-0 text-sm tabular-nums', done ? 'text-accent' : 'text-muted')}>
            {packed} von {total}
          </span>
        </div>
      </Card>
    </Link>
  );
}
