import React, { useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { motion, AnimatePresence } from "motion/react";
import { LayoutGrid, X } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { SUPER_APP_VERTICALS } from "../../data/superAppData";
import { QuickRoleAccess } from "../../types/superApp";
import { SuperAppBentoGrid } from "./SuperAppBentoGrid";
import { SuperAppRoleShortcuts } from "./SuperAppRoleShortcuts";

interface SuperAppSwitcherModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SuperAppSwitcherModal: React.FC<SuperAppSwitcherModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { userProfile, currentUser } = useAuth();

  useEffect(() => {
    if (isOpen) {
      const originalOverflow = document.body.style.overflow;
      const originalTouchAction = document.body.style.touchAction;
      document.body.style.overflow = "hidden";
      document.body.style.touchAction = "none";

      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === "Escape") onClose();
      };
      window.addEventListener("keydown", handleKeyDown);

      return () => {
        document.body.style.overflow = originalOverflow;
        document.body.style.touchAction = originalTouchAction;
        window.removeEventListener("keydown", handleKeyDown);
      };
    }
  }, [isOpen, onClose]);

  const capabilities = Array.isArray(userProfile?.capabilities)
    ? (userProfile.capabilities as string[])
    : [];
  const role = userProfile?.role || "buyer";

  const roleShortcuts: QuickRoleAccess[] = [];
  if (role === "seller" || capabilities.includes("seller")) {
    roleShortcuts.push({
      id: "seller",
      title: t("superapp.role.seller.title", "Mon Espace Vendeur"),
      subtitle: t("superapp.role.seller.sub", "Commandes & Produits Marketplace"),
      route: "/dashboard/seller",
      badge: "Boutique",
      iconName: "Briefcase",
    });
  }
  if (role === "property_owner" || capabilities.includes("property_owner")) {
    roleShortcuts.push({
      id: "owner",
      title: t("superapp.role.owner.title", "Mon Espace Bailleur"),
      subtitle: t("superapp.role.owner.sub", "Mes Biens & Réservations"),
      route: "/immo/owner",
      badge: "Bailleur",
      iconName: "Building2",
    });
  }
  if (role === "artisan" || capabilities.includes("artisan")) {
    roleShortcuts.push({
      id: "artisan",
      title: t("superapp.role.artisan.title", "Mon Espace Artisan"),
      subtitle: t("superapp.role.artisan.sub", "Devis & Interventions Pro"),
      route: "/artisans/dashboard",
      badge: "Artisan",
      iconName: "Wrench",
    });
  }
  if (role === "admin" || role === "superadmin") {
    roleShortcuts.push({
      id: "admin",
      title: t("superapp.role.admin.title", "Console Super-Admin"),
      subtitle: t("superapp.role.admin.sub", "Modération & Écosystème Global"),
      route: "/dashboard/admin",
      badge: "Admin",
      iconName: "ShieldCheck",
    });
  }

  const handleNavigate = (route: string) => {
    onClose();
    if (route === location.pathname) {
      return;
    }
    navigate(route, {
      state: {
        from: location.pathname + location.search,
        timestamp: Date.now(),
      },
    });
  };

  const getActiveVerticalId = () => {
    if (location.pathname.startsWith("/auto")) return "auto";
    if (location.pathname.startsWith("/immo")) return "immo";
    if (location.pathname.startsWith("/artisans") || location.pathname.startsWith("/bricolage")) {
      return "bricolage";
    }
    if (location.pathname.startsWith("/shops")) return "shops";
    return "marketplace";
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[260] flex items-center justify-center p-3 sm:p-4 md:p-6"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#141414]/70 backdrop-blur-md transition-opacity"
          />

          <motion.div
            initial={{ scale: 0.96, opacity: 0, y: 12 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.96, opacity: 0, y: 12 }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            className="relative w-full max-w-2xl bg-white border border-[#E5E2DC] rounded-3xl shadow-2xl overflow-hidden text-[#141414] z-10 max-h-[90vh] flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 sm:px-6 py-4 sm:py-5 border-b border-[#E5E2DC] bg-[#F7F6F4]">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-[#141414] flex items-center justify-center text-white shadow-xs shrink-0">
                  <LayoutGrid className="w-5 h-5 text-[#FDA4AF]" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-display font-bold text-[#141414] tracking-tight flex items-center gap-2 flex-wrap">
                    <span>{t("superapp.title", "Écosystème Olmart")}</span>
                    <span className="text-[11px] font-semibold text-[#9F1239]">· {t("superapp.tag", "Super-App DZ")}</span>
                  </h3>
                  <p className="text-xs text-[#57534E] font-medium">
                    {t("superapp.subtitle", "Basculez instantanément entre vos univers avec votre compte unique")}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={t("superapp.close", "Fermer")}
                className="w-9 h-9 rounded-full bg-white hover:bg-[#EFECE6] text-[#57534E] hover:text-[#141414] flex items-center justify-center transition-colors cursor-pointer border border-[#E5E2DC] shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Content */}
            <div className="p-4 sm:p-6 overflow-y-auto space-y-5 bg-white">
              <SuperAppBentoGrid
                verticals={SUPER_APP_VERTICALS}
                activeId={getActiveVerticalId()}
                onSelect={handleNavigate}
              />

              <SuperAppRoleShortcuts
                shortcuts={roleShortcuts}
                hasUser={Boolean(currentUser)}
                onSelect={handleNavigate}
              />
            </div>

            {/* Footer */}
            <div className="px-5 sm:px-6 py-3.5 border-t border-[#E5E2DC] bg-[#F7F6F4] flex items-center justify-between text-xs text-[#57534E]">
              <span className="font-semibold text-[#141414]">
                {t("superapp.footer_left", "Compte Unique · Session Unifiée")}
              </span>
              <span className="text-[#9F1239] font-bold">
                {t("superapp.footer_right", "69 Wilayas d'Algérie")}
              </span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
