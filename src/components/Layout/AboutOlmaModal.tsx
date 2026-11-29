import React from "react";
import { motion, AnimatePresence } from "motion/react";
import { X, Info } from "lucide-react";
import { useTranslation } from "react-i18next";

interface AboutOlmaModalProps {
  isOpen: boolean;
  onClose: () => void;
  isLoading: boolean;
  text: string;
}

export const AboutOlmaModal: React.FC<AboutOlmaModalProps> = ({
  isOpen,
  onClose,
  isLoading,
  text,
}) => {
  const { t } = useTranslation();

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[320] flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#141414]/60 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            className="relative w-full max-w-lg bg-white rounded-2xl p-6 shadow-2xl border border-[#E5E2DC] z-10 max-h-[80vh] overflow-y-auto"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label={t("common.close", "Fermer")}
              className="absolute top-5 end-5 w-8 h-8 flex items-center justify-center bg-[#F7F6F4] text-[#57534E] rounded-full hover:bg-[#EFECE6] hover:text-[#141414] transition-colors border border-[#E5E2DC] cursor-pointer"
            >
              <X className="w-4 h-4 stroke-[2]" />
            </button>
            <div className="mb-4 flex items-center gap-3 pe-8">
              <div className="w-10 h-10 rounded-xl justify-center items-center flex bg-[#FFF1F2] text-[#9F1239] border border-[#FECDD3] shrink-0">
                <Info className="w-5 h-5 stroke-[1.8]" />
              </div>
              <h3 className="font-display font-bold text-xl text-[#141414]">
                {t("mobile_menu.about_olmart", "À propos d'Olmart")}
              </h3>
            </div>
            {isLoading ? (
              <div className="animate-pulse space-y-2.5">
                <div className="h-3.5 bg-[#F1EFEA] rounded w-full" />
                <div className="h-3.5 bg-[#F1EFEA] rounded w-5/6" />
                <div className="h-3.5 bg-[#F1EFEA] rounded w-4/6" />
              </div>
            ) : (
              <div className="prose prose-stone prose-sm font-normal text-sm leading-relaxed text-[#57534E] whitespace-pre-wrap">
                {text}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
