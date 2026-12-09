import type { QuantityRule } from '../db/types';
import { normalizeName } from './normalize';
import { computeMaxQuantity } from './quantity';

export interface MergeSourceItem {
  templateId: string;
  name: string;
  categoryId: string;
  rule: QuantityRule;
  luggageId: string | null;
  lastMinute: boolean;
}

export interface MergedItem {
  name: string;
  categoryId: string;
  rules: QuantityRule[];
  quantity: number;
  luggageId: string | null;
  lastMinute: boolean;
  sourceTemplateIds: string[];
}

/**
 * Gegenstände aus mehreren Vorlagen zusammenführen.
 * Doppelte (normalisierter Name) werden zu einem Eintrag; die höhere berechnete Menge gilt.
 * Name/Kategorie kommen vom ersten Vorkommen, Gepäckstück vom ersten gesetzten,
 * "Kurz vor Abfahrt" gilt, sobald eine Vorlage es markiert.
 */
export function mergeTemplateItems(items: MergeSourceItem[], nights: number): MergedItem[] {
  const byKey = new Map<string, MergedItem>();
  for (const it of items) {
    const key = normalizeName(it.name);
    if (!key) continue;
    const existing = byKey.get(key);
    if (!existing) {
      byKey.set(key, {
        name: it.name.trim(),
        categoryId: it.categoryId,
        rules: [it.rule],
        quantity: 0,
        luggageId: it.luggageId,
        lastMinute: it.lastMinute,
        sourceTemplateIds: [it.templateId],
      });
      continue;
    }
    existing.rules.push(it.rule);
    if (!existing.luggageId && it.luggageId) existing.luggageId = it.luggageId;
    existing.lastMinute = existing.lastMinute || it.lastMinute;
    if (!existing.sourceTemplateIds.includes(it.templateId)) existing.sourceTemplateIds.push(it.templateId);
  }
  const result = [...byKey.values()];
  for (const m of result) m.quantity = computeMaxQuantity(m.rules, nights);
  return result;
}
