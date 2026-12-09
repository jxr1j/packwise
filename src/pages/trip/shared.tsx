import { Eye, EyeOff } from 'lucide-react';
import type { GroupMode } from '../../logic/grouping';
import { Segmented } from '../../ui/Controls';
import { cn } from '../../ui/cn';

export function ListToolbar({
  mode,
  onMode,
  hideDone,
  onHideDone,
}: {
  mode: GroupMode;
  onMode: (m: GroupMode) => void;
  hideDone: boolean;
  onHideDone: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center gap-2 pt-3">
      <Segmented
        className="flex-1"
        value={mode}
        onChange={onMode}
        options={[
          { value: 'category', label: 'Kategorie' },
          { value: 'luggage', label: 'Gepäckstück' },
        ]}
      />
      <button
        type="button"
        onClick={() => onHideDone(!hideDone)}
        aria-pressed={hideDone}
        className={cn(
          'flex h-12 shrink-0 items-center gap-1.5 rounded-xl px-3 text-sm font-medium',
          hideDone ? 'bg-accent/15 text-accent' : 'bg-surface-2 text-muted',
        )}
      >
        {hideDone ? <EyeOff size={18} /> : <Eye size={18} />}
        {hideDone ? 'Erledigte aus' : 'Alle'}
      </button>
    </div>
  );
}

export function GroupHeader({ title, done, total }: { title: string; done: number; total: number }) {
  return (
    <div className="flex items-baseline justify-between px-1 pb-1.5 pt-5">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">{title}</h3>
      <span className={cn('text-xs tabular-nums', done === total ? 'text-accent' : 'text-muted')}>
        {done}/{total}
      </span>
    </div>
  );
}
