import type { Tier } from "./types";

/** Canonical tier ordering used across filters, forms, and search. */
export const TIERS: readonly Tier[] = ["S", "A", "B", "C"];

/**
 * Normalizes a user-entered rating to the 0.0–10.0 scale.
 * Accepts both 0–10 (e.g. 9.5) and 0–100 (e.g. 95 -> 9.5) inputs.
 */
export function normalizeRating(raw: number | string | null | undefined): number | null {
  if (raw === null || raw === undefined || raw === "") return null;
  const num = Number(raw);
  if (!Number.isFinite(num)) return null;
  const scaled = num > 10 ? num / 10 : num;
  const clamped = Math.max(0, Math.min(10, scaled));
  return Math.round(clamped * 10) / 10;
}

/**
 * Derives Tier automatically from a rating:
 * 9.0–10.0 (90+) -> S
 * 8.0–8.9 (80–89) -> A
 * 7.0–7.9 (70–79) -> B
 * < 7.0 (60–69 and below) -> C
 */
export function tierFromRating(rating: number | null | undefined, fallback: Tier = "A"): Tier {
  const normalized = normalizeRating(rating);
  if (normalized === null) return fallback;
  if (normalized >= 9.0) return "S";
  if (normalized >= 8.0) return "A";
  if (normalized >= 7.0) return "B";
  return "C";
}

/** Authentic series-matched kinetic gradient palettes keyed by entry slug substring. */
const HERO_GRADIENTS: ReadonlyArray<readonly [match: string, gradient: string]> = [
  // DARK: Jonas's yellow raincoat + Winden misty forest teal + rainlight silver
  ["dark", "linear-gradient(90deg, #ffd60a 0%, #56cfe1 34%, #e2ece9 66%, #ffd60a 100%)"],
  // Frieren: silver hair + Himmel sky blue + meadow mint + Fern lavender
  ["frieren", "linear-gradient(90deg, #f0f7ff 0%, #7ec8f8 34%, #80ed99 66%, #cdb4db 86%, #f0f7ff 100%)"],
  // The Queen's Gambit: Beth's auburn copper + ivory chess piece + mid-century emerald
  ["queen", "linear-gradient(90deg, #f6eee0 0%, #e07a38 38%, #34d399 74%, #f6eee0 100%)"],
  // Metaphor: ReFantazio: royal crown gold + crimson + astral seeker blue + ivory
  ["metaphor", "linear-gradient(90deg, #f5c542 0%, #ef476f 36%, #4ea8de 72%, #f5c542 100%)"],
  // Vinland Saga: Nordic frost silver + crimson + golden wheat amber
  ["vinland", "linear-gradient(90deg, #e8eef2 0%, #e63946 38%, #eab64d 74%, #e8eef2 100%)"],
  // Catch Me If You Can: Pan Am sky blue + crisp aviation white + cyan
  ["catch-me", "linear-gradient(90deg, #38bdf8 0%, #ffffff 42%, #7dd3fc 76%, #38bdf8 100%)"],
  // Made in Abyss: bioluminescent emerald cyan + star compass gold + twilight violet
  ["abyss", "linear-gradient(90deg, #38d9a9 0%, #ffd166 40%, #a78bfa 76%, #38d9a9 100%)"],
  // Persona 4 Golden: Midnight Channel TV yellow + warm amber + Velvet Room blue
  ["persona", "linear-gradient(90deg, #ffe135 0%, #ffb703 42%, #60a5fa 76%, #ffe135 100%)"],
];

export function resolveHeroGradient(slug: string): string | undefined {
  const lower = slug.toLowerCase();
  const match = HERO_GRADIENTS.find(([key]) => lower.includes(key));
  return match?.[1];
}

export { CURATED_SITE_SWATCHES, extractPaletteFromImage, resolveVibrantAccent } from "./colorExtract";
