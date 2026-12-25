import React, { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { motion, AnimatePresence } from "motion/react";
import { ChevronRight, Box, ArrowUpRight } from "lucide-react";
import { CATEGORY_ICONS } from "../../constants";
import { getCategoryTranslation } from "../../utils/translations";
import { resolveCanonicalCategoryKey } from "../../utils/categoryCanonical";
import { CategoryIcons8Logo } from "../common/CategoryIcons8Logo";

interface CategoryLink {
  name: string;
}

interface CategorySection {
  name: string;
  links?: CategoryLink[];
}

interface CategoryItem {
  id: string;
  name: string;
  sections?: CategorySection[];
}

interface MobileCategoriesAccordionProps {
  categories: CategoryItem[];
  onNavigate: (path: string) => void;
}

export const MobileCategoriesAccordion: React.FC<MobileCategoriesAccordionProps> = ({
  categories,
  onNavigate,
}) => {
  const { t } = useTranslation();
  const [expandedCat, setExpandedCat] = useState<string | null>(null);
  const [expandedSub, setExpandedSub] = useState<string | null>(null);

  const canonicalCategories = useMemo<CategoryItem[]>(() => {
    const byCanonical = new Map<string, CategoryItem>();
    for (const raw of categories || []) {
      const canonicalName = resolveCanonicalCategoryKey(raw.name || raw.id);
      if (!canonicalName) continue;
      const existing = byCanonical.get(canonicalName);
      if (!existing) {
        byCanonical.set(canonicalName, {
          id: canonicalName,
          name: canonicalName,
          sections: Array.isArray(raw.sections) ? [...raw.sections] : [],
        });
      } else if (Array.isArray(raw.sections) && raw.sections.length > 0) {
        const seenSec = new Set((existing.sections || []).map((s) => s.name.toLowerCase()));
        for (const sec of raw.sections) {
          if (!seenSec.has(sec.name.toLowerCase())) {
            existing.sections = [...(existing.sections || []), sec];
            seenSec.add(sec.name.toLowerCase());
          }
        }
      }
    }
    return Array.from(byCanonical.values());
  }, [categories]);

  const toggleSub = (subKey: string) => {
    setExpandedSub((prev) => (prev === subKey ? null : subKey));
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between px-1">
        <h4 className="text-[11px] font-bold text-[#475569]">
          {t("nav.sections.categories", "Toutes les catégories")}
        </h4>
        <span className="text-[10px] font-mono tabular-nums text-[#64748B]">
          {canonicalCategories.length}
        </span>
      </div>

      <div className="flex flex-col space-y-1.5">
        {canonicalCategories.map((cat) => {
          const IconComponent = CATEGORY_ICONS[cat.name] || Box;
          const isExpanded = expandedCat === cat.id;
          const hasSections = Array.isArray(cat.sections) && cat.sections.length > 0;

          return (
            <div
              key={cat.id}
              className="bg-white rounded-xl shadow-[0_1px_2px_rgba(31,41,55,0.03)] border border-[#E5E9F0] overflow-hidden"
            >
              <button
                type="button"
                onClick={() => {
                  if (!hasSections) {
                    onNavigate(`/shop?category=${encodeURIComponent(cat.name)}`);
                    return;
                  }
                  setExpandedCat(isExpanded ? null : cat.id);
                }}
                aria-expanded={hasSections ? isExpanded : undefined}
                className="w-full flex items-center justify-between p-2.5 bg-transparent border-none cursor-pointer hover:bg-[#F6F8FB] group transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="p-1.5 rounded-lg bg-[#F0F2F6] group-hover:bg-[#FFF1F3] transition-colors border border-[#E5E9F0] group-hover:border-[#FECDD3] flex items-center justify-center shrink-0">
                    <CategoryIcons8Logo
                      categoryName={cat.name}
                      categoryId={cat.id}
                      className="w-4.5 h-4.5 object-contain"
                      fallbackIcon={IconComponent}
                    />
                  </div>
                  <span className="font-semibold text-[13px] text-[#1F2937] group-hover:text-[#D91E49] transition-colors truncate">
                    {getCategoryTranslation(cat.name, t)}
                  </span>
                </div>
                {hasSections ? (
                  <ChevronRight
                    className={`w-4 h-4 shrink-0 transition-transform duration-200 text-[#64748B] rtl:rotate-180 ${
                      isExpanded ? "rotate-90 rtl:rotate-90 text-[#D91E49]" : ""
                    }`}
                  />
                ) : (
                  <ArrowUpRight className="w-4 h-4 shrink-0 text-[#64748B] group-hover:text-[#D91E49]" />
                )}
              </button>

              <AnimatePresence>
                {isExpanded && hasSections && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden bg-[#F6F8FB] border-t border-[#E5E9F0]"
                  >
                    <div className="px-2.5 py-2 space-y-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          onNavigate(`/shop?category=${encodeURIComponent(cat.name)}`)
                        }
                        className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-[#FFF1F3] hover:bg-[#D91E49] text-[#D91E49] hover:text-white border border-[#FECDD3] text-xs font-semibold transition-colors cursor-pointer"
                      >
                        <span className="truncate">
                          {t("mobile_menu.view_all_category", "Tout voir")} ·{" "}
                          {getCategoryTranslation(cat.name, t)}
                        </span>
                        <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                      </button>

                      {cat.sections!.map((sec, j) => {
                        const subKey = `${cat.id}-${sec.name}`;
                        const isSubExpanded = expandedSub === subKey;
                        const hasLinks = Array.isArray(sec.links) && sec.links.length > 0;

                        return (
                          <div
                            key={`${subKey}-${j}`}
                            className="rounded-lg overflow-hidden bg-white border border-[#E5E9F0]"
                          >
                            <div className="flex items-center justify-between p-1">
                              <button
                                type="button"
                                onClick={() =>
                                  onNavigate(
                                    `/shop?category=${encodeURIComponent(
                                      cat.name
                                    )}&subcategory=${encodeURIComponent(sec.name)}`
                                  )
                                }
                                className="flex-1 text-start text-xs text-[#1F2937] font-semibold border-none bg-transparent cursor-pointer hover:text-[#D91E49] transition-colors p-1"
                              >
                                {getCategoryTranslation(sec.name, t)}
                              </button>
                              {hasLinks && (
                                <button
                                  type="button"
                                  onClick={() => toggleSub(subKey)}
                                  className="p-1 text-[#64748B] hover:text-[#D91E49] border-none bg-transparent cursor-pointer"
                                  aria-label={t(
                                    "mobile_menu.open_subcategories",
                                    "Ouvrir les sous-rayons"
                                  )}
                                >
                                  <ChevronRight
                                    className={`w-3.5 h-3.5 transition-transform duration-200 rtl:rotate-180 ${
                                      isSubExpanded ? "rotate-90 rtl:rotate-90 text-[#D91E49]" : ""
                                    }`}
                                  />
                                </button>
                              )}
                            </div>

                            {hasLinks && isSubExpanded && (
                              <div className="px-2 pb-2 pt-1.5 flex flex-wrap gap-1 border-t border-[#F0F2F6]">
                                {sec.links!.map((link, k) => (
                                  <button
                                    key={k}
                                    type="button"
                                    onClick={() =>
                                      onNavigate(
                                        `/shop?category=${encodeURIComponent(
                                          cat.name
                                        )}&subcategory=${encodeURIComponent(
                                          sec.name
                                        )}&subsubcategory=${encodeURIComponent(link.name)}`
                                      )
                                    }
                                    className="text-[11px] px-2 py-1 rounded-md bg-[#F0F2F6] hover:bg-[#FFF1F3] text-[#1F2937] hover:text-[#D91E49] font-medium transition-colors border border-[#E5E9F0] hover:border-[#FECDD3] cursor-pointer"
                                  >
                                    {getCategoryTranslation(link.name, t)}
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </div>
  );
};
