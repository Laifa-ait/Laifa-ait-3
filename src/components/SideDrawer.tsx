import React, { ReactNode, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { X } from "lucide-react";
import { useTranslation } from "react-i18next";

interface SideDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  title: ReactNode;
  icon: ReactNode;
  children: ReactNode;
}

export const SideDrawer: React.FC<SideDrawerProps> = ({ isOpen, onClose, title, icon, children }) => {
  const { t, i18n } = useTranslation();
  const isRtl = i18n.language === "ar" || i18n.language?.startsWith("ar");

  useEffect(() => {
    if (isOpen) {
      document.body.classList.add("no-scroll");
    } else {
      document.body.classList.remove("no-scroll");
    }
    return () => {
      document.body.classList.remove("no-scroll");
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#141414]/55 backdrop-blur-xs z-[240]"
          />
          <motion.div
            initial={{ x: isRtl ? "-100%" : "100%" }}
            animate={{ x: 0 }}
            exit={{ x: isRtl ? "-100%" : "100%" }}
            transition={{ type: "spring", damping: 32, stiffness: 320 }}
            className={`fixed top-0 bottom-0 w-full max-w-md bg-[#F7F6F4] z-[250] shadow-2xl flex flex-col overscroll-contain overflow-hidden ${
              isRtl ? "left-0 border-r border-[#E5E2DC]" : "right-0 border-l border-[#E5E2DC]"
            }`}
            style={{ maxHeight: "100dvh" }}
          >
            <div className="px-5 py-4 sm:px-6 sm:py-5 border-b border-[#E5E2DC] bg-white flex items-center justify-between shrink-0">
              <h3 className="text-base sm:text-lg font-extrabold flex items-center gap-2.5 tracking-tight rtl:tracking-normal text-[#141414]">
                <span className="w-8 h-8 rounded-xl bg-[#FFF1F2] border border-[#FECDD3] text-[#9F1239] flex items-center justify-center shrink-0">
                  {icon}
                </span>
                <span>{title}</span>
              </h3>
              <button
                type="button"
                onClick={onClose}
                aria-label={t("close", "Fermer")}
                title={t("close", "Fermer")}
                className="w-9 h-9 flex items-center justify-center bg-[#F7F6F4] hover:bg-[#141414] rounded-xl text-[#57534E] hover:text-white border border-[#E5E2DC] hover:border-[#141414] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 flex flex-col min-h-0">{children}</div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
