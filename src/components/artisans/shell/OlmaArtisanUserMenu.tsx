import React, { useState, useRef, useEffect, useCallback } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  LogOut,
  FileText,
  MessageSquare,
  LayoutDashboard,
  UserCheck,
  ShieldCheck,
  LayoutGrid,
  ChevronDown,
} from "lucide-react";
import { useAuth } from "../../../context/AuthContext";
import { ArtisanProfile } from "../../../types/artisan";
import { SuperAppSwitcherModal } from "../../common/SuperAppSwitcherModal";
import { buildArtisanAuthUrl } from "../../../utils/authRedirect";

interface OlmaArtisanUserMenuProps {
  artisanProfile?: ArtisanProfile | null;
  clientQuotesCount?: number;
}

export const OlmaArtisanUserMenu: React.FC<OlmaArtisanUserMenuProps> = React.memo(
  ({ artisanProfile, clientQuotesCount = 0 }) => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const location = useLocation();
    const { user, currentUser, userProfile, logout } = useAuth();
    const [isOpen, setIsOpen] = useState(false);
    const [isSwitcherOpen, setIsSwitcherOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);

    const isAdmin = user?.role === "admin" || user?.role === "superadmin";

    useEffect(() => {
      const handleOutsideClick = (e: MouseEvent) => {
        if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
          setIsOpen(false);
        }
      };
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === "Escape") setIsOpen(false);
      };
      if (isOpen) {
        document.addEventListener("mousedown", handleOutsideClick);
        document.addEventListener("keydown", handleKeyDown);
      }
      return () => {
        document.removeEventListener("mousedown", handleOutsideClick);
        document.removeEventListener("keydown", handleKeyDown);
      };
    }, [isOpen]);

    const handleAuthAction = useCallback(() => {
      const target = `${location.pathname}${location.search}`;
      navigate(buildArtisanAuthUrl(target, "login"));
    }, [location.pathname, location.search, navigate]);

    const handleLogout = useCallback(async () => {
      setIsOpen(false);
      try {
        await logout();
        navigate("/artisans");
      } catch {
        // Handled in context
      }
    }, [logout, navigate]);

    const displayName =
      (typeof userProfile?.displayName === "string" && userProfile.displayName) ||
      currentUser?.displayName ||
      currentUser?.email?.split("@")[0] ||
      t("oa.nav.login", "Connexion");

    const initial = displayName.trim().charAt(0).toUpperCase() || "O";
    const roleLabel =
      artisanProfile?.status === "approved"
        ? t("oa.nav.verified_artisan", "Artisan vérifié")
        : artisanProfile
        ? t("oa.nav.pending_file", "Dossier en cours")
        : t("oa.nav.client_account", "Compte client");

    return (
      <>
        <div className="relative" ref={menuRef}>
          <button
            type="button"
            id="olma-artisan-user-menu-btn"
            onClick={() => {
              if (!currentUser) {
                handleAuthAction();
              } else {
                setIsOpen((prev) => !prev);
              }
            }}
            aria-expanded={isOpen}
            aria-haspopup="true"
            aria-label={`${t("oa.nav.my_account", "Mon compte")} — ${displayName}`}
            className="flex items-center gap-2.5 rounded-lg transition-colors cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2A900]"
          >
            {currentUser ? (
              <span className="inline-flex items-center gap-2.5 ps-1 pe-2.5 py-1 rounded-lg border border-white/15 bg-white/8 hover:bg-white/14 hover:border-[#F2A900]/70 transition-colors">
                <span className="w-7 h-7 rounded-md bg-[#F2A900] text-[#1E242B] text-xs font-bold flex items-center justify-center shrink-0">
                  {initial}
                </span>
                <span className="hidden md:flex flex-col items-start text-start max-w-[132px]">
                  <span className="text-xs font-semibold text-[#F5F6F7] truncate w-full leading-tight">
                    {displayName}
                  </span>
                  <span className="text-[10.5px] text-[#F5F6F7]/65 truncate w-full leading-tight">
                    {roleLabel}
                  </span>
                </span>
                <ChevronDown
                  className={`hidden sm:block w-3.5 h-3.5 text-[#F5F6F7]/70 transition-transform duration-150 ${
                    isOpen ? "rotate-180" : ""
                  }`}
                />
              </span>
            ) : (
              <span className="inline-flex items-center justify-center h-9 px-4 rounded-lg bg-[#E85D04] hover:bg-[#CC5003] text-[#F5F6F7] text-xs font-semibold transition-colors whitespace-nowrap">
                {t("oa.nav.login", "Connexion")}
              </span>
            )}
          </button>

          {isOpen && currentUser && (
            <div
              id="olma-artisan-user-dropdown"
              className="absolute end-0 mt-2 w-64 rounded-xl bg-[var(--oa-surface)] border border-[var(--oa-border-strong)] shadow-[var(--oa-shadow-pill)] z-50 py-1.5"
            >
              <div className="px-4 py-3 border-b border-[var(--oa-border)] flex items-center gap-3">
                <div className="w-8 h-8 rounded-md flex items-center justify-center bg-[#1E242B] text-[#F2A900] text-xs font-bold shrink-0">
                  {initial}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-[var(--oa-ink)] truncate">{displayName}</p>
                  <p className="text-[11px] text-[var(--oa-ink-muted)] truncate">{currentUser.email}</p>
                </div>
              </div>

              <div className="py-1">
                <Link
                  to="/artisans/mes-demandes"
                  onClick={() => setIsOpen(false)}
                  className="flex items-center justify-between px-4 py-2 text-xs font-medium text-[var(--oa-ink-secondary)] hover:bg-[var(--oa-surface-subtle)] hover:text-[var(--oa-ink)] transition-colors"
                >
                  <span className="flex items-center gap-2.5">
                    <FileText className="w-4 h-4 text-[var(--oa-ink-muted)]" />
                    <span>{t("oa.nav.my_quotes_orders", "Mes devis & commandes")}</span>
                  </span>
                  {clientQuotesCount > 0 && (
                    <span className="text-[11px] font-semibold text-[var(--oa-accent)] tabular-nums">
                      {clientQuotesCount}
                    </span>
                  )}
                </Link>

                <Link
                  to="/artisans/messages"
                  onClick={() => setIsOpen(false)}
                  className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-[var(--oa-ink-secondary)] hover:bg-[var(--oa-surface-subtle)] hover:text-[var(--oa-ink)] transition-colors"
                >
                  <MessageSquare className="w-4 h-4 text-[var(--oa-ink-muted)]" />
                  <span>{t("oa.nav.direct_messages", "Messagerie directe")}</span>
                </Link>

                {artisanProfile ? (
                  <Link
                    to="/artisans/dashboard"
                    onClick={() => setIsOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-[var(--oa-accent)] hover:bg-[var(--oa-accent-tint)] transition-colors"
                  >
                    <LayoutDashboard className="w-4 h-4 text-[var(--oa-accent)]" />
                    <span>
                      {artisanProfile.status === "approved"
                        ? t("oa.nav.my_artisan_space", "Mon Espace Artisan")
                        : t("oa.nav.track_my_file", "Suivi de mon dossier")}
                    </span>
                  </Link>
                ) : (
                  <Link
                    to="/artisans/devenir-artisan"
                    onClick={() => setIsOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-[var(--oa-ink-secondary)] hover:bg-[var(--oa-surface-subtle)] hover:text-[var(--oa-ink)] transition-colors"
                  >
                    <UserCheck className="w-4 h-4 text-[var(--oa-ink-muted)]" />
                    <span>{t("oa.nav.become_artisan", "Devenir artisan")}</span>
                  </Link>
                )}

                {isAdmin && (
                  <Link
                    to="/dashboard/admin/artisans"
                    onClick={() => setIsOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-[var(--oa-ink-secondary)] hover:bg-[var(--oa-surface-subtle)] hover:text-[var(--oa-ink)] transition-colors"
                  >
                    <ShieldCheck className="w-4 h-4 text-[var(--oa-accent)]" />
                    <span>{t("oa.nav.moderation_admin", "Modération & Admin")}</span>
                  </Link>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    setIsSwitcherOpen(true);
                  }}
                  className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-[var(--oa-ink-secondary)] hover:bg-[var(--oa-surface-subtle)] hover:text-[var(--oa-ink)] transition-colors cursor-pointer text-start"
                >
                  <LayoutGrid className="w-4 h-4 text-[var(--oa-ink-muted)]" />
                  <span>{t("oa.nav.olmart_universe", "Univers Olmart")}</span>
                </button>
              </div>

              <div className="border-t border-[var(--oa-border)] pt-1 mt-1">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer text-start"
                >
                  <LogOut className="w-4 h-4 text-rose-600" />
                  <span>{t("oa.nav.logout_short", "Déconnexion")}</span>
                </button>
              </div>
            </div>
          )}
        </div>

        <SuperAppSwitcherModal
          isOpen={isSwitcherOpen}
          onClose={() => setIsSwitcherOpen(false)}
        />
      </>
    );
  }
);

OlmaArtisanUserMenu.displayName = "OlmaArtisanUserMenu";
