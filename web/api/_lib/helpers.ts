export class HttpError extends Error {
  status: number;
  fieldErrors?: Record<string, string>;

  constructor(status: number, message: string, fieldErrors?: Record<string, string>) {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

export function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

export function errorResponse(
  status: number,
  message: string,
  fieldErrors?: Record<string, string>,
): Response {
  return jsonResponse(
    {
      status,
      error: status >= 500 ? "Internal Server Error" : "Error",
      message,
      fieldErrors: fieldErrors ?? null,
      timestamp: new Date().toISOString(),
    },
    status,
  );
}

export function toSlug(input: string): string {
  const cleaned = input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return cleaned || "item";
}

export async function uniqueSlug(
  baseInput: string,
  exists: (candidate: string) => Promise<boolean>,
): Promise<string> {
  const base = toSlug(baseInput);
  if (!(await exists(base))) return base;
  for (let i = 2; i < 100; i++) {
    const candidate = `${base}-${i}`;
    if (!(await exists(candidate))) return candidate;
  }
  return `${base}-${Date.now()}`;
}

export interface DetectedImage {
  ext: string;
  mime: string;
}

/**
 * Magic-byte image format detection (PNG, JPEG, WebP, GIF).
 */
export function detectImageFormat(bytes: Uint8Array): DetectedImage | null {
  const len = bytes.length;
  if (
    len >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return { ext: "png", mime: "image/png" };
  }
  if (len >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { ext: "jpg", mime: "image/jpeg" };
  }
  if (
    len >= 6 &&
    bytes[0] === 0x47 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x38 &&
    (bytes[4] === 0x37 || bytes[4] === 0x39) &&
    bytes[5] === 0x61
  ) {
    return { ext: "gif", mime: "image/gif" };
  }
  if (
    len >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return { ext: "webp", mime: "image/webp" };
  }
  return null;
}

export function blankToNull(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

/**
 * Normalizes ratings from either 0–10 (e.g. 9.5) or 0–100 (e.g. 95 -> 9.5).
 */
export function normalizeRating(raw: unknown): number | null {
  if (raw === null || raw === undefined || raw === "") return null;
  const num = Number(raw);
  if (!Number.isFinite(num)) return null;
  const scaled = num > 10 ? num / 10 : num;
  const clamped = Math.max(0, Math.min(10, scaled));
  return Math.round(clamped * 10) / 10;
}

/**
 * Auto-calculates Tier from rating:
 * 9.0–10.0 (90+) -> S, 8.0–8.9 (80–89) -> A, 7.0–7.9 (70–79) -> B, <7.0 -> C.
 */
export function tierFromRating(
  rating: number | null,
  fallback: "S" | "A" | "B" | "C" = "A",
): "S" | "A" | "B" | "C" {
  if (rating === null) return fallback;
  if (rating >= 9.0) return "S";
  if (rating >= 8.0) return "A";
  if (rating >= 7.0) return "B";
  return "C";
}
