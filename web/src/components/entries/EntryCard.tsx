import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { motion } from "motion/react";
import { resolveAssetUrl } from "@/lib/api";
import { APPLE_EASE, APPLE_SPRING } from "@/lib/motion";
import type { EntrySummary } from "@/lib/types";

interface EntryCardProps {
  entry: EntrySummary;
  index?: number;
}

const SPROCKET_COUNT = 5;

function FilmRail({ accent }: { accent: string }) {
  return (
    <div
      className="flex w-2.5 shrink-0 flex-col items-center justify-around bg-[#080b0d] py-1.5 sm:w-3"
      aria-hidden="true"
    >
      {Array.from({ length: SPROCKET_COUNT }).map((_, i) => (
        <span
          key={i}
          className="h-2 w-1.5 rounded-[1.5px] bg-white/12 transition-colors duration-500 group-hover:bg-[color-mix(in_srgb,var(--card-accent)_55%,rgba(255,255,255,0.2))]"
          style={{ ["--card-accent" as string]: accent }}
        />
      ))}
    </div>
  );
}

/**
 * 35mm film-frame archive card combining Ref 1's subtle film sprocket rails,
 * Ref 2's structured header pill bar, and Ref 3's bold-italic typography.
 */
export function EntryCard({ entry, index = 0 }: EntryCardProps) {
  const accent = entry.accentColor || "var(--hof-accent-light)";
  const reelNum = String(entry.rankOrder > 0 ? entry.rankOrder : index + 1).padStart(2, "0");
  const isRankOne = entry.rankOrder === 1;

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
        className={`group relative flex h-full flex-col overflow-hidden rounded-2xl border border-white/12 bg-[var(--hof-card)]/95 transition-all duration-300 hover:border-[var(--card-accent)] hover:shadow-[0_18px_38px_-12px_rgba(0,0,0,0.85),0_0_24px_-6px_color-mix(in_srgb,var(--card-accent)_32%,transparent)] ${
          isRankOne
            ? "hof-rank1-wave shadow-[0_12px_32px_-10px_rgba(0,0,0,0.8),0_0_26px_-8px_rgba(224,168,46,0.28)]"
            : ""
        }`}
      >
        {/* Top Metadata Strip (larger, higher-contrast details for desktop & mobile) */}
        <div className="flex items-center justify-between gap-2 border-b border-white/10 bg-[#0e1316] px-2.5 py-2 sm:px-3.5 sm:py-2.5">
          <div className="flex items-center gap-1.5">
            <span
              className="inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-extrabold italic uppercase tracking-[0.06em] text-[#090c0e] sm:px-2.5 sm:text-[12px]"
              style={{ backgroundColor: accent }}
            >
              REEL {reelNum}
            </span>
            <span className="rounded-md border border-white/18 bg-white/8 px-2 py-0.5 text-[11px] font-extrabold italic uppercase tracking-wider text-[var(--hof-text)] sm:text-[12px]">
              {entry.tier}
            </span>
          </div>
          <span className="truncate text-[11px] font-bold italic text-[var(--hof-text)] sm:text-[12.5px]">
            {entry.rating != null ? `${entry.rating.toFixed(1)}` : ""}
            {entry.rating != null && entry.releaseYear ? " · " : ""}
            {entry.releaseYear ?? entry.categoryName}
          </span>
        </div>

        {/* 35mm Film Strip Frame around Poster */}
        <div className="flex aspect-[3/2] w-full overflow-hidden border-b border-white/8 bg-[#080b0d]">
          <FilmRail accent={accent} />
          <div className="relative min-w-0 flex-1 overflow-hidden bg-[var(--hof-shadow)]">
            {entry.posterUrl ? (
              <img
                src={resolveAssetUrl(entry.posterUrl)}
                alt={entry.title}
                className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.06]"
                loading="lazy"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[var(--hof-surface)] to-[var(--hof-shadow)]">
                <span className="font-display text-3xl text-[var(--hof-accent-deep)]">
                  {entry.title.charAt(0)}
                </span>
              </div>
            )}
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 h-12 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
              style={{
                background: `linear-gradient(to top, color-mix(in srgb, ${accent} 32%, transparent), transparent)`,
              }}
            />
          </div>
          <FilmRail accent={accent} />
        </div>

        {/* Bottom Info (Ref 3 bold-italic typography + Ref 2 corner action pill) */}
        <div className="flex flex-1 flex-col justify-between gap-2 px-3 py-3">
          <div className="space-y-1">
            <h3 className="line-clamp-2 text-[14px] font-extrabold italic leading-snug tracking-[-0.01em] text-[var(--hof-text)] transition-colors group-hover:text-white sm:text-[15px]">
              {entry.title}
            </h3>
            {entry.tagline && (
              <p className="line-clamp-2 text-[11px] font-medium italic leading-relaxed text-[var(--hof-muted)] sm:text-xs">
                {entry.tagline}
              </p>
            )}
          </div>

          <div className="flex items-center justify-between pt-1">
            <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--hof-muted)]">
              {entry.categoryName}
            </span>
            <span
              className="flex h-6 w-6 items-center justify-center rounded-full border border-white/12 bg-white/5 text-[var(--hof-text-soft)] transition-all duration-300 group-hover:border-[var(--card-accent)] group-hover:bg-[var(--card-accent)] group-hover:text-[#090c0e]"
              aria-hidden="true"
            >
              <ArrowUpRight className="h-3.5 w-3.5" />
            </span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
