import * as React from "react";
import { Crop, RotateCcw, ZoomIn, ZoomOut, X } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ImageCropModalProps {
  file: File | null;
  aspect?: number; // width / height, e.g. 3/2 for posters, 4/5 for portrait
  onCancel: () => void;
  onConfirm: (croppedFile: File) => void;
}

/**
 * Lightweight, touch-friendly Canvas image cropper (drag to pan + zoom slider).
 * Outputs a crisp JPEG matching the target aspect ratio before uploading to Supabase Storage.
 */
export function ImageCropModal({
  file,
  aspect = 3 / 2,
  onCancel,
  onConfirm,
}: ImageCropModalProps) {
  const [imageUrl, setImageUrl] = React.useState<string | null>(null);
  const [naturalSize, setNaturalSize] = React.useState<{ w: number; h: number } | null>(null);
  const [zoom, setZoom] = React.useState(1);
  const [offset, setOffset] = React.useState({ x: 0, y: 0 });
  const [processing, setProcessing] = React.useState(false);

  const frameRef = React.useRef<HTMLDivElement>(null);
  const imgRef = React.useRef<HTMLImageElement>(null);
  const dragRef = React.useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(
    null,
  );

  React.useEffect(() => {
    if (!file) {
      setImageUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setImageUrl(url);
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    setNaturalSize(null);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  if (!file || !imageUrl) return null;

  const getBaseDisplaySize = () => {
    const frame = frameRef.current;
    if (!frame || !naturalSize) return { baseW: 0, baseH: 0, frameW: 0, frameH: 0 };
    const frameW = frame.clientWidth;
    const frameH = frame.clientHeight;
    const imgAspect = naturalSize.w / naturalSize.h;
    const frameAspect = frameW / frameH;
    // Cover-fit inside frame at zoom = 1
    if (imgAspect > frameAspect) {
      return { baseH: frameH, baseW: frameH * imgAspect, frameW, frameH };
    }
    return { baseW: frameW, baseH: frameW / imgAspect, frameW, frameH };
  };

  const clampOffset = (nextX: number, nextY: number, currentZoom: number) => {
    const { baseW, baseH, frameW, frameH } = getBaseDisplaySize();
    if (!baseW || !baseH) return { x: 0, y: 0 };
    const maxX = Math.max(0, (baseW * currentZoom - frameW) / 2);
    const maxY = Math.max(0, (baseH * currentZoom - frameH) / 2);
    return {
      x: Math.max(-maxX, Math.min(maxX, nextX)),
      y: Math.max(-maxY, Math.min(maxY, nextY)),
    };
  };

  const handleZoomChange = (nextZoom: number) => {
    const clamped = Math.max(1, Math.min(3, nextZoom));
    setZoom(clamped);
    setOffset((prev) => clampOffset(prev.x, prev.y, clamped));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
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
  };

  const handleCropConfirm = async () => {
    const img = imgRef.current;
    const frame = frameRef.current;
    if (!img || !frame || !naturalSize) {
      onConfirm(file);
      return;
    }

    setProcessing(true);
    try {
      const { baseW, baseH, frameW, frameH } = getBaseDisplaySize();
      const dispW = baseW * zoom;
      const dispH = baseH * zoom;

      // Top-left of the image relative to the frame
      const imgLeft = (frameW - dispW) / 2 + offset.x;
      const imgTop = (frameH - dispH) / 2 + offset.y;

      // Map frame rectangle [0, 0, frameW, frameH] back to source image pixels
      const scaleX = naturalSize.w / dispW;
      const scaleY = naturalSize.h / dispH;
      const sx = Math.max(0, -imgLeft * scaleX);
      const sy = Math.max(0, -imgTop * scaleY);
      const sw = Math.min(naturalSize.w - sx, frameW * scaleX);
      const sh = Math.min(naturalSize.h - sy, frameH * scaleY);

      const outW = aspect >= 1 ? 1200 : 720;
      const outH = Math.round(outW / aspect);

      const canvas = document.createElement("canvas");
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        onConfirm(file);
        return;
      }

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/jpeg", 0.92),
      );
      if (!blob) {
        onConfirm(file);
        return;
      }

      const baseName = file.name.replace(/\.[^.]+$/, "");
      const cropped = new File([blob], `${baseName}-cropped.jpg`, { type: "image/jpeg" });
      onConfirm(cropped);
    } finally {
      setProcessing(false);
    }
  };

  const { baseW, baseH } = getBaseDisplaySize();

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="Crop image"
    >
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-white/15 bg-[var(--hof-surface)] shadow-2xl shadow-black/90">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--hof-border-subtle)] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Crop className="h-4 w-4 text-[var(--hof-accent-light)]" />
            <h3 className="text-sm font-extrabold italic text-[var(--hof-text)]">
              Frame &amp; Crop Photo
            </h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="cursor-pointer rounded-lg p-1 text-[var(--hof-muted)] hover:bg-[var(--hof-card)] hover:text-[var(--hof-text)]"
            aria-label="Cancel crop"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Interactive Crop Viewport */}
        <div className="space-y-4 p-5">
          <p className="text-center text-xs text-[var(--hof-muted)]">
            Drag to position the focal point · Use the slider to zoom
          </p>

          <div
            ref={frameRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            style={{ aspectRatio: String(aspect) }}
            className="relative mx-auto w-full max-w-md cursor-grab touch-none overflow-hidden rounded-xl border-2 border-[var(--hof-accent-light)]/75 bg-black active:cursor-grabbing"
          >
            <img
              ref={imgRef}
              src={imageUrl}
              alt="Crop preview"
              draggable={false}
              onLoad={(e) => {
                const el = e.currentTarget;
                setNaturalSize({ w: el.naturalWidth, h: el.naturalHeight });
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

            {/* Rule-of-thirds guide grid */}
            <div
              className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3"
              aria-hidden="true"
            >
              {Array.from({ length: 9 }).map((_, idx) => (
                <div key={idx} className="border border-white/15" />
              ))}
            </div>
          </div>

          {/* Zoom Controls */}
          <div className="flex items-center gap-3">
            <ZoomOut className="h-4 w-4 shrink-0 text-[var(--hof-muted)]" />
            <input
              type="range"
              min={1}
              max={3}
              step={0.05}
              value={zoom}
              onChange={(e) => handleZoomChange(Number(e.target.value))}
              className="h-2 flex-1 cursor-pointer accent-[var(--hof-accent-light)]"
              aria-label="Zoom level"
            />
            <ZoomIn className="h-4 w-4 shrink-0 text-[var(--hof-muted)]" />
            <button
              type="button"
              onClick={() => {
                setZoom(1);
                setOffset({ x: 0, y: 0 });
              }}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[var(--hof-border-subtle)] bg-[var(--hof-card)] px-2.5 py-1 text-[11px] font-semibold text-[var(--hof-text-soft)] hover:text-[var(--hof-text)]"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--hof-border-subtle)] bg-[var(--hof-bg)]/60 px-5 py-3.5">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={processing}
            onClick={() => onConfirm(file)}
          >
            Use Original
          </Button>
          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={onCancel}>
              Cancel
            </Button>
            <Button type="button" size="sm" disabled={processing} onClick={handleCropConfirm}>
              {processing ? "Cropping..." : "Crop & Upload"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
