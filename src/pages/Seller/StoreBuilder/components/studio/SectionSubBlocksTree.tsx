import React from "react";
import {
  Plus, Copy, Trash2, Sparkles, Grid, HelpCircle, MoveUp, MoveDown,
} from "lucide-react";
import {
  CustomPageSection, PromoSlide, CategoryItem, CuratedCollectionItem, FaqItem,
} from "../../../../../domains/seller/customPage.types";
import { Product } from "../../../../../domains/product/product.types";
import { useStudioStore } from "../../store/useStudioStore";
import { SectionStaticSubBlocks } from "./SectionStaticSubBlocks";

interface SectionSubBlocksTreeProps {
  sec: CustomPageSection;
  products?: Product[];
  onSelectSection: (id: string) => void;
  onUpdateSection?: (id: string, updatedData: Partial<CustomPageSection>) => void;
}

const EXPANDABLE_SECTION_TYPES = new Set([
  "hero_banner", "promo_carousel", "featured_categories", "curated_collections",
  "featured_products", "new_arrivals", "best_sellers", "product_grid",
  "brand_story", "showcase_video", "lookbook_hotspots", "editorial_mosaic", "verified_reviews", "delivery_info",
  "return_policy", "faq_accordion", "contact_footer", "kinetic_marquee",
]);

export function hasExpandableSubBlocks(sectionType: string): boolean {
  return EXPANDABLE_SECTION_TYPES.has(sectionType);
}

function swapItems<T>(list: T[], from: number, to: number): T[] {
  const next = [...list];
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  return next;
}

export const SectionSubBlocksTree: React.FC<SectionSubBlocksTreeProps> = ({
  sec, products = [], onSelectSection, onUpdateSection,
}) => {
  const selectedSectionId = useStudioStore((s) => s.selectedSectionId);
  const selectedSubElement = useStudioStore((s) => s.selectedSubElement);
  const selectSection = useStudioStore((s) => s.selectSection);
  const setActiveInspectorTab = useStudioStore((s) => s.setActiveInspectorTab);
  const hoverElement = useStudioStore((s) => s.hoverElement);
  const settings = (sec.settings || {}) as Record<string, unknown>;

  const focusSubBlock = (subKey: string, e: React.MouseEvent) => {
    e.stopPropagation();
    window.dispatchEvent(new CustomEvent("studio:navigate-page", { detail: { viewMode: "home" } }));
    onSelectSection(sec.id);
    setActiveInspectorTab("content");
    selectSection(sec.id, subKey);
    setTimeout(() => {
      document.getElementById(`studio-section-${sec.id}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 30);
  };

  const patchSettings = (patch: Record<string, unknown>) => {
    onUpdateSection?.(sec.id, { settings: { ...settings, ...patch } });
  };

  const treeContainerClass = "mt-1.5 ms-3 ps-2.5 border-s border-slate-200 space-y-0.5";

  if (sec.type === "promo_carousel") {
    const slides = Array.isArray(settings.slides) ? (settings.slides as PromoSlide[]) : [];
    return (
      <div className={treeContainerClass} onClick={(e) => e.stopPropagation()}>
        {slides.map((slide, idx) => {
          const isAct = selectedSectionId === sec.id && selectedSubElement === `slide-${idx}`;
          return (
            <div
              key={slide.id || idx}
              onClick={(e) => focusSubBlock(`slide-${idx}`, e)}
              className={`group/sub flex items-center justify-between gap-1 px-2 py-1 rounded-md text-[11.5px] cursor-pointer transition-colors ${
                isAct ? "bg-slate-900 text-white font-medium" : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <span className="flex items-center gap-1.5 truncate">
                <Sparkles className="w-3 h-3 shrink-0 opacity-75" />
                <span className="truncate">Slide {idx + 1}{slide.title ? ` · ${slide.title}` : ""}</span>
              </span>
              {onUpdateSection && (
                <span className="flex items-center gap-0.5 shrink-0 opacity-0 group-hover/sub:opacity-100 focus-within:opacity-100" onClick={(e) => e.stopPropagation()}>
                  <button type="button" title="Monter" disabled={idx === 0} onClick={() => patchSettings({ slides: swapItems(slides, idx, idx - 1) })} className="p-1 rounded hover:bg-black/10 disabled:opacity-30 cursor-pointer"><MoveUp className="w-3 h-3" /></button>
                  <button type="button" title="Descendre" disabled={idx === slides.length - 1} onClick={() => patchSettings({ slides: swapItems(slides, idx, idx + 1) })} className="p-1 rounded hover:bg-black/10 disabled:opacity-30 cursor-pointer"><MoveDown className="w-3 h-3" /></button>
                  <button type="button" title={slides.length >= 12 ? "Maximum 12 slides atteint" : "Dupliquer"} disabled={slides.length >= 12} onClick={() => { if (slides.length >= 12) return; const next = [...slides]; next.splice(idx + 1, 0, { ...slide, id: `slide_${Date.now()}` }); patchSettings({ slides: next }); }} className="p-1 rounded hover:bg-black/10 disabled:opacity-30 cursor-pointer"><Copy className="w-3 h-3" /></button>
                  <button type="button" title="Supprimer" onClick={() => patchSettings({ slides: slides.filter((_, i) => i !== idx) })} className="p-1 rounded hover:bg-rose-500/20 cursor-pointer"><Trash2 className="w-3 h-3" /></button>
                </span>
              )}
            </div>
          );
        })}
        {onUpdateSection && slides.length < 12 && (
          <button
            type="button"
            onClick={(e) => {
              const newIdx = slides.length;
              patchSettings({
                slides: [
                  ...slides,
                  {
                    id: `slide_${Date.now()}`,
                    imageUrl: products[0]?.images?.[0] || "",
                    badge: `OFFRE #${newIdx + 1}`,
                    title: `Offre Spéciale #${newIdx + 1}`,
                    subtitle: "Découvrez notre sélection en promotion.",
                    ctaText: "Découvrir l'offre",
                    link: "#catalog",
                  },
                ],
              });
              focusSubBlock(`slide-${newIdx}`, e);
            }}
            className="w-full flex items-center gap-1.5 px-2 py-1 rounded-md text-[11px] font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <Plus className="w-3 h-3" />
            <span>Ajouter une slide</span>
          </button>
        )}
      </div>
    );
  }

  if (sec.type === "featured_categories" || sec.type === "curated_collections") {
    const isCat = sec.type === "featured_categories";
    const keyName = isCat ? "categories" : "collections";
    const items = isCat
      ? (Array.isArray(settings.categories) ? (settings.categories as CategoryItem[]) : [])
      : (Array.isArray(settings.collections) ? (settings.collections as CuratedCollectionItem[]) : []);
    return (
      <div className={treeContainerClass} onClick={(e) => e.stopPropagation()}>
        {items.map((item, idx) => {
          const isAct = selectedSectionId === sec.id && (selectedSubElement === `cat-${idx}` || selectedSubElement === `category-items:${idx}`);
          return (
            <div
              key={item.id || idx}
              onClick={(e) => focusSubBlock(`cat-${idx}`, e)}
              className={`group/sub flex items-center justify-between gap-1 px-2 py-1 rounded-md text-[11.5px] cursor-pointer transition-colors ${
                isAct ? "bg-slate-900 text-white font-medium" : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <span className="flex items-center gap-1.5 truncate">
                <Grid className="w-3 h-3 shrink-0 opacity-75" />
                <span className="truncate">{"name" in item ? item.name : item.title || `Catégorie #${idx + 1}`}</span>
              </span>
              {onUpdateSection && (
                <span className="flex items-center gap-0.5 shrink-0 opacity-0 group-hover/sub:opacity-100 focus-within:opacity-100" onClick={(e) => e.stopPropagation()}>
                  <button type="button" title="Monter" disabled={idx === 0} onClick={() => patchSettings({ [keyName]: swapItems(items as unknown[], idx, idx - 1) })} className="p-1 rounded hover:bg-black/10 disabled:opacity-30 cursor-pointer"><MoveUp className="w-3 h-3" /></button>
                  <button type="button" title="Descendre" disabled={idx === items.length - 1} onClick={() => patchSettings({ [keyName]: swapItems(items as unknown[], idx, idx + 1) })} className="p-1 rounded hover:bg-black/10 disabled:opacity-30 cursor-pointer"><MoveDown className="w-3 h-3" /></button>
                  <button type="button" title="Supprimer" onClick={() => patchSettings({ [keyName]: items.filter((_, i) => i !== idx) })} className="p-1 rounded hover:bg-rose-500/20 cursor-pointer"><Trash2 className="w-3 h-3" /></button>
                </span>
              )}
            </div>
          );
        })}
        {onUpdateSection && items.length < (isCat ? 24 : 16) && (
          <button
            type="button"
            onClick={(e) => {
              const newIdx = items.length;
              patchSettings(
                isCat
                  ? { categories: [...(items as CategoryItem[]), { id: `cat_${Date.now()}`, name: `Rayon #${newIdx + 1}`, slug: `rayon-${newIdx + 1}`, imageUrl: products[0]?.images?.[0] || "" }] }
                  : { collections: [...(items as CuratedCollectionItem[]), { id: `col_${Date.now()}`, title: `Collection #${newIdx + 1}`, imageUrl: products[0]?.images?.[0] || "", productIds: [] }] }
              );
              focusSubBlock(`cat-${newIdx}`, e);
            }}
            className="w-full flex items-center gap-1.5 px-2 py-1 rounded-md text-[11px] font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <Plus className="w-3 h-3" />
            <span>{isCat ? "Ajouter une catégorie" : "Ajouter une collection"}</span>
          </button>
        )}
      </div>
    );
  }

  if (sec.type === "faq_accordion") {
    const items = Array.isArray(settings.items) ? (settings.items as FaqItem[]) : [];
    return (
      <div className={treeContainerClass} onClick={(e) => e.stopPropagation()}>
        {items.map((faq, idx) => {
          const isAct = selectedSectionId === sec.id && selectedSubElement === `faq-${idx}`;
          return (
            <div
              key={idx}
              onClick={(e) => focusSubBlock(`faq-${idx}`, e)}
              className={`group/sub flex items-center justify-between gap-1 px-2 py-1 rounded-md text-[11.5px] cursor-pointer transition-colors ${
                isAct ? "bg-slate-900 text-white font-medium" : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <span className="flex items-center gap-1.5 truncate">
                <HelpCircle className="w-3 h-3 shrink-0 opacity-75" />
                <span className="truncate">{faq.question || `Question #${idx + 1}`}</span>
              </span>
              {onUpdateSection && (
                <span className="flex items-center gap-0.5 shrink-0 opacity-0 group-hover/sub:opacity-100 focus-within:opacity-100" onClick={(e) => e.stopPropagation()}>
                  <button type="button" title="Monter" disabled={idx === 0} onClick={() => patchSettings({ items: swapItems(items, idx, idx - 1) })} className="p-1 rounded hover:bg-black/10 disabled:opacity-30 cursor-pointer"><MoveUp className="w-3 h-3" /></button>
                  <button type="button" title="Descendre" disabled={idx === items.length - 1} onClick={() => patchSettings({ items: swapItems(items, idx, idx + 1) })} className="p-1 rounded hover:bg-black/10 disabled:opacity-30 cursor-pointer"><MoveDown className="w-3 h-3" /></button>
                  <button type="button" title="Supprimer" onClick={() => patchSettings({ items: items.filter((_, i) => i !== idx) })} className="p-1 rounded hover:bg-rose-500/20 cursor-pointer"><Trash2 className="w-3 h-3" /></button>
                </span>
              )}
            </div>
          );
        })}
        {onUpdateSection && items.length < 24 && (
          <button
            type="button"
            onClick={(e) => {
              const newIdx = items.length;
              patchSettings({ items: [...items, { question: `Question #${newIdx + 1} ?`, answer: "Votre réponse détaillée ici." }] });
              focusSubBlock(`faq-${newIdx}`, e);
            }}
            className="w-full flex items-center gap-1.5 px-2 py-1 rounded-md text-[11px] font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <Plus className="w-3 h-3" />
            <span>Ajouter une question</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <SectionStaticSubBlocks
      sec={sec}
      selectedSectionId={selectedSectionId}
      selectedSubElement={selectedSubElement}
      onHoverSubBlock={(subKey) => hoverElement(sec.id, subKey)}
      onFocusSubBlock={focusSubBlock}
    />
  );
};
