import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { Badge } from "@/components/ui/badge";
import { resolveAssetUrl } from "@/lib/api";
import { APPLE_EASE, APPLE_SPRING } from "@/lib/motion";
import type { EntrySummary } from "@/lib/types";

interface EntryCardProps {
  entry: EntrySummary;
  index?: number;
}

/**
 * Archive entry card with Apple-smooth entrance, spring lift, and dynamic accent aura.
 */
export function EntryCard({ entry, index = 0 }: EntryCardProps) {
  const accent = entry.accentColor || "var(--hof-accent-light)";

  return (
    <motion.div
      initial={{ opacity: 0, y: 18, filter: "blur(3px)" }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.55, delay: Math.min(index * 0.045, 0.36), ease: APPLE_EASE }}
      whileHover={{ y: -5, transition: APPLE_SPRING }}
      whileTap={{ scale: 0.985, transition: APPLE_SPRING }}
      className="h-full"
    >
      <Link
        to={`/entry/${entry.slug}`}
        style={{ ["--card-accent" as string]: accent }}
        className="group relative flex h-full flex-col overflow-hidden rounded-xl border border-[var(--hof-border-subtle)] bg-[var(--hof-card)]/90 transition-colors duration-300 hover:border-[var(--card-accent)] hover:bg-[var(--hof-card-hover)] hover:shadow-xl hover:shadow-black/60"
      >
        <div className="relative aspect-[3/2] w-full overflow-hidden bg-[var(--hof-shadow)]">
          {entry.posterUrl ? (
            <img
              src={resolveAssetUrl(entry.posterUrl)}
              alt={entry.title}
              className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.06]"
              loading="lazy"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[var(--hof-surface)] to-[var(--hof-shadow)]">
              <span className="text-3xl font-bold text-[var(--hof-accent-deep)]">
                {entry.title.charAt(0)}
              </span>
            </div>
          )}
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-14 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
            style={{
              background: `linear-gradient(to top, color-mix(in srgb, ${accent} 36%, transparent), transparent)`,
            }}
          />
        </div>

        <div className="flex-1 space-y-1.5 px-3 py-3">
          <div className="flex items-start justify-between gap-2">
            <span className="line-clamp-2 text-sm font-bold text-[var(--hof-text)] transition-colors group-hover:text-white">
              {entry.title}
            </span>
            <Badge
              className="shrink-0 text-[10px]"
              style={{
                borderColor: accent,
                backgroundColor: `color-mix(in srgb, ${accent} 18%, transparent)`,
              }}
            >
              {entry.tier}
            </Badge>
          </div>
          <div className="flex items-center gap-2 text-[11px] text-[var(--hof-muted)]">
            {entry.releaseYear && <span>{entry.releaseYear}</span>}
            {entry.rating != null && (
              <span className="font-semibold" style={{ color: accent }}>
                · {entry.rating}/10
              </span>
            )}
          </div>
          {entry.tagline && (
            <p className="line-clamp-2 text-xs text-[var(--hof-muted)]">{entry.tagline}</p>
          )}
        </div>
      </Link>
    </motion.div>
  );
}
