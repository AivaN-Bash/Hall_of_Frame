import * as React from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, Eye, Pencil, Quote, Sparkles, Star, Trash2 } from "lucide-react";
import { motion } from "motion/react";
import { EntryFormDrawer } from "@/components/admin/EntryFormDrawer";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { api, resolveAssetUrl } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { resolveVibrantAccent } from "@/lib/constants";
import { APPLE_EASE, Reveal } from "@/lib/motion";
import { useSite } from "@/lib/site";
import type { Category, EntryDetail } from "@/lib/types";

export default function EntryPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const { refreshSite } = useSite();
  const { toast } = useToast();

  const [entry, setEntry] = React.useState<EntryDetail | null>(null);
  const [categories, setCategories] = React.useState<Category[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [editOpen, setEditOpen] = React.useState(false);
  const [confirmDelete, setConfirmDelete] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);

  React.useEffect(() => {
    if (!slug) return;
    let active = true;
    setLoading(true);
    setConfirmDelete(false);
    api
      .getEntryBySlug(slug)
      .then((e) => {
        if (active) {
          setEntry(e);
          setError(null);
        }
      })
      .catch((e) => {
        if (active) setError(e instanceof Error ? e.message : "Entry not found");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  React.useEffect(() => {
    if (!isAdmin) return;
    api.getCategories().then(setCategories).catch(() => undefined);
  }, [isAdmin]);

  const handleDelete = async () => {
    if (!entry) return;
    setDeleting(true);
    try {
      await api.deleteEntry(entry.id);
      await refreshSite();
      toast(`Deleted "${entry.title}".`);
      navigate(`/collections/${entry.categorySlug}`, { replace: true });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to delete entry");
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6">
        <Skeleton className="h-[460px] w-full rounded-3xl" />
        <Skeleton className="h-20 w-full rounded-2xl" />
        <Skeleton className="h-44 w-full rounded-2xl" />
      </div>
    );
  }

  if (error || !entry) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <p className="text-[var(--danger)]">{error || "Entry not found"}</p>
      </div>
    );
  }

  const accent = resolveVibrantAccent(entry.accentColor, entry.slug);
  const issueNum = String(entry.rankOrder > 0 ? entry.rankOrder : entry.id).padStart(2, "0");

  return (
    <article
      className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12"
      style={{ ["--entry-accent" as string]: accent }}
    >
      {/* Top Back + Admin Controls */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Link
          to={`/collections/${entry.categorySlug}`}
          className="group inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-3.5 py-1.5 text-xs font-semibold text-[var(--hof-text-soft)] transition-all hover:border-white/25 hover:bg-white/[0.08] hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5" />
          <span>Back to {entry.categoryName}</span>
        </Link>

        {isAdmin && (
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setEditOpen(true)}
              className="gap-1.5 rounded-full"
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit Entry
            </Button>
            {confirmDelete ? (
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant="danger"
                  disabled={deleting}
                  onClick={handleDelete}
                  className="rounded-full"
                >
                  {deleting ? "Deleting..." : "Confirm Delete"}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setConfirmDelete(false)}
                  className="rounded-full"
                >
                  Cancel
                </Button>
              </div>
            ) : (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => setConfirmDelete(true)}
                className="gap-1.5 rounded-full text-[var(--danger)] hover:bg-[var(--hof-danger-bg)]"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </Button>
            )}
          </div>
        )}
      </div>

      {/* EDITORIAL MAGAZINE POSTER SHEET (Adapted from Z.Z.Z. Monologue Poster Principles) */}
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.65, ease: APPLE_EASE }}
        className="overflow-hidden rounded-[26px] border border-white/14 bg-[#0d1115] shadow-[0_32px_90px_-20px_rgba(0,0,0,0.92),inset_0_1px_0_rgba(255,255,255,0.12)]"
      >
        {/* ZONE 1: COVER STAGE — Atmospheric backdrop, tilted sticker, giant display + gold script + framed artwork */}
        <header
          className="relative overflow-hidden px-5 pb-8 pt-5 sm:px-9 sm:pb-10 sm:pt-7"
          style={{
            background: `radial-gradient(ellipse 90% 70% at 50% 0%, color-mix(in srgb, ${accent} 30%, #101624) 0%, #0e131b 58%, #0a0d11 100%)`,
          }}
        >
          {/* Subtle analog print noise layer */}
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.06] mix-blend-overlay"
            style={{
              backgroundImage:
                "radial-gradient(rgba(255,255,255,0.85) 0.7px, transparent 0.7px)",
              backgroundSize: "4px 4px",
            }}
            aria-hidden="true"
          />

          {/* Top Magazine Running Micro-Header */}
          <div className="relative z-10 mb-6 flex items-center justify-between gap-2 border-b border-white/12 pb-3 text-[10px] font-bold uppercase tracking-[0.2em] text-white/65 sm:text-[11px]">
            <span>HALL OF FAME · ARCHIVE COVER</span>
            <span className="tabular-nums">
              ISSUE NO. {issueNum}
              {entry.releaseYear ? ` · ${entry.releaseYear}` : ""}
            </span>
          </div>

          {/* Tilted Category Sticker (top-left) + Script Flourish (top-right) */}
          <div className="relative z-10 mb-4 flex flex-wrap items-center justify-between gap-3">
            <Link
              to={`/collections/${entry.categorySlug}`}
              className="inline-flex -rotate-3 items-center gap-1.5 rounded-full border-2 border-[#090c0e] px-4 py-1 text-xs font-extrabold uppercase tracking-[0.12em] text-[#090c0e] shadow-[3px_3px_0_rgba(0,0,0,0.75)] transition-transform hover:rotate-0 hover:scale-105"
              style={{ backgroundColor: accent }}
            >
              <span>{entry.categoryName}</span>
            </Link>

            <span
              className="font-script -rotate-3 text-xl leading-none drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)] sm:text-3xl"
              style={{ color: accent }}
            >
              {entry.featured ? "Featured Pick" : `Tier ${entry.tier} Selection`}
            </span>
          </div>

          {/* Giant Impact/Anton Display Headline framing the poster */}
          <div className="relative z-10 text-center">
            <h1
              className="font-display uppercase tracking-[0.065em] text-[#f7f5ee]"
              style={{
                fontSize: "clamp(2.25rem, 6.2vw, 4.4rem)",
                lineHeight: 0.98,
                textShadow:
                  "0 4px 0 rgba(0,0,0,0.88), 0 14px 36px rgba(0,0,0,0.72)",
              }}
            >
              {entry.title}
            </h1>
          </div>

          {/* Framed 3:2 Hero Artwork with overlapping Starburst Seal */}
          {entry.posterUrl && (
            <div className="relative z-10 mx-auto mt-5 max-w-2xl sm:mt-6">
              <div
                className="pointer-events-none absolute -inset-4 -z-10 rounded-3xl opacity-35 blur-3xl"
                style={{
                  background: `radial-gradient(circle at 50% 50%, ${accent}, transparent 70%)`,
                }}
                aria-hidden="true"
              />
              <div className="relative overflow-hidden rounded-2xl border-2 border-white/18 bg-black shadow-[0_24px_60px_-14px_rgba(0,0,0,0.95)]">
                <div className="aspect-[3/2] w-full overflow-hidden">
                  <img
                    src={resolveAssetUrl(entry.posterUrl)}
                    alt={entry.title}
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>

              {/* Starburst / Editorial Stamp Badge tucked at bottom-right (like poster's HOT stamp) */}
              <div
                className="absolute -bottom-4 -right-2 z-20 flex h-16 w-16 rotate-6 flex-col items-center justify-center rounded-full border-2 border-[#090c0e] text-[#090c0e] shadow-[4px_4px_0_rgba(0,0,0,0.85)] sm:-bottom-5 sm:-right-4 sm:h-20 sm:w-20"
                style={{ backgroundColor: accent }}
                aria-label={`Tier ${entry.tier} rating ${entry.rating ?? ""}`}
              >
                <span className="text-[9px] font-black uppercase tracking-[0.14em] opacity-80 sm:text-[10px]">
                  TIER {entry.tier}
                </span>
                <span className="font-display text-xl leading-none tracking-[0.04em] sm:text-2xl">
                  {entry.rating != null ? entry.rating.toFixed(1) : entry.tier}
                </span>
              </div>
            </div>
          )}
        </header>

        {/* ZONE 2: ACCENT TELEMETRY BAND (Adapted from the poster's yellow graphic ribbon) */}
        <div
          className="relative border-y border-white/12 px-5 py-4 sm:px-9"
          style={{
            background: `linear-gradient(90deg, color-mix(in srgb, ${accent} 18%, #10151a) 0%, #12181e 55%, color-mix(in srgb, ${accent} 12%, #10151a) 100%)`,
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-bold uppercase tracking-[0.12em] text-[var(--hof-text)]">
              <span className="inline-flex items-center gap-1.5">
                <Star className="h-3.5 w-3.5" style={{ color: accent, fill: accent }} />
                <span>
                  {entry.rating != null ? `${entry.rating.toFixed(1)} / 10` : `Tier ${entry.tier}`}
                </span>
              </span>
              <span className="text-white/25">·</span>
              <span>Rank #{issueNum}</span>
              {entry.releaseYear && (
                <>
                  <span className="text-white/25">·</span>
                  <span>{entry.releaseYear}</span>
                </>
              )}
            </div>

            {entry.tags.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                {entry.tags.map((tag) => (
                  <Link
                    key={tag.id}
                    to={`/collections/${entry.categorySlug}?tag=${tag.slug}`}
                    className="rounded-full border border-white/15 bg-black/35 px-2.5 py-0.5 text-[11px] font-semibold text-[var(--hof-text-soft)] transition-all hover:border-[var(--entry-accent)] hover:text-white"
                  >
                    #{tag.name}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* ZONE 3: EDITORIAL LINER NOTES & PULL-QUOTE BAND */}
        <div className="space-y-8 bg-[#0f1418] px-5 py-7 sm:px-9 sm:py-9">
          {/* Highlighted Pull-Quote Tagline (like the marker-underlined review callout on the poster) */}
          {entry.tagline && (
            <Reveal>
              <div className="rounded-2xl border border-white/10 bg-[#141b20] p-4 sm:p-5">
                <div className="flex items-start gap-3">
                  <span
                    className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#090c0e]/40 text-[#090c0e]"
                    style={{ backgroundColor: accent }}
                    aria-hidden="true"
                  >
                    <Sparkles className="h-4 w-4" />
                  </span>
                  <p className="text-base font-bold leading-snug text-[#f5f3ec] sm:text-lg">
                    <span
                      className="box-decoration-clone rounded px-1 py-0.5"
                      style={{
                        backgroundImage: `linear-gradient(to top, color-mix(in srgb, ${accent} 32%, transparent) 38%, transparent 38%)`,
                      }}
                    >
                      {entry.tagline}
                    </span>
                  </p>
                </div>
              </div>
            </Reveal>
          )}

          {/* Main Review — Why it hooked me */}
          <Reveal>
            <section className="space-y-3">
              <div className="flex items-center gap-2.5">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: accent, boxShadow: `0 0 10px ${accent}` }}
                />
                <h2 className="text-xs font-extrabold uppercase tracking-[0.18em]" style={{ color: accent }}>
                  Why It Hooked Me
                </h2>
              </div>
              <div
                className="whitespace-pre-line text-[var(--hof-text-soft)]"
                style={{ fontSize: "var(--hof-step-0)", lineHeight: "1.78" }}
              >
                {entry.whyHooked}
              </div>
            </section>
          </Reveal>

          {/* Editorial Side-by-Side: Spoiler Moment + Standout Quote/Character */}
          {(entry.favoriteMoment || entry.favoriteQuoteOrChar) && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {entry.favoriteMoment && (
                <Reveal delay={0.05}>
                  <SpoilerSection
                    accent={accent}
                    title="Favorite Moment"
                    content={entry.favoriteMoment}
                  />
                </Reveal>
              )}

              {entry.favoriteQuoteOrChar && (
                <Reveal delay={0.08}>
                  <section className="flex h-full flex-col justify-between rounded-2xl border border-white/10 bg-[#13191e] p-5">
                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <Quote className="h-3.5 w-3.5" style={{ color: accent }} />
                        <h2
                          className="text-[11px] font-extrabold uppercase tracking-[0.16em]"
                          style={{ color: accent }}
                        >
                          Character / Quote
                        </h2>
                      </div>
                      <p className="whitespace-pre-line text-sm italic leading-relaxed text-[var(--hof-text)]">
                        &ldquo;{entry.favoriteQuoteOrChar}&rdquo;
                      </p>
                    </div>
                  </section>
                </Reveal>
              )}
            </div>
          )}
        </div>

        {/* BOTTOM MAGAZINE COLOPHON BAR (Adapted from poster's Z.Z.Z. THE NEWS MUSIC | MAR. 2023 | 07) */}
        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-white/12 bg-[#090c0f] px-5 py-3 text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--hof-muted)] sm:px-9">
          <div className="flex items-center gap-2.5">
            <span className="rounded bg-white/12 px-2 py-0.5 text-[var(--hof-text)]">
              HALL OF FAME
            </span>
            <span className="hidden sm:inline">CURATED EDITION · {entry.categoryName}</span>
          </div>
          <div className="flex items-center gap-3 tabular-nums">
            <span>{entry.releaseYear || "ARCHIVE"}</span>
            <span
              className="rounded px-2 py-0.5 font-extrabold text-[#090c0e]"
              style={{ backgroundColor: accent }}
            >
              {issueNum}
            </span>
          </div>
        </footer>
      </motion.div>

      {/* Related Entries */}
      {entry.relatedEntries && entry.relatedEntries.length > 0 && (
        <section className="mt-12">
          <h2 className="font-display mb-4 text-xl uppercase tracking-[0.065em] text-[var(--hof-text)]">
            More Like This
          </h2>
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
            {entry.relatedEntries.map((rel) => (
              <Link
                key={rel.id}
                to={`/entry/${rel.slug}`}
                className="group overflow-hidden rounded-xl border border-white/10 bg-[#11161a] transition-all hover:-translate-y-1 hover:border-[var(--entry-accent)]"
              >
                <div className="aspect-[3/2] w-full overflow-hidden bg-black">
                  {rel.posterUrl ? (
                    <img
                      src={resolveAssetUrl(rel.posterUrl)}
                      alt={rel.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      loading="lazy"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center">
                      <span className="font-display text-lg text-[var(--hof-accent-deep)]">
                        {rel.title.charAt(0)}
                      </span>
                    </div>
                  )}
                </div>
                <p className="truncate px-3 py-2.5 text-xs font-semibold text-[var(--hof-text)]">
                  {rel.title}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Prev / Next Navigation Pills */}
      <nav className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-6">
        {entry.previousEntry ? (
          <Link
            to={`/entry/${entry.previousEntry.slug}`}
            className="group inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-4 py-2 text-xs font-semibold text-[var(--hof-text-soft)] transition-all hover:border-[var(--entry-accent)] hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5" />
            <span className="max-w-[180px] truncate">{entry.previousEntry.title}</span>
          </Link>
        ) : (
          <span />
        )}
        {entry.nextEntry ? (
          <Link
            to={`/entry/${entry.nextEntry.slug}`}
            className="group inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-4 py-2 text-xs font-semibold text-[var(--hof-text-soft)] transition-all hover:border-[var(--entry-accent)] hover:text-white"
          >
            <span className="max-w-[180px] truncate">{entry.nextEntry.title}</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </Link>
        ) : (
          <span />
        )}
      </nav>

      {isAdmin && (
        <EntryFormDrawer
          open={editOpen}
          onClose={() => setEditOpen(false)}
          categories={categories}
          entry={entry}
          onSaved={(updated) => {
            setEntry(updated);
            if (updated.slug !== slug) {
              navigate(`/entry/${updated.slug}`, { replace: true });
            }
          }}
        />
      )}
    </article>
  );
}

function SpoilerSection({
  accent,
  title,
  content,
}: {
  accent: string;
  title: string;
  content: string;
}) {
  const [revealed, setRevealed] = React.useState(false);

  return (
    <section className="flex h-full flex-col rounded-2xl border border-white/10 bg-[#13191e] p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2
          className="text-[11px] font-extrabold uppercase tracking-[0.16em]"
          style={{ color: accent }}
        >
          {title}
        </h2>
        <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--hof-muted)]">
          Spoiler
        </span>
      </div>
      <div className="relative flex-1 overflow-hidden rounded-xl border border-white/8 bg-black/30 p-3.5">
        <motion.div
          animate={{
            filter: revealed ? "blur(0px)" : "blur(10px)",
            opacity: revealed ? 1 : 0.5,
            scale: revealed ? 1 : 0.99,
          }}
          transition={{ duration: 0.55, ease: APPLE_EASE }}
          className={`whitespace-pre-line text-sm leading-relaxed text-[var(--hof-text-soft)] ${
            revealed ? "" : "select-none"
          }`}
          aria-hidden={!revealed}
        >
          {content}
        </motion.div>
        {!revealed && (
          <button
            type="button"
            onClick={() => setRevealed(true)}
            className="absolute inset-0 flex cursor-pointer items-center justify-center bg-black/35 backdrop-blur-[2px] transition-colors hover:bg-black/20"
          >
            <span
              className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.12em] shadow-lg backdrop-blur-md"
              style={{
                borderColor: `${accent}88`,
                backgroundColor: "rgba(11,15,18,0.9)",
                color: accent,
              }}
            >
              <Eye className="h-3.5 w-3.5" />
              Reveal Spoiler
            </span>
          </button>
        )}
      </div>
    </section>
  );
}
