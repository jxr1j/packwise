import { useLiveQuery } from 'dexie-react-hooks';
import {
  Archive,
  ArchiveRestore,
  Copy,
  Info,
  Layers,
  ListChecks,
  MoreVertical,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  Undo2,
  Zap,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { db } from '../db/db';
import { archiveTrip, deleteTrip, resetHouseChecks, resetPacked, saveTripAsTemplate, unarchiveTrip } from '../db/repo';
import type { TripItem } from '../db/types';
import { useCategories, useLuggage } from '../hooks/data';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { useRate, useWeather } from '../hooks/useSync';
import { diffDays, formatNightsDays, formatRange, todayISO, tripLength } from '../logic/dates';
import { flagEmoji } from '../logic/flag';
import type { GroupMode } from '../logic/grouping';
import { TabBar } from '../ui/BottomNav';
import { IconButton } from '../ui/Button';
import { Card, EmptyState, Fab, ProgressBar } from '../ui/Controls';
import { useDialogs } from '../ui/Dialogs';
import { Header } from '../ui/Header';
import { AddTemplatesSheet } from './trip/AddTemplatesSheet';
import { DepartureTab } from './trip/DepartureTab';
import { InfoTab } from './trip/InfoTab';
import { ItemSheet, type ItemSheetState } from './trip/ItemSheet';
import { PackTab } from './trip/PackTab';
import { ReturnTab } from './trip/ReturnTab';
import { TripSuggestions } from './trip/TripSuggestions';
import { TripEditSheet } from './trip/TripEditSheet';

type Tab = 'pack' | 'departure' | 'return' | 'info';

export function TripPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const tab = (params.get('tab') as Tab) || 'pack';
  const setTab = (t: Tab) => {
    setParams(t === 'pack' ? {} : { tab: t }, { replace: true });
    window.scrollTo(0, 0);
  };
  const { confirm, prompt, actions, toast } = useDialogs();

  const trip = useLiveQuery(() => db.trips.get(id).then((t) => t ?? null), [id]);
  const items = useLiveQuery(() => db.tripItems.where('tripId').equals(id).toArray(), [id]);
  const categories = useCategories() ?? [];
  const luggage = useLuggage() ?? [];

  const [mode, setMode] = useLocalStorage<GroupMode>('packwise-view', 'category');
  const [hideDone, setHideDone] = useLocalStorage('packwise-hide-done', false);
  const [returnMode, setReturnMode] = useLocalStorage<GroupMode>('packwise-return-view', 'luggage');
  const [returnHideDone, setReturnHideDone] = useLocalStorage('packwise-return-hide-done', false);
  const [sheet, setSheet] = useState<ItemSheetState>({ open: false });
  const [editTrip, setEditTrip] = useState(false);
  const [addTemplates, setAddTemplates] = useState(false);
  // Online-Daten beim Öffnen der Reise laden/aktualisieren (danach offline verfügbar)
  const weather = useWeather(trip);
  const rate = useRate(trip?.destination?.countryCode);

  if (trip === null) {
    return (
      <div>
        <Header title="Reise" back="/" />
        <EmptyState title="Reise nicht gefunden">
          <Link to="/" className="text-accent">
            Zur Übersicht
          </Link>
        </EmptyState>
      </div>
    );
  }
  if (!trip || !items) return null;

  const len = tripLength(trip.startDate, trip.endDate);
  const nights = len?.nights ?? 0;
  const total = items.length;
  const packed = items.filter((i) => i.packed).length;
  const returned = items.filter((i) => i.returnPacked).length;
  const lastOpen = items.filter((i) => i.lastMinute && !i.packed).length;
  const houseOpen = trip.houseChecks.filter((c) => !c.done).length;
  const ended = diffDays(trip.endDate, todayISO()) > 0;
  const archived = trip.status === 'archived';

  const openEdit = (item: TripItem) => setSheet({ open: true, item });
  const openAdd = (defaults?: ItemSheetState['defaults']) => setSheet({ open: true, defaults });

  const openMenu = () =>
    actions(trip.name, [
      { label: 'Reise bearbeiten', icon: <Pencil size={20} />, onSelect: () => setEditTrip(true) },
      { label: 'Gegenstand hinzufügen', icon: <Plus size={20} />, onSelect: () => openAdd() },
      { label: 'Vorlage hinzufügen', icon: <Layers size={20} />, onSelect: () => setAddTemplates(true) },
      ...(ended && !archived ? [{ label: 'Rückblick starten', icon: <Sparkles size={20} />, onSelect: () => navigate(`/trip/${trip.id}/review`) }] : []),
      {
        label: 'Häkchen zurücksetzen',
        icon: <RotateCcw size={20} />,
        onSelect: async () => {
          if (await confirm({ title: 'Häkchen zurücksetzen?', message: 'Alle Gegenstände und die Haus-Checkliste werden wieder als offen markiert.', confirmLabel: 'Zurücksetzen' })) {
            await resetPacked(trip.id);
            await resetHouseChecks(trip.id);
          }
        },
      },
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
      archived
        ? { label: 'Wiederherstellen', icon: <ArchiveRestore size={20} />, onSelect: () => unarchiveTrip(trip.id).then(() => toast('Reise wiederhergestellt')) }
        : {
            label: 'Archivieren',
            icon: <Archive size={20} />,
            onSelect: async () => {
              await archiveTrip(trip.id);
              toast('Reise archiviert');
              navigate('/');
            },
          },
      {
        label: 'Reise löschen',
        icon: <Trash2 size={20} />,
        danger: true,
        onSelect: async () => {
          if (await confirm({ title: 'Reise löschen?', message: `«${trip.name}» und ihre Packliste werden endgültig gelöscht.`, confirmLabel: 'Löschen', danger: true })) {
            await deleteTrip(trip.id);
            navigate(archived ? '/archive' : '/');
          }
        },
      },
    ]);

  const subtitle = (
    <>
      {trip.destination && `${flagEmoji(trip.destination.countryCode)} ${trip.destination.name} · `}
      {formatRange(trip.startDate, trip.endDate)}
      {len && ` · ${formatNightsDays(len)}`}
    </>
  );

  const progress =
    tab === 'return' ? (
      <ProgressLine label={`${returned} von ${total}`} suffix="wieder eingepackt" value={returned} max={total} tone="info" />
    ) : tab === 'info' ? null : (
      <ProgressLine label={`${packed} von ${total}`} suffix="eingepackt" value={packed} max={total} />
    );

  return (
    <div className="pb-44">
      <Header
        title={trip.name}
        subtitle={subtitle}
        back={archived ? '/archive' : '/'}
        actions={
          <IconButton label="Menü" onClick={openMenu}>
            <MoreVertical size={22} />
          </IconButton>
        }
      >
        {progress}
      </Header>

      {archived && (
        <div className="px-4 pt-3">
          <Card className="flex items-center gap-3 p-3 text-sm">
            <Archive size={18} className="text-muted" />
            <span className="flex-1 text-muted">Archivierte Reise</span>
            <button type="button" className="min-h-10 px-2 font-semibold text-accent" onClick={() => navigate(`/new?from=${trip.id}`)}>
              Duplizieren
            </button>
          </Card>
        </div>
      )}
      {ended && !archived && (
        <div className="px-4 pt-3">
          <Link to={`/trip/${trip.id}/review`}>
            <Card className="flex items-center gap-3 border-info/40 bg-info/10 p-3">
              <Sparkles size={20} className="text-info" />
              <span className="flex-1 text-sm">Reise vorbei – kurzer Rückblick?</span>
              <span className="text-sm font-semibold text-info">Starten</span>
            </Card>
          </Link>
        </div>
      )}

      {tab === 'pack' && (
        <PackTab
          items={items}
          categories={categories}
          luggage={luggage}
          mode={mode}
          onMode={setMode}
          hideDone={hideDone}
          onHideDone={setHideDone}
          onEdit={openEdit}
          onGoDeparture={() => setTab('departure')}
          suggestions={!archived && <TripSuggestions trip={trip} items={items} categories={categories} weatherDays={weather.entry?.data.days} limit={3} />}
        />
      )}
      {tab === 'departure' && <DepartureTab trip={trip} items={items} onEdit={openEdit} onAdd={() => openAdd({ lastMinute: true })} />}
      {tab === 'return' && (
        <ReturnTab
          tripId={trip.id}
          items={items}
          categories={categories}
          luggage={luggage}
          mode={returnMode}
          onMode={setReturnMode}
          hideDone={returnHideDone}
          onHideDone={setReturnHideDone}
        />
      )}
      {tab === 'info' && <InfoTab trip={trip} items={items} categories={categories} weather={weather} rate={rate} onEditTrip={() => setEditTrip(true)} />}

      {tab === 'pack' && <Fab compact label="Gegenstand hinzufügen" icon={<Plus size={26} />} onClick={() => openAdd()} />}

      <TabBar<Tab>
        value={tab}
        onChange={setTab}
        tabs={[
          { value: 'pack', label: 'Packen', icon: ListChecks },
          { value: 'departure', label: 'Abfahrt', icon: Zap, badge: lastOpen + houseOpen, tone: 'warn' },
          { value: 'return', label: 'Rückreise', icon: Undo2 },
          { value: 'info', label: 'Reiseziel', icon: Info },
        ]}
      />

      <ItemSheet state={sheet} onClose={() => setSheet({ open: false })} tripId={trip.id} nights={nights} categories={categories} luggage={luggage} />
      <TripEditSheet trip={trip} open={editTrip} onClose={() => setEditTrip(false)} />
      <AddTemplatesSheet trip={trip} open={addTemplates} onClose={() => setAddTemplates(false)} />
    </div>
  );
}

function ProgressLine({ label, suffix, value, max, tone }: { label: string; suffix: string; value: number; max: number; tone?: 'info' }) {
  return (
    <div className="flex items-center gap-3 px-4 pb-3">
      <span className="shrink-0 text-sm">
        <span className="text-lg font-bold tabular-nums">{label}</span> <span className="text-muted">{suffix}</span>
      </span>
      <ProgressBar value={value} max={max} tone={tone} />
    </div>
  );
}
