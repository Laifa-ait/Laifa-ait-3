import React from "react";

interface CanvasGridOverlayProps {
  showGrid: boolean;
}

export const CanvasGridOverlay: React.FC<CanvasGridOverlayProps> = ({ showGrid }) => {
  if (!showGrid) return null;

  return (
    <div className="absolute inset-0 pointer-events-none z-30 select-none overflow-hidden">
      <div className="h-full w-full max-w-5xl mx-auto px-4 grid grid-cols-12 gap-3 opacity-25">
        {Array.from({ length: 12 }).map((_, idx) => (
          <div
            key={idx}
            className="h-full bg-[var(--studio-focus)]/20 border-x border-[var(--studio-focus)]/45 flex items-start justify-center pt-2"
          >
            <span className="text-[9px] font-mono font-semibold text-[var(--studio-focus)] bg-[var(--studio-surface-elevated)]/90 px-1 rounded">
              C{idx + 1}
            </span>
          </div>
        ))}
      </div>

      <div className="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-[1px] bg-[var(--studio-focus)]/40 border-e border-dashed border-[var(--studio-focus)]/60" />
    </div>
  );
};
