import React, { useState } from "react";
import {
  MoveUp, MoveDown, Eye, EyeOff, GripVertical, Trash2, Copy,
  ChevronRight, ChevronDown, Image as ImageIcon, ShoppingBag,
  BookOpen, Award, Truck, HelpCircle, Layout, Grid, Layers,
  Sparkles, ShieldCheck, Phone, RotateCcw, Lock, Unlock,
} from "lucide-react";
import { CustomPageSection } from "../../../../../domains/seller/customPage.types";
import { Product } from "../../../../../domains/product/product.types";
import { useStudioStore } from "../../store/useStudioStore";
import { SectionSubBlocksTree, hasExpandableSubBlocks } from "./SectionSubBlocksTree";
import { getSectionCompletenessStatus } from "../../hooks/studioSectionMutations";

const DND_MIME_TYPE = "application/x-olmart-section-index";

interface SectionCardProps {
  sec: CustomPageSection;
  idx: number;
  displayOrder?: number;
  totalSections: number;
  disableMoveUp?: boolean;
  disableMoveDown?: boolean;
  isSelected: boolean;
  products?: Product[];
  onSelectSection: (id: string) => void;
  onUpdateSection?: (id: string, updatedData: Partial<CustomPageSection>) => void;
  onReorder: (fromIndex: number, toIndex: number) => void;
  onToggleVisibility: (id: string) => void;
  onRequestDelete: (sec: CustomPageSection) => void;
  onDuplicateSection?: (id: string) => void;
}

const SECTION_TYPE_MAP: Record<string, { icon: React.ComponentType<{ className?: string }>; label: string }> = {
  hero_banner: { icon: ImageIcon, label: "Bannière principale" },
  promo_carousel: { icon: Sparkles, label: "Carrousel promo" },
  featured_categories: { icon: Grid, label: "Catégories" },
  curated_collections: { icon: Layers, label: "Collections" },
  new_arrivals: { icon: Sparkles, label: "Nouveautés" },
  featured_products: { icon: ShoppingBag, label: "Produits vedettes" },
  best_sellers: { icon: Award, label: "Meilleures ventes" },
  product_grid: { icon: ShoppingBag, label: "Catalogue" },
  brand_story: { icon: BookOpen, label: "Notre Histoire" },
  showcase_video: { icon: ImageIcon, label: "Vidéo vitrine" },
  lookbook_hotspots: { icon: Layout, label: "Lookbook" },
  editorial_mosaic: { icon: Grid, label: "Mosaïque" },
  verified_reviews: { icon: ShieldCheck, label: "Avis vérifiés" },
  delivery_info: { icon: Truck, label: "Livraison" },
  return_policy: { icon: RotateCcw, label: "Retours & échanges" },
  faq_accordion: { icon: HelpCircle, label: "Questions FAQ" },
  contact_footer: { icon: Phone, label: "Contact" },
  kinetic_marquee: { icon: Sparkles, label: "Bandeau défilant" },
};

export function getSectionTypeLabel(type: string): string {
  return SECTION_TYPE_MAP[type]?.label || type.replace(/_/g, " ");
}

function resolveSectionThumbnail(settings: Record<string, unknown>): string | undefined {
  const direct = settings.imageUrl || settings.bannerUrl || settings.backgroundImage || settings.posterUrl;
  if (typeof direct === "string" && direct.trim()) return direct;
  const slides = Array.isArray(settings.slides) ? (settings.slides as Array<{ imageUrl?: string }>) : [];
  if (typeof slides[0]?.imageUrl === "string" && slides[0].imageUrl.trim()) return slides[0].imageUrl;
  return undefined;
}

export function resolveDropReorderTarget(fromIdx: number, targetIdx: number, dropPosition: "before" | "after" | null): number {
  if (!dropPosition) return targetIdx;
  const rawInsert = dropPosition === "after" ? targetIdx + 1 : targetIdx;
  return rawInsert > fromIdx ? rawInsert - 1 : rawInsert;
}

export const SectionCard: React.FC<SectionCardProps> = ({
  sec, idx, displayOrder, totalSections, disableMoveUp, disableMoveDown,
  isSelected, products = [], onSelectSection, onUpdateSection, onReorder,
  onToggleVisibility, onRequestDelete, onDuplicateSection,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [dropPosition, setDropPosition] = useState<"before" | "after" | null>(null);
  const canExpand = hasExpandableSubBlocks(sec.type);
  const [isExpanded, setIsExpanded] = useState<boolean>(false);

  const setIsDraggingSection = useStudioStore((s) => s.setIsDraggingSection);
  const hoverElement = useStudioStore((s) => s.hoverElement);
  const clearHover = useStudioStore((s) => s.clearHover);
  const selectSection = useStudioStore((s) => s.selectSection);
  const triggerSectionAction = useStudioStore((s) => s.triggerSectionAction);

  const typeConfig = SECTION_TYPE_MAP[sec.type] || { icon: Layout, label: getSectionTypeLabel(sec.type) };
  const SectionIcon = typeConfig.icon;
  const settings = (sec.settings || {}) as Record<string, unknown>;
  const imageUrl = resolveSectionThumbnail(settings);
  const isLocked = Boolean(settings.isLocked);
  const completeness = getSectionCompletenessStatus(sec, products);
  const cantMoveUp = Boolean(disableMoveUp ?? idx === 0) || isLocked;
  const cantMoveDown = Boolean(disableMoveDown ?? idx === totalSections - 1) || isLocked;

  const handleToggleLock = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onUpdateSection) {
      onUpdateSection(sec.id, { settings: { ...settings, isLocked: !isLocked } as unknown as CustomPageSection["settings"] });
    } else {
      triggerSectionAction(sec.id, "toggle-lock");
    }
  };

  const handleSelectMainSection = () => {
    window.dispatchEvent(new CustomEvent("studio:navigate-page", { detail: { viewMode: "home" } }));
    selectSection(sec.id, null);
    onSelectSection(sec.id);
    setTimeout(() => { document.getElementById(`studio-section-${sec.id}`)?.scrollIntoView({ behavior: "smooth", block: "center" }); }, 30);
  };

  return (
    <article
      data-studio-section-id={sec.id}
      draggable={!isLocked}
      onMouseEnter={() => hoverElement(sec.id)}
      onMouseLeave={() => { clearHover(); setDropPosition(null); }}
      onDragStart={(e) => {
        if (isLocked) { e.preventDefault(); return; }
        setIsDragging(true); setIsDraggingSection(true);
        e.dataTransfer.setData(DND_MIME_TYPE, idx.toString());
        e.dataTransfer.effectAllowed = "move";
      }}
      onDragEnd={() => { setIsDragging(false); setDropPosition(null); setIsDraggingSection(false); }}
      onDragOver={(e) => {
        if (isLocked || !Array.from(e.dataTransfer.types || []).includes(DND_MIME_TYPE)) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
        const rect = e.currentTarget.getBoundingClientRect();
        setDropPosition(e.clientY < rect.top + rect.height / 2 ? "before" : "after");
      }}
      onDragLeave={() => setDropPosition(null)}
      onDrop={(e) => {
        const pos = dropPosition;
        setDropPosition(null); setIsDraggingSection(false);
        if (isLocked) return;
        const raw = e.dataTransfer.getData(DND_MIME_TYPE);
        if (!raw) return;
        e.preventDefault();
        const fromIdx = parseInt(raw, 10);
        if (Number.isNaN(fromIdx)) return;
        const nextIdx = resolveDropReorderTarget(fromIdx, idx, pos);
        if (nextIdx !== fromIdx) onReorder(fromIdx, nextIdx);
      }}
      className={[
        "group relative rounded-lg border px-2 py-1.5 transition-colors select-none",
        isSelected ? "border-[var(--studio-focus)]/40 bg-[var(--studio-highlight-soft)] text-[var(--studio-black)]" : "border-transparent hover:border-[var(--studio-border)] hover:bg-[var(--studio-surface-hover)]",
        !sec.isVisible ? "opacity-60" : "",
        isDragging ? "opacity-30 border-dashed border-[var(--studio-focus)]" : "",
      ].join(" ")}
      onClick={handleSelectMainSection}
    >
      {dropPosition === "before" && <div data-testid="drop-indicator-before" className="pointer-events-none absolute -top-1 start-2 end-2 h-0.5 rounded-full bg-[var(--studio-focus)] z-20" />}
      {dropPosition === "after" && <div data-testid="drop-indicator-after" className="pointer-events-none absolute -bottom-1 start-2 end-2 h-0.5 rounded-full bg-[var(--studio-focus)] z-20" />}

      <div className="flex items-center gap-1.5 min-w-0">
        {canExpand ? (
          <button
            type="button" aria-expanded={isExpanded} title={isExpanded ? "Replier les sous-blocs" : "Déplier les sous-blocs"}
            onClick={(e) => { e.stopPropagation(); setIsExpanded((prev) => !prev); }}
            className="flex h-6 w-6 items-center justify-center rounded text-[var(--studio-muted)] hover:bg-[var(--studio-surface-subtle)] hover:text-[var(--studio-black)] cursor-pointer shrink-0 transition-colors"
          >
            {isExpanded ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5 rtl:rotate-180" />}
          </button>
        ) : <span className="w-2 shrink-0" />}

        <span title={isLocked ? "Section verrouillée" : "Glisser pour réorganiser"} className="hidden md:flex h-5 w-3.5 items-center justify-center text-[var(--studio-muted)] opacity-50 group-hover:opacity-100 cursor-grab active:cursor-grabbing shrink-0">
          <GripVertical className="h-3.5 w-3.5" />
        </span>

        <button
          type="button" aria-pressed={isSelected} onClick={(e) => { e.stopPropagation(); handleSelectMainSection(); }}
          className="flex items-center gap-1.5 min-w-0 flex-1 text-start cursor-pointer"
        >
          <span className={`h-6 w-6 overflow-hidden rounded border shrink-0 flex items-center justify-center ${isSelected ? "border-[var(--studio-focus)]/35 bg-[var(--studio-surface-elevated)] text-[var(--studio-focus)]" : "border-[var(--studio-border)] bg-[var(--studio-surface-subtle)] text-[var(--studio-text)]"}`}>
            {imageUrl ? <img src={imageUrl} alt={sec.title || typeConfig.label} className="h-full w-full object-cover" /> : <SectionIcon className="h-3.5 w-3.5" />}
          </span>
          <span className="min-w-0 flex-1">
            <span className={`truncate text-[12px] block leading-tight ${isSelected ? "font-semibold text-[var(--studio-black)]" : "font-medium text-[var(--studio-black)]"}`}>{sec.title || typeConfig.label}</span>
            <span className="block truncate text-[10.5px] text-[var(--studio-muted)] tabular-nums">
              {displayOrder ?? idx + 1}. {typeConfig.label}
              {isLocked ? " · Verrouillé" : !sec.isVisible ? " · Masquée" : ""}
              {completeness.isEmpty && <span data-testid={`section-empty-badge-${sec.id}`} className="ms-1 text-[var(--studio-amber)] font-semibold">· {completeness.reason}</span>}
            </span>
          </span>
        </button>

        <div className={`flex items-center gap-0.5 shrink-0 transition-opacity ${isSelected || !sec.isVisible ? "opacity-100" : "opacity-100 md:opacity-0 md:group-hover:opacity-100 md:focus-within:opacity-100"}`} onClick={(e) => e.stopPropagation()}>
          <button
            type="button" data-testid={`toggle-visibility-${sec.id}`} aria-label={sec.isVisible ? "Masquer la section" : "Afficher la section"}
            title={sec.isVisible ? "Masquer" : "Afficher"} onClick={(e) => { e.stopPropagation(); onToggleVisibility(sec.id); }}
            className="h-6 w-6 flex items-center justify-center rounded text-[var(--studio-muted)] hover:bg-[var(--studio-surface-elevated)] hover:text-[var(--studio-black)] cursor-pointer"
          >
            {sec.isVisible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5 text-[var(--studio-amber)]" />}
          </button>
          <button type="button" aria-label="Monter la section" title="Monter" disabled={cantMoveUp} onClick={(e) => { e.stopPropagation(); if (!cantMoveUp) onReorder(idx, idx - 1); }} className="h-6 w-6 flex items-center justify-center rounded text-[var(--studio-muted)] hover:bg-[var(--studio-surface-elevated)] hover:text-[var(--studio-black)] disabled:opacity-30 cursor-pointer">
            <MoveUp className="h-3 w-3" />
          </button>
          <button type="button" aria-label="Descendre la section" title="Descendre" disabled={cantMoveDown} onClick={(e) => { e.stopPropagation(); if (!cantMoveDown) onReorder(idx, idx + 1); }} className="h-6 w-6 flex items-center justify-center rounded text-[var(--studio-muted)] hover:bg-[var(--studio-surface-elevated)] hover:text-[var(--studio-black)] disabled:opacity-30 cursor-pointer">
            <MoveDown className="h-3 w-3" />
          </button>
        </div>
      </div>

      {canExpand && isExpanded && <SectionSubBlocksTree sec={sec} products={products} onSelectSection={onSelectSection} onUpdateSection={onUpdateSection} />}

      {isSelected && (
        <div className="mt-1.5 pt-1.5 border-t border-[var(--studio-border)] flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
          <button type="button" data-testid={`lock-section-${sec.id}`} title={isLocked ? "Déverrouiller" : "Verrouiller"} onClick={handleToggleLock} className={`h-6.5 px-2 flex items-center gap-1 rounded text-[11px] font-medium cursor-pointer transition-colors ${isLocked ? "bg-amber-500/15 text-[var(--studio-amber)]" : "text-[var(--studio-muted)] hover:bg-[var(--studio-surface-elevated)] hover:text-[var(--studio-black)]"}`}>
            {isLocked ? <Lock className="h-3 w-3" /> : <Unlock className="h-3 w-3" />}
          </button>
          {onDuplicateSection && (
            <button type="button" title="Dupliquer" aria-label="Dupliquer la section" onClick={(e) => { e.stopPropagation(); onDuplicateSection(sec.id); }} className="h-6.5 px-2 flex items-center rounded text-[var(--studio-muted)] hover:bg-[var(--studio-surface-elevated)] hover:text-[var(--studio-black)] cursor-pointer transition-colors">
              <Copy className="h-3 w-3" />
            </button>
          )}
          <button type="button" disabled={isLocked} data-testid={`delete-section-${sec.id}`} aria-label={isLocked ? "Section verrouillée (suppression désactivée)" : "Supprimer la section"} title={isLocked ? "Section verrouillée" : "Supprimer"} onClick={(e) => { e.stopPropagation(); if (!isLocked) onRequestDelete(sec); }} className="h-6.5 px-2 flex items-center rounded text-[var(--studio-red)] hover:bg-rose-500/10 disabled:opacity-30 cursor-pointer transition-colors">
            <Trash2 className="h-3 w-3" />
          </button>
        </div>
      )}
    </article>
  );
};
