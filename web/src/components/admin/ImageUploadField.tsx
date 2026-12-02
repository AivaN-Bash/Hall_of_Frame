import * as React from "react";
import {
  Check,
  Cloud,
  ImagePlus,
  Link2,
  Move,
  RotateCcw,
  Trash2,
  Upload,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { api, resolveAssetUrl } from "@/lib/api";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";

export interface ImageUploadFieldHandle {
  /** Commits & uploads any active inline crop adjustment before form submit. */
  commitPendingCrop: () => Promise<string | null>;
  isAdjusting: boolean;
}

interface ImageUploadFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  aspect?: number; // default 3/2 for posters, 4/5 for portrait
  accentColor?: string;
}

/**
 * Single-canvas Apple-style Cover Stage:
 * Drag X·Y and zoom directly inside the cover preview card — zero popup windows.
 */
export const ImageUploadField = React.forwardRef<ImageUploadFieldHandle, ImageUploadFieldProps>(
  function ImageUploadField(
    {
      label,
      value,
      onChange,
      placeholder = "https://... paste direct image URL",
      aspect = 3 / 2,
      accentColor,
    },
    ref,
  ) {
    const fileRef = React.useRef<HTMLInputElement>(null);
    const frameRef = React.useRef<HTMLDivElement>(null);
    const imgRef = React.useRef<HTMLImageElement>(null);
    const dragRef = React.useRef<{
      startX: number;
      startY: number;
      origX: number;
      origY: number;
    } | null>(null);

    const { toast } = useToast();
    const [uploading, setUploading] = React.useState(false);
    const [dropHover, setDropHover] = React.useState(false);
    const [showUrlInput, setShowUrlInput] = React.useState(false);
    const [error, setError] = React.useState<string | null>(null);

    // Inline framing state (active right inside the preview card — never opens a separate modal)
    const [adjustSource, setAdjustSource] = React.useState<File | string | null>(null);
    const [adjustUrl, setAdjustUrl] = React.useState<string | null>(null);
    const [naturalSize, setNaturalSize] = React.useState<{ w: number; h: number } | null>(null);
    const [zoom, setZoom] = React.useState(1);
    const [offset, setOffset] = React.useState({ x: 0, y: 0 });
    const [panning, setPanning] = React.useState(false);

    React.useEffect(() => {
      setError(null);
      setZoom(1);
      setOffset({ x: 0, y: 0 });
      setNaturalSize(null);

      if (!adjustSource) {
        setAdjustUrl(null);
        return;
      }
      if (adjustSource instanceof File) {
        const url = URL.createObjectURL(adjustSource);
        setAdjustUrl(url);
        return () => URL.revokeObjectURL(url);
      }
      setAdjustUrl(adjustSource);
      return undefined;
    }, [adjustSource]);

    const getBaseDisplaySize = React.useCallback(() => {
      const frame = frameRef.current;
      if (!frame || !naturalSize) return { baseW: 0, baseH: 0, frameW: 0, frameH: 0 };
      const frameW = frame.clientWidth;
      const frameH = frame.clientHeight;
      const imgAspect = naturalSize.w / naturalSize.h;
      const frameAspect = frameW / frameH;
      if (imgAspect > frameAspect) {
        return { baseH: frameH, baseW: frameH * imgAspect, frameW, frameH };
      }
      return { baseW: frameW, baseH: frameW / imgAspect, frameW, frameH };
    }, [naturalSize]);

    const clampOffset = React.useCallback(
      (nextX: number, nextY: number, currentZoom: number) => {
        const { baseW, baseH, frameW, frameH } = getBaseDisplaySize();
        if (!baseW || !baseH) return { x: 0, y: 0 };
        const maxX = Math.max(0, (baseW * currentZoom - frameW) / 2);
        const maxY = Math.max(0, (baseH * currentZoom - frameH) / 2);
        return {
          x: Math.max(-maxX, Math.min(maxX, nextX)),
          y: Math.max(-maxY, Math.min(maxY, nextY)),
        };
      },
      [getBaseDisplaySize],
    );

    const handleZoomChange = (nextZoom: number) => {
      const clamped = Math.max(1, Math.min(3, Number(nextZoom.toFixed(2))));
      setZoom(clamped);
      setOffset((prev) => clampOffset(prev.x, prev.y, clamped));
    };

    const uploadFile = async (file: File): Promise<string | null> => {
      setError(null);
      setUploading(true);
      try {
        const uploaded = await api.uploadImage(file);
        onChange(uploaded.url);
        return uploaded.url;
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Upload failed";
        setError(msg);
        toast(msg, "error");
        return null;
      } finally {
        setUploading(false);
        if (fileRef.current) fileRef.current.value = "";
      }
    };

    const commitPendingCrop = React.useCallback(async (): Promise<string | null> => {
      if (!adjustSource) return value || null;

      const img = imgRef.current;
      const frame = frameRef.current;
      if (!img || !frame || !naturalSize) {
        if (adjustSource instanceof File) {
          const uploadedUrl = await uploadFile(adjustSource);
          if (uploadedUrl) setAdjustSource(null);
          return uploadedUrl;
        }
        setAdjustSource(null);
        return value || null;
      }

      setUploading(true);
      setError(null);
      try {
        const { baseW, baseH, frameW, frameH } = getBaseDisplaySize();
        const dispW = baseW * zoom;
        const dispH = baseH * zoom;

        const imgLeft = (frameW - dispW) / 2 + offset.x;
        const imgTop = (frameH - dispH) / 2 + offset.y;

        const scaleX = naturalSize.w / dispW;
        const scaleY = naturalSize.h / dispH;
        const sx = Math.max(0, -imgLeft * scaleX);
        const sy = Math.max(0, -imgTop * scaleY);
        const sw = Math.min(naturalSize.w - sx, frameW * scaleX);
        const sh = Math.min(naturalSize.h - sy, frameH * scaleY);

        const outW = aspect >= 1 ? 1200 : 760;
        const outH = Math.round(outW / aspect);

        const canvas = document.createElement("canvas");
        canvas.width = outW;
        canvas.height = outH;
        const ctx = canvas.getContext("2d");
        if (!ctx) return value || null;

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);

        let blob: Blob | null = null;
        try {
          blob = await new Promise<Blob | null>((resolve) =>
            canvas.toBlob(resolve, "image/jpeg", 0.92),
          );
        } catch {
          setError(
            "External URL restricts browser cropping — drop the image file from your device instead.",
          );
          return null;
        }

        if (!blob) {
          if (adjustSource instanceof File) {
            const url = await uploadFile(adjustSource);
            if (url) setAdjustSource(null);
            return url;
          }
          return value || null;
        }

        const rawName =
          adjustSource instanceof File ? adjustSource.name.replace(/\.[^.]+$/, "") : "cover";
        const croppedFile = new File([blob], `${rawName}-framed.jpg`, { type: "image/jpeg" });
        const uploaded = await api.uploadImage(croppedFile);
        onChange(uploaded.url);
        setAdjustSource(null);
        toast("Cover framed & saved.", "success");
        return uploaded.url;
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Failed to save cropped cover";
        setError(msg);
        toast(msg, "error");
        return null;
      } finally {
        setUploading(false);
        if (fileRef.current) fileRef.current.value = "";
      }
    }, [adjustSource, aspect, getBaseDisplaySize, naturalSize, offset, onChange, toast, value, zoom]);

    React.useImperativeHandle(
      ref,
      () => ({
        commitPendingCrop,
        isAdjusting: Boolean(adjustSource),
      }),
      [adjustSource, commitPendingCrop],
    );

    const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      setAdjustSource(file);
      if (fileRef.current) fileRef.current.value = "";
    };

    const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setDropHover(false);
      const file = e.dataTransfer.files?.[0];
      if (!file) return;
      setAdjustSource(file);
    };

    const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
      if (!adjustSource || uploading) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      setPanning(true);
      dragRef.current = {
        startX: e.clientX,
        startY: e.clientY,
        origX: offset.x,
        origY: offset.y,
      };
    };

    const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
      if (!dragRef.current) return;
      const dx = e.clientX - dragRef.current.startX;
      const dy = e.clientY - dragRef.current.startY;
      setOffset(clampOffset(dragRef.current.origX + dx, dragRef.current.origY + dy, zoom));
    };

    const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
      if (dragRef.current) {
        e.currentTarget.releasePointerCapture(e.pointerId);
        dragRef.current = null;
      }
      setPanning(false);
    };

    const isAdjusting = Boolean(adjustSource && adjustUrl);
    const isSupabaseUrl = value.includes(".supabase.co/storage/");
    const resolvedPreview = value ? resolveAssetUrl(value) : "";
    const { baseW, baseH } = isAdjusting ? getBaseDisplaySize() : { baseW: 0, baseH: 0 };
    const ringAccent = accentColor && /^#[0-9a-fA-F]{6}$/.test(accentColor) ? accentColor : "#e0a82e";

    return (
      <div className="space-y-2">
        {/* Clean Apple Studio header row */}
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--hof-text-soft)]">
            {label}
          </span>
          <div className="flex items-center gap-3">
            {isSupabaseUrl && !isAdjusting && (
              <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[var(--hof-muted)]">
                <Cloud className="h-3 w-3 text-[var(--hof-accent-light)]" />
                Cloud Stored
              </span>
            )}
            <button
              type="button"
              onClick={() => setShowUrlInput((prev) => !prev)}
              className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-[var(--hof-muted)] transition-colors hover:text-[var(--hof-text)]"
            >
              <Link2 className="h-3 w-3" />
              {showUrlInput ? "Hide URL" : "Image URL"}
            </button>
          </div>
        </div>

        {showUrlInput && (
          <Input
            value={value}
            onChange={(e) => {
              setAdjustSource(null);
              onChange(e.target.value);
            }}
            placeholder={placeholder}
            className="h-9 text-xs"
          />
        )}

        <input
          ref={fileRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          className="hidden"
          onChange={handleFile}
        />

        {/* Single-Page Cover Frame (Direct X·Y Drag + Zoom right in place) */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDropHover(true);
          }}
          onDragLeave={() => setDropHover(false)}
          onDrop={handleDrop}
          className={`overflow-hidden rounded-2xl border transition-all duration-300 ${
            dropHover
              ? "border-[var(--hof-accent-light)] bg-[var(--hof-accent-deep)]/20"
              : isAdjusting
                ? "border-white/25 bg-[#0a0d10]"
                : "border-white/10 bg-[#0b0e11]"
          }`}
          style={
            value || isAdjusting
              ? {
                  boxShadow: `0 16px 36px -14px rgba(0,0,0,0.85), 0 0 28px -12px ${ringAccent}40`,
                }
              : undefined
          }
        >
          {isAdjusting ? (
            <>
              {/* Live Interactive Crop Stage right inside the card */}
              <div
                ref={frameRef}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                onWheel={(e) => {
                  e.preventDefault();
                  const delta = e.deltaY < 0 ? 0.08 : -0.08;
                  handleZoomChange(zoom + delta);
                }}
                style={{ aspectRatio: String(aspect) }}
                className="relative w-full cursor-grab touch-none select-none overflow-hidden bg-black active:cursor-grabbing"
              >
                <img
                  ref={imgRef}
                  src={adjustUrl ?? ""}
                  alt="Drag to frame"
                  crossOrigin="anonymous"
                  draggable={false}
                  onLoad={(e) => {
                    const el = e.currentTarget;
                    setNaturalSize({ w: el.naturalWidth, h: el.naturalHeight });
                  }}
                  onError={() => {
                    setError(
                      "This external image blocks direct cropping. Drop/choose a file from your device instead.",
                    );
                    setAdjustSource(null);
                  }}
                  style={
                    baseW && baseH
                      ? {
                          width: `${baseW * zoom}px`,
                          height: `${baseH * zoom}px`,
                          transform: `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px))`,
                          left: "50%",
                          top: "50%",
                          position: "absolute",
                          maxWidth: "none",
                        }
                      : { width: "100%", height: "100%", objectFit: "cover" }
                  }
                />

                {/* Subtle Apple Photos rule-of-thirds grid — visible while dragging */}
                <div
                  className={`pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3 transition-opacity duration-200 ${
                    panning ? "opacity-100" : "opacity-35"
                  }`}
                  aria-hidden="true"
                >
                  {Array.from({ length: 9 }).map((_, idx) => (
                    <div key={idx} className="border border-white/15" />
                  ))}
                </div>

                {/* Floating pill instruction */}
                <div className="pointer-events-none absolute left-2.5 top-2.5 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/65 px-2.5 py-1 text-[11px] font-medium text-white/90 backdrop-blur-md">
                  <Move className="h-3 w-3 text-[var(--hof-accent-light)]" />
                  <span>Drag to reposition · Scroll or slide to zoom</span>
                </div>

                {uploading && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/65 text-xs font-semibold text-white backdrop-blur-sm">
                    Applying frame...
                  </div>
                )}
              </div>

              {/* Sleek Inline Zoom + Apply Toolbar */}
              <div className="space-y-2.5 border-t border-white/10 bg-[#12171c] px-3.5 py-2.5">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleZoomChange(zoom - 0.15)}
                    className="cursor-pointer rounded-md p-1 text-[var(--hof-muted)] transition-colors hover:bg-white/8 hover:text-white"
                    aria-label="Zoom out"
                  >
                    <ZoomOut className="h-3.5 w-3.5" />
                  </button>
                  <input
                    type="range"
                    min={1}
                    max={3}
                    step={0.02}
                    value={zoom}
                    onChange={(e) => handleZoomChange(Number(e.target.value))}
                    className="h-1.5 flex-1 cursor-pointer accent-[var(--hof-accent-light)]"
                    aria-label="Zoom level"
                  />
                  <button
                    type="button"
                    onClick={() => handleZoomChange(zoom + 0.15)}
                    className="cursor-pointer rounded-md p-1 text-[var(--hof-muted)] transition-colors hover:bg-white/8 hover:text-white"
                    aria-label="Zoom in"
                  >
                    <ZoomIn className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-9 text-right font-mono text-[11px] text-[var(--hof-muted)]">
                    {zoom.toFixed(1)}×
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setZoom(1);
                      setOffset({ x: 0, y: 0 });
                    }}
                    title="Center & reset zoom"
                    className="cursor-pointer rounded-md p-1 text-[var(--hof-muted)] transition-colors hover:bg-white/8 hover:text-white"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-white/6 pt-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={uploading}
                      onClick={() => fileRef.current?.click()}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/12 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-[var(--hof-text-soft)] transition-colors hover:bg-white/10 hover:text-white"
                    >
                      <ImagePlus className="h-3 w-3" />
                      Choose Another
                    </button>
                    {value && (
                      <button
                        type="button"
                        disabled={uploading}
                        onClick={() => setAdjustSource(null)}
                        className="cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-medium text-[var(--hof-muted)] transition-colors hover:text-white"
                      >
                        Cancel
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => void commitPendingCrop()}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[var(--hof-accent-light)] px-3.5 py-1 text-[11px] font-bold text-[#090c0e] shadow-sm transition-transform hover:brightness-105 active:scale-95 disabled:opacity-50"
                  >
                    <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                    Done
                  </button>
                </div>
              </div>
            </>
          ) : value ? (
            <>
              <div
                style={{ aspectRatio: String(aspect) }}
                className="group/cover relative w-full overflow-hidden bg-black"
              >
                <img
                  src={resolvedPreview}
                  alt="Cover preview"
                  className="h-full w-full object-cover"
                />
                {/* Click directly on the cover to reposition effortlessly */}
                <button
                  type="button"
                  onClick={() => setAdjustSource(resolvedPreview)}
                  className="absolute inset-0 flex cursor-pointer items-center justify-center bg-black/0 opacity-0 transition-all duration-200 group-hover/cover:bg-black/35 group-hover/cover:opacity-100"
                >
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/75 px-3.5 py-1.5 text-xs font-semibold text-white shadow-lg backdrop-blur-md">
                    <Move className="h-3.5 w-3.5 text-[var(--hof-accent-light)]" />
                    Click to Reposition &amp; Zoom
                  </span>
                </button>
                {uploading && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/65 text-xs font-semibold text-white backdrop-blur-sm">
                    Uploading...
                  </div>
                )}
              </div>

              {/* Clean Apple Studio segmented bottom bar */}
              <div className="flex items-center justify-between gap-2 border-t border-white/8 bg-[#12171c] px-3 py-2">
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => setAdjustSource(resolvedPreview)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/12 bg-white/6 px-3 py-1 text-[11px] font-semibold text-[var(--hof-text)] transition-all hover:border-white/25 hover:bg-white/12 disabled:opacity-50"
                >
                  <Move className="h-3 w-3 text-[var(--hof-accent-light)]" />
                  Reposition
                </button>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => fileRef.current?.click()}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/12 bg-white/6 px-3 py-1 text-[11px] font-semibold text-[var(--hof-text-soft)] transition-all hover:border-white/25 hover:bg-white/12 hover:text-white disabled:opacity-50"
                  >
                    <ImagePlus className="h-3 w-3" />
                    Replace
                  </button>
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => onChange("")}
                    title="Remove cover"
                    className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-white/4 text-[var(--hof-muted)] transition-colors hover:border-[var(--danger)]/50 hover:bg-[var(--hof-danger-bg)] hover:text-[var(--danger)] disabled:opacity-50"
                    aria-label="Remove cover"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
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
              className="flex w-full cursor-pointer flex-col items-center justify-center gap-2.5 px-4 text-center transition-colors hover:bg-white/[0.03]"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/12 bg-white/5 text-[var(--hof-accent-light)] shadow-inner">
                <Upload className="h-4 w-4" />
              </span>
              <div className="space-y-0.5">
                <p className="text-xs font-semibold text-[var(--hof-text)]">
                  {uploading ? "Uploading..." : "Drop cover artwork, or click to browse"}
                </p>
                <p className="text-[11px] text-[var(--hof-muted)]">
                  Drag &amp; zoom directly inline · PNG, JPG, WebP
                </p>
              </div>
            </button>
          )}
        </div>

        {error && <p className="text-[11px] text-[var(--danger)]">{error}</p>}
      </div>
    );
  },
);
