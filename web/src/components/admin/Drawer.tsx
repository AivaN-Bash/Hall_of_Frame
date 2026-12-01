import * as React from "react";
import { X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { APPLE_EASE, APPLE_SPRING_GENTLE } from "@/lib/motion";

interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
}

/**
 * Centered Apple-style modal sheet used for creating/editing entries, collections, and site settings.
 */
export function Drawer({ open, onClose, title, description, children }: DrawerProps) {
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: APPLE_EASE }}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={title}
        >
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-md"
            onClick={onClose}
            aria-hidden="true"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={APPLE_SPRING_GENTLE}
            className="relative z-10 flex max-h-[90svh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-white/12 bg-[var(--hof-surface)] shadow-2xl shadow-black/80"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[var(--hof-border-subtle)] px-5 py-4 sm:px-6">
              <div>
                <h2 className="text-lg font-extrabold italic text-[var(--hof-text)]">{title}</h2>
                {description && (
                  <p className="mt-0.5 text-xs text-[var(--hof-muted)]">{description}</p>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer rounded-lg p-1.5 text-[var(--hof-muted)] transition-colors hover:bg-[var(--hof-card)] hover:text-[var(--hof-text)]"
                aria-label="Close modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
