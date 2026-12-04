import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { X, Ruler, Globe, Compass, Info } from "lucide-react";
import {
  SizeGuideStandard,
  SizeGuideCategory,
  detectInitialSizeCategory,
} from "./sizeGuideData";
import { SizeGuideTable } from "./SizeGuideTable";

export interface ProductSizeGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  productCategory?: string;
  productSubcategory?: string;
  productGender?: string;
}

export const ProductSizeGuideModal: React.FC<ProductSizeGuideModalProps> = ({
  isOpen,
  onClose,
  productCategory,
  productSubcategory,
  productGender,
}) => {
  const { t } = useTranslation();
  const [standard, setStandard] = useState<SizeGuideStandard>("europe");
  const [category, setCategory] = useState<SizeGuideCategory>(() =>
    detectInitialSizeCategory(productCategory, productSubcategory, productGender)
  );
  const [selectedRow, setSelectedRow] = useState<number | null>(null);

  useEffect(() => {
    if (isOpen) {
      setCategory(
        detectInitialSizeCategory(productCategory, productSubcategory, productGender)
      );
      setSelectedRow(null);
    }
  }, [isOpen, productCategory, productSubcategory, productGender]);

  useEffect(() => {
    setSelectedRow(null);
  }, [standard, category]);

  // Strict scroll lock on both mobile (touch) and desktop while modal is open
  useEffect(() => {
    if (!isOpen) return;

    const scrollY = window.scrollY;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    const prevBodyPosition = document.body.style.position;
    const prevBodyTop = document.body.style.top;
    const prevBodyWidth = document.body.style.width;
    const prevBodyOverscroll = document.body.style.overscrollBehavior;

    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    document.body.style.position = "fixed";
    document.body.style.top = `-${scrollY}px`;
    document.body.style.width = "100%";
    document.body.style.overscrollBehavior = "none";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
      document.body.style.position = prevBodyPosition;
      document.body.style.top = prevBodyTop;
      document.body.style.width = prevBodyWidth;
      document.body.style.overscrollBehavior = prevBodyOverscroll;
      window.scrollTo(0, scrollY);
    };
  }, [isOpen, onClose]);

  if (!isOpen || typeof document === "undefined") return null;

  const modalContent = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Guide des tailles"
      className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center sm:p-4 bg-[#141414]/75 backdrop-blur-sm touch-none overscroll-none"
      onClick={onClose}
    >
      <div
        className="bg-[#FAF8F5] border border-[#E7E3DC] rounded-t-3xl sm:rounded-3xl max-w-2xl w-full max-h-[88vh] flex flex-col shadow-2xl overflow-hidden touch-auto animate-in slide-in-from-bottom-6 sm:zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Obsidian Editorial Header */}
        <div className="bg-[#141414] text-white px-5 py-4 sm:px-6 sm:py-5 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#9F1239] flex items-center justify-center shrink-0 shadow-sm">
              <Ruler className="w-4.5 h-4.5 text-white" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base sm:text-lg font-extrabold tracking-tight truncate">
                {t("product.details.size_guide", {
                  defaultValue: "Guide des tailles",
                })}
              </h3>
              <p className="text-[11px] text-white/65 truncate">
                {standard === "europe"
                  ? "Norme Européenne EN 13402 · FR / EU / UK / US"
                  : "Norme Chinoise réelle GB/T 1335 & GB/T 3293 (mm)"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t("common.close", { defaultValue: "Fermer" })}
            className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer transition-colors shrink-0 border border-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Standard Switcher + Category Tabs */}
        <div className="bg-white border-b border-[#E7E3DC] px-4 sm:px-6 pt-3.5 pb-2.5 space-y-3 shrink-0">
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#FAF8F5] border border-[#E7E3DC]">
            <button
              type="button"
              onClick={() => setStandard("europe")}
              className={`h-9 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                standard === "europe"
                  ? "bg-[#141414] text-white shadow-xs"
                  : "text-[#63605B] hover:text-[#141414]"
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              <span>Guide Européen (EU)</span>
            </button>
            <button
              type="button"
              onClick={() => setStandard("china")}
              className={`h-9 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                standard === "china"
                  ? "bg-[#9F1239] text-white shadow-xs"
                  : "text-[#63605B] hover:text-[#141414]"
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Équivalence Chine (CN)</span>
            </button>
          </div>

          <div className="flex items-center gap-5 border-t border-[#F0EDE7] pt-2">
            {(
              [
                { id: "women", label: "Femme" },
                { id: "men", label: "Homme" },
                { id: "shoes", label: "Chaussures" },
              ] as const
            ).map((tab) => {
              const active = category === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCategory(tab.id)}
                  className={`pb-1.5 text-xs font-bold transition-colors relative cursor-pointer border-none bg-transparent ${
                    active ? "text-[#141414]" : "text-[#8C8881] hover:text-[#141414]"
                  }`}
                >
                  {tab.label}
                  {active && (
                    <span className="absolute bottom-0 inset-x-0 h-[2px] rounded-full bg-[#9F1239]" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Content (Contained — never leaks scroll to page behind) */}
        <div className="overflow-y-auto overscroll-contain px-4 sm:px-6 py-4 space-y-4">
          <SizeGuideTable
            standard={standard}
            category={category}
            selectedRow={selectedRow}
            onSelectRow={setSelectedRow}
          />

          <div className="bg-[#FFF1F2] border border-[#FECDD3] p-3.5 rounded-2xl flex items-start gap-2.5 text-xs text-[#141414] leading-relaxed">
            <Info className="w-4 h-4 text-[#9F1239] shrink-0 mt-0.5" />
            <div>
              {standard === "china" && category !== "shoes" && (
                <p>
                  <strong className="text-[#9F1239]">Norme chinoise GB/T 1335 :</strong>{" "}
                  l’étiquette indique <strong>Hauteur / Poitrine (cm)</strong> (ex.{" "}
                  <span className="font-mono font-bold">170/92A</span> = 170 cm / 92 cm de
                  poitrine, coupe standard A). Les coupes chinoises taillent en moyenne{" "}
                  <strong>1 taille plus petit</strong> que les standards EU/Turquie.
                </p>
              )}
              {standard === "china" && category === "shoes" && (
                <p>
                  <strong className="text-[#9F1239]">Pointures chinoises GB/T 3293 :</strong>{" "}
                  la norme CN officielle correspond à la longueur du pied en{" "}
                  <strong>millimètres</strong> (ex.{" "}
                  <span className="font-mono font-bold">260 mm</span> = 26 cm). Mesurez
                  votre pied du talon au gros orteil ; si votre pied est large, prenez +1
                  pointure CN.
                </p>
              )}
              {standard === "europe" && category !== "shoes" && (
                <p>
                  <strong className="text-[#9F1239]">Standard Européen & Turquie :</strong>{" "}
                  les vêtements européens et turcs correspondent aux coupes classiques en
                  Algérie. Entre deux tailles, privilégiez la taille supérieure pour plus
                  d’aisance.
                </p>
              )}
              {standard === "europe" && category === "shoes" && (
                <p>
                  <strong className="text-[#9F1239]">Comment mesurer votre pied :</strong>{" "}
                  placez le talon contre un mur sur une feuille, tracez la pointe du plus
                  long orteil et mesurez en cm. Ajoutez 0,5 cm pour les sneakers.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
};
