import * as React from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Pencil, Trash2 } from "lucide-react";
import { motion } from "motion/react";
import { EntryFormDrawer } from "@/components/admin/EntryFormDrawer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { api, resolveAssetUrl } from "@/lib/api";
import { useAuth } from "@/lib/auth";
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
      <div className="mx-auto max-w-3xl space-y-6 px-4 py-12 sm:px-6">
        <Skeleton className="mx-auto aspect-[3/2] max-w-lg rounded-xl" />
        <Skeleton className="h-4 w-48" />
        <Skeleton className="h-10 w-3/4" />
        <Skeleton className="h-5 w-full" />
        <Skeleton className="h-28 w-full" />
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

  const accent = entry.accentColor || "var(--hof-accent-light)";

  return (
    <article
      className="mx-auto max-w-3xl px-4 py-12 sm:px-6"
      style={{ ["--entry-accent" as string]: accent }}
    >
      {/* Header */}
      <header className="relative mb-10 space-y-4">
        {entry.posterUrl && (
          <div className="relative mx-auto mb-7 max-w-lg">
            {/* Ambient DARK-inspired accent aura behind poster */}
            <div
              className="pointer-events-none absolute -inset-6 -z-10 rounded-3xl opacity-25 blur-3xl"
              style={{
                background: `radial-gradient(circle at 50% 50%, ${accent}, transparent 72%)`,
              }}
              aria-hidden="true"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.65, ease: APPLE_EASE }}
              className="aspect-[3/2] overflow-hidden rounded-xl border border-[var(--hof-border-subtle)] shadow-2xl shadow-black/70"
            >
              <img
                src={resolveAssetUrl(entry.posterUrl)}
                alt={entry.title}
                className="h-full w-full object-cover"
              />
            </motion.div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <Badge
              style={{
                borderColor: accent,
                backgroundColor: `color-mix(in srgb, ${accent} 20%, transparent)`,
              }}
            >
              {entry.tier}
            </Badge>
            <Link
              to={`/collections/${entry.categorySlug}`}
              className="text-xs font-semibold text-[var(--hof-muted)] hover:text-[var(--hof-text)]"
            >
              {entry.categoryName}
            </Link>
            {entry.releaseYear && (
              <span className="text-xs text-[var(--hof-muted)]">{entry.releaseYear}</span>
            )}
            {entry.rating != null && (
              <span className="text-xs font-bold" style={{ color: accent }}>
                {entry.rating}/10
              </span>
            )}
          </div>

          {isAdmin && (
            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setEditOpen(true)}
                className="gap-1.5"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit
              </Button>
              {confirmDelete ? (
                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant="danger"
                    disabled={deleting}
                    onClick={handleDelete}
                  >
                    {deleting ? "Deleting..." : "Confirm Delete"}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => setConfirmDelete(false)}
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
                  className="gap-1.5 text-[var(--danger)] hover:bg-[var(--hof-danger-bg)]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </Button>
              )}
            </div>
          )}
        </div>

        <h1 className="font-display uppercase tracking-[0.035em] text-[var(--hof-text)]" style={{ fontSize: 'var(--hof-step-4)', lineHeight: 'var(--hof-leading-tight)' }}>
          {entry.title}
        </h1>
        {entry.tagline && (
          <p className="italic text-[var(--hof-text-soft)]" style={{ fontSize: 'var(--hof-step-0)', lineHeight: 'var(--hof-leading-body)' }}>{entry.tagline}</p>
        )}
      </header>

      {/* Body sections */}
      <div className="space-y-10">
        <div className="hof-divider" />

        <Reveal>
          <section>
            <h2
              className="section-label mb-3"
              style={{ color: accent }}
            >
              Why it hooked me
            </h2>
            <div className="whitespace-pre-line text-[var(--hof-text-soft)]" style={{ fontSize: 'var(--hof-step-0)', lineHeight: 'var(--hof-leading-relaxed)' }}>
              {entry.whyHooked}
            </div>
          </section>
        </Reveal>

        {entry.favoriteMoment && (
          <Reveal delay={0.05}>
            <SpoilerSection
              accent={accent}
              title="Favorite moment"
              content={entry.favoriteMoment}
            />
          </Reveal>
        )}

        {entry.favoriteQuoteOrChar && (
          <Reveal delay={0.08}>
            <section>
              <h2
                className="section-label mb-3"
                style={{ color: accent }}
              >
                Favorite character or quote
              </h2>
              <p className="whitespace-pre-line text-[var(--hof-text-soft)]" style={{ fontSize: 'var(--hof-step-0)', lineHeight: 'var(--hof-leading-body)' }}>
                {entry.favoriteQuoteOrChar}
              </p>
            </section>
          </Reveal>
        )}

        {/* Tags */}
        {entry.tags.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {entry.tags.map((tag) => (
              <Link
                key={tag.id}
                to={`/collections/${entry.categorySlug}?tag=${tag.slug}`}
                className="rounded-full border border-[var(--hof-accent)] bg-[var(--hof-card)] px-3 py-1 text-xs font-medium text-[var(--hof-text-soft)] transition-colors hover:bg-[var(--hof-accent-deep)]"
              >
                {tag.name}
              </Link>
            ))}
          </div>
        )}

        {/* Related */}
        {entry.relatedEntries && entry.relatedEntries.length > 0 && (
          <section>
            <h2 className="section-label mb-4 text-[var(--hof-muted)]">
              More like this
            </h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {entry.relatedEntries.map((rel) => (
                <Link
                  key={rel.id}
                  to={`/entry/${rel.slug}`}
                  className="overflow-hidden rounded-lg border border-[var(--hof-border-subtle)] bg-[var(--hof-card)] text-center transition-colors hover:bg-[var(--hof-card-hover)]"
                >
                  <div className="aspect-[3/2] w-full overflow-hidden bg-[var(--hof-shadow)]">
                    {rel.posterUrl ? (
                      <img
                        src={resolveAssetUrl(rel.posterUrl)}
                        alt={rel.title}
                        className="h-full w-full object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <span className="text-lg font-bold text-[var(--hof-accent-deep)]">
                          {rel.title.charAt(0)}
                        </span>
                      </div>
                    )}
                  </div>
                  <p className="truncate px-2 py-2 text-xs font-semibold text-[var(--hof-text)]">
                    {rel.title}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Prev / Next */}
        <nav className="flex items-center justify-between gap-4 border-t border-[var(--hof-border-subtle)] pt-6">
          {entry.previousEntry ? (
            <Link
              to={`/entry/${entry.previousEntry.slug}`}
              className="text-sm text-[var(--hof-accent-light)] hover:text-[var(--hof-text)]"
            >
              &larr; {entry.previousEntry.title}
            </Link>
          ) : (
            <span />
          )}
          {entry.nextEntry ? (
            <Link
              to={`/entry/${entry.nextEntry.slug}`}
              className="text-right text-sm text-[var(--hof-accent-light)] hover:text-[var(--hof-text)]"
            >
              {entry.nextEntry.title} &rarr;
            </Link>
          ) : (
            <span />
          )}
        </nav>
      </div>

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
    <section>
      <h2
        className="section-label mb-3"
        style={{ color: accent }}
      >
        {title} <span className="text-[var(--hof-muted)]">(spoiler)</span>
      </h2>
      <div className="relative overflow-hidden rounded-xl border border-[var(--hof-border-subtle)]/70 bg-[var(--hof-surface)]/55 p-4">
        <motion.div
          animate={{
            filter: revealed ? "blur(0px)" : "blur(10px)",
            opacity: revealed ? 1 : 0.55,
            scale: revealed ? 1 : 0.99,
          }}
          transition={{ duration: 0.55, ease: APPLE_EASE }}
          className={`whitespace-pre-line text-[var(--hof-text-soft)] ${revealed ? "" : "select-none"}`}
          style={{ fontSize: "var(--hof-step-0)", lineHeight: "var(--hof-leading-relaxed)" }}
          aria-hidden={!revealed}
        >
          {content}
        </motion.div>
        {!revealed && (
          <button
            type="button"
            onClick={() => setRevealed(true)}
            className="absolute inset-0 flex cursor-pointer items-center justify-center bg-[var(--hof-shadow)]/35 backdrop-blur-[2px] transition-colors hover:bg-[var(--hof-shadow)]/20"
          >
            <span className="rounded-full border border-[var(--hof-accent)]/70 bg-[var(--hof-surface)]/90 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--hof-accent-light)] shadow-lg shadow-black/50">
              Reveal Spoiler
            </span>
          </button>
        )}
      </div>
    </section>
  );
}
