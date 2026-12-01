import * as React from "react";
import { Cloud, Crop, ImagePlus, Link2, Upload } from "lucide-react";
import { api, resolveAssetUrl } from "@/lib/api";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { ImageCropModal } from "./ImageCropModal";

interface ImageUploadFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  aspect?: number; // default 3/2 for posters, 4/5 for portrait
}

/**
 * Cover Photo / Poster upload card inspired by Ref 2:
 * Full aspect-ratio preview + action bar ("Crop / Move X·Y", "Drop / Change", "Remove")
 * plus collapsible direct-URL input.
 */
export function ImageUploadField({
  label,
  value,
  onChange,
  placeholder = "https://... paste direct image URL",
  aspect = 3 / 2,
}: ImageUploadFieldProps) {
  const fileRef = React.useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const [uploading, setUploading] = React.useState(false);
  const [dragging, setDragging] = React.useState(false);
  const [cropSource, setCropSource] = React.useState<File | string | null>(null);
  const [showUrlInput, setShowUrlInput] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const uploadFile = async (file: File) => {
    setError(null);
    setUploading(true);
    try {
      const uploaded = await api.uploadImage(file);
      onChange(uploaded.url);
      const isSupabase = uploaded.url.includes(".supabase.co/storage/");
      toast(
        isSupabase ? "Image uploaded to Supabase Storage." : "Image uploaded.",
        "success",
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Upload failed";
      setError(msg);
      toast(msg, "error");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCropSource(file);
    if (fileRef.current) fileRef.current.value = "";
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    setCropSource(file);
  };

  const isSupabaseUrl = value.includes(".supabase.co/storage/");
  const resolvedPreview = value ? resolveAssetUrl(value) : "";

  return (
    <div className="space-y-2.5">
      {/* Header row */}
      <div className="flex items-center justify-between gap-2">
        <label className="block text-xs font-extrabold italic uppercase tracking-wider text-[var(--hof-text)]">
          {label}
        </label>
        <div className="flex items-center gap-3">
          {isSupabaseUrl && (
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[var(--hof-accent-light)]">
              <Cloud className="h-3 w-3" />
              Supabase Storage
            </span>
          )}
          <button
            type="button"
            onClick={() => setShowUrlInput((prev) => !prev)}
            className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-[var(--hof-muted)] transition-colors hover:text-[var(--hof-text)]"
          >
            <Link2 className="h-3 w-3" />
            {showUrlInput ? "Hide URL" : "Paste URL"}
          </button>
        </div>
      </div>

      {showUrlInput && (
        <Input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="text-xs"
        />
      )}

      <input
        ref={fileRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        className="hidden"
        onChange={handleFile}
      />

      {/* Ref 2-style Cover Photo Card + Action Bar */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={`overflow-hidden rounded-2xl border transition-colors ${
          dragging
            ? "border-[var(--hof-accent-light)] bg-[var(--hof-accent-deep)]/25"
            : "border-white/12 bg-[#0d1114]"
        }`}
      >
        {value ? (
          <>
            {/* Full true-aspect preview so heads/faces are never falsely cropped */}
            <div
              style={{ aspectRatio: String(aspect) }}
              className="relative mx-auto w-full max-w-md overflow-hidden bg-black"
            >
              <img
                src={resolvedPreview}
                alt="Cover preview"
                className="h-full w-full object-cover"
              />
              {uploading && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/65 text-xs font-bold italic text-[var(--hof-accent-light)] backdrop-blur-sm">
                  Uploading cropped photo...
                </div>
              )}
            </div>

            {/* Ref 2 Action Bar: Crop / Move X·Y (left) · Drop / Change + Remove (right) */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-[var(--hof-surface)] px-3 py-2.5">
              <button
                type="button"
                disabled={uploading}
                onClick={() => setCropSource(resolvedPreview)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--hof-accent-light)]/45 bg-[var(--hof-accent-light)]/12 px-3.5 py-1.5 text-xs font-extrabold italic text-[var(--hof-accent-light)] transition-all hover:border-[var(--hof-accent-light)] hover:bg-[var(--hof-accent-light)]/20 disabled:opacity-50"
              >
                <Crop className="h-3.5 w-3.5" />
                Crop / Move X·Y
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-[var(--hof-card)] px-3.5 py-1.5 text-xs font-extrabold italic text-[var(--hof-text)] transition-colors hover:border-white/30 hover:bg-[var(--hof-card-hover)] disabled:opacity-50"
                >
                  <ImagePlus className="h-3.5 w-3.5 text-[var(--hof-muted)]" />
                  Drop / Change
                </button>
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => onChange("")}
                  className="inline-flex cursor-pointer items-center rounded-full border border-[var(--danger)]/35 bg-[var(--hof-danger-bg)]/50 px-3 py-1.5 text-xs font-extrabold italic text-[var(--danger)] transition-colors hover:border-[var(--danger)] hover:bg-[var(--hof-danger-bg)] disabled:opacity-50"
                >
                  Remove
                </button>
              </div>
            </div>
          </>
        ) : (
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileRef.current?.click()}
            style={{ aspectRatio: String(aspect) }}
            className="flex max-h-52 w-full cursor-pointer flex-col items-center justify-center gap-2 px-4 text-center text-xs text-[var(--hof-muted)] transition-colors hover:bg-[var(--hof-card)]/40 hover:text-[var(--hof-text)]"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--hof-accent-light)]/40 bg-[var(--hof-accent-light)]/10 text-[var(--hof-accent-light)]">
              <Upload className="h-4 w-4" />
            </span>
            <span className="font-bold italic text-[var(--hof-text)]">
              {uploading ? "Uploading..." : "Click or drop cover photo here"}
            </span>
            <span className="text-[11px] text-[var(--hof-muted)]">
              Opens Crop / Move X·Y framing tool · PNG, JPEG, WebP, GIF
            </span>
          </button>
        )}
      </div>

      {error && <p className="text-xs text-[var(--danger)]">{error}</p>}

      <ImageCropModal
        source={cropSource}
        aspect={aspect}
        onCancel={() => setCropSource(null)}
        onConfirm={(croppedFile) => {
          setCropSource(null);
          void uploadFile(croppedFile);
        }}
      />
    </div>
  );
}
