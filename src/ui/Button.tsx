import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from './cn';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'warn';

const variants: Record<Variant, string> = {
  primary: 'bg-accent text-on-accent font-semibold active:bg-accent-strong',
  secondary: 'bg-surface-2 text-fg active:bg-line',
  ghost: 'bg-transparent text-fg active:bg-surface-2',
  danger: 'bg-danger/15 text-danger active:bg-danger/25',
  warn: 'bg-warn/15 text-warn active:bg-warn/25',
};

export function Button({
  variant = 'secondary',
  className,
  icon,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; icon?: ReactNode }) {
  return (
    <button
      type="button"
      className={cn(
        'inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-4 text-base select-none transition-colors disabled:opacity-40',
        variants[variant],
        className,
      )}
      {...rest}
    >
      {icon}
      {children}
    </button>
  );
}

export function IconButton({
  label,
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn('inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-fg active:bg-surface-2', className)}
      {...rest}
    >
      {children}
    </button>
  );
}
