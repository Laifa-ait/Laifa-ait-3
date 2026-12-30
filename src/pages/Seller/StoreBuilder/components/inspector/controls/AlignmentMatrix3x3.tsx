import React from "react";
import { BannerContentPosition } from "../../../../../../domains/seller/customPage.types";
import { LayoutGrid } from "lucide-react";

interface AlignmentMatrix3x3Props {
  value?: BannerContentPosition;
  horizontalFallback?: "left" | "center" | "right";
  verticalFallback?: "top" | "center" | "bottom";
  label?: string;
  onChange: (
    position: BannerContentPosition,
    horizontal: "left" | "center" | "right",
    vertical: "top" | "center" | "bottom"
  ) => void;
}

interface MatrixCellMeta {
  id: BannerContentPosition;
  label: string;
  h: "left" | "center" | "right";
  v: "top" | "center" | "bottom";
}

const MATRIX_CELLS: MatrixCellMeta[] = [
  { id: "top-left", label: "Haut Gauche (Début)", h: "left", v: "top" },
  { id: "top-center", label: "Haut Centre", h: "center", v: "top" },
  { id: "top-right", label: "Haut Droite (Fin)", h: "right", v: "top" },
  { id: "center-left", label: "Milieu Gauche (Début)", h: "left", v: "center" },
  { id: "center", label: "Centre Exact", h: "center", v: "center" },
  { id: "center-right", label: "Milieu Droite (Fin)", h: "right", v: "center" },
  { id: "bottom-left", label: "Bas Gauche (Début)", h: "left", v: "bottom" },
  { id: "bottom-center", label: "Bas Centre", h: "center", v: "bottom" },
  { id: "bottom-right", label: "Bas Droite (Fin)", h: "right", v: "bottom" },
];

export function resolveBannerPosition(
  position?: BannerContentPosition,
  horizontalFallback: "left" | "center" | "right" = "center",
  verticalFallback: "top" | "center" | "bottom" = "center"
): {
  position: BannerContentPosition;
  horizontal: "left" | "center" | "right";
  vertical: "top" | "center" | "bottom";
  flexContainerClass: string;
} {
  const matched =
    MATRIX_CELLS.find((c) => c.id === position) ||
    MATRIX_CELLS.find((c) => c.h === horizontalFallback && c.v === verticalFallback) ||
    MATRIX_CELLS[4];

  const vClass =
    matched.v === "top"
      ? "justify-start"
      : matched.v === "bottom"
      ? "justify-end"
      : "justify-center";

  const hClass =
    matched.h === "left"
      ? "items-start text-start"
      : matched.h === "right"
      ? "items-end text-end"
      : "items-center text-center";

  return {
    position: matched.id,
    horizontal: matched.h,
    vertical: matched.v,
    flexContainerClass: `${vClass} ${hClass}`,
  };
}

export const AlignmentMatrix3x3: React.FC<AlignmentMatrix3x3Props> = ({
  value,
  horizontalFallback = "center",
  verticalFallback = "center",
  label = "Position du bloc texte & boutons (9 points)",
  onChange,
}) => {
  const resolved = resolveBannerPosition(value, horizontalFallback, verticalFallback);
  const activeCell =
    MATRIX_CELLS.find((c) => c.id === resolved.position) || MATRIX_CELLS[4];

  return (
    <div className="p-3 rounded-lg bg-[var(--studio-surface-subtle)] border border-[var(--studio-border)] space-y-2.5 select-none">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-[var(--studio-text)] flex items-center gap-1.5">
          <LayoutGrid className="w-3.5 h-3.5 text-[var(--studio-muted)] shrink-0" />
          <span>{label}</span>
        </span>
        <span className="text-[10.5px] font-medium text-[var(--studio-text)] bg-[var(--studio-white)] px-2 py-0.5 rounded-md border border-[var(--studio-border)]">
          {activeCell.label}
        </span>
      </div>

      <div className="flex items-center gap-3">
        <div
          role="radiogroup"
          dir="ltr"
          aria-label={label}
          className="grid grid-cols-3 gap-1.5 p-2 bg-[var(--studio-white)] rounded-lg border border-[var(--studio-border)] w-28 h-28 shrink-0"
        >
          {MATRIX_CELLS.map((cell) => {
            const isSelected = resolved.position === cell.id;
            return (
              <button
                key={cell.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                aria-label={cell.label}
                title={cell.label}
                onClick={() => onChange(cell.id, cell.h, cell.v)}
                className={`rounded-md border transition-colors flex flex-col justify-center p-1 cursor-pointer ${
                  cell.h === "left"
                    ? "items-start"
                    : cell.h === "right"
                    ? "items-end"
                    : "items-center"
                } ${
                  isSelected
                    ? "bg-[var(--studio-primary)] border-[var(--studio-primary)]"
                    : "bg-[var(--studio-surface-subtle)] border-[var(--studio-border)] hover:border-[var(--studio-border-strong)] hover:bg-[var(--studio-surface-hover)]"
                }`}
              >
                {isSelected ? (
                  <span className="flex flex-col gap-0.5 w-full">
                    <span
                      className={`h-1 rounded-full bg-[var(--studio-white)] ${
                        cell.h === "center" ? "w-4/5 mx-auto" : "w-4/5"
                      }`}
                    />
                    <span
                      className={`h-1 rounded-full bg-[var(--studio-white)]/75 ${
                        cell.h === "center" ? "w-1/2 mx-auto" : cell.h === "right" ? "w-1/2 ms-auto" : "w-1/2"
                      }`}
                    />
                  </span>
                ) : (
                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--studio-border-strong)]" />
                )}
              </button>
            );
          })}
        </div>

        <div className="text-[11px] text-[var(--studio-muted)] space-y-1 leading-snug min-w-0">
          <p className="font-semibold text-[var(--studio-text)]">
            Alignement : {activeCell.label}
          </p>
          <p className="text-[11px] text-[var(--studio-muted)]">
            Positionne le titre, le sous-titre et les boutons d&apos;action. En mode arabe (RTL), Début et Fin s&apos;inversent automatiquement.
          </p>
        </div>
      </div>
    </div>
  );
};
