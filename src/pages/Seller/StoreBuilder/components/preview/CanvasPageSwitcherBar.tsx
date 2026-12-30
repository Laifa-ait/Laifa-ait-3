import React from "react";
import { Home, Layers, FolderOpen, FileText } from "lucide-react";
import {
  CategoryItem,
  StoreCustomPageItem,
} from "../../../../../domains/seller/customPage.types";

interface CanvasPageSwitcherBarProps {
  canvasViewMode: "home" | "category" | "collection" | "custom-page";
  activeCategorySlug: string | null;
  allCategories: CategoryItem[];
  customPages?: StoreCustomPageItem[];
  activeCustomPage?: StoreCustomPageItem | null;
  onSelectHome: () => void;
  onSelectCollection: () => void;
  onSelectCategorySlug: (slug: string | null) => void;
  onSelectCustomPage?: (page: StoreCustomPageItem) => void;
}

export const CanvasPageSwitcherBar: React.FC<CanvasPageSwitcherBarProps> = ({
  canvasViewMode,
  activeCategorySlug,
  allCategories,
  customPages = [],
  activeCustomPage,
  onSelectHome,
  onSelectCollection,
  onSelectCategorySlug,
  onSelectCustomPage,
}) => {
  const selectBase =
    "h-7 ps-2 pe-4 sm:pe-5 rounded-md text-[11px] sm:text-[11.5px] font-medium border transition-colors cursor-pointer outline-none truncate";
  const selectIdle =
    "bg-[var(--studio-surface-elevated)] text-[var(--studio-text)] border-[var(--studio-border-strong)] hover:border-[var(--studio-focus)]";
  const selectActive =
    "bg-[var(--studio-primary)] text-[var(--studio-white)] border-[var(--studio-primary)]";
  const optionCls = "bg-[var(--studio-surface-elevated)] text-[var(--studio-black)]";

  return (
    <div
      data-testid="canvas-page-switcher-bar"
      className="flex items-center gap-1.5 shrink-0"
    >
      <div className="flex items-center bg-[var(--studio-surface-subtle)] border border-[var(--studio-border)] p-0.5 rounded-lg shrink-0">
        <button
          type="button"
          onClick={onSelectHome}
          aria-pressed={canvasViewMode === "home"}
          className={`h-6.5 px-2 sm:px-2.5 rounded-md text-[11px] sm:text-[11.5px] flex items-center gap-1 sm:gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            canvasViewMode === "home"
              ? "bg-[var(--studio-surface-elevated)] text-[var(--studio-black)] font-semibold shadow-2xs"
              : "text-[var(--studio-muted)] hover:text-[var(--studio-black)] font-medium"
          }`}
        >
          <Home className="w-3.5 h-3.5 shrink-0" />
          <span>Accueil</span>
        </button>

        <button
          type="button"
          onClick={onSelectCollection}
          aria-pressed={canvasViewMode === "collection" && !activeCategorySlug}
          className={`h-6.5 px-2 sm:px-2.5 rounded-md text-[11px] sm:text-[11.5px] flex items-center gap-1 sm:gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            canvasViewMode === "collection" && !activeCategorySlug
              ? "bg-[var(--studio-surface-elevated)] text-[var(--studio-black)] font-semibold shadow-2xs"
              : "text-[var(--studio-muted)] hover:text-[var(--studio-black)] font-medium"
          }`}
        >
          <Layers className="w-3.5 h-3.5 shrink-0" />
          <span>Catalogue</span>
        </button>
      </div>

      {customPages.length > 0 && onSelectCustomPage && (
        <div className="flex items-center gap-1 shrink-0">
          <FileText className="w-3.5 h-3.5 text-[var(--studio-muted)] shrink-0 hidden lg:block" />
          <select
            aria-label="Sélectionner une page personnalisée"
            value={canvasViewMode === "custom-page" && activeCustomPage ? activeCustomPage.id : ""}
            onChange={(e) => {
              const found = customPages.find((p) => p.id === e.target.value);
              if (found) onSelectCustomPage(found);
              else onSelectHome();
            }}
            className={`${selectBase} max-w-[105px] sm:max-w-[135px] ${
              canvasViewMode === "custom-page" && activeCustomPage ? selectActive : selectIdle
            }`}
          >
            <option value="" className={optionCls}>
              Pages ({customPages.length})
            </option>
            {customPages.map((cp) => (
              <option key={cp.id} value={cp.id} className={optionCls}>
                {cp.title}
              </option>
            ))}
          </select>
        </div>
      )}

      {allCategories.length > 0 && (
        <div className="flex items-center gap-1 shrink-0">
          <FolderOpen className="w-3.5 h-3.5 text-[var(--studio-muted)] shrink-0 hidden lg:block" />
          <select
            aria-label="Sélectionner un rayon à prévisualiser"
            value={canvasViewMode === "category" && activeCategorySlug ? activeCategorySlug : ""}
            onChange={(e) => onSelectCategorySlug(e.target.value || null)}
            className={`${selectBase} max-w-[105px] sm:max-w-[160px] ${
              canvasViewMode === "category" && activeCategorySlug ? selectActive : selectIdle
            }`}
          >
            <option value="" className={optionCls}>
              Rayons ({allCategories.length})
            </option>
            {allCategories.map((cat) => (
              <option key={cat.id} value={cat.slug} className={optionCls}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>
      )}
    </div>
  );
};
