import { useCallback, useEffect, useRef, useState } from "react";

export interface CropRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface ImageCropperProps {
  imageSrc: string;
  naturalWidth: number;
  naturalHeight: number;
  crop: CropRect;
  onChange: (next: CropRect) => void;
  lockSquare: boolean;
  onToggleLockSquare: (locked: boolean) => void;
  disabled?: boolean;
}

type DragMode = "move" | "nw" | "ne" | "sw" | "se" | null;

const MIN_CROP_PX = 48;

function clampCrop(rect: CropRect, maxW: number, maxH: number, lockSquare: boolean): CropRect {
  const minSize = Math.min(MIN_CROP_PX, maxW, maxH);
  let width = Math.max(minSize, Math.min(rect.width, maxW));
  let height = Math.max(minSize, Math.min(rect.height, maxH));

  if (lockSquare) {
    const side = Math.min(width, height);
    width = side;
    height = side;
  }

  const x = Math.max(0, Math.min(rect.x, maxW - width));
  const y = Math.max(0, Math.min(rect.y, maxH - height));

  return {
    x: Math.round(x),
    y: Math.round(y),
    width: Math.round(width),
    height: Math.round(height),
  };
}

export function getDefaultSquareCrop(width: number, height: number): CropRect {
  const side = Math.round(Math.min(width, height));
  return {
    x: Math.round((width - side) / 2),
    y: Math.round((height - side) / 2),
    width: side,
    height: side,
  };
}

export function exportCroppedFile(
  imageSrc: string,
  crop: CropRect,
  originalName: string,
  mimeType: string,
): Promise<{ file: File; dataUrl: string }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const safeW = Math.max(1, Math.round(crop.width));
      const safeH = Math.max(1, Math.round(crop.height));
      const canvas = document.createElement("canvas");
      canvas.width = safeW;
      canvas.height = safeH;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("Canvas 2D context tidak tersedia."));
        return;
      }

      ctx.drawImage(img, crop.x, crop.y, crop.width, crop.height, 0, 0, safeW, safeH);

      const outputMime = mimeType === "image/jpeg" ? "image/jpeg" : "image/png";
      const dataUrl = canvas.toDataURL(outputMime, 0.95);

      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error("Gagal mengekspor hasil crop gambar."));
            return;
          }
          const ext = outputMime === "image/jpeg" ? "jpg" : "png";
          const baseName = originalName.replace(/\.[^.]+$/, "");
          const file = new File([blob], `${baseName}_crop.${ext}`, { type: outputMime });
          resolve({ file, dataUrl });
        },
        outputMime,
        0.95,
      );
    };
    img.onerror = () => reject(new Error("Gagal memuat gambar untuk proses crop."));
    img.src = imageSrc;
  });
}

export function ImageCropper({
  imageSrc,
  naturalWidth,
  naturalHeight,
  crop,
  onChange,
  lockSquare,
  onToggleLockSquare,
  disabled = false,
}: ImageCropperProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const dragStateRef = useRef<{
    mode: DragMode;
    startX: number;
    startY: number;
    startCrop: CropRect;
    scaleX: number;
    scaleY: number;
  } | null>(null);

  const [draggingMode, setDraggingMode] = useState<DragMode>(null);

  const startDrag = useCallback(
    (mode: DragMode, clientX: number, clientY: number, target: HTMLElement, pointerId: number) => {
      if (disabled || !containerRef.current) return;
      const bounds = containerRef.current.getBoundingClientRect();
      if (bounds.width <= 0 || bounds.height <= 0) return;

      target.setPointerCapture(pointerId);
      dragStateRef.current = {
        mode,
        startX: clientX,
        startY: clientY,
        startCrop: { ...crop },
        scaleX: naturalWidth / bounds.width,
        scaleY: naturalHeight / bounds.height,
      };
      setDraggingMode(mode);
    },
    [crop, disabled, naturalHeight, naturalWidth],
  );

  const handlePointerMove = useCallback(
    (clientX: number, clientY: number) => {
      const state = dragStateRef.current;
      if (!state || !state.mode) return;

      const dx = (clientX - state.startX) * state.scaleX;
      const dy = (clientY - state.startY) * state.scaleY;
      const s = state.startCrop;
      const minSize = Math.min(MIN_CROP_PX, naturalWidth, naturalHeight);

      if (state.mode === "move") {
        onChange(
          clampCrop(
            {
              x: s.x + dx,
              y: s.y + dy,
              width: s.width,
              height: s.height,
            },
            naturalWidth,
            naturalHeight,
            lockSquare,
          ),
        );
        return;
      }

      let nextX = s.x;
      let nextY = s.y;
      let nextW = s.width;
      let nextH = s.height;

      if (state.mode.includes("e")) {
        nextW = Math.max(minSize, Math.min(naturalWidth - s.x, s.width + dx));
      }
      if (state.mode.includes("s")) {
        nextH = Math.max(minSize, Math.min(naturalHeight - s.y, s.height + dy));
      }
      if (state.mode.includes("w")) {
        const right = s.x + s.width;
        const proposedX = Math.max(0, Math.min(right - minSize, s.x + dx));
        nextX = proposedX;
        nextW = right - proposedX;
      }
      if (state.mode.includes("n")) {
        const bottom = s.y + s.height;
        const proposedY = Math.max(0, Math.min(bottom - minSize, s.y + dy));
        nextY = proposedY;
        nextH = bottom - proposedY;
      }

      if (lockSquare) {
        const side = Math.min(nextW, nextH);
        if (state.mode.includes("w")) {
          nextX = s.x + s.width - side;
        }
        if (state.mode.includes("n")) {
          nextY = s.y + s.height - side;
        }
        nextW = side;
        nextH = side;
      }

      onChange(
        clampCrop(
          { x: nextX, y: nextY, width: nextW, height: nextH },
          naturalWidth,
          naturalHeight,
          lockSquare,
        ),
      );
    },
    [lockSquare, naturalHeight, naturalWidth, onChange],
  );

  const endDrag = useCallback(() => {
    dragStateRef.current = null;
    setDraggingMode(null);
  }, []);

  useEffect(() => {
    if (!lockSquare) return;
    if (crop.width !== crop.height) {
      onChange(clampCrop(crop, naturalWidth, naturalHeight, true));
    }
  }, [crop, lockSquare, naturalHeight, naturalWidth, onChange]);

  const leftPct = (crop.x / naturalWidth) * 100;
  const topPct = (crop.y / naturalHeight) * 100;
  const widthPct = (crop.width / naturalWidth) * 100;
  const heightPct = (crop.height / naturalHeight) * 100;

  return (
    <div className="cropper-shell">
      <div className="cropper-toolbar">
        <div className="cropper-mode-group" role="group" aria-label="Rasio area crop">
          <button
            type="button"
            className={`crop-chip ${lockSquare ? "active" : ""}`}
            onClick={() => onToggleLockSquare(true)}
            disabled={disabled}
          >
            1:1 Persegi (224×224)
          </button>
          <button
            type="button"
            className={`crop-chip ${!lockSquare ? "active" : ""}`}
            onClick={() => onToggleLockSquare(false)}
            disabled={disabled}
          >
            Rasio Bebas
          </button>
        </div>
        <div className="cropper-quick-actions">
          <button
            type="button"
            className="crop-text-btn"
            onClick={() => {
              const side = Math.round(Math.min(naturalWidth, naturalHeight) * 0.65);
              onChange({
                x: Math.round((naturalWidth - side) / 2),
                y: Math.round((naturalHeight - side) / 2),
                width: side,
                height: side,
              });
            }}
            disabled={disabled}
          >
            Fokus Tengah
          </button>
          <button
            type="button"
            className="crop-text-btn"
            onClick={() => onChange(getDefaultSquareCrop(naturalWidth, naturalHeight))}
            disabled={disabled}
          >
            Reset
          </button>
        </div>
      </div>

      <div className="cropper-stage-wrap">
        <div
          ref={containerRef}
          className={`cropper-stage ${draggingMode ? "is-dragging" : ""}`}
          style={{ aspectRatio: `${naturalWidth} / ${naturalHeight}` }}
        >
          <img src={imageSrc} alt="Area crop citra sel darah" draggable={false} />
          <div
            className="crop-box"
            style={{
              left: `${leftPct}%`,
              top: `${topPct}%`,
              width: `${widthPct}%`,
              height: `${heightPct}%`,
            }}
            onPointerDown={(e) => {
              e.stopPropagation();
              startDrag("move", e.clientX, e.clientY, e.currentTarget, e.pointerId);
            }}
            onPointerMove={(e) => {
              if (dragStateRef.current) {
                handlePointerMove(e.clientX, e.clientY);
              }
            }}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
          >
            <span className="crop-grid-v" />
            <span className="crop-grid-h" />
            <span className="crop-scale-guide" aria-hidden="true" />
            {(["nw", "ne", "sw", "se"] as const).map((corner) => (
              <span
                key={corner}
                className={`crop-handle ${corner}`}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  startDrag(corner, e.clientX, e.clientY, e.currentTarget, e.pointerId);
                }}
                onPointerMove={(e) => {
                  if (dragStateRef.current) {
                    handlePointerMove(e.clientX, e.clientY);
                  }
                }}
                onPointerUp={endDrag}
                onPointerCancel={endDrag}
              />
            ))}
          </div>
        </div>
      </div>

      <p className="cropper-hint">
        Posisikan 1 sel target di dalam lingkaran tengah &amp; sisakan 2–3 sel darah merah di
        sekitarnya sebagai pembanding skala ukuran. Area terpilih:{" "}
        <strong className="tabular">
          {crop.width} × {crop.height} px
        </strong>
      </p>
    </div>
  );
}
