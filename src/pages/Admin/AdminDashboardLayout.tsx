import React, { useState, useEffect, useMemo } from "react";
import { Database, LogOut, Home, Search, PanelLeftClose, PanelLeftOpen, SlidersHorizontal } from "lucide-react";
import { Outlet, useNavigate, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { auth } from "../../lib/firebase";
import { AdminInternalNotifications } from "../../components/Admin/AdminInternalNotifications";
import { AdminSidebarMenu } from "../../components/Admin/AdminSidebarMenu";
import { AdminCommandPalette } from "../../components/Admin/AdminCommandPalette";
import { AdminMobileChrome } from "../../components/Admin/AdminMobileChrome";
import { useAdminPreferences } from "../../hooks/useAdminPreferences";
import { getNavGroups } from "./navigation";

export const AdminDashboardLayout: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { preferences, updatePreferences } = useAdminPreferences();

  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);
  const [menuSearch, setMenuSearch] = useState("");
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  const navGroups = useMemo(() => getNavGroups(t), [t]);
  const totalNavItems = useMemo(() => navGroups.reduce((acc, g) => acc + g.items.length, 0), [navGroups]);

  useEffect(() => {
    const onKey = (evt: KeyboardEvent) => {
      if ((evt.metaKey || evt.ctrlKey) && evt.key.toLowerCase() === "k") {
        evt.preventDefault();
        setIsPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const handleLogout = async () => {
    await auth.signOut();
    navigate("/auth", { replace: true });
  };

  const toggleGroup = (id: string) => setCollapsedGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  const toggleSidebar = () => updatePreferences({ sidebarCollapsed: !preferences.sidebarCollapsed });
  const toggleDensity = () =>
    updatePreferences({ density: preferences.density === "compact" ? "comfortable" : "compact" });

  const activeBreadcrumb = useMemo(() => {
    for (const g of navGroups) {
      const found = g.items.find((it) =>
        it.end ? location.pathname === it.to : location.pathname === it.to || location.pathname.startsWith(it.to + "/")
      );
      if (found) return { group: g.title, label: found.label };
    }
    return null;
  }, [navGroups, location.pathname]);

  const isRail = preferences.sidebarCollapsed;
  const adminEmail = auth.currentUser?.email || "";

  return (
    <div
      id="admin-dashboard-root"
      data-density={preferences.density}
      data-reduced-motion={preferences.reducedAnimations ? "true" : "false"}
      className="min-h-screen bg-[#F7F8F6] text-[#0F1B1D] flex flex-col lg:flex-row"
    >
      <AdminMobileChrome
        isOpen={isMobileNavOpen}
        onOpen={() => setIsMobileNavOpen(true)}
        onClose={() => setIsMobileNavOpen(false)}
        onOpenPalette={() => setIsPaletteOpen(true)}
        onLogout={handleLogout}
        activeBreadcrumb={activeBreadcrumb}
        navGroups={navGroups}
        totalNavItems={totalNavItems}
        menuSearch={menuSearch}
        setMenuSearch={setMenuSearch}
        collapsedGroups={collapsedGroups}
        toggleGroup={toggleGroup}
      />

      <aside
        className={`${isRail ? "w-[72px]" : "w-[260px]"} bg-[#0F1B1D] border-e border-white/10 sticky top-0 h-screen hidden lg:flex flex-col text-white shrink-0 transition-[width] duration-200`}
      >
        <div className={`h-16 px-4 border-b border-white/10 flex items-center ${isRail ? "justify-center" : "justify-between gap-2"}`}>
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[#0D5C4B] flex items-center justify-center text-white shrink-0">
              <Database className="w-4 h-4" />
            </div>
            {!isRail && (
              <div className="min-w-0">
                <h1 className="text-sm font-bold tracking-tight text-white truncate">{t("Olmart Admin")}</h1>
                <p className="text-[11px] text-[#839497] truncate">{t("Console 2.0 • 69 Wilayas")}</p>
              </div>
            )}
          </div>
          {!isRail && (
            <button
              type="button"
              onClick={toggleSidebar}
              title={t("Réduire la barre latérale")}
              aria-label={t("Réduire la barre latérale")}
              className="p-1.5 rounded-lg text-[#839497] hover:text-white hover:bg-white/10 transition-colors bg-transparent border-none cursor-pointer shrink-0"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )}
        </div>

        <nav className={`flex-1 ${isRail ? "px-2 py-3" : "p-3.5"} overflow-y-auto`}>
          <AdminSidebarMenu
            navGroups={navGroups}
            menuSearch={menuSearch}
            setMenuSearch={setMenuSearch}
            collapsedGroups={collapsedGroups}
            toggleGroup={toggleGroup}
            railMode={isRail}
          />
        </nav>

        <div className={`p-3 border-t border-white/10 ${isRail ? "flex flex-col items-center gap-2" : "grid grid-cols-2 gap-2"}`}>
          {isRail && (
            <button
              type="button"
              onClick={toggleSidebar}
              title={t("Déplier la barre latérale")}
              aria-label={t("Déplier la barre latérale")}
              className="w-10 h-10 flex items-center justify-center rounded-lg text-[#C3D3CB] hover:bg-white/10 hover:text-white bg-white/[0.05] border border-white/10 cursor-pointer"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => navigate("/")}
            title={t("Retour à la boutique")}
            className={`${isRail ? "w-10 h-10 justify-center" : "px-3 py-2.5 justify-center gap-2"} flex items-center rounded-lg text-xs font-semibold text-[#C3D3CB] hover:bg-white/10 hover:text-white bg-white/[0.05] border border-white/10 cursor-pointer whitespace-nowrap`}
          >
            <Home className="w-4 h-4 text-[#E59A42] shrink-0" />
            {!isRail && <span>{t("Boutique")}</span>}
          </button>
          <button
            type="button"
            onClick={() => void handleLogout()}
            title={t("Déconnexion")}
            className={`${isRail ? "w-10 h-10 justify-center" : "px-3 py-2.5 justify-center gap-2"} flex items-center rounded-lg text-xs font-semibold text-[#FDF0F2] hover:bg-[#C83E4D]/30 bg-[#C83E4D]/15 border border-[#C83E4D]/30 cursor-pointer whitespace-nowrap`}
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!isRail && <span>{t("Sortir")}</span>}
          </button>
        </div>
      </aside>

      <main className="flex-1 flex flex-col min-w-0 bg-[#F7F8F6]">
        <header className="hidden lg:flex h-16 bg-white border-b border-[#E3E9E5] px-6 xl:px-8 items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-2 min-w-0 text-sm">
            <span className="font-semibold text-[#5F7073] whitespace-nowrap">{t("Admin")}</span>
            {activeBreadcrumb && (
              <>
                <span className="text-[#C3D3CB]">/</span>
                <span className="text-[#5F7073] truncate max-w-[200px]">{activeBreadcrumb.group}</span>
                <span className="text-[#C3D3CB]">/</span>
                <span className="font-semibold text-[#0F1B1D] truncate">{activeBreadcrumb.label}</span>
              </>
            )}
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setIsPaletteOpen(true)}
              className="h-9 px-3 rounded-lg bg-[#F7F8F6] hover:bg-[#EFF3F1] border border-[#E3E9E5] text-xs font-medium text-[#5F7073] hover:text-[#0F1B1D] flex items-center gap-3 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Search className="w-3.5 h-3.5" />
              <span>{t("Recherche rapide...")}</span>
              <kbd className="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded bg-white border border-[#D4DFD9] text-[#2E4144]">⌘K</kbd>
            </button>

            <button
              type="button"
              onClick={toggleDensity}
              aria-label={t("Changer la densité de l'interface")}
              className={`h-9 px-2.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                preferences.density === "compact"
                  ? "bg-[#E9F4F1] border-[#0D5C4B]/30 text-[#0D5C4B]"
                  : "bg-white border-[#E3E9E5] text-[#2E4144] hover:bg-[#F7F8F6]"
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>{preferences.density === "compact" ? t("Compact") : t("Standard")}</span>
            </button>

            <AdminInternalNotifications />

            {adminEmail && (
              <div className="ps-3 border-s border-[#E3E9E5] flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-[#0F1B1D] text-white text-xs font-bold flex items-center justify-center shrink-0">
                  {adminEmail.charAt(0).toUpperCase()}
                </div>
                <span className="text-xs font-semibold text-[#2E4144] truncate max-w-[180px] hidden xl:inline">
                  {adminEmail}
                </span>
              </div>
            )}
          </div>
        </header>

        <div className={`flex-1 pb-24 lg:pb-12 ${preferences.density === "compact" ? "p-3 sm:p-4 lg:p-6" : "p-4 sm:p-6 lg:p-8"}`}>
          <Outlet />
        </div>
      </main>

      <AdminCommandPalette
        isOpen={isPaletteOpen}
        onClose={() => setIsPaletteOpen(false)}
        navGroups={navGroups}
        density={preferences.density}
        sidebarCollapsed={isRail}
        onToggleDensity={toggleDensity}
        onToggleSidebar={toggleSidebar}
      />
    </div>
  );
};
