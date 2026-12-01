import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { motion } from "motion/react";
import { resolveAssetUrl } from "@/lib/api";
import { resolveVibrantAccent } from "@/lib/constants";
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
      className="flex w-2 shrink-0 flex-col items-center justify-around bg-[#080b0d] py-1.5 sm:w-2.5"
      aria-hidden="true"
    >
      {Array.from({ length: SPROCKET_COUNT }).map((_, i) => (
        <span
          key={i}
          className="h-1.5 w-1 rounded-[1px] bg-white/14 transition-colors duration-500 group-hover:bg-[color-mix(in_srgb,var(--card-accent)_65%,rgba(255,255,255,0.22))] sm:h-2 sm:w-1.5"
          style={{ ["--card-accent" as string]: accent }}
        />
      ))}
    </div>
  );
}

/**
 * 35mm film-frame archive card with vibrant signature accents, non-wrapping mobile header,
 * genre tag chips, and smooth Apple hover lift.
 */
export function EntryCard({ entry, index = 0 }: EntryCardProps) {
  const accent = resolveVibrantAccent(entry.accentColor, entry.slug);
  const reelNum = String(entry.rankOrder > 0 ? entry.rankOrder : index + 1).padStart(2, "0");
  const isRankOne = entry.rankOrder === 1;

  return (
    <motion.div
      initial={{ opacity: 0, y: 18, filter: "blur(3px)" }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.55, delay: Math.min(index * 0.045, 0.36), ease: APPLE_EASE }}
      whileHover={{ y: -6, transition: APPLE_SPRING }}
      whileTap={{ scale: 0.985, transition: APPLE_SPRING }}
      className="h-full"
    >
      <Link
        to={`/entry/${entry.slug}`}
        style={{ ["--card-accent" as string]: accent }}
        className={`group relative flex h-full flex-col overflow-hidden rounded-2xl border border-white/12 bg-gradient-to-b from-[#151c20] to-[#101518] transition-all duration-300 hover:border-[var(--card-accent)] hover:shadow-[0_20px_42px_-12px_rgba(0,0,0,0.88),0_0_28px_-6px_color-mix(in_srgb,var(--card-accent)_38%,transparent)] ${
          isRankOne
            ? "hof-rank1-wave shadow-[0_14px_34px_-10px_rgba(0,0,0,0.85),0_0_28px_-8px_rgba(224,168,46,0.3)]"
            : ""
        }`}
      >
        {/* Top Metadata Strip (strictly single-line on mobile & desktop) */}
        <div className="flex items-center justify-between gap-1.5 border-b border-white/10 bg-[#0d1215] px-2.5 py-2 sm:px-3.5 sm:py-2.5">
          <div className="flex shrink-0 items-center gap-1.5">
            <span
              className="inline-flex items-center whitespace-nowrap rounded-md px-1.5 py-0.5 text-[10px] font-extrabold italic uppercase leading-none tracking-[0.06em] text-[#090c0e] sm:px-2.5 sm:py-1 sm:text-[11.5px]"
              style={{ backgroundColor: accent }}
            >
              <span className="sm:hidden">#{reelNum}</span>
              <span className="hidden sm:inline">REEL {reelNum}</span>
            </span>
            <span className="inline-flex items-center whitespace-nowrap rounded-md border border-white/18 bg-white/8 px-1.5 py-0.5 text-[10px] font-extrabold italic uppercase leading-none tracking-wider text-[var(--hof-text)] sm:px-2 sm:text-[11px]">
              {entry.tier}
            </span>
          </div>

          <div className="flex items-center gap-1 whitespace-nowrap text-[11px] font-bold italic text-[var(--hof-text)] sm:text-[12px]">
            {entry.rating != null && (
              <span className="inline-flex items-center gap-0.5 font-extrabold">
                <span style={{ color: accent }}>★</span>
                <span>{entry.rating.toFixed(1)}</span>
              </span>
            )}
            {entry.releaseYear && (
              <span className="text-[var(--hof-muted)]">
                {entry.rating != null ? " · " : ""}
                {entry.releaseYear}
              </span>
            )}
          </div>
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
              className="pointer-events-none absolute inset-x-0 bottom-0 h-14 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
              style={{
                background: `linear-gradient(to top, color-mix(in srgb, ${accent} 34%, transparent), transparent)`,
              }}
            />
          </div>
          <FilmRail accent={accent} />
        </div>

        {/* Bottom Editorial Details + Tag Chips + Accent Action Circle */}
        <div className="flex flex-1 flex-col justify-between gap-2.5 px-3 py-3 sm:px-3.5 sm:py-3.5">
          <div className="space-y-1">
            <h3 className="line-clamp-2 text-[14px] font-extrabold italic leading-snug tracking-[-0.01em] text-[var(--hof-text)] transition-colors group-hover:text-white sm:text-[15.5px]">
              {entry.title}
            </h3>
            {entry.tagline && (
              <p className="line-clamp-2 text-[11px] font-medium italic leading-relaxed text-[var(--hof-muted)] sm:text-xs">
                {entry.tagline}
              </p>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-white/6 pt-2">
            <div className="flex min-w-0 items-center gap-1.5 overflow-hidden">
              <span
                className="shrink-0 text-[10px] font-extrabold uppercase tracking-[0.12em]"
                style={{ color: accent }}
              >
                {entry.categoryName}
              </span>
              {entry.tags.length > 0 && (
                <span className="hidden truncate text-[10px] text-[var(--hof-muted)] sm:inline">
                  · {entry.tags.slice(0, 2).map((t) => t.name).join(" · ")}
                </span>
              )}
            </div>
            <span
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-white/14 bg-white/6 text-[var(--hof-text-soft)] transition-all duration-300 group-hover:scale-105 group-hover:border-[var(--card-accent)] group-hover:bg-[var(--card-accent)] group-hover:text-[#090c0e] sm:h-7 sm:w-7"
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
