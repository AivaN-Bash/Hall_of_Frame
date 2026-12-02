import * as React from "react";
import { Link } from "react-router-dom";
import { FolderPlus, Plus, Settings2 } from "lucide-react";
import { motion } from "motion/react";
import HelixRibbonHero, { type HelixProject } from "@/components/home/HelixRibbonHero";
import GlassFolder, { HOF_FOLDER_ART, type FolderFile } from "@/components/home/GlassFolder";
import { EntryFormDrawer } from "@/components/admin/EntryFormDrawer";
import { CategoryFormDrawer } from "@/components/admin/CategoryFormDrawer";
import { SiteSettingsDrawer } from "@/components/admin/SiteSettingsDrawer";
import { EntryCard } from "@/components/entries/EntryCard";
import { Button } from "@/components/ui/button";
import { api, resolveAssetUrl } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { resolveHeroGradient, resolveVibrantAccent } from "@/lib/constants";
import { APPLE_SPRING } from "@/lib/motion";
import { useSite } from "@/lib/site";
import type { Category, EntrySummary } from "@/lib/types";

type HomeSort = "rating" | "newest" | "release";

export default function HomePage() {
  const { site, loading: siteLoading } = useSite();
  const { isAdmin } = useAuth();

  const [categories, setCategories] = React.useState<Category[]>([]);
  const [entries, setEntries] = React.useState<EntrySummary[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [entryDrawerOpen, setEntryDrawerOpen] = React.useState(false);
  const [entryDrawerCatId, setEntryDrawerCatId] = React.useState<number | undefined>();
  const [catDrawerOpen, setCatDrawerOpen] = React.useState(false);
  const [siteDrawerOpen, setSiteDrawerOpen] = React.useState(false);
  const [showcaseSort, setShowcaseSort] = React.useState<HomeSort>("rating");

  const loadData = React.useCallback(async () => {
    try {
      const [cats, allEntries] = await Promise.all([
        api.getCategories(),
        api.getEntries({ sort: "rating" }),
      ]);
      setCategories(cats);
      setEntries(allEntries);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load content");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  // Featured entries take priority in the Home Hero showcase, sorted by highest rating descending
  const heroProjects: HelixProject[] = React.useMemo(() => {
    const byRating = (a: EntrySummary, b: EntrySummary) =>
      (b.rating ?? -1) - (a.rating ?? -1) ||
      (b.releaseYear ?? 0) - (a.releaseYear ?? 0) ||
      a.id - b.id;

    const featured = entries.filter((e) => e.featured).sort(byRating);
    const standard = entries.filter((e) => !e.featured).sort(byRating);
    const ordered = [...featured, ...standard].slice(0, 6);

    return ordered.map((e, idx) => ({
      src: resolveAssetUrl(e.posterUrl),
      title: e.title,
      href: `/entry/${e.slug}`,
      accent: resolveVibrantAccent(e.accentColor, e.slug),
      gradient: resolveHeroGradient(e.slug),
      rank: idx + 1,
      rating: e.rating,
      tier: e.tier,
      meta: `${e.categoryName}${e.releaseYear ? ` · ${e.releaseYear}` : ""}`,
    }));
  }, [entries]);

  const showcaseEntries = React.useMemo(() => {
    const list = [...entries];
    if (showcaseSort === "newest") {
      list.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime() || b.id - a.id,
      );
    } else if (showcaseSort === "release") {
      list.sort(
        (a, b) =>
          (b.releaseYear ?? 0) - (a.releaseYear ?? 0) || (b.rating ?? -1) - (a.rating ?? -1),
      );
    } else {
      list.sort(
        (a, b) =>
          (b.rating ?? -1) - (a.rating ?? -1) || (b.releaseYear ?? 0) - (a.releaseYear ?? 0),
      );
    }
    return list.slice(0, 6);
  }, [entries, showcaseSort]);

  if (loading || siteLoading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center">
        <p className="animate-pulse text-sm text-[var(--hof-muted)]">Loading...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 px-4 text-center">
        <p className="text-sm text-[var(--danger)]">{error}</p>
      </div>
    );
  }

  const totalCount = site?.entryCount ?? entries.length;
  const countLabel = `${totalCount} ${totalCount === 1 ? "Curated Title" : "Curated Titles"}`;

  return (
    <div className="pb-20">
      <HelixRibbonHero
        showNav={false}
        greeting={site?.greeting || "Hey, I'm"}
        name={site?.heroName || "Phawat"}
        portrait={site?.portraitUrl ? resolveAssetUrl(site.portraitUrl) : undefined}
        portraitAlt={site?.heroName || "Portrait"}
        bio={
          site?.heroBio ||
          "My personal archive of films, series, anime, games, and music worth remembering."
        }
        count={countLabel}
        projects={heroProjects}
        background="var(--hof-bg)"
        foreground="var(--hof-text)"
      />

      {/* Top Archive Filterable Strip (Enhanced Showcase) */}
      {entries.length > 0 && (
        <section className="relative mx-auto max-w-6xl px-4 pt-20 sm:px-6">
          <div className="hof-divider mb-12" aria-hidden="true" />
          <div className="mb-9 flex flex-wrap items-end justify-between gap-5">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-baseline gap-3">
                <h2
                  className="font-display uppercase tracking-[0.065em] text-[#f7f5ee]"
                  style={{
                    fontSize: "clamp(2rem, 4.4vw, 3.35rem)",
                    lineHeight: 1,
                    textShadow:
                      "0 4px 0 rgba(0,0,0,0.9), 0 12px 28px rgba(0,0,0,0.65)",
                  }}
                >
                  {showcaseSort === "rating"
                    ? "Highest Rated"
                    : showcaseSort === "newest"
                      ? "Recently Added"
                      : "By Release Year"}
                </h2>
                <span className="font-script -rotate-4 text-xl leading-none text-[var(--hof-accent-light)] drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)] sm:text-2xl">
                  Curated · {entries.length} Titles
                </span>
              </div>
              <p
                className="text-[var(--hof-muted)]"
                style={{ fontSize: "var(--hof-step--1)", lineHeight: "var(--hof-leading-body)" }}
              >
                {showcaseSort === "rating"
                  ? "Auto-ranked from your highest scores — the cream of the archive."
                  : showcaseSort === "newest"
                    ? "Fresh additions to the shelf, newest entries first."
                    : "Ordered by original release year, newest eras to timeless classics."}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {isAdmin && (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    setEntryDrawerCatId(categories[0]?.id);
                    setEntryDrawerOpen(true);
                  }}
                  className="gap-1.5 shadow-[0_0_18px_rgba(224,168,46,0.3)]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Entry
                </Button>
              )}
              <div
                className="inline-flex rounded-xl border border-white/12 bg-[var(--hof-surface)]/90 p-1 backdrop-blur-md"
                role="group"
                aria-label="Sort archive"
              >
                {(
                  [
                    ["rating", "Top Rated"],
                    ["newest", "Date Added"],
                    ["release", "Release Year"],
                  ] as const
                ).map(([key, label]) => {
                  const active = showcaseSort === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setShowcaseSort(key)}
                      className={`relative cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-extrabold italic transition-colors ${
                        active
                          ? "text-[var(--hof-text)]"
                          : "text-[var(--hof-muted)] hover:text-[var(--hof-text)]"
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="home-showcase-tab"
                          transition={APPLE_SPRING}
                          className="absolute inset-0 rounded-lg border border-[var(--hof-accent-light)]/40 bg-[var(--hof-accent-deep)]/90 shadow-sm"
                        />
                      )}
                      <span className="relative z-10">{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 lg:gap-6">
            {showcaseEntries.map((entry, idx) => (
              <EntryCard key={entry.id} entry={entry} index={idx} />
            ))}
          </div>
        </section>
      )}

      {/* Collections Section */}
      <section className="mx-auto max-w-6xl px-4 pt-20 sm:px-6">
        <div className="mb-12 flex flex-wrap items-baseline justify-between gap-4 border-b border-[var(--hof-border-subtle)] pb-4">
          <div>
            <div className="flex flex-wrap items-baseline gap-3">
              <h2
                className="font-display uppercase tracking-[0.065em] text-[#f7f5ee]"
                style={{
                  fontSize: "clamp(2rem, 4.4vw, 3.35rem)",
                  lineHeight: 1,
                  textShadow:
                    "0 4px 0 rgba(0,0,0,0.9), 0 12px 28px rgba(0,0,0,0.65)",
                }}
              >
                Collections
              </h2>
              <span className="font-script -rotate-4 text-xl leading-none text-[var(--hof-accent-light)] drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)] sm:text-2xl">
                {categories.length} Shelves
              </span>
            </div>
            <p
              className="mt-1.5 text-[var(--hof-muted)]"
              style={{ fontSize: "var(--hof-step--1)", lineHeight: "var(--hof-leading-body)" }}
            >
              Open a folder to fan out its entries, or browse a full category.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {isAdmin && (
              <>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setSiteDrawerOpen(true)}
                  className="gap-1.5"
                >
                  <Settings2 className="h-3.5 w-3.5" />
                  Edit Hero
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setCatDrawerOpen(true)}
                  className="gap-1.5"
                >
                  <FolderPlus className="h-3.5 w-3.5" />
                  New Folder
                </Button>
              </>
            )}
            <Link
              to="/collections"
              className="group inline-flex items-center gap-1.5 rounded-full border border-[var(--hof-accent-light)]/35 bg-[var(--hof-accent-light)]/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.08em] text-[var(--hof-accent-light)] transition-all hover:border-[var(--hof-accent-light)] hover:bg-[var(--hof-accent-light)]/18 hover:text-white"
            >
              <span>See all collections</span>
              <span className="transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true">
                &rarr;
              </span>
            </Link>
          </div>
        </div>

        {categories.length === 0 ? (
          <div className="mx-auto max-w-md rounded-2xl border border-[var(--hof-border-subtle)] bg-[var(--hof-surface)] px-6 py-12 text-center">
            <p className="text-base font-semibold text-[var(--hof-text)]">Nothing here yet.</p>
            <p className="mt-2 text-sm text-[var(--hof-muted)]">
              {isAdmin
                ? "Create your first folder above, then add your first entry with the + on a folder."
                : "No collections have been published yet."}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 justify-items-center gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((cat, idx) => {
              const files: FolderFile[] = cat.entries.map((entry) => ({
                name: entry.title,
                meta: `${entry.tier}${entry.releaseYear ? ` · ${entry.releaseYear}` : ""}`,
                image: entry.posterUrl ? resolveAssetUrl(entry.posterUrl) : undefined,
                href: `/entry/${entry.slug}`,
              }));

              const folderKey = `${cat.id}-${cat.entryCount}-${cat.entries.map((e) => e.id).join(",")}`;

              return (
                <div key={cat.id} className="flex flex-col items-center gap-4">
                  <GlassFolder
                    key={folderKey}
                    label={cat.name}
                    meta={`${cat.entryCount} ${cat.entryCount === 1 ? "entry" : "entries"}`}
                    tone="dark"
                    art={HOF_FOLDER_ART}
                    seed={cat.artSeed}
                    files={files}
                    action={isAdmin ? "add" : "none"}
                    onAddClick={() => {
                      setEntryDrawerCatId(cat.id);
                      setEntryDrawerOpen(true);
                    }}
                    width={310}
                    appearDelay={idx * 80}
                  />
                  <Link
                    to={`/collections/${cat.slug}`}
                    className="group inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.08em] text-[var(--hof-text)] shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_6px_18px_-8px_rgba(0,0,0,0.7)] backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--hof-accent-light)]/75 hover:bg-[var(--hof-accent-light)]/14 hover:text-white active:scale-[0.98]"
                  >
                    <span>Browse {cat.name}</span>
                    <span
                      className="text-[var(--hof-accent-light)] transition-transform duration-200 group-hover:translate-x-0.5"
                      aria-hidden="true"
                    >
                      &rarr;
                    </span>
                  </Link>
                </div>
              );
            })}
          </div>
        )}

        {totalCount === 0 && categories.length > 0 && (
          <div className="mx-auto mt-12 max-w-md rounded-2xl border border-[var(--hof-border-subtle)] bg-[var(--hof-surface)] px-6 py-8 text-center">
            <p className="text-sm font-medium text-[var(--hof-text)]">No entries yet.</p>
            <p className="mt-1.5 text-xs text-[var(--hof-muted)]">
              {isAdmin
                ? "Add your first entry with the + on a folder."
                : "Check back soon for new additions."}
            </p>
          </div>
        )}
      </section>

      {isAdmin && (
        <>
          <EntryFormDrawer
            open={entryDrawerOpen}
            onClose={() => setEntryDrawerOpen(false)}
            categories={categories}
            initialCategoryId={entryDrawerCatId}
            onSaved={() => void loadData()}
          />
          <CategoryFormDrawer
            open={catDrawerOpen}
            onClose={() => setCatDrawerOpen(false)}
            onSaved={() => void loadData()}
          />
          <SiteSettingsDrawer
            open={siteDrawerOpen}
            onClose={() => setSiteDrawerOpen(false)}
            focusSection="hero"
          />
        </>
      )}
    </div>
  );
}
