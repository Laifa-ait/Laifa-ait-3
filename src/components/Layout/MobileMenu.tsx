import React from "react";
import { useTranslation } from "react-i18next";
import { motion, AnimatePresence } from "motion/react";
import { X, Info, LogOut, Globe } from "lucide-react";
import { useMobileMenu } from "../../hooks/useMobileMenu";
import { useMegaMenu } from "../../context/MegaMenuContext";
import { useUI } from "../../context/UIContext";
import { OlmaLogo } from "../Navbar";
import { MobileUserCard } from "./MobileUserCard";
import { MobileMenuQuickActions } from "./MobileMenuQuickActions";
import { MobileMenuServices } from "./MobileMenuServices";
import { MobileCategoriesAccordion } from "./MobileCategoriesAccordion";
import { AboutOlmaModal } from "./AboutOlmaModal";

export const MobileMenu: React.FC = () => {
  const { t, i18n } = useTranslation();
  const {
    currentUser,
    userProfile,
    isMobileMenuOpen,
    isAboutOpen,
    setIsAboutOpen,
    aboutText,
    isLoadingAbout,
    fetchAboutText,
    closeMenu,
    handleNav,
    handleLanguageToggle,
    logout,
  } = useMobileMenu();
  const { categoriesData } = useMegaMenu();
  const { setIsCartOpen, setIsWishlistOpen } = useUI();

  const isRtl = i18n.dir() === "rtl" || i18n.language === "ar";

  return (
    <>
      <AnimatePresence>
        {isMobileMenuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeMenu}
              className="fixed inset-0 bg-[#1F2937]/40 backdrop-blur-xs z-[280]"
            />
            <motion.div
              initial={{ x: isRtl ? "-100%" : "100%" }}
              animate={{ x: 0 }}
              exit={{ x: isRtl ? "-100%" : "100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 280 }}
              className={`fixed top-0 bottom-0 ${
                isRtl
                  ? "start-0 rounded-e-2xl border-e"
                  : "end-0 rounded-s-2xl border-s"
              } w-[88vw] max-w-[368px] bg-[#F6F8FB] z-[290] shadow-xl flex flex-col overflow-hidden border-[#E5E9F0]`}
            >
              {/* Drawer Header */}
              <div className="flex items-center justify-between px-4 py-3 relative z-10 border-b border-[#E5E9F0] bg-white">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-[#FFF1F3] text-[#D91E49] flex items-center justify-center border border-[#FECDD3]">
                    <OlmaLogo className="w-5 h-5" />
                  </div>
                  <div className="flex flex-col">
                    <h2 className="text-sm font-display font-bold text-[#1F2937] tracking-tight leading-none">
                      {t("mobile_menu.header_title", "Menu Principal")}
                    </h2>
                    <span className="text-[10px] font-medium text-[#64748B] mt-0.5">
                      Olmart · 69 Wilayas
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={closeMenu}
                  aria-label={t("mobile_menu.close_aria", "Fermer le menu")}
                  className="w-8 h-8 rounded-xl flex items-center justify-center text-[#475569] hover:text-[#D91E49] hover:bg-[#FFF1F3] cursor-pointer transition-colors border border-[#E5E9F0] bg-white"
                >
                  <X className="w-4 h-4 stroke-[2]" />
                </button>
              </div>

              {/* Scrollable Content */}
              <div className="flex-1 overflow-y-auto px-3.5 py-3.5 space-y-3.5 scrollbar-hide relative z-10">
                <MobileUserCard
                  currentUser={currentUser}
                  userProfile={userProfile}
                  onNavigate={handleNav}
                />

                <MobileMenuQuickActions
                  onNavigate={handleNav}
                  onClose={closeMenu}
                  onOpenCart={() => setIsCartOpen(true)}
                  onOpenWishlist={() => setIsWishlistOpen(true)}
                />

                <MobileMenuServices onNavigate={handleNav} />

                {/* Language Switcher */}
                <button
                  type="button"
                  onClick={handleLanguageToggle}
                  className="w-full flex items-center justify-between p-2.5 rounded-xl bg-white hover:bg-[#F0F2F6] border border-[#E5E9F0] shadow-[0_1px_3px_rgba(31,41,55,0.04)] transition-colors cursor-pointer text-start"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-7.5 h-7.5 rounded-lg bg-[#F0F2F6] border border-[#E5E9F0] flex items-center justify-center text-[#1F2937]">
                      <Globe className="w-4 h-4 stroke-[1.8]" />
                    </div>
                    <span className="text-xs font-semibold text-[#1F2937]">
                      {t("mobile_menu.display_language", "Langue d'affichage")}
                    </span>
                  </div>
                  <span className="uppercase text-[11px] font-bold text-[#D91E49] bg-[#FFF1F3] border border-[#FECDD3] px-2 py-0.5 rounded-md">
                    {(i18n.language || "FR").split("-")[0]}
                  </span>
                </button>

                <MobileCategoriesAccordion
                  categories={categoriesData}
                  onNavigate={handleNav}
                />
              </div>

              {/* Drawer Footer */}
              <div className="p-3 bg-white border-t border-[#E5E9F0] shrink-0 space-y-2 z-20 pb-safe">
                <button
                  type="button"
                  onClick={fetchAboutText}
                  className="w-full flex items-center justify-center gap-2 py-2 px-3 bg-[#F0F2F6] hover:bg-[#E8ECF2] rounded-xl text-[#1F2937] font-semibold text-xs transition-colors border border-[#E5E9F0] cursor-pointer"
                >
                  <Info className="w-4 h-4 text-[#475569]" />
                  <span>{t("mobile_menu.about_olmart", "À propos d'Olmart")}</span>
                </button>

                {currentUser && (
                  <button
                    type="button"
                    onClick={() => {
                      logout();
                      closeMenu();
                    }}
                    className="w-full flex items-center justify-center gap-2 py-2 px-4 bg-[#FFF1F3] hover:bg-[#FEE4E8] text-[#D91E49] font-bold text-xs rounded-xl transition-colors border border-[#FECDD3] cursor-pointer active:scale-[0.98]"
                  >
                    <LogOut className="w-4 h-4 stroke-[2.2]" />
                    <span>{t("mobile_menu.logout_btn", "Se déconnecter")}</span>
                  </button>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <AboutOlmaModal
        isOpen={isAboutOpen}
        onClose={() => setIsAboutOpen(false)}
        isLoading={isLoadingAbout}
        text={aboutText}
      />
    </>
  );
};
