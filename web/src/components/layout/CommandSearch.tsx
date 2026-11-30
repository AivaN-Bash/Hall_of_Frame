import * as React from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Folder, Search, Sparkles, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { Badge } from "@/components/ui/badge";
import { api, resolveAssetUrl } from "@/lib/api";
import { TIERS } from "@/lib/constants";
import { APPLE_EASE, APPLE_SPRING_GENTLE } from "@/lib/motion";
import type { Category, EntrySummary, Tier } from "@/lib/types";

interface CommandSearchProps {
  open: boolean;
  onClose: () => void;
}

type SearchResultItem =
  | { kind: "entry"; entry: EntrySummary }
  | { kind: "category"; category: Category };

export function CommandSearch({ open, onClose }: CommandSearchProps) {
  const navigate = useNavigate();
  const inputRef = React.useRef<HTMLInputElement>(null);

  const [query, setQuery] = React.useState("");
  const [tier, setTier] = React.useState<Tier | "">("");
  const [entries, setEntries] = React.useState<EntrySummary[]>([]);
  const [categories, setCategories] = React.useState<Category[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [activeIndex, setActiveIndex] = React.useState(0);

  // Load full catalog once when opened
  React.useEffect(() => {
    if (!open) return;
    setLoading(true);
    Promise.all([api.getEntries({ sort: "rank" }), api.getCategories()])
      .then(([allEntries, allCategories]) => {
        setEntries(allEntries);
        setCategories(allCategories);
      })
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, [open]);

  React.useEffect(() => {
    if (!open) return;
    setQuery("");
    setTier("");
    setActiveIndex(0);
    const id = window.setTimeout(() => inputRef.current?.focus(), 20);
    return () => window.clearTimeout(id);
  }, [open]);

  // Prevent background scroll while open
  React.useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  const items = React.useMemo<SearchResultItem[]>(() => {
    const q = query.trim().toLowerCase();

    const matchedCategories = tier
      ? []
      : categories.filter((c) => !q || c.name.toLowerCase().includes(q) || c.slug.includes(q));

    const matchedEntries = entries.filter((e) => {
      if (tier && e.tier !== tier) return false;
      if (!q) return true;
      return (
        e.title.toLowerCase().includes(q) ||
        e.categoryName.toLowerCase().includes(q) ||
        (e.tagline ?? "").toLowerCase().includes(q) ||
        e.tags.some((t) => t.name.toLowerCase().includes(q)) ||
        String(e.releaseYear ?? "").includes(q)
      );
    });

    return [
      ...matchedEntries.slice(0, 10).map((entry) => ({ kind: "entry" as const, entry })),
      ...matchedCategories.slice(0, 4).map((category) => ({ kind: "category" as const, category })),
    ];
  }, [entries, categories, query, tier]);

  React.useEffect(() => {
    setActiveIndex(0);
  }, [query, tier, open]);

  const selectItem = React.useCallback(
    (item: SearchResultItem) => {
      onClose();
      if (item.kind === "entry") {
        navigate(`/entry/${item.entry.slug}`);
      } else {
        navigate(`/collections/${item.category.slug}`);
      }
    },
    [navigate, onClose],
  );

  React.useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIndex((prev) => (items.length === 0 ? 0 : (prev + 1) % items.length));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex((prev) => (items.length === 0 ? 0 : (prev - 1 + items.length) % items.length));
      } else if (e.key === "Enter" && items[activeIndex]) {
        e.preventDefault();
        selectItem(items[activeIndex]);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, items, activeIndex, onClose, selectItem]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: APPLE_EASE }}
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/75 px-4 pt-[12vh] backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label="Search archive"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -8 }}
            transition={APPLE_SPRING_GENTLE}
            className="w-full max-w-xl overflow-hidden rounded-2xl border border-[var(--hof-accent)]/60 bg-[var(--hof-surface)]/95 shadow-2xl shadow-black/80 backdrop-blur-xl"
          >
        {/* Search input */}
        <div className="flex items-center gap-3 border-b border-[var(--hof-border-subtle)] px-4 py-3.5">
          <Search className="h-4 w-4 shrink-0 text-[var(--hof-accent-light)]" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search films, series, anime, games, tags, or year..."
            className="w-full bg-transparent text-sm text-[var(--hof-text)] placeholder:text-[var(--hof-muted)] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="rounded p-1 text-[var(--hof-muted)] hover:text-[var(--hof-text)]"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <kbd className="hidden rounded border border-[var(--hof-border-subtle)] bg-[var(--hof-card)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--hof-muted)] sm:inline-block">
            ESC
          </kbd>
        </div>

        {/* Tier quick filters */}
        <div className="flex items-center justify-between gap-2 border-b border-[var(--hof-border-subtle)] bg-[var(--hof-bg)]/50 px-4 py-2">
          <div className="flex items-center gap-1.5">
            <span className="mr-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--hof-muted)]">
              Tier
            </span>
            <button
              type="button"
              onClick={() => setTier("")}
              className={`cursor-pointer rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition-colors ${
                tier === ""
                  ? "border-[var(--hof-accent-light)] bg-[var(--hof-accent-deep)] text-[var(--hof-text)]"
                  : "border-[var(--hof-border-subtle)] text-[var(--hof-muted)] hover:text-[var(--hof-text)]"
              }`}
            >
              All
            </button>
            {TIERS.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTier(tier === t ? "" : t)}
                className={`cursor-pointer rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition-colors ${
                  tier === t
                    ? "border-[var(--hof-accent-light)] bg-[var(--hof-accent-deep)] text-[var(--hof-text)]"
                    : "border-[var(--hof-border-subtle)] text-[var(--hof-muted)] hover:text-[var(--hof-text)]"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
          <span className="text-[11px] text-[var(--hof-muted)]">
            {items.length} {items.length === 1 ? "result" : "results"}
          </span>
        </div>

        {/* Results list */}
        <div className="max-h-[52vh] overflow-y-auto p-2">
          {loading ? (
            <div className="space-y-2 p-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-14 animate-pulse rounded-xl bg-[var(--hof-card)]" />
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-1.5 py-10 text-center">
              <Sparkles className="h-5 w-5 text-[var(--hof-muted)]" />
              <p className="text-sm font-medium text-[var(--hof-text)]">No matching entries</p>
              <p className="text-xs text-[var(--hof-muted)]">
                Try another title, tag, release year, or clear the tier filter.
              </p>
            </div>
          ) : (
            <ul role="listbox" className="space-y-1">
              {items.map((item, idx) => {
                const isActive = idx === activeIndex;
                if (item.kind === "entry") {
                  const e = item.entry;
                  return (
                    <li key={`entry-${e.id}`} role="option" aria-selected={isActive}>
                      <button
                        type="button"
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => selectItem(item)}
                        className={`flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors ${
                          isActive
                            ? "bg-[var(--hof-card-hover)] text-[var(--hof-text)]"
                            : "text-[var(--hof-text-soft)] hover:bg-[var(--hof-card)]"
                        }`}
                      >
                        <div className="h-10 w-14 shrink-0 overflow-hidden rounded-md border border-[var(--hof-border-subtle)] bg-[var(--hof-shadow)]">
                          {e.posterUrl ? (
                            <img
                              src={resolveAssetUrl(e.posterUrl)}
                              alt={e.title}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-xs font-bold text-[var(--hof-muted)]">
                              {e.title.charAt(0)}
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="truncate text-sm font-semibold text-[var(--hof-text)]">
                              {e.title}
                            </span>
                            <Badge className="px-1.5 py-0 text-[10px]">{e.tier}</Badge>
                          </div>
                          <div className="flex items-center gap-2 text-[11px] text-[var(--hof-muted)]">
                            <span>{e.categoryName}</span>
                            {e.releaseYear && <span>· {e.releaseYear}</span>}
                            {e.rating != null && <span>· {e.rating}/10</span>}
                          </div>
                        </div>
                        <ArrowRight
                          className={`h-4 w-4 shrink-0 transition-opacity ${
                            isActive ? "text-[var(--hof-accent-light)] opacity-100" : "opacity-0"
                          }`}
                        />
                      </button>
                    </li>
                  );
                }

                const c = item.category;
                return (
                  <li key={`cat-${c.id}`} role="option" aria-selected={isActive}>
                    <button
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => selectItem(item)}
                      className={`flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
                        isActive
                          ? "bg-[var(--hof-card-hover)] text-[var(--hof-text)]"
                          : "text-[var(--hof-text-soft)] hover:bg-[var(--hof-card)]"
                      }`}
                    >
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--hof-border-subtle)] bg-[var(--hof-card)] text-[var(--hof-accent-light)]">
                        <Folder className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-[var(--hof-text)]">
                          {c.name}
                        </span>
                        <span className="text-[11px] text-[var(--hof-muted)]">
                          Collection · {c.entryCount} {c.entryCount === 1 ? "entry" : "entries"}
                        </span>
                      </div>
                      <ArrowRight
                        className={`h-4 w-4 shrink-0 transition-opacity ${
                          isActive ? "text-[var(--hof-accent-light)] opacity-100" : "opacity-0"
                        }`}
                      />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Footer hints */}
        <div className="hidden items-center justify-between border-t border-[var(--hof-border-subtle)] bg-[var(--hof-bg)]/60 px-4 py-2 text-[11px] text-[var(--hof-muted)] sm:flex">
          <div className="flex items-center gap-3">
            <span>
              <kbd className="rounded border border-[var(--hof-border-subtle)] bg-[var(--hof-card)] px-1 py-0.5 text-[10px]">
                ↑↓
              </kbd>{" "}
              navigate
            </span>
            <span>
              <kbd className="rounded border border-[var(--hof-border-subtle)] bg-[var(--hof-card)] px-1 py-0.5 text-[10px]">
                ↵
              </kbd>{" "}
              open
            </span>
          </div>
          <span>Global Archive Search</span>
        </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
