import { Check, MoreHorizontal, Zap } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '../../ui/cn';

export function CheckCircle({ checked, tone = 'accent' }: { checked: boolean; tone?: 'accent' | 'warn' | 'info' }) {
  const on = tone === 'warn' ? 'border-warn bg-warn text-black' : tone === 'info' ? 'border-info bg-info text-white' : 'border-accent bg-accent text-on-accent';
  return (
    <span className={cn('flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 transition-colors', checked ? on : 'border-line')}>
      {checked && <Check size={18} strokeWidth={3} />}
    </span>
  );
}

export function ItemRow({
  name,
  quantity,
  checked,
  onToggle,
  onMore,
  tone,
  meta,
  lastMinute,
  dimmed,
}: {
  name: string;
  quantity?: number;
  checked: boolean;
  onToggle: () => void;
  onMore?: () => void;
  tone?: 'accent' | 'warn' | 'info';
  meta?: ReactNode;
  lastMinute?: boolean;
  dimmed?: boolean;
}) {
  return (
    <li className="flex items-stretch border-b border-line/60 last:border-0">
      <button
        type="button"
        onClick={onToggle}
        aria-pressed={checked}
        className="flex min-h-14 min-w-0 flex-1 items-center gap-3 py-2 pr-1 pl-3 text-left active:bg-surface-2"
      >
        <CheckCircle checked={checked} tone={tone} />
        <span className={cn('min-w-0 flex-1', (checked || dimmed) && 'text-muted')}>
          <span className={cn('block truncate text-base', checked && 'line-through decoration-muted/60')}>{name}</span>
          {meta && <span className="block truncate text-xs text-muted">{meta}</span>}
        </span>
        {lastMinute && <Zap size={16} className="shrink-0 text-warn" aria-label="Kurz vor Abfahrt" />}
        {quantity !== undefined && quantity > 1 && (
          <span className={cn('shrink-0 rounded-lg bg-surface-2 px-2 py-0.5 text-sm font-semibold tabular-nums', checked && 'opacity-60')}>{quantity}×</span>
        )}
      </button>
      {onMore && (
        <button type="button" aria-label={`${name} bearbeiten`} onClick={onMore} className="flex w-12 shrink-0 items-center justify-center text-muted active:bg-surface-2">
          <MoreHorizontal size={20} />
        </button>
      )}
    </li>
  );
}
