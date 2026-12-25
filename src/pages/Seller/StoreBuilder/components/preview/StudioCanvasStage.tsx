import React, { useEffect, useRef, useState } from "react";
import { TransformComponent, TransformWrapper, type ReactZoomPanPinchContentRef } from "react-zoom-pan-pinch";
import { ViewportResizeHandles } from "./ViewportResizeHandles";

interface StudioCanvasStageProps {
  zoom: number;
  setZoom: (zoom: number) => void;
  canvasPanEnabled: boolean;
  isInteractiveMode: boolean;
  showResizeHandles: boolean;
  frameRef: React.RefObject<HTMLDivElement | null>;
  onWidthChange: (widthPx: number) => void;
  onResetWidth: () => void;
  children: React.ReactNode;
}

/**
 * Infinite zoomable & pannable canvas wrapper powered by react-zoom-pan-pinch v4.
 * Supports Ctrl/Meta+Wheel zoom, pinch zoom, Space+Drag pan, Hand-tool pan,
 * and Framer-style viewport edge drag handles without breaking Puck drag-and-drop.
 */
export const StudioCanvasStage: React.FC<StudioCanvasStageProps> = ({
  zoom,
  setZoom,
  canvasPanEnabled,
  isInteractiveMode,
  showResizeHandles,
  frameRef,
  onWidthChange,
  onResetWidth,
  children,
}) => {
  const transformRef = useRef<ReactZoomPanPinchContentRef | null>(null);
  const [isSpaceHeld, setIsSpaceHeld] = useState(false);
  const lastSyncedZoomRef = useRef(zoom);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== "Space") return;
      const target = e.target;
      if (target instanceof HTMLElement) {
        const tag = target.tagName.toLowerCase();
        if (tag === "input" || tag === "textarea" || tag === "select" || tag === "button" || target.isContentEditable) {
          return;
        }
      }
      e.preventDefault();
      setIsSpaceHeld(true);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === "Space") setIsSpaceHeld(false);
    };
    const onBlur = () => setIsSpaceHeld(false);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    };
  }, []);

  useEffect(() => {
    if (!transformRef.current) return;
    if (Math.abs(zoom - lastSyncedZoomRef.current) < 0.005) return;
    lastSyncedZoomRef.current = zoom;
    const state = transformRef.current.instance?.state;
    const posX = zoom === 1 ? 0 : (state?.positionX ?? 0);
    const posY = zoom === 1 ? 0 : (state?.positionY ?? 0);
    transformRef.current.setTransform(posX, posY, zoom, 160, "easeOut");
  }, [zoom]);

  const isPanActive = (canvasPanEnabled || isSpaceHeld) && !isInteractiveMode;

  return (
    <div
      data-testid="studio-canvas-stage"
      data-pan-active={isPanActive ? "true" : "false"}
      className={`relative flex-1 min-w-0 w-full flex justify-center ${isPanActive ? "cursor-grab active:cursor-grabbing" : ""}`}
    >
      <TransformWrapper
        ref={transformRef}
        initialScale={zoom}
        minScale={0.4}
        maxScale={2}
        limitToBounds={false}
        centerOnInit={false}
        doubleClick={{ disabled: true }}
        panning={{
          disabled: !isPanActive,
          allowLeftClickPan: isPanActive,
          allowMiddleClickPan: true,
          allowRightClickPan: false,
          velocityDisabled: true,
          suppressClickAfterPan: true,
        }}
        wheel={{
          step: 0.1,
          activationKeys: ["Control", "Meta"],
        }}
        pinch={{ disabled: false, step: 5 }}
        onTransform={(_ref, state) => {
          const rounded = Number(state.scale.toFixed(2));
          if (Math.abs(rounded - lastSyncedZoomRef.current) >= 0.01) {
            lastSyncedZoomRef.current = rounded;
            setZoom(rounded);
          }
        }}
      >
        <TransformComponent
          wrapperStyle={{ width: "100%", height: "auto", overflow: "visible" }}
          contentStyle={{ width: "100%", display: "flex", justifyContent: "center" }}
        >
          <div className="relative flex justify-center w-full max-w-full min-w-0">
            {children}
            <ViewportResizeHandles
              enabled={showResizeHandles && !isPanActive}
              frameRef={frameRef}
              zoom={zoom}
              onWidthChange={onWidthChange}
              onResetWidth={onResetWidth}
            />
          </div>
        </TransformComponent>
      </TransformWrapper>
    </div>
  );
};
