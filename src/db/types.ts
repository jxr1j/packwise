export type RuleKind = 'fixed' | 'perNight' | 'nightsPlusOne' | 'perDay';

/** Mengenregel eines Gegenstands. `amount` gilt für fixed/perNight/perDay. */
export interface QuantityRule {
  kind: RuleKind;
  amount: number;
  max?: number | null;
}

export interface Category {
  id: string;
  name: string;
  order: number;
}

export interface Luggage {
  id: string;
  name: string;
  order: number;
}

export interface Template {
  id: string;
  name: string;
  order: number;
  createdAt: number;
}

export interface TemplateItem {
  id: string;
  templateId: string;
  name: string;
  categoryId: string;
  rule: QuantityRule;
  luggageId: string | null;
  lastMinute: boolean;
  order: number;
}

export interface Place {
  name: string;
  admin1?: string;
  country: string;
  countryCode: string;
  latitude: number;
  longitude: number;
  timezone: string;
}

export interface CheckEntry {
  id: string;
  text: string;
  done: boolean;
}

export interface MissingEntry {
  id: string;
  name: string;
  categoryId: string;
  /** Vorlage, zu der das Fehlende vorgeschlagen werden soll (null = nur notieren). */
  templateId: string | null;
}

export type TripStatus = 'active' | 'archived';

export interface Trip {
  id: string;
  name: string;
  destination: Place | null;
  /** ISO-Datum YYYY-MM-DD */
  startDate: string;
  endDate: string;
  templateIds: string[];
  status: TripStatus;
  houseChecks: CheckEntry[];
  /** Weggeklickte Vorschläge (Wetter/Adapter). */
  dismissedSuggestions: string[];
  /** Rückblick: fehlende Dinge. */
  missing: MissingEntry[];
  /** Rückblick: bereits entschiedene Vorschläge (Schlüssel → angenommen/abgelehnt). */
  decided: Record<string, 'accepted' | 'rejected'>;
  reviewDone: boolean;
  createdAt: number;
  archivedAt: number | null;
}

export interface TripItem {
  id: string;
  tripId: string;
  name: string;
  categoryId: string;
  quantity: number;
  /** Regeln aus den Vorlagen; die höchste berechnete Menge gilt. */
  rules: QuantityRule[];
  /** true = Menge wurde von Hand gesetzt und wird nicht mehr neu berechnet. */
  manualQuantity: boolean;
  luggageId: string | null;
  lastMinute: boolean;
  packed: boolean;
  returnPacked: boolean;
  notNeeded: boolean;
  sourceTemplateIds: string[];
  addedManually: boolean;
  order: number;
}

export type Theme = 'dark' | 'light' | 'system';

export interface ListEntry {
  id: string;
  text: string;
}

export interface Settings {
  key: 'main';
  houseChecklist: ListEntry[];
  theme: Theme;
  lastBackupAt: number | null;
}

export interface CacheEntry<T = unknown> {
  key: string;
  data: T;
  params?: string;
  fetchedAt: number;
}
