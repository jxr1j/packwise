import { ChevronLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { IconButton } from './Button';

export function Header({
  title,
  subtitle,
  back,
  actions,
  children,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  back?: string | true;
  actions?: ReactNode;
  children?: ReactNode;
}) {
  const navigate = useNavigate();
  return (
    <header className="pt-safe sticky top-0 z-20 border-b border-line/60 bg-bg/90 backdrop-blur">
      <div className="flex min-h-14 items-center gap-1 px-2">
        {back ? (
          <IconButton label="Zurück" onClick={() => (back === true ? navigate(-1) : navigate(back))}>
            <ChevronLeft size={26} />
          </IconButton>
        ) : (
          <div className="w-2" />
        )}
        <div className="min-w-0 flex-1 py-2">
          <h1 className="truncate text-xl font-bold leading-tight">{title}</h1>
          {subtitle && <div className="truncate text-sm text-muted">{subtitle}</div>}
        </div>
        {actions && <div className="flex items-center">{actions}</div>}
      </div>
      {children}
    </header>
  );
}
