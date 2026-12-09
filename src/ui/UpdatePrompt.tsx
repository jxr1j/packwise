import { useRegisterSW } from 'virtual:pwa-register/react';
import { Button } from './Button';

export function UpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, reg) {
      // stündlich nach Updates schauen, solange die App offen ist
      if (reg) window.setInterval(() => reg.update().catch(() => undefined), 60 * 60 * 1000);
    },
  });
  if (!needRefresh) return null;
  return (
    <div className="pt-safe fixed inset-x-0 top-0 z-[70] mx-auto max-w-xl px-3">
      <div className="mt-2 flex items-center gap-3 rounded-2xl border border-line bg-surface-2 p-3 shadow-xl">
        <span className="flex-1 text-sm">Neue Version verfügbar.</span>
        <Button variant="ghost" className="min-h-10" onClick={() => setNeedRefresh(false)}>
          Später
        </Button>
        <Button variant="primary" className="min-h-10" onClick={() => updateServiceWorker(true)}>
          Aktualisieren
        </Button>
      </div>
    </div>
  );
}
