import React, { useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  Compass, Megaphone, FileText, MessageSquare, LayoutDashboard,
  Wrench, ShieldCheck, Store, Building2, Car, ChevronRight,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { ArtisanProfile } from "../../types/artisan";
import { DrawerHeader } from "./drawer/DrawerHeader";
import { DrawerFooter } from "./drawer/DrawerFooter";
import { buildArtisanAuthUrl } from "../../utils/authRedirect";
import { isArtisanRtl } from "../../utils/artisanI18n";

interface ArtisanSideDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  artisanProfile: ArtisanProfile | null;
  loadingProfile: boolean;
}

export const ArtisanSideDrawer: React.FC<ArtisanSideDrawerProps> = ({
  isOpen,
  onClose,
  artisanProfile,
  loadingProfile,
}) => {
  const { t, i18n } = useTranslation();
  const isRtl = isArtisanRtl(i18n.language);
  const navigate = useNavigate();
  const location = useLocation();
  const { user, currentUser, logout } = useAuth();
  const isAdmin = user?.role === "admin" || user?.role === "superadmin";

  useEffect(() => {
    if (!isOpen) return;
    const originalOverflow = document.body.style.overflow;
    const originalTouchAction = document.body.style.touchAction;
    document.body.style.overflow = "hidden";
    document.body.style.touchAction = "none";

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleEscape);

    return () => {
      document.body.style.overflow = originalOverflow;
      document.body.style.touchAction = originalTouchAction;
      window.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen, onClose]);

  const goTo = (path: string) => {
    onClose();
    navigate(path);
  };

  const handleLogout = async () => {
    onClose();
    await logout();
    navigate("/artisans");
  };

  const mainLinks = [
    {
      label: t("oa.nav.offers_work", "Offres de travaux"),
      path: "/artisans",
      icon: Compass,
      active: location.pathname === "/artisans" || location.pathname.startsWith("/artisans/offres"),
    },
    {
      label: t("oa.nav.client_broadcasts", "Annonces clients"),
      path: "/artisans/annonces",
      icon: Megaphone,
      active: location.pathname.startsWith("/artisans/annonces"),
    },
    {
      label: t("oa.nav.my_quotes_orders", "Mes devis & commandes"),
      path: currentUser ? "/artisans/mes-demandes" : buildArtisanAuthUrl("/artisans/mes-demandes"),
      icon: FileText,
      active: location.pathname === "/artisans/mes-demandes",
    },
    {
      label: t("oa.nav.messages", "Messagerie"),
      path: currentUser ? "/artisans/messages" : buildArtisanAuthUrl("/artisans/messages"),
      icon: MessageSquare,
      active: location.pathname.startsWith("/artisans/messages"),
    },
  ];

  const ecosystemLinks = [
    { label: t("Marketplace", "Marketplace"), path: "/", icon: Store },
    { label: "Olma Immo", path: "/immo", icon: Building2 },
    { label: "Olma Auto", path: "/auto", icon: Car },
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/45 backdrop-blur-[1px] z-50"
          />

          <motion.aside
            initial={{ x: isRtl ? "100%" : "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: isRtl ? "100%" : "-100%" }}
            transition={{ type: "spring", damping: 32, stiffness: 320 }}
            className={`fixed top-0 bottom-0 w-[300px] sm:w-[320px] bg-[var(--oa-surface)] z-50 shadow-xl flex flex-col overflow-hidden ${
              isRtl ? "right-0 border-l border-[var(--oa-border)]" : "left-0 border-r border-[var(--oa-border)]"
            }`}
          >
            <DrawerHeader onClose={onClose} artisanProfile={artisanProfile} />

            <div className="flex-1 overflow-y-auto px-4 py-5 space-y-6">
              <div className="space-y-1">
                <p className="px-2.5 pb-1 text-xs font-medium text-[var(--oa-ink-muted)]">
                  {t("oa.nav.navigation", "Navigation")}
                </p>
                {mainLinks.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.path}
                      type="button"
                      onClick={() => goTo(item.path)}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer text-start ${
                        item.active
                          ? "bg-[var(--oa-accent-tint)] text-[var(--oa-accent)]"
                          : "text-[var(--oa-ink-secondary)] hover:bg-[var(--oa-surface-subtle)] hover:text-[var(--oa-ink)]"
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-2 border-t border-[var(--oa-border)] pt-5">
                <p className="px-2.5 text-xs font-medium text-[var(--oa-ink-muted)]">
                  {t("oa.nav.artisan_space", "Espace Artisan")}
                </p>

                {loadingProfile ? (
                  <div className="h-14 rounded-lg bg-[var(--oa-surface-subtle)] animate-pulse" />
                ) : artisanProfile ? (
                  <button
                    type="button"
                    onClick={() => goTo("/artisans/dashboard")}
                    className="w-full p-3 rounded-lg bg-[var(--oa-canvas)] hover:bg-[var(--oa-accent-tint)] border border-[var(--oa-border)] flex items-center justify-between gap-2 text-start transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <LayoutDashboard className="w-4 h-4 text-[var(--oa-accent)] shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[var(--oa-ink)] truncate">
                          {t("oa.nav.dashboard", "Tableau de bord Artisan")}
                        </p>
                        <p className="text-[11px] text-[var(--oa-ink-muted)] truncate">
                          {artisanProfile.status === "approved"
                            ? t("oa.nav.manage_offers_quotes", "Gérer mes offres et devis")
                            : t("oa.nav.profile_verifying", "Profil en cours de vérification")}
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[var(--oa-ink-muted)] shrink-0 rtl:rotate-180" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      goTo(
                        currentUser
                          ? "/artisans/devenir-artisan"
                          : buildArtisanAuthUrl("/artisans/devenir-artisan", "signup")
                      )
                    }
                    className="w-full p-3 rounded-lg bg-[var(--oa-canvas)] hover:bg-[var(--oa-accent-tint)] border border-[var(--oa-border)] flex items-center justify-between gap-2 text-start transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Wrench className="w-4 h-4 text-[var(--oa-accent)] shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[var(--oa-ink)]">
                          {t("oa.nav.open_artisan_space", "Ouvrir un Espace Artisan")}
                        </p>
                        <p className="text-[11px] text-[var(--oa-ink-muted)]">
                          {t("oa.nav.free_no_rc", "Gratuit · Sans registre de commerce")}
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[var(--oa-ink-muted)] shrink-0 rtl:rotate-180" />
                  </button>
                )}

                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => goTo("/dashboard/admin/artisans")}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold text-[var(--oa-ink-secondary)] hover:bg-[var(--oa-surface-subtle)] hover:text-[var(--oa-ink)] transition-colors cursor-pointer text-start"
                  >
                    <ShieldCheck className="w-4 h-4 text-[var(--oa-accent)] shrink-0" />
                    <span>{t("oa.nav.admin_console", "Console Admin Artisans")}</span>
                  </button>
                )}
              </div>

              <div className="space-y-1 border-t border-[var(--oa-border)] pt-5">
                <p className="px-2.5 pb-1 text-xs font-medium text-[var(--oa-ink-muted)]">
                  {t("oa.nav.olmart_universe", "Univers Olmart")}
                </p>
                {ecosystemLinks.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.path}
                      type="button"
                      onClick={() => goTo(item.path)}
                      className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium text-[var(--oa-ink-secondary)] hover:bg-[var(--oa-surface-subtle)] hover:text-[var(--oa-ink)] transition-colors cursor-pointer text-start"
                    >
                      <Icon className="w-4 h-4 text-[var(--oa-ink-muted)] shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <DrawerFooter onLogout={handleLogout} />
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
};
