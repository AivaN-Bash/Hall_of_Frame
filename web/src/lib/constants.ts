import type { Tier } from "./types";

/** Canonical tier ordering used across filters, forms, and search. */
export const TIERS: readonly Tier[] = ["S", "A", "B", "C"];

/** Preferred poster order for the 3D helix ribbon hero. */
const HERO_ORDER = ["dark", "frieren", "queen", "metaphor", "vinland", "catch-me"] as const;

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

export function rankHeroSlug(slug: string): number {
  const lower = slug.toLowerCase();
  const idx = HERO_ORDER.findIndex((key) => lower.includes(key));
  return idx === -1 ? HERO_ORDER.length : idx;
}

export function resolveHeroGradient(slug: string): string | undefined {
  const lower = slug.toLowerCase();
  const match = HERO_GRADIENTS.find(([key]) => lower.includes(key));
  return match?.[1];
}
