import React from "react";
import { Eye, Layers, SlidersHorizontal } from "lucide-react";

export type MobileStudioColumn = "canvas" | "tree" | "inspector";

interface MobileStudioNavigationProps {
  mobileColumn: MobileStudioColumn;
  setMobileColumn: (col: MobileStudioColumn) => void;
  sectionCount: number;
}

export const MobileStudioNavigation: React.FC<MobileStudioNavigationProps> = ({
  mobileColumn,
  setMobileColumn,
  sectionCount,
}) => {
  const tabClass = (active: boolean) =>
    `flex-1 h-11 text-[12.5px] flex items-center justify-center gap-1.5 border-b-2 transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
      active
        ? "border-[var(--studio-primary)] text-[var(--studio-black)] font-semibold"
        : "border-transparent text-[var(--studio-muted)] hover:text-[var(--studio-black)] font-medium"
    }`;

  return (
    <nav
      role="tablist"
      aria-label="Navigation mobile du studio"
      className="md:hidden h-11 bg-[var(--studio-white)] border-b border-[var(--studio-border)] px-2 flex items-center z-10 shrink-0"
    >
      <button
        type="button"
        role="tab"
        aria-selected={mobileColumn === "canvas"}
        data-testid="mobile-tab-canvas"
        onClick={() => setMobileColumn("canvas")}
        className={tabClass(mobileColumn === "canvas")}
      >
        <Eye className="w-3.5 h-3.5" />
        <span>Aperçu</span>
      </button>

      <button
        type="button"
        role="tab"
        aria-selected={mobileColumn === "tree"}
        data-testid="mobile-tab-tree"
        onClick={() => setMobileColumn("tree")}
        className={tabClass(mobileColumn === "tree")}
      >
        <Layers className="w-3.5 h-3.5" />
        <span>Structure ({sectionCount})</span>
      </button>

      <button
        type="button"
        role="tab"
        aria-selected={mobileColumn === "inspector"}
        data-testid="mobile-tab-inspector"
        onClick={() => setMobileColumn("inspector")}
        className={tabClass(mobileColumn === "inspector")}
      >
        <SlidersHorizontal className="w-3.5 h-3.5" />
        <span>Inspecteur</span>
      </button>
    </nav>
  );
};
