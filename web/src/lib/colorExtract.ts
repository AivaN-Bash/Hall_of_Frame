/**
 * Client-side Canvas color extractor & HSL vibrancy normalizer.
 * Extracts up to 5 distinct, vibrant accent colors from a poster image
 * that always read clearly against Hall of Fame's dark (#090c0e) surfaces.
 */

export interface SiteSwatch {
  name: string;
  hex: string;
}

export const CURATED_SITE_SWATCHES: readonly SiteSwatch[] = [
  { name: "Winden Amber", hex: "#e0a82e" },
  { name: "Royal Gold", hex: "#f5c542" },
  { name: "Metaphor Crimson", hex: "#e63946" },
  { name: "Frieren Sky", hex: "#7ec8f8" },
  { name: "Abyss Emerald", hex: "#38d9a9" },
  { name: "Queen's Copper", hex: "#e07a38" },
  { name: "Arcane Violet", hex: "#c77dff" },
  { name: "Pine Teal", hex: "#2a9d8f" },
];

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  return [(h / 6) * 360, s, l];
}

function hslToHex(h: number, s: number, l: number): string {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];

  const toByte = (v: number) =>
    Math.round(Math.max(0, Math.min(255, (v + m) * 255)))
      .toString(16)
      .padStart(2, "0");

  return `#${toByte(r)}${toByte(g)}${toByte(b)}`;
}

function parseHexToRgb(hex: string): [number, number, number] | null {
  const clean = hex.trim().replace(/^#/, "");
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

/**
 * Ensures an entry's accent color is vibrant and high-contrast on dark cards.
 * Replaces washed-out grays/off-whites (#c8c6be, #e6e4dd, #929994) with a signature hue.
 */
export function resolveVibrantAccent(
  accent: string | null | undefined,
  slug?: string,
): string {
  const s = (slug ?? "").toLowerCase();
  const slugFallback = (): string => {
    if (s.includes("frieren")) return "#7ec8f8";
    if (s.includes("metaphor")) return "#f3c64f";
    if (s.includes("queen")) return "#e07a38";
    if (s.includes("vinland")) return "#eab64d";
    if (s.includes("abyss")) return "#38d9a9";
    if (s.includes("catch-me")) return "#5fa8d3";
    if (s.includes("persona")) return "#ffd60a";
    return "#e0a82e";
  };

  if (!accent || !accent.startsWith("#")) return slugFallback();
  const rgb = parseHexToRgb(accent);
  if (!rgb) return slugFallback();
  const [h, sat, l] = rgbToHsl(rgb[0], rgb[1], rgb[2]);

  // If low saturation (gray/beige/white) or way too dark, upgrade to vibrant fallback
  if (sat < 0.22 || l < 0.25) {
    return slugFallback();
  }
  // Keep vibrant hue, clamp lightness so dark text inside REEL pills stays super legible
  if (l < 0.5 || l > 0.78) {
    return hslToHex(h, Math.max(sat, 0.6), Math.min(0.72, Math.max(0.56, l)));
  }
  return accent;
}

/**
 * Extracts up to `count` vibrant, distinct hex colors from an image URL.
 */
export async function extractPaletteFromImage(
  imageUrl: string,
  count = 5,
): Promise<string[]> {
  if (!imageUrl) return [];

  const img = new Image();
  img.crossOrigin = "anonymous";

  const loaded = await new Promise<boolean>((resolve) => {
    img.onload = () => resolve(true);
    img.onerror = () => resolve(false);
    img.src = imageUrl;
  });
  if (!loaded || !img.naturalWidth || !img.naturalHeight) return [];

  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return [];

  let data: Uint8ClampedArray;
  try {
    ctx.drawImage(img, 0, 0, size, size);
    data = ctx.getImageData(0, 0, size, size).data;
  } catch {
    // Tainted canvas if external host lacks CORS headers
    return [];
  }

  // Bucket into 12 hue bins (30 deg each), weighted by saturation & mid-lightness
  const bins = Array.from({ length: 12 }, () => ({
    weight: 0,
    hSum: 0,
    sSum: 0,
    lSum: 0,
  }));

  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3];
    if (a < 180) continue;
    const [h, s, l] = rgbToHsl(data[i], data[i + 1], data[i + 2]);
    // Skip near-black, near-white, and desaturated grays
    if (s < 0.2 || l < 0.16 || l > 0.86) continue;

    const vibrance = s * (1 - Math.abs(l - 0.55));
    const binIdx = Math.floor(h / 30) % 12;
    const bin = bins[binIdx];
    bin.weight += vibrance;
    bin.hSum += h * vibrance;
    bin.sSum += s * vibrance;
    bin.lSum += l * vibrance;
  }

  const ranked = bins
    .filter((b) => b.weight > 0.5)
    .sort((a, b) => b.weight - a.weight)
    .slice(0, count)
    .map((b) => {
      const avgH = (b.hSum / b.weight + 360) % 360;
      const avgS = Math.min(0.92, Math.max(0.58, b.sSum / b.weight));
      const avgL = Math.min(0.7, Math.max(0.56, b.lSum / b.weight));
      return hslToHex(avgH, avgS, avgL);
    });

  return ranked;
}
