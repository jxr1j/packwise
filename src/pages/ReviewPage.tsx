import { useLiveQuery } from 'dexie-react-hooks';
import { Check, Plus, Sparkles, Trash2, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { db } from '../db/db';
import { addMissing, decideSuggestion, finishReview, removeMissing, toggleNotNeeded } from '../db/repo';
import { FALLBACK_CATEGORY_ID } from '../db/seed';
import { useCategories, useLuggage } from '../hooks/data';
import { groupItems } from '../logic/grouping';
import { buildReviewSuggestions, suggestionText } from '../logic/review';
import { Button } from '../ui/Button';
import { Card, EmptyState, TextInput } from '../ui/Controls';
import { useDialogs } from '../ui/Dialogs';
import { Header } from '../ui/Header';
import { Select } from '../ui/Select';
import { cn } from '../ui/cn';
import { ItemRow } from './trip/ItemRow';
import { GroupHeader } from './trip/shared';

type Step = 0 | 1 | 2;
const STEPS = ['Nicht gebraucht', 'Gefehlt', 'Vorschläge'];

export function ReviewPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { toast } = useDialogs();
  const [step, setStep] = useState<Step>(0);
  const trip = useLiveQuery(() => db.trips.get(id).then((t) => t ?? null), [id]);
  const items = useLiveQuery(() => db.tripItems.where('tripId').equals(id).toArray(), [id]);
  const templates = useLiveQuery(async () => {
    const [ts, its] = await Promise.all([db.templates.orderBy('order').toArray(), db.templateItems.toArray()]);
    return ts.map((t) => ({ id: t.id, name: t.name, itemNames: its.filter((i) => i.templateId === t.id).map((i) => i.name) }));
  }, []);
  const categories = useCategories() ?? [];
  const luggage = useLuggage() ?? [];

  const suggestions = useMemo(
    () => (trip && items && templates ? buildReviewSuggestions({ items, missing: trip.missing, templates }) : []),
    [trip, items, templates],
  );

  if (trip === null) {
    return (
      <div>
        <Header title="Rückblick" back="/" />
        <EmptyState title="Reise nicht gefunden" />
      </div>
    );
  }
  if (!trip || !items || !templates) return null;

  const open = suggestions.filter((s) => !trip.decided[s.key]);
  const accepted = Object.values(trip.decided).filter((v) => v === 'accepted').length;
  const notNeeded = items.filter((i) => i.notNeeded).length;

  const finish = async () => {
    await finishReview(trip.id);
    toast('Rückblick gespeichert, Reise archiviert');
    navigate('/archive', { replace: true });
  };

  return (
    <div className="pb-36">
      <Header title="Rückblick" subtitle={trip.name} back={`/trip/${trip.id}`}>
        <div className="flex gap-1 px-4 pb-3">
          {STEPS.map((label, i) => (
            <button
              key={label}
              type="button"
              onClick={() => setStep(i as Step)}
              className={cn('flex-1 rounded-lg py-2 text-xs font-semibold', i === step ? 'bg-accent/15 text-accent' : i < step ? 'text-fg' : 'text-muted')}
            >
              {i + 1}. {label}
            </button>
          ))}
        </div>
      </Header>

      <div className="px-4">
        {step === 0 && (
          <>
            <p className="pt-4 text-muted">Was hast du nicht gebraucht? Tippe die Gegenstände an.</p>
            {groupItems(items, 'category', categories, luggage).map((g) => (
              <section key={g.id}>
                <GroupHeader title={g.title} done={g.items.filter((i) => i.notNeeded).length} total={g.items.length} />
                <Card>
                  <ul>
                    {g.items.map((it) => (
                      <ItemRow
                        key={it.id}
                        name={it.name}
                        quantity={it.quantity}
                        checked={it.notNeeded}
                        tone="warn"
                        meta={it.notNeeded ? 'nicht gebraucht' : undefined}
                        onToggle={() => toggleNotNeeded(it.id)}
                      />
                    ))}
                  </ul>
                </Card>
              </section>
            ))}
          </>
        )}

        {step === 1 && <MissingStep tripId={trip.id} missing={trip.missing} templates={templates} tripTemplateIds={trip.templateIds} categories={categories} />}

        {step === 2 && (
          <div className="space-y-3 pt-4">
            <p className="text-muted">Vorschläge für deine Vorlagen – einzeln bestätigen oder ablehnen.</p>
            {open.length === 0 && (
              <EmptyState icon={<Sparkles size={40} />} title={suggestions.length === 0 && accepted === 0 ? 'Keine Vorschläge' : 'Alles entschieden'}>
                {notNeeded === 0 && trip.missing.length === 0
                  ? 'Du hast nichts als «nicht gebraucht» oder «gefehlt» markiert.'
                  : accepted > 0
                    ? `${accepted} ${accepted === 1 ? 'Änderung' : 'Änderungen'} an deinen Vorlagen übernommen.`
                    : 'Deine Vorlagen bleiben, wie sie sind.'}
              </EmptyState>
            )}
            {open.map((s) => (
              <Card key={s.key} className="p-4">
                <p className="font-medium">{suggestionText(s)}</p>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <Button icon={<X size={18} />} onClick={() => decideSuggestion(trip.id, s, false)}>
                    Nein
                  </Button>
                  <Button
                    variant="primary"
                    icon={<Check size={18} />}
                    onClick={async () => {
                      await decideSuggestion(trip.id, s, true);
                      toast(s.kind === 'remove' ? `Aus ${s.templateName} entfernt` : `Zu ${s.templateName} hinzugefügt`);
                    }}
                  >
                    {s.kind === 'remove' ? 'Entfernen' : 'Hinzufügen'}
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <div className="pb-safe-bar fixed inset-x-0 bottom-0 z-30 border-t border-line bg-bg/95 px-4 pt-3 backdrop-blur">
        <div className="mx-auto flex max-w-xl gap-3">
          {step > 0 && (
            <Button className="w-28" onClick={() => setStep((step - 1) as Step)}>
              Zurück
            </Button>
          )}
          {step < 2 ? (
            <Button variant="primary" className="flex-1" onClick={() => setStep((step + 1) as Step)}>
              Weiter
            </Button>
          ) : (
            <Button variant="primary" className="flex-1" onClick={finish}>
              Abschliessen
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

function MissingStep({
  tripId,
  missing,
  templates,
  tripTemplateIds,
  categories,
}: {
  tripId: string;
  missing: { id: string; name: string; categoryId: string; templateId: string | null }[];
  templates: { id: string; name: string }[];
  tripTemplateIds: string[];
  categories: { id: string; name: string }[];
}) {
  const ordered = [...templates.filter((t) => tripTemplateIds.includes(t.id)), ...templates.filter((t) => !tripTemplateIds.includes(t.id))];
  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState(FALLBACK_CATEGORY_ID);
  const [templateId, setTemplateId] = useState<string>(ordered[0]?.id ?? '');
  const tplName = new Map(templates.map((t) => [t.id, t.name]));
  const catName = new Map(categories.map((c) => [c.id, c.name]));

  return (
    <div className="space-y-4 pt-4">
      <p className="text-muted">Was hat gefehlt? Trag es ein und wähle, in welche Vorlage es künftig gehört.</p>
      <Card className="space-y-3 p-4">
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim()) return;
            addMissing(tripId, name, categoryId, templateId || null);
            setName('');
          }}
        >
          <TextInput value={name} onChange={(e) => setName(e.target.value)} placeholder="z. B. Powerbank" enterKeyHint="done" aria-label="Was hat gefehlt?" />
          <div className="grid grid-cols-2 gap-2">
            <Select ariaLabel="Kategorie" value={categoryId} onChange={setCategoryId} options={categories.map((c) => ({ value: c.id, label: c.name }))} />
            <Select
              ariaLabel="Vorlage"
              value={templateId}
              onChange={setTemplateId}
              options={[...ordered.map((t) => ({ value: t.id, label: `→ ${t.name}` })), { value: '', label: 'Nur notieren' }]}
            />
          </div>
          <Button type="submit" variant="primary" className="w-full" icon={<Plus size={18} />} disabled={!name.trim()}>
            Hinzufügen
          </Button>
        </form>
      </Card>
      {missing.length > 0 && (
        <Card>
          <ul>
            {missing.map((m) => (
              <li key={m.id} className="flex items-center gap-3 border-b border-line/60 py-2 pl-4 last:border-0">
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium">{m.name}</div>
                  <div className="truncate text-xs text-muted">
                    {catName.get(m.categoryId) ?? '–'} · {m.templateId ? `für ${tplName.get(m.templateId) ?? 'gelöschte Vorlage'}` : 'nur notiert'}
                  </div>
                </div>
                <button type="button" aria-label={`${m.name} entfernen`} onClick={() => removeMissing(tripId, m.id)} className="flex h-12 w-12 items-center justify-center text-muted active:bg-surface-2">
                  <Trash2 size={18} />
                </button>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
