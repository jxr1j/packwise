import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { db } from '../db/db';
import { uid } from '../db/ids';
import {
  addCategory,
  addLuggage,
  deleteCategory,
  deleteLuggage,
  renameCategory,
  renameLuggage,
  reorderCategories,
  reorderLuggage,
  setHouseChecklist,
  updateSettings,
} from '../db/repo';
import { useCategories, useLuggage, useSettings } from '../hooks/data';
import { Segmented, SectionTitle } from '../ui/Controls';
import { Header } from '../ui/Header';
import { SortableList } from '../ui/SortableList';
import { AboutSection } from './settings/AboutSection';
import { BackupSection } from './settings/BackupSection';

export function SettingsPage() {
  const settings = useSettings();
  const categories = useCategories() ?? [];
  const luggage = useLuggage() ?? [];
  const usage = useLiveQuery(async () => {
    const [t, i] = await Promise.all([db.templateItems.toArray(), db.tripItems.toArray()]);
    const cat = new Map<string, number>();
    const lug = new Map<string, number>();
    for (const x of [...t, ...i]) {
      cat.set(x.categoryId, (cat.get(x.categoryId) ?? 0) + 1);
      if (x.luggageId) lug.set(x.luggageId, (lug.get(x.luggageId) ?? 0) + 1);
    }
    return { cat, lug };
  }, []);

  const house = settings.houseChecklist;
  const location = useLocation();
  const scrollTo = (location.state as { scrollTo?: string } | null)?.scrollTo;
  useEffect(() => {
    if (!scrollTo) return;
    const t = window.setTimeout(() => document.getElementById(scrollTo)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 150);
    return () => window.clearTimeout(t);
  }, [scrollTo]);

  return (
    <div className="pb-28">
      <Header title="Einstellungen" />
      <div className="px-4">
        <SectionTitle>Darstellung</SectionTitle>
        <Segmented
          value={settings.theme}
          onChange={(theme) => updateSettings({ theme })}
          options={[
            { value: 'dark', label: 'Dunkel' },
            { value: 'light', label: 'Hell' },
            { value: 'system', label: 'System' },
          ]}
        />

        <SectionTitle>Kategorien</SectionTitle>
        <SortableList
          entries={categories.map((c) => ({ id: c.id, label: c.name }))}
          onReorder={reorderCategories}
          onRename={renameCategory}
          onDelete={deleteCategory}
          onAdd={addCategory}
          addPlaceholder="Neue Kategorie"
          minEntries={1}
          deleteConfirm={(e) => {
            const n = usage?.cat.get(e.id) ?? 0;
            return n > 0 ? `${n} Gegenstände wandern nach «Sonstiges».` : null;
          }}
        />
        <p className="px-1 pt-2 text-xs text-muted">Am Griff ziehen zum Sortieren, auf den Namen tippen zum Umbenennen.</p>

        <SectionTitle>Gepäckstücke</SectionTitle>
        <SortableList
          entries={luggage.map((l) => ({ id: l.id, label: l.name }))}
          onReorder={reorderLuggage}
          onRename={renameLuggage}
          onDelete={deleteLuggage}
          onAdd={addLuggage}
          addPlaceholder="z. B. Skisack"
          deleteConfirm={(e) => {
            const n = usage?.lug.get(e.id) ?? 0;
            return n > 0 ? `${n} Gegenstände verlieren ihre Zuordnung.` : null;
          }}
        />

        <SectionTitle>Haus-Checkliste (Standard)</SectionTitle>
        <SortableList
          entries={house.map((h) => ({ id: h.id, label: h.text }))}
          onReorder={(ids) => setHouseChecklist(ids.map((id) => house.find((h) => h.id === id)!).filter(Boolean))}
          onRename={(id, text) => setHouseChecklist(house.map((h) => (h.id === id ? { ...h, text } : h)))}
          onDelete={(id) => setHouseChecklist(house.filter((h) => h.id !== id))}
          onAdd={(text) => setHouseChecklist([...house, { id: uid(), text }])}
          addPlaceholder="z. B. Briefkasten leeren lassen"
        />
        <p className="px-1 pt-2 text-xs text-muted">Gilt für neue Reisen. Bestehende Reisen behalten ihre Liste.</p>

        <BackupSection />
        <AboutSection />
      </div>
    </div>
  );
}
