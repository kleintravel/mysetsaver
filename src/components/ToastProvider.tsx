import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { CheckCircle2, AlertTriangle, Info } from 'lucide-react';

type ToastKind = 'success' | 'error' | 'info';

interface ToastAction {
  label: string;
  onClick: () => void;
}

interface ToastMessage {
  id: number;
  kind: ToastKind;
  text: string;
  action?: ToastAction;
}

interface ToastContextValue {
  showToast: (text: string, kind?: ToastKind, action?: ToastAction) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (text: string, kind: ToastKind = 'info', action?: ToastAction) => {
      const id = Date.now() + Math.random();
      setToasts((prev) => [...prev.slice(-2), { id, kind, text, action }]);
      setTimeout(() => {
        dismiss(id);
      }, action ? 5000 : 3400);
    },
    [dismiss],
  );

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 flex flex-col gap-2 w-[calc(100%-2rem)] max-w-sm pointer-events-none"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-center justify-between gap-2.5 px-4 py-3 rounded-xl border shadow-xl text-sm font-semibold ${
              t.kind === 'error'
                ? 'bg-[#3b1518] border-[var(--accent-coral)] text-white'
                : t.kind === 'success'
                  ? 'bg-[#0e3f35] border-[var(--accent-mint)] text-white'
                  : 'bg-[var(--bg-card)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {t.kind === 'success' && (
                <CheckCircle2 className="w-4 h-4 text-[var(--accent-mint)] shrink-0" aria-hidden="true" />
              )}
              {t.kind === 'error' && (
                <AlertTriangle className="w-4 h-4 text-[var(--accent-coral)] shrink-0" aria-hidden="true" />
              )}
              {t.kind === 'info' && (
                <Info className="w-4 h-4 text-[var(--accent-pink)] shrink-0" aria-hidden="true" />
              )}
              <span className="truncate">{t.text}</span>
            </div>

            {t.action && (
              <button
                type="button"
                onClick={() => {
                  t.action?.onClick();
                  dismiss(t.id);
                }}
                className="shrink-0 px-2.5 py-1 rounded-lg text-xs font-extrabold bg-[var(--accent-pink)] text-white hover:bg-[var(--accent-pink-hover)]"
              >
                {t.action.label}
              </button>
            )}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
