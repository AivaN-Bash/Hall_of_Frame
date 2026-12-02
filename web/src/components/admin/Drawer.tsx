import * as React from "react";
import { X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { APPLE_EASE, APPLE_SPRING_GENTLE } from "@/lib/motion";

interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  size?: "md" | "lg" | "xl";
  footer?: React.ReactNode;
  children: React.ReactNode;
}

const SIZE_CLASSES: Record<NonNullable<DrawerProps["size"]>, string> = {
  md: "max-w-lg",
  lg: "max-w-2xl",
  xl: "max-w-5xl",
};

/**
 * Centered Apple-style studio sheet used for creating/editing entries, collections, and site settings.
 */
export function Drawer({
  open,
  onClose,
  title,
  description,
  size = "lg",
  footer,
  children,
}: DrawerProps) {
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
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-label={title}
        >
          <div
            className="fixed inset-0 bg-black/78 backdrop-blur-xl"
            onClick={onClose}
            aria-hidden="true"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.965, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.975, y: 8 }}
            transition={APPLE_SPRING_GENTLE}
            className={`relative z-10 flex max-h-[92svh] w-full ${SIZE_CLASSES[size]} flex-col overflow-hidden rounded-[22px] border border-white/12 bg-[#101417]/96 shadow-[0_32px_80px_-16px_rgba(0,0,0,0.92),inset_0_1px_0_rgba(255,255,255,0.1)] backdrop-blur-2xl`}
          >
            <div className="flex shrink-0 items-center justify-between gap-4 border-b border-white/8 bg-[#12171b]/90 px-5 py-4 sm:px-7">
              <div className="min-w-0">
                <h2 className="truncate text-base font-bold tracking-[-0.015em] text-[var(--hof-text)] sm:text-lg">
                  {title}
                </h2>
                {description && (
                  <p className="mt-0.5 text-xs text-[var(--hof-muted)]">{description}</p>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-white/5 text-[var(--hof-muted)] transition-all hover:border-white/20 hover:bg-white/10 hover:text-[var(--hof-text)]"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-7 sm:py-6">{children}</div>
            {footer && (
              <div className="shrink-0 border-t border-white/8 bg-[#12171b]/92 px-5 py-3.5 backdrop-blur-xl sm:px-7">
                {footer}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
