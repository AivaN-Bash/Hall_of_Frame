import * as React from "react";
import { Cloud, Crop, Upload, X } from "lucide-react";
import { api, resolveAssetUrl } from "@/lib/api";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { ImageCropModal } from "./ImageCropModal";

interface ImageUploadFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  aspect?: number; // default 3/2 for posters
}

export function ImageUploadField({
  label,
  value,
  onChange,
  placeholder = "https://... or drop an image below",
  aspect = 3 / 2,
}: ImageUploadFieldProps) {
  const fileRef = React.useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const [uploading, setUploading] = React.useState(false);
  const [dragging, setDragging] = React.useState(false);
  const [pendingFile, setPendingFile] = React.useState<File | null>(null);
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
    setPendingFile(file);
    if (fileRef.current) fileRef.current.value = "";
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    setPendingFile(file);
  };

  const isSupabaseUrl = value.includes(".supabase.co/storage/");

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--hof-text-soft)]">
          {label}
        </label>
        {isSupabaseUrl && (
          <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[var(--hof-accent-light)]">
            <Cloud className="h-3 w-3" />
            Supabase Storage
          </span>
        )}
      </div>
      <div className="flex gap-2">
        <Input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="flex-1"
        />
        <input
          ref={fileRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          className="hidden"
          onChange={handleFile}
        />
        <Button
          type="button"
          variant="outline"
          disabled={uploading}
          onClick={() => fileRef.current?.click()}
          className="shrink-0 gap-1.5"
        >
          <Crop className="h-3.5 w-3.5" />
          {uploading ? "Uploading..." : "Crop & Upload"}
        </Button>
      </div>

      {/* Drag & drop / Preview area */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={`relative overflow-hidden rounded-xl border border-dashed transition-colors ${
          dragging
            ? "border-[var(--hof-accent-light)] bg-[var(--hof-accent-deep)]/30"
            : "border-[var(--hof-border-subtle)] bg-[var(--hof-bg)]"
        }`}
      >
        {value ? (
          <div className="relative">
            <img
              src={resolveAssetUrl(value)}
              alt="Preview"
              className="h-36 w-full object-cover"
            />
            <div className="absolute top-2 right-2 flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-black/75 px-2.5 py-1 text-[10px] font-semibold text-[var(--hof-text)] backdrop-blur-sm transition-colors hover:bg-black"
              >
                <Crop className="h-3 w-3 text-[var(--hof-accent-light)]" />
                Replace
              </button>
              <button
                type="button"
                onClick={() => onChange("")}
                className="cursor-pointer rounded-full bg-black/75 p-1 text-[var(--hof-text)] backdrop-blur-sm transition-colors hover:bg-black"
                aria-label="Clear image"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex h-24 w-full cursor-pointer flex-col items-center justify-center gap-1 text-xs text-[var(--hof-muted)] hover:text-[var(--hof-text)]"
          >
            <Upload className="h-4 w-4 text-[var(--hof-accent-light)]" />
            <span>Drop an image here to crop &amp; upload (PNG, JPEG, WebP, GIF)</span>
          </button>
        )}
      </div>

      {error && <p className="text-xs text-[var(--danger)]">{error}</p>}

      <ImageCropModal
        file={pendingFile}
        aspect={aspect}
        onCancel={() => setPendingFile(null)}
        onConfirm={(croppedFile) => {
          setPendingFile(null);
          void uploadFile(croppedFile);
        }}
      />
    </div>
  );
}
