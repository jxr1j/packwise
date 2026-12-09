import type { QuantityRule, RuleKind } from '../db/types';

export const RULE_LABELS: Record<RuleKind, string> = {
  fixed: 'Fix',
  perNight: 'Pro Nacht',
  nightsPlusOne: 'Nächte + 1',
  perDay: 'Pro Tag',
};

/**
 * Menge aus einer Regel berechnen.
 * - fixed: amount
 * - perNight: amount × Nächte
 * - nightsPlusOne: Nächte + 1
 * - perDay: amount × Tage (Tage = Nächte + 1)
 * Ergebnis ist mindestens 1 (was auf der Liste steht, kommt mit) und höchstens `max` (falls gesetzt).
 */
export function computeQuantity(rule: QuantityRule, nights: number): number {
  const n = Math.max(0, Math.floor(nights));
  const amount = rule.amount > 0 ? rule.amount : 1;
  let q: number;
  switch (rule.kind) {
    case 'fixed':
      q = amount;
      break;
    case 'perNight':
      q = amount * n;
      break;
    case 'nightsPlusOne':
      q = n + 1;
      break;
    case 'perDay':
      q = amount * (n + 1);
      break;
    default:
      q = amount;
  }
  q = Math.max(1, Math.ceil(q));
  if (rule.max != null && rule.max > 0) q = Math.min(q, Math.floor(rule.max));
  return q;
}

/** Höchste Menge über mehrere Regeln (Zusammenführen mehrerer Vorlagen). */
export function computeMaxQuantity(rules: QuantityRule[], nights: number): number {
  if (rules.length === 0) return 1;
  return Math.max(...rules.map((r) => computeQuantity(r, nights)));
}

export function describeRule(rule: QuantityRule): string {
  let s: string;
  switch (rule.kind) {
    case 'fixed':
      s = `${rule.amount}`;
      break;
    case 'perNight':
      s = rule.amount === 1 ? 'pro Nacht' : `${rule.amount} pro Nacht`;
      break;
    case 'nightsPlusOne':
      s = 'Nächte + 1';
      break;
    case 'perDay':
      s = rule.amount === 1 ? 'pro Tag' : `${rule.amount} pro Tag`;
      break;
    default:
      s = '';
  }
  if (rule.max != null && rule.max > 0) s += ` · max. ${rule.max}`;
  return s;
}

export const fixed = (amount = 1): QuantityRule => ({ kind: 'fixed', amount });
