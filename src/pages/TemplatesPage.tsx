import { useLiveQuery } from 'dexie-react-hooks';
import { ChevronRight, Copy, ListChecks, MoreHorizontal, Pencil, Plus, Trash2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { db } from '../db/db';
import { createTemplate, deleteTemplate, duplicateTemplate, renameTemplate } from '../db/repo';
import type { Template } from '../db/types';
import { Card, EmptyState, Fab } from '../ui/Controls';
import { useDialogs, type ActionItem } from '../ui/Dialogs';
import { Header } from '../ui/Header';

export function useTemplateActions() {
  const { confirm, prompt, toast } = useDialogs();
  const navigate = useNavigate();
  return (t: Template, opts: { afterDelete?: () => void } = {}): ActionItem[] => [
    {
      label: 'Umbenennen',
      icon: <Pencil size={20} />,
      onSelect: async () => {
        const name = await prompt({ title: 'Vorlage umbenennen', initial: t.name });
        if (name) await renameTemplate(t.id, name);
      },
    },
    {
      label: 'Duplizieren',
      icon: <Copy size={20} />,
      onSelect: async () => {
        const id = await duplicateTemplate(t.id);
        toast('Vorlage dupliziert');
        navigate(`/templates/${id}`);
      },
    },
    {
      label: 'Löschen',
      icon: <Trash2 size={20} />,
      danger: true,
      onSelect: async () => {
        if (await confirm({ title: 'Vorlage löschen?', message: `«${t.name}» wird gelöscht. Bestehende Reisen bleiben unverändert.`, confirmLabel: 'Löschen', danger: true })) {
          await deleteTemplate(t.id);
          opts.afterDelete?.();
        }
      },
    },
  ];
}

export function TemplatesPage() {
  const navigate = useNavigate();
  const { prompt, actions } = useDialogs();
  const templateActions = useTemplateActions();
  const data = useLiveQuery(async () => {
    const templates = await db.templates.orderBy('order').toArray();
    const items = await db.templateItems.toArray();
    return templates.map((t) => ({ t, count: items.filter((i) => i.templateId === t.id).length }));
  }, []);

  return (
    <div className="pb-40">
      <Header title="Vorlagen" subtitle="Bausteine für deine Packlisten" />
      <div className="space-y-3 px-4 pt-4">
        {data?.length === 0 && (
          <EmptyState icon={<ListChecks size={48} />} title="Keine Vorlagen">
            Erstelle eine Vorlage, z. B. «Basics».
          </EmptyState>
        )}
        {data?.map(({ t, count }) => (
          <Card key={t.id} className="flex items-stretch overflow-hidden">
            <Link to={`/templates/${t.id}`} className="flex min-h-16 flex-1 items-center gap-3 px-4 active:bg-surface-2">
              <div className="min-w-0 flex-1">
                <div className="truncate text-lg font-semibold">{t.name}</div>
                <div className="text-sm text-muted">{count === 1 ? '1 Gegenstand' : `${count} Gegenstände`}</div>
              </div>
              <ChevronRight size={20} className="text-muted" />
            </Link>
            <button type="button" aria-label={`${t.name}: Aktionen`} onClick={() => actions(t.name, templateActions(t))} className="flex w-14 items-center justify-center border-l border-line/60 text-muted active:bg-surface-2">
              <MoreHorizontal size={22} />
            </button>
          </Card>
        ))}
      </div>
      <Fab
        label="Neue Vorlage"
        icon={<Plus size={22} />}
        onClick={async () => {
          const name = await prompt({ title: 'Neue Vorlage', placeholder: 'z. B. Velotour', confirmLabel: 'Erstellen' });
          if (name) navigate(`/templates/${await createTemplate(name)}`);
        }}
      />
    </div>
  );
}
