import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { X, Scale, Trash2, Plus, ArrowRight, ChevronUp, ChevronDown, Sparkles } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { useComparatorStore } from "../../store/useComparatorStore";
import { formatPrice } from "../../utils/format";

export const ComparatorDrawer: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { products, removeProduct, clear } = useComparatorStore();
  const [isMinimized, setIsMinimized] = useState(false);

  if (products.length === 0) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ y: 100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 100, opacity: 0 }}
        transition={{ type: "spring", stiffness: 350, damping: 28 }}
        className="fixed bottom-[4.75rem] md:bottom-5 inset-x-2 sm:inset-x-4 max-w-4xl mx-auto z-[95] pointer-events-auto"
      >
        <div className="bg-white/95 backdrop-blur-xl border border-[#E5E2DC] text-[#141414] shadow-[0_16px_40px_rgba(20,20,20,0.14)] rounded-2xl p-2.5 sm:p-3.5 transition-all">
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#F1EFEA] text-xs font-medium">
            <div className="flex items-center gap-2">
              <span className="font-bold text-[#141414] flex items-center gap-1.5">
                <Scale className="w-4 h-4 text-[#9F1239]" />
                {t("comparator_pro_title", "Comparateur Pro")}
              </span>
              <span className="bg-[#FFF1F2] text-[#9F1239] text-[10px] font-extrabold px-2.5 py-0.5 rounded-full border border-[#FECDD3] tabular-nums">
                {products.length} / 4
              </span>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setIsMinimized(!isMinimized)}
                className="p-1 hover:bg-[#F7F6F4] rounded-lg text-[#57534E] hover:text-[#141414] transition-colors cursor-pointer bg-transparent border-none"
                title={isMinimized ? "Agrandir" : "Réduire"}
              >
                {isMinimized ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={clear}
                className="p-1 hover:bg-[#FFF1F2] text-[#78716C] hover:text-[#9F1239] rounded-lg transition-colors ms-1 cursor-pointer bg-transparent border-none"
                title={t("comparator_clear", "Vider la liste")}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {!isMinimized && (
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-0.5">
              <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar pt-2.5 pb-1 px-1">
                <AnimatePresence mode="popLayout">
                  {products.map((p) => (
                    <motion.div
                      key={p.id}
                      layout
                      initial={{ scale: 0.85, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.85, opacity: 0 }}
                      onClick={() => navigate(`/product/${p.id}`)}
                      className="group relative flex items-center gap-2 bg-[#F7F6F4] border border-[#E5E2DC] p-1.5 pe-3 rounded-2xl shrink-0 hover:border-[#9F1239] hover:bg-[#FFF1F2]/50 transition-all cursor-pointer"
                    >
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeProduct(p.id);
                        }}
                        className="absolute -top-2 -right-1.5 w-5 h-5 bg-[#9F1239] text-white rounded-full flex items-center justify-center hover:bg-[#881337] shadow-md transition-transform hover:scale-110 z-10 cursor-pointer border-none"
                        title="Supprimer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                      <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg overflow-hidden bg-white border border-[#E5E2DC] shrink-0 p-0.5">
                        <img loading="lazy" decoding="async" src={p.image} alt={p.name} className="w-full h-full object-contain" />
                      </div>
                      <div className="min-w-0 max-w-[85px] sm:max-w-[110px]">
                        <p className="text-[11px] font-semibold text-[#141414] truncate">{p.name}</p>
                        <p className="text-[10px] font-extrabold text-[#9F1239] tabular-nums">{formatPrice(p.price)}</p>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>

                {products.length < 4 && (
                  <button
                    type="button"
                    onClick={() => navigate("/shop")}
                    className="flex items-center gap-1.5 h-12 px-3 border border-dashed border-[#CFCAC0] hover:border-[#9F1239] hover:bg-[#FFF1F2]/60 rounded-2xl text-[#57534E] hover:text-[#9F1239] text-xs font-medium transition-all shrink-0 cursor-pointer bg-transparent"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{t("Ajouter", "Ajouter")}</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#F1EFEA]">
                <button
                  type="button"
                  onClick={() => navigate("/compare")}
                  disabled={products.length < 2}
                  className="w-full sm:w-auto flex items-center justify-center gap-2 bg-[#9F1239] hover:bg-[#881337] text-white px-5 py-2.5 rounded-xl font-bold text-xs shadow-sm transition-all disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer border-none"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{t("comparator_launch", "Lancer la Comparaison")} ({products.length})</span>
                  <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
                </button>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </AnimatePresence>
  );
};
