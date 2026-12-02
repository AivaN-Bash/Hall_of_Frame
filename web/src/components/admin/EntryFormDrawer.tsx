import * as React from "react";
import { Sparkles, Star } from "lucide-react";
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
import { ImageUploadField, type ImageUploadFieldHandle } from "./ImageUploadField";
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
  "w-full rounded-xl border border-white/10 bg-[#0c1013] px-3.5 py-2.5 text-sm leading-relaxed text-[var(--hof-text)] placeholder:text-[var(--hof-muted)]/70 transition-colors focus:border-[var(--hof-accent-light)]/70 focus:bg-[#0e1317] focus:outline-none";

const SCORE_PRESETS = ["8.0", "8.5", "9.0", "9.5", "9.8", "10"];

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
  const coverRef = React.useRef<ImageUploadFieldHandle>(null);

  const [categoryId, setCategoryId] = React.useState<number>(0);
  const [title, setTitle] = React.useState("");
  const [releaseYear, setReleaseYear] = React.useState("");
  const [posterUrl, setPosterUrl] = React.useState("");
  const [accentColor, setAccentColor] = React.useState("#e0a82e");
  const [tagline, setTagline] = React.useState("");
  const [rating, setRating] = React.useState("9.0");
  const [manualTier, setManualTier] = React.useState<Tier>("S");
  const [whyHooked, setWhyHooked] = React.useState("");
  const [favoriteMoment, setFavoriteMoment] = React.useState("");
  const [favoriteQuoteOrChar, setFavoriteQuoteOrChar] = React.useState("");
  const [tagsText, setTagsText] = React.useState("");
  const [featured, setFeatured] = React.useState(false);

  const [paletteTab, setPaletteTab] = React.useState<"cover" | "theme">("cover");
  const [extractedColors, setExtractedColors] = React.useState<string[]>([]);
  const [extracting, setExtracting] = React.useState(false);

  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  // Auto-extract vibrant palette whenever posterUrl changes
  React.useEffect(() => {
    if (!open || !posterUrl.trim()) {
      setExtractedColors([]);
      setPaletteTab("theme");
      return;
    }
    let active = true;
    setExtracting(true);
    extractPaletteFromImage(resolveAssetUrl(posterUrl), 5)
      .then((colors) => {
        if (!active) return;
        setExtractedColors(colors);
        if (colors.length > 0) setPaletteTab("cover");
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
      setAccentColor(entry.accentColor || "#e0a82e");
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
      setAccentColor("#e0a82e");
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
  const activeHex = /^#[0-9a-fA-F]{6}$/.test(accentColor) ? accentColor : "#e0a82e";
  const selectedCategory = categories.find((c) => c.id === categoryId);
  const parsedTags = tagsText
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!categoryId) {
      setError("Please choose a collection.");
      return;
    }
    setSaving(true);
    setError(null);

    try {
      // Zero-mistake auto-commit: if user dragged/cropped inline without clicking Done, apply it automatically!
      let finalPosterUrl = posterUrl.trim();
      let finalAccent = accentColor.trim();
      if (coverRef.current?.isAdjusting) {
        const committed = await coverRef.current.commitPendingCrop();
        if (committed) {
          finalPosterUrl = committed;
          setPosterUrl(committed);
          if (!isEditing && (!finalAccent || finalAccent === "#e0a82e")) {
            const cols = await extractPaletteFromImage(resolveAssetUrl(committed), 5);
            if (cols[0]) {
              finalAccent = cols[0];
              setAccentColor(cols[0]);
            }
          }
        }
      }

      const parsedYear = releaseYear.trim() ? Number(releaseYear) : null;
      const payload = {
        categoryId,
        title: title.trim(),
        releaseYear: parsedYear,
        posterUrl: finalPosterUrl || null,
        accentColor: finalAccent || null,
        tagline: tagline.trim() || null,
        rating: normalizedRating,
        tier: computedTier,
        whyHooked: whyHooked.trim(),
        favoriteMoment: favoriteMoment.trim() || null,
        favoriteQuoteOrChar: favoriteQuoteOrChar.trim() || null,
        featured,
        rankOrder: entry?.rankOrder ?? 0,
        tags: parsedTags,
      };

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
      size="xl"
      title={isEditing ? `Edit "${entry?.title}"` : "New Archive Entry"}
      description="Frame your cover directly inline — rank and tier calculate automatically from your score."
      footer={
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Live mini status summary */}
          <div className="hidden items-center gap-2.5 text-xs text-[var(--hof-muted)] sm:flex">
            <span
              className="h-2.5 w-2.5 rounded-full ring-2 ring-white/15"
              style={{ backgroundColor: activeHex }}
            />
            <span className="max-w-[200px] truncate font-semibold text-[var(--hof-text)]">
              {title.trim() || "Untitled Entry"}
            </span>
            {selectedCategory && <span>· {selectedCategory.name}</span>}
            {normalizedRating !== null && (
              <span className="inline-flex items-center gap-1 font-semibold text-[var(--hof-text)]">
                <span style={{ color: activeHex }}>★</span>
                {normalizedRating.toFixed(1)}
              </span>
            )}
            <span
              className="rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider"
              style={{
                borderColor: `${activeHex}55`,
                backgroundColor: `${activeHex}18`,
                color: activeHex,
              }}
            >
              Tier {computedTier}
            </span>
          </div>

          <div className="ml-auto flex items-center gap-2.5">
            <Button type="button" variant="ghost" onClick={onClose} disabled={saving}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="entry-studio-form"
              disabled={saving}
              className="min-w-[132px] rounded-full font-semibold"
            >
              {saving ? "Saving..." : isEditing ? "Save Changes" : "Create Entry"}
            </Button>
          </div>
        </div>
      }
    >
      <form id="entry-studio-form" onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <div className="rounded-xl border border-[var(--danger)]/30 bg-[var(--hof-danger-bg)] px-4 py-3 text-xs text-[var(--danger)]">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* LEFT STUDIO COLUMN: Cover Stage, Accent Colour, Score & Featured */}
          <div className="space-y-4 lg:col-span-5">
            {/* 1. Direct Inline Cover Framer (No Popup Modal) */}
            <ImageUploadField
              ref={coverRef}
              label="Cover Artwork"
              value={posterUrl}
              accentColor={activeHex}
              onChange={(nextUrl) => {
                setPosterUrl(nextUrl);
                if (nextUrl) {
                  void extractPaletteFromImage(resolveAssetUrl(nextUrl), 5).then((cols) => {
                    setExtractedColors(cols);
                    if (cols.length > 0) setPaletteTab("cover");
                    if (cols[0] && (!isEditing || !accentColor || accentColor === "#e0a82e")) {
                      setAccentColor(cols[0]);
                    }
                  });
                }
              }}
            />

            {/* 2. Unified Apple Segmented Accent Colour Picker */}
            <div className="space-y-3 rounded-2xl border border-white/10 bg-[#0d1115] p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex rounded-full border border-white/10 bg-black/40 p-0.5 text-[11px] font-medium">
                  <button
                    type="button"
                    onClick={() => setPaletteTab("cover")}
                    className={`cursor-pointer rounded-full px-3 py-1 transition-all ${
                      paletteTab === "cover"
                        ? "bg-white/14 text-white shadow-sm"
                        : "text-[var(--hof-muted)] hover:text-white"
                    }`}
                  >
                    From Cover
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaletteTab("theme")}
                    className={`cursor-pointer rounded-full px-3 py-1 transition-all ${
                      paletteTab === "theme"
                        ? "bg-white/14 text-white shadow-sm"
                        : "text-[var(--hof-muted)] hover:text-white"
                    }`}
                  >
                    Site Palette
                  </button>
                </div>

                {/* Compact live color well + hex */}
                <div className="flex items-center gap-1.5">
                  <label
                    className="relative h-6 w-6 cursor-pointer overflow-hidden rounded-full border border-white/25 shadow-inner"
                    style={{ backgroundColor: activeHex }}
                    title="Pick any custom color"
                  >
                    <input
                      type="color"
                      value={activeHex}
                      onChange={(e) => setAccentColor(e.target.value)}
                      className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                      aria-label="Custom accent color"
                    />
                  </label>
                  <input
                    value={accentColor}
                    onChange={(e) => setAccentColor(e.target.value)}
                    placeholder="#e0a82e"
                    aria-label="Hex accent color"
                    className="w-[74px] rounded-lg border border-white/10 bg-black/35 px-2 py-1 font-mono text-[11px] text-[var(--hof-text)] focus:border-[var(--hof-accent-light)] focus:outline-none"
                  />
                </div>
              </div>

              {paletteTab === "cover" ? (
                <div className="flex items-center justify-between gap-2 pt-0.5">
                  {extractedColors.length > 0 ? (
                    <div className="flex flex-wrap items-center gap-2">
                      {extractedColors.map((hex) => {
                        const active = accentColor.toLowerCase() === hex.toLowerCase();
                        return (
                          <button
                            key={hex}
                            type="button"
                            title={`Extracted ${hex}`}
                            onClick={() => setAccentColor(hex)}
                            className={`h-7 w-7 cursor-pointer rounded-full border-2 transition-transform hover:scale-110 ${
                              active ? "scale-110 border-white ring-2 ring-white/35" : "border-white/20"
                            }`}
                            style={{ backgroundColor: hex }}
                            aria-label={`Use cover color ${hex}`}
                          />
                        );
                      })}
                    </div>
                  ) : (
                    <span className="text-[11px] text-[var(--hof-muted)]">
                      {posterUrl ? "Tap sample to pull colors from cover." : "Add a cover photo to sample colors."}
                    </span>
                  )}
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
                          toast(`Picked ${cols[0]} from cover.`);
                        } else {
                          toast("External URL blocked sampling — pick from Site Palette.", "info");
                        }
                      }}
                      className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full border border-white/12 bg-white/6 px-2.5 py-1 text-[10px] font-semibold text-[var(--hof-text)] transition-colors hover:bg-white/12"
                    >
                      <Sparkles className="h-3 w-3 text-[var(--hof-accent-light)]" />
                      {extracting ? "..." : "Sample"}
                    </button>
                  )}
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  {CURATED_SITE_SWATCHES.map((swatch) => {
                    const active = accentColor.toLowerCase() === swatch.hex.toLowerCase();
                    return (
                      <button
                        key={swatch.hex}
                        type="button"
                        title={`${swatch.name} (${swatch.hex})`}
                        onClick={() => setAccentColor(swatch.hex)}
                        className={`h-7 w-7 cursor-pointer rounded-full border-2 transition-transform hover:scale-110 ${
                          active ? "scale-110 border-white ring-2 ring-white/35" : "border-white/20"
                        }`}
                        style={{ backgroundColor: swatch.hex }}
                        aria-label={`Use ${swatch.name}`}
                      />
                    );
                  })}
                </div>
              )}
            </div>

            {/* 3. Tactile Score & Featured Highlight Card */}
            <div className="space-y-3.5 rounded-2xl border border-white/10 bg-[#0d1115] p-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--hof-text-soft)]">
                    Personal Score
                  </span>
                  <span className="text-[10px] text-[var(--hof-muted)]">
                    9.0+ S · 8.0+ A · 7.0+ B
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Input
                    type="number"
                    step="0.1"
                    min={0}
                    max={100}
                    value={rating}
                    onChange={(e) => setRating(e.target.value)}
                    placeholder="9.5"
                    className="h-9 w-[72px] rounded-xl border-white/12 bg-black/40 text-center text-sm font-bold tabular-nums"
                    aria-label="Rating value"
                  />
                  <span
                    className="inline-flex h-9 min-w-[44px] items-center justify-center rounded-xl border px-2.5 text-xs font-extrabold uppercase tracking-wider"
                    style={{
                      borderColor: `${activeHex}66`,
                      backgroundColor: `${activeHex}20`,
                      color: activeHex,
                    }}
                  >
                    {computedTier}
                  </span>
                </div>
              </div>

              <input
                type="range"
                min={0}
                max={10}
                step={0.1}
                value={normalizedRating ?? 0}
                onChange={(e) => setRating(e.target.value)}
                className="h-1.5 w-full cursor-pointer accent-[var(--hof-accent-light)]"
                aria-label="Rating slider"
              />

              {/* Quick 1-tap score presets */}
              <div className="flex flex-wrap items-center gap-1.5">
                {SCORE_PRESETS.map((preset) => {
                  const isCurrent = normalizedRating !== null && normalizedRating.toFixed(1) === Number(preset).toFixed(1);
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setRating(preset)}
                      className={`cursor-pointer rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tabular-nums transition-all ${
                        isCurrent
                          ? "border-[var(--hof-accent-light)]/70 bg-[var(--hof-accent-light)]/18 text-[var(--hof-accent-light)]"
                          : "border-white/8 bg-white/[0.03] text-[var(--hof-muted)] hover:border-white/20 hover:text-white"
                      }`}
                    >
                      {preset}
                    </button>
                  );
                })}
              </div>

              {normalizedRating === null && (
                <div className="flex items-center gap-1.5 pt-0.5">
                  <span className="text-[11px] text-[var(--hof-muted)]">Manual tier:</span>
                  {TIERS.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setManualTier(t)}
                      className={`cursor-pointer rounded-md border px-2 py-0.5 text-xs font-semibold ${
                        manualTier === t
                          ? "border-[var(--hof-accent-light)] bg-[var(--hof-accent-deep)] text-[var(--hof-text)]"
                          : "border-white/10 text-[var(--hof-muted)]"
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              )}

              {/* Apple iOS-style switch for Featured */}
              <div className="flex items-center justify-between gap-3 border-t border-white/8 pt-3">
                <div className="flex items-center gap-2">
                  <Star
                    className={`h-4 w-4 transition-colors ${
                      featured ? "fill-[var(--hof-accent-light)] text-[var(--hof-accent-light)]" : "text-[var(--hof-muted)]"
                    }`}
                  />
                  <div>
                    <p className="text-xs font-semibold text-[var(--hof-text)]">Feature on Home</p>
                    <p className="text-[10px] text-[var(--hof-muted)]">
                      Pin in the Top 6 Hero Showcase
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={featured}
                  onClick={() => setFeatured((prev) => !prev)}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200 ${
                    featured ? "bg-[var(--hof-accent-light)]" : "bg-white/15"
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform duration-200 ${
                      featured ? "translate-x-[22px]" : "translate-x-[2px]"
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>

          {/* RIGHT STUDIO COLUMN: Essentials & Editorial Notes */}
          <div className="space-y-4 lg:col-span-7">
            {/* Essentials group */}
            <div className="space-y-4 rounded-2xl border border-white/10 bg-[#0d1115] p-4">
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-12">
                <div className="space-y-1.5 sm:col-span-9">
                  <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--hof-text-soft)]">
                    Title *
                  </label>
                  <Input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. DARK, Frieren, Metaphor: ReFantazio"
                    className="h-10 rounded-xl border-white/10 bg-[#0a0e11] text-[15px] font-semibold"
                    required
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-3">
                  <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--hof-text-soft)]">
                    Year
                  </label>
                  <Input
                    type="number"
                    min={1888}
                    max={2100}
                    value={releaseYear}
                    onChange={(e) => setReleaseYear(e.target.value)}
                    placeholder="2024"
                    className="h-10 rounded-xl border-white/10 bg-[#0a0e11] tabular-nums"
                  />
                </div>
              </div>

              {/* 1-tap Collection Pills */}
              <div className="space-y-1.5">
                <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--hof-text-soft)]">
                  Collection *
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {categories.map((cat) => {
                    const active = categoryId === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setCategoryId(cat.id)}
                        className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all ${
                          active
                            ? "border-[var(--hof-accent-light)] bg-[var(--hof-accent-light)]/16 text-[var(--hof-text)] shadow-sm"
                            : "border-white/10 bg-white/[0.03] text-[var(--hof-muted)] hover:border-white/22 hover:text-white"
                        }`}
                      >
                        {cat.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--hof-text-soft)]">
                  One-Line Tagline
                </label>
                <Input
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  placeholder="A crisp hook shown on cards and headers..."
                  className="h-10 rounded-xl border-white/10 bg-[#0a0e11]"
                />
              </div>
            </div>

            {/* Editorial Notes group */}
            <div className="space-y-4 rounded-2xl border border-white/10 bg-[#0d1115] p-4">
              <div className="space-y-1.5">
                <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--hof-text-soft)]">
                  Why it hooked me *
                </label>
                <textarea
                  rows={5}
                  value={whyHooked}
                  onChange={(e) => setWhyHooked(e.target.value)}
                  placeholder="Write what made this unforgettable..."
                  className={TEXTAREA_CLASS}
                  required
                />
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--hof-text-soft)]">
                    Favorite Moment (Spoiler)
                  </label>
                  <textarea
                    rows={3}
                    value={favoriteMoment}
                    onChange={(e) => setFavoriteMoment(e.target.value)}
                    placeholder="Blurred until visitor clicks Reveal..."
                    className={TEXTAREA_CLASS}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--hof-text-soft)]">
                    Character or Quote
                  </label>
                  <textarea
                    rows={3}
                    value={favoriteQuoteOrChar}
                    onChange={(e) => setFavoriteQuoteOrChar(e.target.value)}
                    placeholder="Standout character or line..."
                    className={TEXTAREA_CLASS}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--hof-text-soft)]">
                  Tags (comma-separated)
                </label>
                <Input
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                  placeholder="mystery, sci-fi, time-loop, slow-burn"
                  className="h-9 rounded-xl border-white/10 bg-[#0a0e11] text-xs"
                />
                {parsedTags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {parsedTags.map((tag, idx) => (
                      <span
                        key={`${tag}-${idx}`}
                        className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[11px] text-[var(--hof-text-soft)]"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </form>
    </Drawer>
  );
}
