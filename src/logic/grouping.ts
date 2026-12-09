export interface GroupableItem {
  id: string;
  name: string;
  categoryId: string;
  luggageId: string | null;
  order: number;
}

export interface Group<T> {
  id: string;
  title: string;
  items: T[];
}

export type GroupMode = 'category' | 'luggage';

/** Gegenstände nach Kategorie oder Gepäckstück gruppieren (Reihenfolge wie in den Einstellungen). */
export function groupItems<T extends GroupableItem>(
  items: T[],
  mode: GroupMode,
  categories: { id: string; name: string }[],
  luggage: { id: string; name: string }[],
): Group<T>[] {
  const sorted = [...items].sort((a, b) => a.order - b.order || a.name.localeCompare(b.name, 'de'));
  const defs = mode === 'category' ? categories : luggage;
  const groups = new Map<string, Group<T>>(defs.map((d) => [d.id, { id: d.id, title: d.name, items: [] }]));
  const restId = mode === 'category' ? '__none_cat' : '__none_lug';
  const rest: Group<T> = { id: restId, title: mode === 'category' ? 'Ohne Kategorie' : 'Ohne Gepäckstück', items: [] };
  for (const it of sorted) {
    const key = mode === 'category' ? it.categoryId : it.luggageId;
    const g = key ? groups.get(key) : undefined;
    (g ?? rest).items.push(it);
  }
  return [...groups.values(), rest].filter((g) => g.items.length > 0);
}
