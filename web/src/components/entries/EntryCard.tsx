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

/**
 * Apple-refined Cinema Archive Card:
 * Translucent tinted rank glass pill, edge-to-edge 3:2 artwork, crisp editorial metadata,
 * and smooth spring lift.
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
      whileHover={{ y: -5, transition: APPLE_SPRING }}
      whileTap={{ scale: 0.985, transition: APPLE_SPRING }}
      className="h-full"
    >
      <Link
        to={`/entry/${entry.slug}`}
        style={{ ["--card-accent" as string]: accent }}
        className={`group relative flex h-full flex-col overflow-hidden rounded-2xl border border-white/[0.11] bg-gradient-to-b from-[#13191d] to-[#0e1316] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] transition-all duration-300 hover:border-[color-mix(in_srgb,var(--card-accent)_65%,rgba(255,255,255,0.2))] hover:shadow-[0_22px_46px_-12px_rgba(0,0,0,0.9),0_0_28px_-8px_color-mix(in_srgb,var(--card-accent)_36%,transparent)] ${
          isRankOne
            ? "hof-rank1-wave shadow-[0_14px_34px_-10px_rgba(0,0,0,0.85),0_0_28px_-8px_rgba(224,168,46,0.3)]"
            : ""
        }`}
      >
        {/* Poster-Grade High-Contrast Header Strip (readable on mobile & desktop) */}
        <div className="flex items-center justify-between gap-1.5 border-b border-white/12 bg-[#0d1217] px-2.5 py-2 sm:px-3.5 sm:py-2.5">
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <span
              className="inline-flex -rotate-2 items-center whitespace-nowrap rounded-md border border-[#090c0e]/70 px-1.5 py-0.5 font-display text-[12px] uppercase leading-none tracking-[0.06em] text-[#090c0e] shadow-[2px_2px_0_rgba(0,0,0,0.65)] sm:px-2.5 sm:py-1 sm:text-[14px]"
              style={{ backgroundColor: accent }}
            >
              #{reelNum}
            </span>
            <span className="inline-flex items-center whitespace-nowrap rounded-md border border-white/20 bg-white/10 px-1.5 py-0.5 text-[10px] font-extrabold uppercase leading-none tracking-[0.06em] text-[#f5f3ec] sm:px-2 sm:py-1 sm:text-[11.5px]">
              {entry.tier}
              <span className="hidden sm:inline">&nbsp;TIER</span>
            </span>
          </div>

          <div className="flex items-center gap-1.5 whitespace-nowrap tabular-nums">
            {entry.rating != null && (
              <span className="inline-flex items-center gap-1 text-[12.5px] font-extrabold text-white sm:text-[14.5px]">
                <span style={{ color: accent }}>★</span>
                <span>{entry.rating.toFixed(1)}</span>
              </span>
            )}
            {entry.releaseYear && (
              <span className="hidden text-[12px] font-semibold text-[#cbc8be] sm:inline">
                {entry.rating != null ? "· " : ""}
                {entry.releaseYear}
              </span>
            )}
          </div>
        </div>

        {/* Pure Edge-to-Edge 3:2 Poster Frame */}
        <div className="relative aspect-[3/2] w-full overflow-hidden border-b border-white/[0.06] bg-black">
          {entry.posterUrl ? (
            <img
              src={resolveAssetUrl(entry.posterUrl)}
              alt={entry.title}
              className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.05]"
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
              background: `linear-gradient(to top, color-mix(in srgb, ${accent} 28%, rgba(6,9,11,0.6)), transparent)`,
            }}
          />
        </div>

        {/* Bottom Editorial Details */}
        <div className="flex flex-1 flex-col justify-between gap-2.5 px-3 py-3 sm:px-3.5 sm:py-3.5">
          <div className="space-y-1">
            <h3 className="line-clamp-2 text-[14px] font-bold leading-snug tracking-[-0.015em] text-[#f3f1ea] transition-colors group-hover:text-white sm:text-[15px]">
              {entry.title}
            </h3>
            {entry.tagline && (
              <p className="line-clamp-2 text-[11px] leading-relaxed text-[var(--hof-muted)] sm:text-xs">
                {entry.tagline}
              </p>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-white/[0.06] pt-2">
            <div className="flex min-w-0 items-center gap-1.5 overflow-hidden">
              <span
                className="shrink-0 text-[10px] font-bold uppercase tracking-[0.12em]"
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
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-white/12 bg-white/[0.04] text-[var(--hof-text-soft)] transition-all duration-300 group-hover:scale-105 group-hover:border-[var(--card-accent)] group-hover:bg-[var(--card-accent)] group-hover:text-[#090c0e] sm:h-7 sm:w-7"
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
