import * as React from "react";
import { Palette, Sparkles } from "lucide-react";
import { api, ApiError, resolveAssetUrl } from "@/lib/api";
import {
  CURATED_SITE_SWATCHES,
  extractPaletteFromImage,
  normalizeRating,
  tierFromRating,
  TIERS,
} from "@/lib/constants";
import { useSite } from "@/lib/site";
import type { Category, EntryDetail, Tier } from "@/lib/types";
import { Drawer } from "./Drawer";
import { ImageUploadField } from "./ImageUploadField";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";

interface EntryFormDrawerProps {
  open: boolean;
  onClose: () => void;
  categories: Category[];
  initialCategoryId?: number;
  entry?: EntryDetail | null;
  onSaved: (saved: EntryDetail) => void;
}

const TEXTAREA_CLASS =
  "w-full rounded-lg border border-[var(--hof-border-subtle)] bg-[var(--hof-card)] px-3 py-2 text-sm text-[var(--hof-text)] placeholder:text-[var(--hof-muted)] focus:border-[var(--hof-accent-light)] focus:outline-none";

const SELECT_CLASS =
  "h-10 w-full rounded-lg border border-[var(--hof-border-subtle)] bg-[var(--hof-card)] px-3 text-sm text-[var(--hof-text)] focus:border-[var(--hof-accent-light)] focus:outline-none";

export function EntryFormDrawer({
  open,
  onClose,
  categories,
  initialCategoryId,
  entry,
  onSaved,
}: EntryFormDrawerProps) {
  const { refreshSite } = useSite();
  const { toast } = useToast();
  const isEditing = Boolean(entry);

  const [categoryId, setCategoryId] = React.useState<number>(0);
  const [title, setTitle] = React.useState("");
  const [releaseYear, setReleaseYear] = React.useState("");
  const [posterUrl, setPosterUrl] = React.useState("");
  const [accentColor, setAccentColor] = React.useState("");
  const [tagline, setTagline] = React.useState("");
  const [rating, setRating] = React.useState("9.0");
  const [manualTier, setManualTier] = React.useState<Tier>("S");
  const [whyHooked, setWhyHooked] = React.useState("");
  const [favoriteMoment, setFavoriteMoment] = React.useState("");
  const [favoriteQuoteOrChar, setFavoriteQuoteOrChar] = React.useState("");
  const [tagsText, setTagsText] = React.useState("");
  const [featured, setFeatured] = React.useState(false);

  const [extractedColors, setExtractedColors] = React.useState<string[]>([]);
  const [extracting, setExtracting] = React.useState(false);

  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  // Auto-extract vibrant palette whenever posterUrl changes
  React.useEffect(() => {
    if (!open || !posterUrl.trim()) {
      setExtractedColors([]);
      return;
    }
    let active = true;
    setExtracting(true);
    extractPaletteFromImage(resolveAssetUrl(posterUrl), 5)
      .then((colors) => {
        if (active) setExtractedColors(colors);
      })
      .finally(() => {
        if (active) setExtracting(false);
      });
    return () => {
      active = false;
    };
  }, [open, posterUrl]);

  React.useEffect(() => {
    if (!open) return;
    setError(null);
    if (entry) {
      setCategoryId(entry.categoryId);
      setTitle(entry.title);
      setReleaseYear(entry.releaseYear ? String(entry.releaseYear) : "");
      setPosterUrl(entry.posterUrl || "");
      setAccentColor(entry.accentColor || "");
      setTagline(entry.tagline || "");
      setRating(entry.rating !== null ? String(entry.rating) : "");
      setManualTier(entry.tier);
      setWhyHooked(entry.whyHooked);
      setFavoriteMoment(entry.favoriteMoment || "");
      setFavoriteQuoteOrChar(entry.favoriteQuoteOrChar || "");
      setTagsText(entry.tags.map((t) => t.name).join(", "));
      setFeatured(entry.featured);
    } else {
      setCategoryId(initialCategoryId || categories[0]?.id || 0);
      setTitle("");
      setReleaseYear("");
      setPosterUrl("");
      const defaultAccent = getComputedStyle(document.documentElement)
        .getPropertyValue("--hof-accent-light")
        .trim();
      setAccentColor(defaultAccent || "#e0a82e");
      setTagline("");
      setRating("9.0");
      setManualTier("S");
      setWhyHooked("");
      setFavoriteMoment("");
      setFavoriteQuoteOrChar("");
      setTagsText("");
      setFeatured(false);
    }
  }, [open, entry, initialCategoryId, categories]);

  const normalizedRating = normalizeRating(rating);
  const computedTier = tierFromRating(normalizedRating, manualTier);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!categoryId) {
      setError("Please select a category.");
      return;
    }
    setSaving(true);
    setError(null);

    const parsedYear = releaseYear.trim() ? Number(releaseYear) : null;
    const tags = tagsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const payload = {
      categoryId,
      title: title.trim(),
      releaseYear: parsedYear,
      posterUrl: posterUrl.trim() || null,
      accentColor: accentColor.trim() || null,
      tagline: tagline.trim() || null,
      rating: normalizedRating,
      tier: computedTier,
      whyHooked: whyHooked.trim(),
      favoriteMoment: favoriteMoment.trim() || null,
      favoriteQuoteOrChar: favoriteQuoteOrChar.trim() || null,
      featured,
      rankOrder: entry?.rankOrder ?? 0,
      tags,
    };

    try {
      const saved =
        isEditing && entry
          ? await api.updateEntry(entry.id, payload)
          : await api.createEntry(payload);
      await refreshSite();
      toast(
        isEditing
          ? `Updated "${saved.title}" (#${saved.rankOrder} · Tier ${saved.tier}).`
          : `Added "${saved.title}" (#${saved.rankOrder} · Tier ${saved.tier}).`,
      );
      onSaved(saved);
      onClose();
    } catch (err) {
      if (err instanceof ApiError) {
        const fieldMsg = err.fieldErrors
          ? Object.values(err.fieldErrors).join(" · ")
          : "";
        setError(fieldMsg || err.message);
      } else {
        setError("Failed to save entry.");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={isEditing ? `Edit "${entry?.title}"` : "New Entry"}
      description="Rank and tier update automatically from your score."
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <div className="rounded-lg bg-[var(--hof-danger-bg)] px-4 py-3 text-xs text-[var(--danger)]">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--hof-text-soft)]">
              Title *
            </label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. DARK"
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--hof-text-soft)]">
              Collection *
            </label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(Number(e.target.value))}
              className={SELECT_CLASS}
              required
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--hof-text-soft)]">
              Release Year
            </label>
            <Input
              type="number"
              min={1888}
              max={2100}
              value={releaseYear}
              onChange={(e) => setReleaseYear(e.target.value)}
              placeholder="2017"
            />
          </div>
        </div>

        {/* Effortless Rating Slider + Auto-Tier */}
        <div className="space-y-3 rounded-xl border border-[var(--hof-border-subtle)] bg-[var(--hof-card)]/60 p-4">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-[var(--hof-text-soft)]">
              Score (0–10 or 0–100)
            </label>
            <div className="flex items-center gap-2">
              <span className="text-xs text-[var(--hof-muted)]">Auto-Tier</span>
              <Badge className="border-[var(--hof-accent-light)] bg-[var(--hof-accent-deep)] text-[var(--hof-accent-light)]">
                Tier {computedTier}
              </Badge>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <input
              type="range"
              min={0}
              max={10}
              step={0.1}
              value={normalizedRating ?? 0}
              onChange={(e) => setRating(e.target.value)}
              className="h-2 flex-1 cursor-pointer accent-[var(--hof-accent-light)]"
              aria-label="Rating slider"
            />
            <Input
              type="number"
              step="0.1"
              min={0}
              max={100}
              value={rating}
              onChange={(e) => setRating(e.target.value)}
              placeholder="9.5"
              className="w-20 text-center font-semibold"
              aria-label="Rating value"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--hof-muted)]">
            <span>90+ S · 80–89 A · 70–79 B · ≤69 C</span>
            {normalizedRating !== null && Number(rating) > 10 && (
              <span className="text-[var(--hof-accent-light)]">
                Converted to {normalizedRating.toFixed(1)}/10
              </span>
            )}
          </div>

          {normalizedRating === null && (
            <div className="flex items-center gap-2 pt-1">
              <span className="text-[11px] text-[var(--hof-muted)]">Manual tier (no score):</span>
              {TIERS.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setManualTier(t)}
                  className={`cursor-pointer rounded-md border px-2 py-0.5 text-xs font-semibold ${
                    manualTier === t
                      ? "border-[var(--hof-accent-light)] bg-[var(--hof-accent-deep)] text-[var(--hof-text)]"
                      : "border-[var(--hof-border-subtle)] text-[var(--hof-muted)]"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          )}
        </div>

        <ImageUploadField
          label="Cover Photo"
          value={posterUrl}
          onChange={(nextUrl) => {
            setPosterUrl(nextUrl);
            // Auto-extract dominant poster accent when a brand-new poster is uploaded
            if (nextUrl) {
              void extractPaletteFromImage(resolveAssetUrl(nextUrl), 5).then((cols) => {
                setExtractedColors(cols);
                if (cols[0] && (!isEditing || !accentColor || accentColor === "#e0a82e")) {
                  setAccentColor(cols[0]);
                }
              });
            }
          }}
        />

        {/* 2-Way Accent Colour Picker: (1) Extract from Poster + (2) Curated Site Palette */}
        <div className="space-y-3 rounded-2xl border border-white/12 bg-[#0d1114] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Palette className="h-4 w-4 text-[var(--hof-accent-light)]" />
              <label className="text-xs font-extrabold italic uppercase tracking-wider text-[var(--hof-text)]">
                Accent Colour
              </label>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={/^#[0-9a-fA-F]{6}$/.test(accentColor) ? accentColor : "#e0a82e"}
                onChange={(e) => setAccentColor(e.target.value)}
                className="h-7 w-7 cursor-pointer rounded-md border border-white/20 bg-transparent p-0"
                title="Custom color picker"
                aria-label="Custom color wheel"
              />
              <Input
                value={accentColor}
                onChange={(e) => setAccentColor(e.target.value)}
                placeholder="#e0a82e"
                className="h-8 w-28 font-mono text-xs"
              />
            </div>
          </div>

          {/* Way 1: Extract from Poster */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-[var(--hof-muted)]">
                1. From Cover Photo
              </span>
              {posterUrl && (
                <button
                  type="button"
                  disabled={extracting}
                  onClick={async () => {
                    setExtracting(true);
                    const cols = await extractPaletteFromImage(resolveAssetUrl(posterUrl), 5);
                    setExtracting(false);
                    setExtractedColors(cols);
                    if (cols[0]) {
                      setAccentColor(cols[0]);
                      toast(`Picked ${cols[0]} from cover photo.`);
                    } else {
                      toast("Could not sample external image (CORS) — use Site Palette or upload file.", "info");
                    }
                  }}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[var(--hof-accent-light)]/40 bg-[var(--hof-accent-light)]/12 px-2.5 py-0.5 text-[10px] font-extrabold italic text-[var(--hof-accent-light)] transition-colors hover:bg-[var(--hof-accent-light)]/20"
                >
                  <Sparkles className="h-3 w-3" />
                  {extracting ? "Sampling..." : "Auto-Extract"}
                </button>
              )}
            </div>
            {extractedColors.length > 0 ? (
              <div className="flex flex-wrap items-center gap-2">
                {extractedColors.map((hex) => {
                  const active = accentColor.toLowerCase() === hex.toLowerCase();
                  return (
                    <button
                      key={hex}
                      type="button"
                      title={`Poster swatch ${hex}`}
                      onClick={() => setAccentColor(hex)}
                      className={`h-7 w-7 cursor-pointer rounded-full border-2 transition-transform hover:scale-110 ${
                        active ? "scale-110 border-white ring-2 ring-white/40" : "border-white/20"
                      }`}
                      style={{ backgroundColor: hex }}
                      aria-label={`Use extracted color ${hex}`}
                    />
                  );
                })}
              </div>
            ) : (
              <p className="text-[11px] text-[var(--hof-muted)]">
                {posterUrl
                  ? "Click Auto-Extract (or upload a photo) to pull vibrant colours from the art."
                  : "Upload a cover photo above to automatically extract its palette."}
              </p>
            )}
          </div>

          {/* Way 2: Curated Website Palette */}
          <div className="space-y-1.5 border-t border-white/8 pt-2.5">
            <span className="block text-[11px] font-semibold text-[var(--hof-muted)]">
              2. Website Palette
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {CURATED_SITE_SWATCHES.map((swatch) => {
                const active = accentColor.toLowerCase() === swatch.hex.toLowerCase();
                return (
                  <button
                    key={swatch.hex}
                    type="button"
                    title={`${swatch.name} (${swatch.hex})`}
                    onClick={() => setAccentColor(swatch.hex)}
                    className={`h-7 w-7 cursor-pointer rounded-full border-2 transition-transform hover:scale-110 ${
                      active ? "scale-110 border-white ring-2 ring-white/40" : "border-white/20"
                    }`}
                    style={{ backgroundColor: swatch.hex }}
                    aria-label={`Use ${swatch.name}`}
                  />
                );
              })}
            </div>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--hof-text-soft)]">
            Tagline
          </label>
          <Input
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
            placeholder="One-line hook"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--hof-text-soft)]">
            Why it hooked me *
          </label>
          <textarea
            rows={5}
            value={whyHooked}
            onChange={(e) => setWhyHooked(e.target.value)}
            placeholder="Write what stayed with you..."
            className={TEXTAREA_CLASS}
            required
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--hof-text-soft)]">
            Favorite moment (spoiler-blurred)
          </label>
          <textarea
            rows={3}
            value={favoriteMoment}
            onChange={(e) => setFavoriteMoment(e.target.value)}
            placeholder="Blurred until the visitor clicks Reveal..."
            className={TEXTAREA_CLASS}
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--hof-text-soft)]">
            Favorite character or quote
          </label>
          <textarea
            rows={2}
            value={favoriteQuoteOrChar}
            onChange={(e) => setFavoriteQuoteOrChar(e.target.value)}
            placeholder="Character name or memorable quote"
            className={TEXTAREA_CLASS}
          />
        </div>

        <div className="space-y-3">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--hof-text-soft)]">
              Tags (comma-separated)
            </label>
            <Input
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="mystery, sci-fi, time-loop"
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 text-sm text-[var(--hof-text)]">
            <input
              type="checkbox"
              checked={featured}
              onChange={(e) => setFeatured(e.target.checked)}
              className="h-4 w-4 accent-[var(--hof-accent-light)]"
            />
            Mark as Featured highlight
          </label>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-[var(--hof-border-subtle)] pt-4">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? "Saving..." : isEditing ? "Save Changes" : "Create Entry"}
          </Button>
        </div>
      </form>
    </Drawer>
  );
}
