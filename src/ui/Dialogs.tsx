import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Button } from './Button';
import { cn } from './cn';
import { TextInput } from './Controls';
import { Sheet } from './Sheet';

export interface ActionItem {
  label: string;
  icon?: ReactNode;
  danger?: boolean;
  onSelect: () => void;
}

interface ConfirmOptions {
  title: string;
  message?: ReactNode;
  confirmLabel?: string;
  danger?: boolean;
}

interface PromptOptions {
  title: string;
  initial?: string;
  placeholder?: string;
  confirmLabel?: string;
}

interface ToastOptions {
  action?: { label: string; onClick: () => void };
  duration?: number;
}

interface DialogApi {
  confirm: (o: ConfirmOptions) => Promise<boolean>;
  prompt: (o: PromptOptions) => Promise<string | null>;
  actions: (title: string, items: ActionItem[]) => void;
  toast: (message: string, o?: ToastOptions) => void;
}

const Ctx = createContext<DialogApi | null>(null);

export function useDialogs(): DialogApi {
  const api = useContext(Ctx);
  if (!api) throw new Error('DialogProvider fehlt');
  return api;
}

type State =
  | { kind: 'confirm'; opts: ConfirmOptions; resolve: (v: boolean) => void }
  | { kind: 'prompt'; opts: PromptOptions; resolve: (v: string | null) => void }
  | { kind: 'actions'; title: string; items: ActionItem[] }
  | null;

export function DialogProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(null);
  const [toast, setToast] = useState<{ id: number; message: string; opts?: ToastOptions } | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);

  const confirm = useCallback((opts: ConfirmOptions) => new Promise<boolean>((resolve) => setState({ kind: 'confirm', opts, resolve })), []);
  const prompt = useCallback((opts: PromptOptions) => new Promise<string | null>((resolve) => setState({ kind: 'prompt', opts, resolve })), []);
  const actions = useCallback((title: string, items: ActionItem[]) => setState({ kind: 'actions', title, items }), []);
  const showToast = useCallback((message: string, opts?: ToastOptions) => {
    window.clearTimeout(toastTimer.current);
    setToast({ id: Date.now(), message, opts });
    toastTimer.current = window.setTimeout(() => setToast(null), opts?.duration ?? (opts?.action ? 5000 : 2500));
  }, []);

  const close = useCallback(() => {
    setState((s) => {
      if (s?.kind === 'confirm') s.resolve(false);
      if (s?.kind === 'prompt') s.resolve(null);
      return null;
    });
  }, []);

  return (
    <Ctx.Provider value={{ confirm, prompt, actions, toast: showToast }}>
      {children}
      <Sheet open={state?.kind === 'confirm'} onClose={close} title={state?.kind === 'confirm' ? state.opts.title : ''}>
        {state?.kind === 'confirm' && (
          <div className="space-y-4">
            {state.opts.message && <div className="text-muted">{state.opts.message}</div>}
            <div className="grid grid-cols-2 gap-3">
              <Button onClick={close}>Abbrechen</Button>
              <Button
                variant={state.opts.danger ? 'danger' : 'primary'}
                onClick={() => {
                  state.resolve(true);
                  setState(null);
                }}
              >
                {state.opts.confirmLabel ?? 'OK'}
              </Button>
            </div>
          </div>
        )}
      </Sheet>
      <Sheet open={state?.kind === 'prompt'} onClose={close} title={state?.kind === 'prompt' ? state.opts.title : ''}>
        {state?.kind === 'prompt' && (
          <PromptBody
            opts={state.opts}
            onCancel={close}
            onSubmit={(v) => {
              state.resolve(v);
              setState(null);
            }}
          />
        )}
      </Sheet>
      <Sheet open={state?.kind === 'actions'} onClose={close} title={state?.kind === 'actions' ? state.title : ''}>
        {state?.kind === 'actions' && (
          <div className="-mx-2 flex flex-col">
            {state.items.map((a) => (
              <button
                key={a.label}
                type="button"
                className={cn('flex min-h-14 items-center gap-3 rounded-xl px-3 text-left text-base active:bg-surface-2', a.danger && 'text-danger')}
                onClick={() => {
                  setState(null);
                  a.onSelect();
                }}
              >
                <span className="text-muted">{a.icon}</span>
                <span className={cn(a.danger && 'text-danger')}>{a.label}</span>
              </button>
            ))}
          </div>
        )}
      </Sheet>
      {toast &&
        createPortal(
          <div
            key={toast.id}
            className="animate-fade fixed inset-x-0 z-[45] mx-auto flex w-[calc(100%-2rem)] max-w-md items-center gap-3 rounded-2xl border border-line bg-surface-2 px-4 py-3 shadow-xl"
            style={{ bottom: 'calc(env(safe-area-inset-bottom) + 5.5rem)' }}
            role="status"
          >
            <span className="min-w-0 flex-1">{toast.message}</span>
            {toast.opts?.action && (
              <button
                type="button"
                className="min-h-10 rounded-lg px-3 font-semibold text-accent active:bg-surface"
                onClick={() => {
                  toast.opts?.action?.onClick();
                  setToast(null);
                }}
              >
                {toast.opts.action.label}
              </button>
            )}
          </div>,
          document.body,
        )}
    </Ctx.Provider>
  );
}

function PromptBody({ opts, onSubmit, onCancel }: { opts: PromptOptions; onSubmit: (v: string) => void; onCancel: () => void }) {
  const [value, setValue] = useState(opts.initial ?? '');
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const t = window.setTimeout(() => ref.current?.focus(), 50);
    return () => window.clearTimeout(t);
  }, []);
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (value.trim()) onSubmit(value.trim());
      }}
    >
      <TextInput ref={ref} value={value} placeholder={opts.placeholder} onChange={(e) => setValue(e.target.value)} enterKeyHint="done" />
      <div className="grid grid-cols-2 gap-3">
        <Button onClick={onCancel}>Abbrechen</Button>
        <Button variant="primary" type="submit" disabled={!value.trim()}>
          {opts.confirmLabel ?? 'Speichern'}
        </Button>
      </div>
    </form>
  );
}
