import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useMemo, useState } from 'react';
import { db, defaultSettings } from '../db/db';
import type { Category, Luggage, Settings, Template } from '../db/types';

export function useCategories(): Category[] | undefined {
  return useLiveQuery(() => db.categories.orderBy('order').toArray(), []);
}

export function useLuggage(): Luggage[] | undefined {
  return useLiveQuery(() => db.luggage.orderBy('order').toArray(), []);
}

export function useTemplates(): Template[] | undefined {
  return useLiveQuery(() => db.templates.orderBy('order').toArray(), []);
}

export function useSettings(): Settings {
  const s = useLiveQuery(() => db.settings.get('main'), []);
  return s ?? defaultSettings();
}

export function useNameMap<T extends { id: string; name: string }>(list: T[] | undefined): Map<string, string> {
  return useMemo(() => new Map((list ?? []).map((x) => [x.id, x.name])), [list]);
}

export function useOnline(): boolean {
  const [online, setOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine));
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);
  return online;
}
