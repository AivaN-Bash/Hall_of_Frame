import * as React from "react";
import { Link, Navigate } from "react-router-dom";
import {
  ArrowDown,
  ArrowUp,
  Camera,
  FolderPlus,
  Minus,
  Pencil,
  Plus,
  Search,
  Settings2,
  Star,
  Trash2,
} from "lucide-react";
import { CategoryFormDrawer } from "@/components/admin/CategoryFormDrawer";
import { EntryFormDrawer } from "@/components/admin/EntryFormDrawer";
import { ImageCropModal } from "@/components/admin/ImageCropModal";
import { SiteSettingsDrawer } from "@/components/admin/SiteSettingsDrawer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { api, resolveAssetUrl } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { normalizeRating, tierFromRating, TIERS } from "@/lib/constants";
import { useSite } from "@/lib/site";
import type { Category, EntryDetail, EntrySummary, Tier } from "@/lib/types";

type AdminSort = "rating" | "newest" | "release";

export default function AdminPage() {
  const { isAdmin, loading: authLoading } = useAuth();
  const { refreshSite } = useSite();
  const { toast } = useToast();

  const [entries, setEntries] = React.useState<EntrySummary[]>([]);
  const [categories, setCategories] = React.useState<Category[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [query, setQuery] = React.useState("");
  const [catFilter, setCatFilter] = React.useState<string>("all");
  const [tierFilter, setTierFilter] = React.useState<Tier | "all">("all");
  const [sortBy, setSortBy] = React.useState<AdminSort>("rating");

  const [entryDrawerOpen, setEntryDrawerOpen] = React.useState(false);
  const [editingEntry, setEditingEntry] = React.useState<EntryDetail | null>(null);
  const [catDrawerOpen, setCatDrawerOpen] = React.useState(false);
  const [editingCategory, setEditingCategory] = React.useState<Category | null>(null);
  const [siteDrawerOpen, setSiteDrawerOpen] = React.useState(false);

  const [confirmDeleteEntryId, setConfirmDeleteEntryId] = React.useState<number | null>(null);
  const [confirmDeleteCatId, setConfirmDeleteCatId] = React.useState<number | null>(null);

  // Inline rating drafts & saving indicator per entry
  const [ratingDrafts, setRatingDrafts] = React.useState<Record<number, string>>({});
  const [savingEntryId, setSavingEntryId] = React.useState<number | null>(null);
  const [reorderingCats, setReorderingCats] = React.useState(false);

  // 1-click inline poster photo crop & replace
  const photoInputRef = React.useRef<HTMLInputElement>(null);
  const [photoTargetEntry, setPhotoTargetEntry] = React.useState<EntrySummary | null>(null);
  const [pendingPhotoFile, setPendingPhotoFile] = React.useState<File | null>(null);

  const loadAll = React.useCallback(async () => {
    try {
      const [cats, ents] = await Promise.all([
        api.getCategories(),
        api.getEntries({ sort: "rating" }),
      ]);
      setCategories(cats);
      setEntries(ents);
      setRatingDrafts(
        Object.fromEntries(
          ents.map((e) => [e.id, e.rating != null ? e.rating.toFixed(1) : ""]),
        ),
      );
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load dashboard data");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    if (isAdmin) {
      void loadAll();
    }
  }, [isAdmin, loadAll]);

  // Global rank map strictly by highest rating descending (#1 = highest score)
  const globalRankMap = React.useMemo(() => {
    const sorted = [...entries].sort(
      (a, b) =>
        (b.rating ?? -1) - (a.rating ?? -1) ||
        (b.releaseYear ?? 0) - (a.releaseYear ?? 0) ||
        a.id - b.id,
    );
    const map = new Map<number, number>();
    sorted.forEach((e, idx) => map.set(e.id, idx + 1));
    return map;
  }, [entries]);

  const filteredEntries = React.useMemo(() => {
    const filtered = entries.filter((e) => {
      if (catFilter !== "all" && e.categorySlug !== catFilter) return false;
      if (tierFilter !== "all" && e.tier !== tierFilter) return false;
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        return (
          e.title.toLowerCase().includes(q) ||
          e.categoryName.toLowerCase().includes(q) ||
          (e.tagline ?? "").toLowerCase().includes(q)
        );
      }
      return true;
    });

    if (sortBy === "newest") {
      filtered.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime() || b.id - a.id,
      );
    } else if (sortBy === "release") {
      filtered.sort(
        (a, b) =>
          (b.releaseYear ?? 0) - (a.releaseYear ?? 0) || (b.rating ?? -1) - (a.rating ?? -1),
      );
    } else {
      filtered.sort(
        (a, b) =>
          (b.rating ?? -1) - (a.rating ?? -1) ||
          (b.releaseYear ?? 0) - (a.releaseYear ?? 0) ||
          a.id - b.id,
      );
    }
    return filtered;
  }, [entries, catFilter, tierFilter, query, sortBy]);

  const stats = React.useMemo(() => {
    const rated = entries.filter((e) => e.rating != null);
    const avg =
      rated.length > 0
        ? (rated.reduce((sum, e) => sum + (e.rating ?? 0), 0) / rated.length).toFixed(1)
        : "—";
    const sTier = entries.filter((e) => e.tier === "S").length;
    return { total: entries.length, sTier, avg, collections: categories.length };
  }, [entries, categories.length]);

  if (authLoading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <p className="animate-pulse text-[var(--hof-muted)]">Checking auth...</p>
      </div>
    );
  }

  if (!isAdmin) {
    return <Navigate to="/login" replace />;
  }

  const commitInlineRating = async (entry: EntrySummary, rawValue: number | string) => {
    const normalized = normalizeRating(rawValue);
    if (normalized === null) {
      setRatingDrafts((prev) => ({
        ...prev,
        [entry.id]: entry.rating != null ? entry.rating.toFixed(1) : "",
      }));
      return;
    }
    if (entry.rating === normalized) return;

    setSavingEntryId(entry.id);
    try {
      const updated = await api.updateEntryRating(entry.id, normalized);
      await loadAll();
      toast(
        `${updated.title} → ${normalized.toFixed(1)}/10 (Tier ${updated.tier}, #${updated.rankOrder})`,
      );
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Failed to update rating";
      setError(msg);
      toast(msg, "error");
      setRatingDrafts((prev) => ({
        ...prev,
        [entry.id]: entry.rating != null ? entry.rating.toFixed(1) : "",
      }));
    } finally {
      setSavingEntryId(null);
    }
  };

  const stepRating = (entry: EntrySummary, delta: number) => {
    const base = normalizeRating(ratingDrafts[entry.id] ?? entry.rating) ?? 8.0;
    const next = Math.round(Math.max(0, Math.min(10, base + delta)) * 10) / 10;
    setRatingDrafts((prev) => ({ ...prev, [entry.id]: next.toFixed(1) }));
    void commitInlineRating(entry, next);
  };

  const handleQuickPhotoClick = (entry: EntrySummary) => {
    setPhotoTargetEntry(entry);
    photoInputRef.current?.click();
  };

  const handleQuickPhotoCropped = async (croppedFile: File) => {
    const target = photoTargetEntry;
    setPendingPhotoFile(null);
    setPhotoTargetEntry(null);
    if (!target) return;

    setSavingEntryId(target.id);
    try {
      const [uploaded, detail] = await Promise.all([
        api.uploadImage(croppedFile),
        api.getEntryBySlug(target.slug),
      ]);
      await api.updateEntry(detail.id, {
        categoryId: detail.categoryId,
        title: detail.title,
        releaseYear: detail.releaseYear,
        posterUrl: uploaded.url,
        accentColor: detail.accentColor,
        tagline: detail.tagline,
        rating: detail.rating,
        tier: tierFromRating(detail.rating, detail.tier),
        whyHooked: detail.whyHooked,
        favoriteMoment: detail.favoriteMoment,
        favoriteQuoteOrChar: detail.favoriteQuoteOrChar,
        featured: detail.featured,
        rankOrder: detail.rankOrder,
        tags: detail.tags.map((t) => t.name),
      });
      await loadAll();
      toast(`Updated poster photo for "${detail.title}".`);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Failed to update poster photo";
      setError(msg);
      toast(msg, "error");
    } finally {
      setSavingEntryId(null);
    }
  };

  const handleEditEntry = async (slug: string) => {
    try {
      const detail = await api.getEntryBySlug(slug);
      setEditingEntry(detail);
      setEntryDrawerOpen(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load entry");
    }
  };

  const handleToggleFeatured = async (summary: EntrySummary) => {
    setSavingEntryId(summary.id);
    try {
      const detail = await api.getEntryBySlug(summary.slug);
      await api.updateEntry(detail.id, {
        categoryId: detail.categoryId,
        title: detail.title,
        releaseYear: detail.releaseYear,
        posterUrl: detail.posterUrl,
        accentColor: detail.accentColor,
        tagline: detail.tagline,
        rating: detail.rating,
        tier: tierFromRating(detail.rating, detail.tier),
        whyHooked: detail.whyHooked,
        favoriteMoment: detail.favoriteMoment,
        favoriteQuoteOrChar: detail.favoriteQuoteOrChar,
        featured: !detail.featured,
        rankOrder: detail.rankOrder,
        tags: detail.tags.map((t) => t.name),
      });
      await loadAll();
      toast(
        !detail.featured
          ? `Featured "${detail.title}".`
          : `Removed "${detail.title}" from Featured.`,
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to toggle featured");
    } finally {
      setSavingEntryId(null);
    }
  };

  const handleDeleteEntry = async (id: number, title: string) => {
    try {
      await api.deleteEntry(id);
      setConfirmDeleteEntryId(null);
      await Promise.all([loadAll(), refreshSite()]);
      toast(`Deleted "${title}".`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to delete entry");
    }
  };

  const handleMoveCategory = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= categories.length) return;

    const reordered = [...categories];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(target, 0, moved);
    setCategories(reordered);

    setReorderingCats(true);
    try {
      await api.reorderCategories(
        reordered.map((c, idx) => ({ id: c.id, sortOrder: idx + 1 })),
      );
      toast(`Moved "${moved.name}".`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to reorder collections");
      await loadAll();
    } finally {
      setReorderingCats(false);
    }
  };

  const handleDeleteCategory = async (id: number, name: string) => {
    try {
      await api.deleteCategory(id);
      setConfirmDeleteCatId(null);
      await Promise.all([loadAll(), refreshSite()]);
      toast(`Deleted "${name}" collection.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to delete category");
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-10 sm:px-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--hof-border-subtle)] pb-6">
        <div>
          <h1 className="font-display text-3xl uppercase tracking-[0.065em] text-[var(--hof-text)] sm:text-4xl">
            Studio
          </h1>
          <p className="mt-1 text-xs text-[var(--hof-muted)]">
            Adjust any score inline — ranks (#1–#{entries.length || 1}) and tiers (90+ S · 80–89 A · 70–79 B · ≤69 C) update automatically.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setSiteDrawerOpen(true)}
            className="gap-1.5"
          >
            <Settings2 className="h-3.5 w-3.5" />
            Hero &amp; About
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setEditingCategory(null);
              setCatDrawerOpen(true);
            }}
            className="gap-1.5"
          >
            <FolderPlus className="h-3.5 w-3.5" />
            New Collection
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => {
              setEditingEntry(null);
              setEntryDrawerOpen(true);
            }}
            className="gap-1.5"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Entry
          </Button>
        </div>
      </div>

      {/* Quick Stat Pills */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Total Entries", value: String(stats.total) },
          { label: "S-Tier (90+)", value: String(stats.sTier), accent: true },
          { label: "Average Score", value: stats.avg === "—" ? "—" : `${stats.avg}/10` },
          { label: "Collections", value: String(stats.collections) },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl border border-[var(--hof-border-subtle)] bg-[var(--hof-surface)]/90 px-4 py-3.5"
          >
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--hof-muted)]">
              {stat.label}
            </p>
            <p
              className={`mt-1 text-2xl font-bold tracking-tight ${
                stat.accent ? "text-[var(--hof-accent-light)]" : "text-[var(--hof-text)]"
              }`}
            >
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      {error && (
        <div className="rounded-xl bg-[var(--hof-danger-bg)] px-4 py-3 text-sm text-[var(--danger)]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-16 animate-pulse rounded-xl bg-[var(--hof-card)]" />
          ))}
        </div>
      ) : (
        <>
          {/* Entries Section */}
          <section className="space-y-4">
            {/* Apple-style Segmented Controls & Filters */}
            <div className="flex flex-col gap-3 rounded-2xl border border-[var(--hof-border-subtle)] bg-[var(--hof-surface)]/80 p-3.5 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                {/* Sort segmented control */}
                <div
                  className="inline-flex rounded-xl border border-[var(--hof-border-subtle)] bg-[var(--hof-bg)]/80 p-1"
                  role="group"
                  aria-label="Sort entries"
                >
                  {(
                    [
                      ["rating", "Top Rated"],
                      ["newest", "Date Added"],
                      ["release", "Release Year"],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setSortBy(key)}
                      className={`cursor-pointer rounded-lg px-3 py-1 text-xs font-semibold transition-all ${
                        sortBy === key
                          ? "bg-[var(--hof-accent-deep)] text-[var(--hof-text)]"
                          : "text-[var(--hof-muted)] hover:text-[var(--hof-text)]"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {/* Tier pills */}
                <div className="flex items-center gap-1">
                  {(["all", ...TIERS] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTierFilter(t)}
                      className={`cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                        tierFilter === t
                          ? "border-[var(--hof-accent-light)] bg-[var(--hof-accent-deep)] text-[var(--hof-text)]"
                          : "border-[var(--hof-border-subtle)] text-[var(--hof-muted)] hover:text-[var(--hof-text)]"
                      }`}
                    >
                      {t === "all" ? "All" : t}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 sm:flex-initial">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--hof-muted)]" />
                  <Input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search title..."
                    className="h-9 w-full pl-8 text-xs sm:w-48"
                  />
                </div>
                <select
                  value={catFilter}
                  onChange={(e) => setCatFilter(e.target.value)}
                  className="h-9 rounded-lg border border-[var(--hof-border-subtle)] bg-[var(--hof-card)] px-3 text-xs text-[var(--hof-text)]"
                >
                  <option value="all">All collections</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Effortless Entry Rows */}
            <div className="overflow-x-auto rounded-2xl border border-[var(--hof-border-subtle)] bg-[var(--hof-surface)]">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[var(--hof-border-subtle)] text-[11px] font-bold uppercase tracking-wider text-[var(--hof-muted)]">
                  <tr>
                    <th className="px-4 py-3">Rank</th>
                    <th className="px-4 py-3">Entry</th>
                    <th className="px-4 py-3">Tier</th>
                    <th className="px-4 py-3">Score (tap − / +)</th>
                    <th className="px-4 py-3">Highlight</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--hof-border-subtle)]">
                  {filteredEntries.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-10 text-center text-xs text-[var(--hof-muted)]">
                        No matching entries.
                      </td>
                    </tr>
                  ) : (
                    filteredEntries.map((e) => {
                      const rank = globalRankMap.get(e.id) ?? e.rankOrder;
                      const isTop3 = rank <= 3;
                      const isSaving = savingEntryId === e.id;

                      return (
                        <tr
                          key={e.id}
                          className={`transition-colors hover:bg-[var(--hof-card)]/40 ${
                            isSaving ? "opacity-60" : ""
                          }`}
                        >
                          <td className="px-4 py-3">
                            <span
                              className={`inline-flex h-7 min-w-7 items-center justify-center rounded-full px-2 text-xs font-bold ${
                                isTop3
                                  ? "border border-[var(--hof-accent-light)]/60 bg-[var(--hof-accent-light)]/15 text-[var(--hof-accent-light)]"
                                  : "bg-[var(--hof-card)] text-[var(--hof-muted)]"
                              }`}
                            >
                              #{rank}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              <button
                                type="button"
                                onClick={() => handleQuickPhotoClick(e)}
                                title="Click to crop & replace poster photo"
                                className="group/thumb relative h-10 w-14 shrink-0 cursor-pointer overflow-hidden rounded-lg border border-[var(--hof-border-subtle)] bg-[var(--hof-shadow)] transition-colors hover:border-[var(--hof-accent-light)]"
                                aria-label={`Change poster photo for ${e.title}`}
                              >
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
                                <span className="absolute inset-0 flex items-center justify-center bg-black/65 opacity-0 transition-opacity group-hover/thumb:opacity-100">
                                  <Camera className="h-3.5 w-3.5 text-[var(--hof-accent-light)]" />
                                </span>
                              </button>
                              <div className="min-w-0">
                                <Link
                                  to={`/entry/${e.slug}`}
                                  className="block truncate font-semibold text-[var(--hof-text)] hover:text-[var(--hof-accent-light)]"
                                >
                                  {e.title}
                                </Link>
                                <span className="text-[11px] text-[var(--hof-muted)]">
                                  {e.categoryName}
                                  {e.releaseYear ? ` · ${e.releaseYear}` : ""}
                                </span>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <Badge>{e.tier}</Badge>
                          </td>
                          <td className="px-4 py-3">
                            <div className="inline-flex items-center gap-1 rounded-lg border border-[var(--hof-border-subtle)] bg-[var(--hof-card)] p-0.5">
                              <button
                                type="button"
                                disabled={isSaving}
                                onClick={() => stepRating(e, -0.1)}
                                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-[var(--hof-muted)] transition-colors hover:bg-[var(--hof-surface)] hover:text-[var(--hof-text)]"
                                aria-label={`Decrease rating for ${e.title}`}
                              >
                                <Minus className="h-3 w-3" />
                              </button>
                              <input
                                type="text"
                                inputMode="decimal"
                                value={ratingDrafts[e.id] ?? ""}
                                disabled={isSaving}
                                onChange={(ev) =>
                                  setRatingDrafts((prev) => ({
                                    ...prev,
                                    [e.id]: ev.target.value,
                                  }))
                                }
                                onBlur={() => void commitInlineRating(e, ratingDrafts[e.id] ?? "")}
                                onKeyDown={(ev) => {
                                  if (ev.key === "Enter") {
                                    ev.currentTarget.blur();
                                  }
                                }}
                                className="h-7 w-12 bg-transparent text-center text-xs font-bold text-[var(--hof-text)] focus:outline-none"
                                aria-label={`Score for ${e.title}`}
                              />
                              <button
                                type="button"
                                disabled={isSaving}
                                onClick={() => stepRating(e, 0.1)}
                                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-[var(--hof-muted)] transition-colors hover:bg-[var(--hof-surface)] hover:text-[var(--hof-text)]"
                                aria-label={`Increase rating for ${e.title}`}
                              >
                                <Plus className="h-3 w-3" />
                              </button>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <button
                              type="button"
                              disabled={isSaving}
                              onClick={() => void handleToggleFeatured(e)}
                              className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${
                                e.featured
                                  ? "bg-[var(--hof-accent-deep)] text-[var(--hof-accent-light)]"
                                  : "bg-[var(--hof-card)] text-[var(--hof-muted)] hover:text-[var(--hof-text)]"
                              }`}
                              aria-label={`Toggle featured for ${e.title}`}
                            >
                              <Star className="h-3 w-3" />
                              {e.featured ? "Featured" : "Standard"}
                            </button>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-1">
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                onClick={() => void handleEditEntry(e.slug)}
                                aria-label={`Edit ${e.title}`}
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </Button>
                              {confirmDeleteEntryId === e.id ? (
                                <>
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="danger"
                                    onClick={() => void handleDeleteEntry(e.id, e.title)}
                                  >
                                    Delete
                                  </Button>
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => setConfirmDeleteEntryId(null)}
                                  >
                                    Cancel
                                  </Button>
                                </>
                              ) : (
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => setConfirmDeleteEntryId(e.id)}
                                  className="text-[var(--danger)] hover:bg-[var(--hof-danger-bg)]"
                                  aria-label={`Delete ${e.title}`}
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Collections Section — 1-click Up/Down reorder */}
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-sm font-bold uppercase tracking-[0.12em] text-[var(--hof-text)]">
                Collections ({categories.length})
              </h2>
              <span className="text-xs text-[var(--hof-muted)]">
                Tap arrows to reorder folders immediately
              </span>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-[var(--hof-border-subtle)] bg-[var(--hof-surface)]">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[var(--hof-border-subtle)] text-[11px] font-bold uppercase tracking-wider text-[var(--hof-muted)]">
                  <tr>
                    <th className="px-4 py-3">Order</th>
                    <th className="px-4 py-3">Name</th>
                    <th className="px-4 py-3">Entries</th>
                    <th className="px-4 py-3">Art Seed</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--hof-border-subtle)]">
                  {categories.map((cat, idx) => (
                    <tr key={cat.id} className="hover:bg-[var(--hof-card)]/40">
                      <td className="px-4 py-3">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            disabled={idx === 0 || reorderingCats}
                            onClick={() => void handleMoveCategory(idx, -1)}
                            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-[var(--hof-border-subtle)] bg-[var(--hof-card)] text-[var(--hof-text-soft)] transition-colors hover:text-[var(--hof-accent-light)] disabled:cursor-not-allowed disabled:opacity-30"
                            aria-label={`Move ${cat.name} up`}
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === categories.length - 1 || reorderingCats}
                            onClick={() => void handleMoveCategory(idx, 1)}
                            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-[var(--hof-border-subtle)] bg-[var(--hof-card)] text-[var(--hof-text-soft)] transition-colors hover:text-[var(--hof-accent-light)] disabled:cursor-not-allowed disabled:opacity-30"
                            aria-label={`Move ${cat.name} down`}
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-semibold text-[var(--hof-text)]">
                        <Link to={`/collections/${cat.slug}`} className="hover:text-[var(--hof-accent-light)]">
                          {cat.name}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--hof-muted)]">
                        {cat.entryCount}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-[var(--hof-muted)]">
                        #{cat.artSeed}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setEditingCategory(cat);
                              setCatDrawerOpen(true);
                            }}
                            aria-label={`Edit ${cat.name}`}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          {confirmDeleteCatId === cat.id ? (
                            <>
                              <Button
                                type="button"
                                size="sm"
                                variant="danger"
                                onClick={() => void handleDeleteCategory(cat.id, cat.name)}
                              >
                                Delete
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                onClick={() => setConfirmDeleteCatId(null)}
                              >
                                Cancel
                              </Button>
                            </>
                          ) : (
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => setConfirmDeleteCatId(cat.id)}
                              className="text-[var(--danger)] hover:bg-[var(--hof-danger-bg)]"
                              aria-label={`Delete ${cat.name}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      <EntryFormDrawer
        open={entryDrawerOpen}
        onClose={() => setEntryDrawerOpen(false)}
        categories={categories}
        entry={editingEntry}
        onSaved={() => void loadAll()}
      />
      <CategoryFormDrawer
        open={catDrawerOpen}
        onClose={() => setCatDrawerOpen(false)}
        category={editingCategory}
        onSaved={() => void loadAll()}
      />
      <SiteSettingsDrawer
        open={siteDrawerOpen}
        onClose={() => setSiteDrawerOpen(false)}
        focusSection="hero"
      />

      {/* Hidden file input + cropper for 1-click inline poster replacement */}
      <input
        ref={photoInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        className="hidden"
        onChange={(ev) => {
          const f = ev.target.files?.[0];
          if (f) setPendingPhotoFile(f);
          if (photoInputRef.current) photoInputRef.current.value = "";
        }}
      />
      <ImageCropModal
        file={pendingPhotoFile}
        aspect={3 / 2}
        onCancel={() => {
          setPendingPhotoFile(null);
          setPhotoTargetEntry(null);
        }}
        onConfirm={(croppedFile) => void handleQuickPhotoCropped(croppedFile)}
      />
    </div>
  );
}
