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
              className="fixed inset-0 bg-[#141414]/60 backdrop-blur-xs z-[280]"
            />
            <motion.div
              initial={{ x: isRtl ? "-100%" : "100%" }}
              animate={{ x: 0 }}
              exit={{ x: isRtl ? "-100%" : "100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 280 }}
              className={`fixed top-0 bottom-0 ${
                isRtl
                  ? "left-0 rounded-r-2xl border-r"
                  : "right-0 rounded-l-2xl border-l"
              } w-[86vw] max-w-[368px] bg-[#F7F6F4] z-[290] shadow-2xl flex flex-col overflow-hidden border-[#E5E2DC]`}
            >
              {/* Drawer Header */}
              <div className="flex items-center justify-between px-4.5 pt-4 pb-3.5 relative z-10 border-b border-[#E5E2DC] bg-white">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-[#141414] text-white flex items-center justify-center shadow-2xs border border-[#262626]">
                    <OlmaLogo className="w-5 h-5 text-white" />
                  </div>
                  <div className="flex flex-col">
                    <h2 className="text-sm font-display font-bold text-[#141414] tracking-tight leading-none">
                      {t("mobile_menu.header_title", "Menu Principal")}
                    </h2>
                    <span className="text-[10px] font-medium text-[#78716C] mt-0.5">
                      Olmart · 69 Wilayas
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={closeMenu}
                  aria-label={t("mobile_menu.close_aria", "Fermer le menu")}
                  className="w-8 h-8 rounded-full flex items-center justify-center text-[#57534E] hover:text-[#141414] hover:bg-[#F7F6F4] cursor-pointer transition-colors border border-transparent hover:border-[#E5E2DC] bg-transparent"
                >
                  <X className="w-4.5 h-4.5 stroke-[2]" />
                </button>
              </div>

              {/* Scrollable Content */}
              <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 scrollbar-hide relative z-10">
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
                  className="w-full flex items-center justify-between p-3 rounded-xl bg-white hover:bg-[#FAF9F7] border border-[#E5E2DC] shadow-2xs transition-colors cursor-pointer text-start"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-7.5 h-7.5 rounded-lg bg-[#F7F6F4] border border-[#E5E2DC] flex items-center justify-center text-[#141414]">
                      <Globe className="w-4 h-4 stroke-[1.8]" />
                    </div>
                    <span className="text-xs font-semibold text-[#141414]">
                      {t("mobile_menu.display_language", "Langue d'affichage")}
                    </span>
                  </div>
                  <span className="uppercase text-[11px] font-bold text-[#9F1239] bg-[#FFF1F2] border border-[#FECDD3] px-2.5 py-0.5 rounded-md">
                    {(i18n.language || "FR").split("-")[0]}
                  </span>
                </button>

                <MobileCategoriesAccordion
                  categories={categoriesData}
                  onNavigate={handleNav}
                />
              </div>

              {/* Drawer Footer (Single Logout Button) */}
              <div className="p-3.5 bg-white border-t border-[#E5E2DC] shrink-0 space-y-2 z-20 pb-safe">
                <button
                  type="button"
                  onClick={fetchAboutText}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-3 bg-[#F7F6F4] hover:bg-[#EFECE6] rounded-xl text-[#141414] font-semibold text-xs transition-colors border border-[#E5E2DC] cursor-pointer"
                >
                  <Info className="w-4 h-4 text-[#57534E]" />
                  <span>{t("mobile_menu.about_olmart", "À propos d'Olmart")}</span>
                </button>

                {currentUser && (
                  <button
                    type="button"
                    onClick={() => {
                      logout();
                      closeMenu();
                    }}
                    className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-[#FFF1F2] hover:bg-[#FFE4E6] text-[#9F1239] font-bold text-xs rounded-xl transition-colors border border-[#FECDD3] cursor-pointer active:scale-[0.98]"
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
