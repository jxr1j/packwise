import { Archive, Briefcase, ListChecks, Settings } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { cn } from './cn';

const items = [
  { to: '/', label: 'Reisen', icon: Briefcase },
  { to: '/templates', label: 'Vorlagen', icon: ListChecks },
  { to: '/archive', label: 'Archiv', icon: Archive },
  { to: '/settings', label: 'Einstellungen', icon: Settings },
];

export function BottomNav() {
  return (
    <nav className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 backdrop-blur">
      <div className="mx-auto grid max-w-xl grid-cols-4">
        {items.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end
            className={({ isActive }) =>
              cn('flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-medium', isActive ? 'text-accent' : 'text-muted')
            }
          >
            <Icon size={24} />
            {label}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}

export function TabBar<T extends string>({
  tabs,
  value,
  onChange,
}: {
  tabs: { value: T; label: string; icon: typeof Briefcase; badge?: number; tone?: 'warn' }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <nav className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 backdrop-blur">
      <div className="mx-auto flex max-w-xl">
        {tabs.map(({ value: v, label, icon: Icon, badge, tone }) => (
          <button
            key={v}
            type="button"
            onClick={() => onChange(v)}
            className={cn(
              'relative flex min-h-16 flex-1 flex-col items-center justify-center gap-1 text-xs font-medium',
              value === v ? (tone === 'warn' ? 'text-warn' : 'text-accent') : 'text-muted',
            )}
          >
            <Icon size={24} />
            {label}
            {badge ? (
              <span
                className={cn(
                  'absolute top-1.5 left-1/2 ml-2 min-w-5 rounded-full px-1.5 text-[11px] leading-5 font-bold',
                  tone === 'warn' ? 'bg-warn text-black' : 'bg-accent text-on-accent',
                )}
              >
                {badge}
              </span>
            ) : null}
          </button>
        ))}
      </div>
    </nav>
  );
}
