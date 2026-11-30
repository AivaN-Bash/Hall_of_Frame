import * as React from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";

export type ToastVariant = "success" | "error" | "info";

interface ToastItem {
  id: number;
  message: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  toast: (message: string, variant?: ToastVariant) => void;
}

const ToastContext = React.createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = React.useState<ToastItem[]>([]);
  const nextId = React.useRef(1);

  const dismiss = React.useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = React.useCallback(
    (message: string, variant: ToastVariant = "success") => {
      const id = nextId.current++;
      setToasts((prev) => [...prev.slice(-3), { id, message, variant }]);
      window.setTimeout(() => dismiss(id), 3600);
    },
    [dismiss],
  );

  const value = React.useMemo(() => ({ toast }), [toast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        className="pointer-events-none fixed right-4 bottom-4 z-[60] flex max-w-sm flex-col gap-2"
        aria-live="polite"
        aria-atomic="true"
      >
        {toasts.map((item) => {
          const Icon =
            item.variant === "error"
              ? AlertCircle
              : item.variant === "info"
                ? Info
                : CheckCircle2;
          const borderClass =
            item.variant === "error"
              ? "border-[var(--danger)]/60 text-[var(--danger)]"
              : item.variant === "info"
                ? "border-[var(--hof-accent)]/60 text-[var(--hof-text)]"
                : "border-[var(--hof-accent-light)]/70 text-[var(--hof-text)]";

          return (
            <div
              key={item.id}
              className={`pointer-events-auto flex items-center gap-2.5 rounded-xl border bg-[var(--hof-surface)]/95 px-4 py-3 text-xs font-medium shadow-xl shadow-black/60 backdrop-blur-md ${borderClass}`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${
                  item.variant === "error"
                    ? "text-[var(--danger)]"
                    : "text-[var(--hof-accent-light)]"
                }`}
              />
              <span className="flex-1 leading-snug">{item.message}</span>
              <button
                type="button"
                onClick={() => dismiss(item.id)}
                className="cursor-pointer rounded p-0.5 text-[var(--hof-muted)] hover:text-[var(--hof-text)]"
                aria-label="Dismiss notification"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = React.useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used inside ToastProvider");
  }
  return ctx;
}
