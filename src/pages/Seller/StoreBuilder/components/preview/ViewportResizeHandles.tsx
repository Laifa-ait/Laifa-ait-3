import React, { useEffect, useRef, useState } from "react";
import { STUDIO_CANVAS_MAX_WIDTH, STUDIO_CANVAS_MIN_WIDTH } from "../../store/useStudioStore";

const SNAP_BREAKPOINTS = [390, 768, 1024, 1280];
const SNAP_THRESHOLD_PX = 12;

function snapWidth(rawPx: number): number {
  const clamped = Math.min(STUDIO_CANVAS_MAX_WIDTH, Math.max(STUDIO_CANVAS_MIN_WIDTH, rawPx));
  for (const bp of SNAP_BREAKPOINTS) {
    if (Math.abs(clamped - bp) <= SNAP_THRESHOLD_PX) return bp;
  }
  return Math.round(clamped);
}

interface ViewportResizeHandlesProps {
  enabled: boolean;
  frameRef: React.RefObject<HTMLDivElement | null>;
  zoom: number;
  onWidthChange: (widthPx: number) => void;
  onResetWidth: () => void;
}

/**
 * Framer-style left/right drag handles attached to the storefront preview frame.
 * Lets sellers scrub any viewport width smoothly between 320px and 1600px with gentle snaps.
 */
export const ViewportResizeHandles: React.FC<ViewportResizeHandlesProps> = ({
  enabled,
  frameRef,
  zoom,
  onWidthChange,
  onResetWidth,
}) => {
  const [draggingSide, setDraggingSide] = useState<"left" | "right" | null>(null);
  const [liveLabel, setLiveLabel] = useState<string | null>(null);
  const dragOriginRef = useRef<{ startX: number; startWidth: number; side: "left" | "right" } | null>(null);

  useEffect(() => {
    if (!draggingSide) return;

    const handlePointerMove = (e: PointerEvent) => {
      const origin = dragOriginRef.current;
      if (!origin) return;
      const safeZoom = Math.max(0.4, zoom || 1);
      const deltaX = (e.clientX - origin.startX) / safeZoom;
      // Centered frame grows symmetrically on both sides when dragging one edge
      const rawNext = origin.side === "right" ? origin.startWidth + deltaX * 2 : origin.startWidth - deltaX * 2;
      const next = snapWidth(rawNext);
      onWidthChange(next);
      const tier = next < 768 ? "Mobile" : next < 1024 ? "Tablette" : "Bureau";
      setLiveLabel(`${next} px · ${tier}`);
    };

    const handlePointerUp = () => {
      dragOriginRef.current = null;
      setDraggingSide(null);
      setLiveLabel(null);
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", handlePointerUp);
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
    };
  }, [draggingSide, onWidthChange, zoom]);

  if (!enabled) return null;

  const beginDrag = (side: "left" | "right", e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const measured = frameRef.current?.getBoundingClientRect().width ?? 1024;
    const startWidth = measured / Math.max(0.4, zoom || 1);
    dragOriginRef.current = { startX: e.clientX, startWidth, side };
    setDraggingSide(side);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const measured = (frameRef.current?.getBoundingClientRect().width ?? 1024) / Math.max(0.4, zoom || 1);
    const step = e.shiftKey ? 40 : 16;
    if (e.key === "ArrowRight") {
      e.preventDefault();
      onWidthChange(snapWidth(measured + step));
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      onWidthChange(snapWidth(measured - step));
    } else if (e.key === "Home" || e.key === "0") {
      e.preventDefault();
      onResetWidth();
    }
  };

  const handleBase =
    "hidden md:flex absolute top-1/2 -translate-y-1/2 z-30 items-center justify-center w-4 h-16 cursor-ew-resize select-none group touch-none";

  return (
    <>
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label="Redimensionner la largeur du canvas (gauche)"
        tabIndex={0}
        data-testid="canvas-resize-handle-left"
        data-dragging={draggingSide === "left" ? "true" : "false"}
        onPointerDown={(e) => beginDrag("left", e)}
        onDoubleClick={onResetWidth}
        onKeyDown={handleKeyDown}
        className={`${handleBase} left-0 -translate-x-5`}
        title="Glisser pour redimensionner (double-clic pour réinitialiser)"
      >
        <span
          data-dragging={draggingSide === "left" ? "true" : "false"}
          className="studio-viewport-handle w-1.5 h-12 rounded-full"
        />
      </div>

      <div
        role="separator"
        aria-orientation="vertical"
        aria-label="Redimensionner la largeur du canvas (droite)"
        tabIndex={0}
        data-testid="canvas-resize-handle-right"
        data-dragging={draggingSide === "right" ? "true" : "false"}
        onPointerDown={(e) => beginDrag("right", e)}
        onDoubleClick={onResetWidth}
        onKeyDown={handleKeyDown}
        className={`${handleBase} right-0 translate-x-5`}
        title="Glisser pour redimensionner (double-clic pour réinitialiser)"
      >
        <span
          data-dragging={draggingSide === "right" ? "true" : "false"}
          className="studio-viewport-handle w-1.5 h-12 rounded-full"
        />
      </div>

      {liveLabel && (
        <div
          role="status"
          data-testid="canvas-resize-tooltip"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-3 py-1 rounded-full studio-glass-surface text-[var(--studio-black)] text-[11.5px] font-mono font-semibold tabular-nums pointer-events-none"
        >
          {liveLabel}
        </div>
      )}
    </>
  );
};
