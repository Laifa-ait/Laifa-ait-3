import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ViewportResizeHandles } from "./ViewportResizeHandles";

interface StudioCanvasStageProps {
  zoom: number;
  setZoom: (zoom: number) => void;
  canvasPanEnabled: boolean;
  isInteractiveMode: boolean;
  showResizeHandles: boolean;
  frameRef: React.RefObject<HTMLDivElement | null>;
  layoutKey?: string;
  onWidthChange: (widthPx: number) => void;
  onResetWidth: () => void;
  children: React.ReactNode;
}

const MIN_ZOOM = 0.4;
const MAX_ZOOM = 2;
const WHEEL_ZOOM_STEP = 0.08;

function clampZoom(value: number): number {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Number(value.toFixed(2))));
}

function clampPan(raw: number, maxExtent: number): number {
  const limit = Math.max(0, Math.round(maxExtent));
  return Math.min(limit, Math.max(-limit, Math.round(raw)));
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName.toLowerCase();
  return tag === "input" || tag === "textarea" || tag === "select" || tag === "button" || target.isContentEditable;
}

/**
 * Center-locked, bounded canvas stage replacing unguarded transform-origin:0 0 zooming.
 * - Uses transform: none at zoom === 1 and pan === 0 so Puck drag ghosts (position: fixed) stay exact.
 * - Scales from "top center" inside a layout-sized spacer so zooming never shifts the page off-frame.
 * - Clamps Hand/Space+Drag panning and supports Ctrl/Meta+0 zoom reset.
 */
export const StudioCanvasStage: React.FC<StudioCanvasStageProps> = ({
  zoom, setZoom, canvasPanEnabled, isInteractiveMode, showResizeHandles,
  frameRef, layoutKey, onWidthChange, onResetWidth, children,
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const panOriginRef = useRef<{ startX: number; startY: number; baseX: number; baseY: number } | null>(null);
  const safeZoom = clampZoom(zoom);
  const zoomRef = useRef(safeZoom);
  zoomRef.current = safeZoom;

  const [isSpaceHeld, setIsSpaceHeld] = useState(false);
  const [isPanning, setIsPanning] = useState(false);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [naturalSize, setNaturalSize] = useState<{ width: number; height: number }>({ width: 0, height: 0 });

  const isZoomed = Math.abs(safeZoom - 1) >= 0.005;
  const isPanActive = (canvasPanEnabled || isSpaceHeld) && !isInteractiveMode;

  const measureNatural = useCallback(() => {
    const el = frameRef.current || contentRef.current;
    if (!el) return;
    const width = el.offsetWidth;
    const height = el.offsetHeight;
    setNaturalSize((prev) => (prev.width === width && prev.height === height ? prev : { width, height }));
  }, [frameRef]);

  useLayoutEffect(() => {
    setPan({ x: 0, y: 0 });
    const frameId = requestAnimationFrame(measureNatural);
    const target = frameRef.current || contentRef.current;
    if (!target || typeof ResizeObserver === "undefined") {
      return () => cancelAnimationFrame(frameId);
    }
    const observer = new ResizeObserver(measureNatural);
    observer.observe(target);
    return () => {
      cancelAnimationFrame(frameId);
      observer.disconnect();
    };
  }, [frameRef, layoutKey, measureNatural]);

  useEffect(() => {
    if (safeZoom <= 1.005) {
      setPan((prev) => (prev.x === 0 && prev.y === 0 ? prev : { x: 0, y: 0 }));
    }
  }, [safeZoom]);

  useEffect(() => {
    if (!isZoomed || typeof window === "undefined") return;
    window.dispatchEvent(new CustomEvent("studio:canvas-pan-change"));
  }, [pan.x, pan.y, isZoomed]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "0" && !isEditableTarget(e.target)) {
        e.preventDefault();
        zoomRef.current = 1;
        setZoom(1);
        setPan({ x: 0, y: 0 });
        return;
      }
      if (e.code !== "Space" || isEditableTarget(e.target)) return;
      e.preventDefault();
      setIsSpaceHeld(true);
    };
    const onKeyUp = (e: KeyboardEvent) => { if (e.code === "Space") setIsSpaceHeld(false); };
    const onBlur = () => setIsSpaceHeld(false);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    };
  }, [setZoom]);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      e.preventDefault();
      const delta = e.deltaY < 0 ? WHEEL_ZOOM_STEP : -WHEEL_ZOOM_STEP;
      const nextZoom = clampZoom(zoomRef.current + delta);
      if (nextZoom !== zoomRef.current) {
        zoomRef.current = nextZoom;
        setZoom(nextZoom);
      }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [setZoom]);

  useEffect(() => {
    if (!isPanning) return;
    const handleMove = (e: PointerEvent) => {
      const origin = panOriginRef.current;
      if (!origin) return;
      const z = zoomRef.current;
      const maxX = naturalSize.width > 0 ? Math.max(120, naturalSize.width * z * 0.4) : 320;
      const maxY = naturalSize.height > 0 ? Math.max(120, naturalSize.height * z * 0.25) : 240;
      setPan({
        x: clampPan(origin.baseX + (e.clientX - origin.startX), maxX),
        y: clampPan(origin.baseY + (e.clientY - origin.startY), maxY),
      });
    };
    const handleUp = () => { panOriginRef.current = null; setIsPanning(false); };
    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleUp);
    window.addEventListener("pointercancel", handleUp);
    return () => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);
      window.removeEventListener("pointercancel", handleUp);
    };
  }, [isPanning, naturalSize.height, naturalSize.width]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const isMiddleButton = e.button === 1;
    if (!isMiddleButton && !(isPanActive && e.button === 0)) return;
    e.preventDefault();
    panOriginRef.current = { startX: e.clientX, startY: e.clientY, baseX: pan.x, baseY: pan.y };
    setIsPanning(true);
  };

  const hasTransform = isZoomed || pan.x !== 0 || pan.y !== 0;
  const scaledWidthPx = isZoomed && naturalSize.width > 0 ? Math.ceil(naturalSize.width * safeZoom) : undefined;
  const scaledHeightPx = isZoomed && naturalSize.height > 0 ? Math.ceil(naturalSize.height * safeZoom) : undefined;

  const transformStyle: React.CSSProperties = hasTransform
    ? {
        width: isZoomed && naturalSize.width > 0 ? `${naturalSize.width}px` : "100%",
        flexShrink: 0,
        transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${safeZoom})`,
        transformOrigin: "top center",
        willChange: isPanning ? "transform" : undefined,
      }
    : { transformOrigin: "top center" };

  return (
    <div
      ref={stageRef}
      data-testid="studio-canvas-stage"
      data-pan-active={isPanActive ? "true" : "false"}
      data-canvas-zoom={String(safeZoom)}
      onPointerDown={handlePointerDown}
      className={`relative mx-auto flex justify-center shrink-0 max-w-none ${
        scaledWidthPx ? "" : "w-full min-w-0"
      } ${isPanActive ? (isPanning ? "cursor-grabbing select-none" : "cursor-grab select-none") : ""}`}
      style={{
        width: scaledWidthPx ? `${scaledWidthPx}px` : undefined,
        minHeight: scaledHeightPx ? `${scaledHeightPx}px` : undefined,
      }}
    >
      <div
        ref={contentRef}
        data-testid="studio-canvas-transform-layer"
        className={`relative flex justify-center min-w-0 ${isZoomed && naturalSize.width > 0 ? "" : "w-full max-w-full"}`}
        style={transformStyle}
      >
        <div className="relative flex justify-center w-full max-w-full min-w-0">
          {children}
          <ViewportResizeHandles
            enabled={showResizeHandles && !isPanActive}
            frameRef={frameRef}
            zoom={safeZoom}
            onWidthChange={onWidthChange}
            onResetWidth={onResetWidth}
          />
        </div>
      </div>
    </div>
  );
};
