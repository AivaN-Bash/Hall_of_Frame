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

/** Custom kinetic-gradient palettes keyed by entry slug substring. */
const HERO_GRADIENTS: ReadonlyArray<readonly [match: string, gradient: string]> = [
  ["dark", "linear-gradient(135deg, #f5c518 0%, #d94e34 45%, #5a8f94 78%, #f5c518 100%)"],
  ["frieren", "linear-gradient(135deg, #f0f2f5 0%, #7ec8f8 45%, #e9c46a 78%, #f0f2f5 100%)"],
  ["queen", "linear-gradient(135deg, #f5ebd6 0%, #e07a38 45%, #2a9d8f 78%, #f5ebd6 100%)"],
  ["metaphor", "linear-gradient(135deg, #f3c64f 0%, #e63946 45%, #4ea8de 78%, #f3c64f 100%)"],
  ["vinland", "linear-gradient(135deg, #eab64d 0%, #8ecae6 45%, #52b788 78%, #eab64d 100%)"],
  ["catch-me", "linear-gradient(135deg, #f26a36 0%, #f5f3f1 45%, #5fa8d3 78%, #f26a36 100%)"],
  ["abyss", "linear-gradient(135deg, #f4d35e 0%, #38d9a9 45%, #c77dff 78%, #f4d35e 100%)"],
  ["persona", "linear-gradient(135deg, #ffe119 0%, #ff9f1c 45%, #d8e2dc 78%, #ffe119 100%)"],
];

export function resolveHeroGradient(slug: string): string | undefined {
  const lower = slug.toLowerCase();
  const match = HERO_GRADIENTS.find(([key]) => lower.includes(key));
  return match?.[1];
}

export { CURATED_SITE_SWATCHES, extractPaletteFromImage, resolveVibrantAccent } from "./colorExtract";
