import React, { useRef } from "react";

interface StudioResizeHandleProps {
  side: "left" | "right";
  width: number;
  minWidth: number;
  maxWidth: number;
  onResize: (nextWidth: number) => void;
  testId: string;
}

export const StudioResizeHandle: React.FC<StudioResizeHandleProps> = ({
  side,
  width,
  minWidth,
  maxWidth,
  onResize,
  testId,
}) => {
  const dragStateRef = useRef<{ startX: number; startWidth: number } | null>(null);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    dragStateRef.current = { startX: e.clientX, startWidth: width };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current) return;
    const isRtl =
      typeof document !== "undefined" && document.documentElement.dir === "rtl";
    const rawDelta = e.clientX - dragStateRef.current.startX;
    const dirFactor = side === "left" ? 1 : -1;
    const delta = rawDelta * dirFactor * (isRtl ? -1 : 1);
    const next = Math.min(maxWidth, Math.max(minWidth, dragStateRef.current.startWidth + delta));
    onResize(Math.round(next));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current) return;
    dragStateRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      const isRtl =
        typeof document !== "undefined" && document.documentElement.dir === "rtl";
      const step = e.shiftKey ? 24 : 12;
      const delta = (e.key === "ArrowRight" ? step : -step) * (side === "left" ? 1 : -1) * (isRtl ? -1 : 1);
      onResize(Math.min(maxWidth, Math.max(minWidth, width + delta)));
    }
  };

  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={
        side === "left"
          ? "Redimensionner le panneau gauche"
          : "Redimensionner l'inspecteur droit"
      }
      aria-valuemin={minWidth}
      aria-valuemax={maxWidth}
      aria-valuenow={width}
      tabIndex={0}
      data-testid={testId}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onKeyDown={handleKeyDown}
      className="hidden md:flex items-center justify-center w-1.5 shrink-0 bg-transparent hover:bg-[var(--studio-accent-soft)] active:bg-[var(--studio-border-strong)] cursor-col-resize transition-colors focus-visible:outline-none focus-visible:bg-[var(--studio-accent-soft)]"
    >
      <span className="w-px h-8 bg-[var(--studio-border)] rounded-full" aria-hidden="true" />
    </div>
  );
};
