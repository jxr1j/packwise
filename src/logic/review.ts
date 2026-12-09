import { normalizeName } from './normalize';

export interface ReviewSuggestion {
  /** Stabiler Schlüssel, z. B. "remove:tpl-basics:regenjacke" */
  key: string;
  kind: 'remove' | 'add';
  itemName: string;
  templateId: string;
  templateName: string;
  categoryId: string;
}

export interface ReviewInput {
  items: { name: string; categoryId: string; notNeeded: boolean; sourceTemplateIds: string[] }[];
  missing: { name: string; categoryId: string; templateId: string | null }[];
  templates: { id: string; name: string; itemNames: string[] }[];
}

/**
 * Vorschläge nach der Reise:
 * - "nicht gebraucht" → aus jeder Quell-Vorlage entfernen, die den Gegenstand (noch) enthält.
 * - "hat gefehlt" → zur gewählten Vorlage hinzufügen, sofern sie ihn noch nicht enthält.
 * Gelöschte Vorlagen werden übersprungen, Doppelte zusammengefasst.
 */
export function buildReviewSuggestions(input: ReviewInput): ReviewSuggestion[] {
  const templates = new Map(input.templates.map((t) => [t.id, { ...t, keys: new Set(t.itemNames.map(normalizeName)) }]));
  const out = new Map<string, ReviewSuggestion>();

  for (const item of input.items) {
    if (!item.notNeeded) continue;
    const key = normalizeName(item.name);
    for (const tid of item.sourceTemplateIds) {
      const tpl = templates.get(tid);
      if (!tpl || !tpl.keys.has(key)) continue;
      const k = `remove:${tid}:${key}`;
      if (!out.has(k)) out.set(k, { key: k, kind: 'remove', itemName: item.name, templateId: tid, templateName: tpl.name, categoryId: item.categoryId });
    }
  }

  for (const m of input.missing) {
    if (!m.templateId) continue;
    const key = normalizeName(m.name);
    if (!key) continue;
    const tpl = templates.get(m.templateId);
    if (!tpl || tpl.keys.has(key)) continue;
    const k = `add:${m.templateId}:${key}`;
    if (!out.has(k)) out.set(k, { key: k, kind: 'add', itemName: m.name.trim(), templateId: m.templateId, templateName: tpl.name, categoryId: m.categoryId });
  }

  return [...out.values()];
}

export function suggestionText(s: ReviewSuggestion): string {
  return s.kind === 'remove' ? `«${s.itemName}» aus ${s.templateName} entfernen?` : `«${s.itemName}» zu ${s.templateName} hinzufügen?`;
}
