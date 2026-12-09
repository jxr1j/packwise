import { useEffect, useState } from 'react';
import { updateTrip } from '../../db/repo';
import type { Place, Trip } from '../../db/types';
import { formatNightsDays, tripLength } from '../../logic/dates';
import { Button } from '../../ui/Button';
import { Field, TextInput } from '../../ui/Controls';
import { PlaceSearch } from '../../ui/PlaceSearch';
import { Sheet } from '../../ui/Sheet';

export function TripEditSheet({ trip, open, onClose }: { trip: Trip; open: boolean; onClose: () => void }) {
  const [name, setName] = useState(trip.name);
  const [destination, setDestination] = useState<Place | null>(trip.destination);
  const [startDate, setStartDate] = useState(trip.startDate);
  const [endDate, setEndDate] = useState(trip.endDate);

  useEffect(() => {
    if (!open) return;
    setName(trip.name);
    setDestination(trip.destination);
    setStartDate(trip.startDate);
    setEndDate(trip.endDate);
  }, [open, trip]);

  const len = tripLength(startDate, endDate);
  const save = async () => {
    if (!len) return;
    await updateTrip(trip.id, { name: name.trim() || trip.name, destination, startDate, endDate });
    onClose();
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Reise bearbeiten"
      footer={
        <Button variant="primary" className="w-full" disabled={!len} onClick={save}>
          Speichern
        </Button>
      }
    >
      <div className="space-y-4 pt-2">
        <Field label="Name">
          <TextInput value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="Reiseziel" group>
          <PlaceSearch value={destination} onChange={setDestination} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Hinreise">
            <TextInput
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                if (e.target.value > endDate) setEndDate(e.target.value);
              }}
            />
          </Field>
          <Field label="Rückreise">
            <TextInput type="date" value={endDate} min={startDate} onChange={(e) => setEndDate(e.target.value)} />
          </Field>
        </div>
        <p className={len ? 'text-sm text-muted' : 'text-sm text-danger'}>
          {len ? `${formatNightsDays(len)} · Mengen ohne Handänderung werden neu berechnet.` : 'Die Rückreise muss nach der Hinreise liegen.'}
        </p>
      </div>
    </Sheet>
  );
}
