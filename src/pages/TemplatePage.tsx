import { useLiveQuery } from 'dexie-react-hooks';
import { MoreVertical, Plus, Zap } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { db } from '../db/db';
import type { TemplateItem } from '../db/types';
import { useCategories, useLuggage } from '../hooks/data';
import { groupItems } from '../logic/grouping';
import { describeRule } from '../logic/quantity';
import { IconButton } from '../ui/Button';
import { Card, EmptyState, Fab } from '../ui/Controls';
import { useDialogs } from '../ui/Dialogs';
import { Header } from '../ui/Header';
import { TemplateItemSheet } from './templates/TemplateItemSheet';
import { useTemplateActions } from './TemplatesPage';

export function TemplatePage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { actions } = useDialogs();
  const templateActions = useTemplateActions();
  const template = useLiveQuery(() => db.templates.get(id).then((t) => t ?? null), [id]);
  const items = useLiveQuery(() => db.templateItems.where('templateId').equals(id).toArray(), [id]);
  const categories = useCategories() ?? [];
  const luggage = useLuggage() ?? [];
  const [sheet, setSheet] = useState<{ open: boolean; item?: TemplateItem; categoryId?: string }>({ open: false });

  if (template === null) {
    return (
      <div>
        <Header title="Vorlage" back="/templates" />
        <EmptyState title="Vorlage nicht gefunden">
          <Link to="/templates" className="text-accent">
            Zu den Vorlagen
          </Link>
        </EmptyState>
      </div>
    );
  }
  if (!template || !items) return null;

  const lugName = new Map(luggage.map((l) => [l.id, l.name]));
  const groups = groupItems(items, 'category', categories, luggage);

  return (
    <div className="pb-40">
      <Header
        title={template.name}
        subtitle={items.length === 1 ? '1 Gegenstand' : `${items.length} Gegenstände`}
        back="/templates"
        actions={
          <IconButton label="Menü" onClick={() => actions(template.name, templateActions(template, { afterDelete: () => navigate('/templates', { replace: true }) }))}>
            <MoreVertical size={22} />
          </IconButton>
        }
      />
      <div className="px-4">
        {items.length === 0 && <EmptyState title="Noch leer">Füge Gegenstände mit Mengenregel hinzu.</EmptyState>}
        {groups.map((g) => (
          <section key={g.id}>
            <div className="flex items-center justify-between px-1 pt-5 pb-1.5">
              <h3 className="text-xs font-semibold tracking-wider text-muted uppercase">{g.title}</h3>
              <button type="button" className="min-h-8 px-2 text-xs font-semibold text-accent" onClick={() => setSheet({ open: true, categoryId: g.id })}>
                + Hinzufügen
              </button>
            </div>
            <Card>
              <ul>
                {g.items.map((it) => (
                  <li key={it.id} className="border-b border-line/60 last:border-0">
                    <button type="button" onClick={() => setSheet({ open: true, item: it })} className="flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left active:bg-surface-2">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate">{it.name}</span>
                        <span className="block truncate text-xs text-muted">
                          {describeRule(it.rule)}
                          {it.luggageId && lugName.get(it.luggageId) ? ` · ${lugName.get(it.luggageId)}` : ''}
                        </span>
                      </span>
                      {it.lastMinute && <Zap size={16} className="shrink-0 text-warn" aria-label="Kurz vor Abfahrt" />}
                    </button>
                  </li>
                ))}
              </ul>
            </Card>
          </section>
        ))}
      </div>
      <Fab label="Gegenstand" icon={<Plus size={22} />} onClick={() => setSheet({ open: true })} />
      <TemplateItemSheet
        open={sheet.open}
        item={sheet.item}
        defaultCategoryId={sheet.categoryId}
        templateId={template.id}
        categories={categories}
        luggage={luggage}
        onClose={() => setSheet({ open: false })}
      />
    </div>
  );
}
