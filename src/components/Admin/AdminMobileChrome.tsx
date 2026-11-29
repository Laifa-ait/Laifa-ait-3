import React from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Database,
  LogOut,
  Menu,
  X,
  Home,
  LayoutDashboard,
  LayoutGrid,
  Store,
  MessageSquare,
  Search,
} from "lucide-react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { AdminInternalNotifications } from "./AdminInternalNotifications";
import { AdminSidebarMenu } from "./AdminSidebarMenu";
import { AdminNavGroup } from "../../pages/Admin/navigation";

interface AdminMobileChromeProps {
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
  onOpenPalette: () => void;
  onLogout: () => Promise<void>;
  activeBreadcrumb: { group: string; label: string } | null;
  navGroups: AdminNavGroup[];
  totalNavItems: number;
  menuSearch: string;
  setMenuSearch: (val: string) => void;
  collapsedGroups: Record<string, boolean>;
  toggleGroup: (id: string) => void;
}

export const AdminMobileChrome: React.FC<AdminMobileChromeProps> = ({
  isOpen,
  onOpen,
  onClose,
  onOpenPalette,
  onLogout,
  activeBreadcrumb,
  navGroups,
  totalNavItems,
  menuSearch,
  setMenuSearch,
  collapsedGroups,
  toggleGroup,
}) => {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();

  const mobileTabs = [
    { to: "/dashboard/admin", label: t("KPIs"), icon: LayoutDashboard, end: true },
    { to: "/dashboard/admin/orders", label: t("Commandes"), icon: LayoutGrid },
    { to: "/dashboard/admin/sellers", label: t("Vendeurs"), icon: Store },
    { to: "/dashboard/admin/support", label: t("Support"), icon: MessageSquare },
  ];

  return (
    <>
      <div className="lg:hidden flex items-center justify-between w-full h-14 px-3 bg-[#0F1B1D] text-white border-b border-white/10 sticky top-0 z-30">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <button
            type="button"
            onClick={onOpen}
            aria-label={t("Ouvrir le menu admin")}
            id="admin-mobile-menu-open"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center hover:bg-white/10 rounded-lg text-[#C3D3CB] bg-transparent border-none cursor-pointer shrink-0"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="min-w-0 flex-1">
            <span className="block text-[10px] font-medium text-[#E59A42] truncate">
              {activeBreadcrumb?.group || t("Olmart Admin")}
            </span>
            <span className="block text-xs font-bold tracking-tight text-white truncate">
              {activeBreadcrumb?.label || t("Tableau de Bord")}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenPalette}
            aria-label={t("Recherche rapide")}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[#C3D3CB] hover:text-white bg-transparent border-none cursor-pointer rounded-lg"
          >
            <Search className="w-4 h-4" />
          </button>
          <AdminInternalNotifications />
        </div>
      </div>

      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onClose}
              className="fixed inset-0 bg-[#0F1B1D]/60 backdrop-blur-xs z-50 lg:hidden"
            />
            <motion.div
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 260 }}
              className="fixed start-0 top-0 bottom-0 w-[86vw] max-w-[300px] bg-[#0F1B1D] z-[60] flex flex-col text-white lg:hidden border-e border-white/10"
            >
              <div className="px-4 py-3.5 border-b border-white/10 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-[#0D5C4B] flex items-center justify-center text-white">
                    <Database className="w-4 h-4" />
                  </div>
                  <div>
                    <h1 className="text-sm font-bold text-white leading-tight">{t("Olmart Admin")}</h1>
                    <p className="text-[11px] text-[#839497]">{t("Console 2.0 • 69 Wilayas")}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label={t("Fermer le menu")}
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center hover:bg-white/10 rounded-lg text-[#C3D3CB] bg-transparent border-none cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="flex-1 p-3.5 overflow-y-auto">
                <AdminSidebarMenu
                  navGroups={navGroups}
                  menuSearch={menuSearch}
                  setMenuSearch={setMenuSearch}
                  collapsedGroups={collapsedGroups}
                  toggleGroup={toggleGroup}
                  onItemClick={onClose}
                />
              </nav>
              <div className="p-3 border-t border-white/10 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    navigate("/");
                  }}
                  className="min-h-[44px] flex items-center justify-center gap-2 px-3 rounded-lg text-xs font-semibold text-[#C3D3CB] bg-white/[0.06] border border-white/10 cursor-pointer"
                >
                  <Home className="w-4 h-4 text-[#E59A42]" />
                  {t("Boutique")}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    void onLogout();
                  }}
                  className="min-h-[44px] flex items-center justify-center gap-2 px-3 rounded-lg text-xs font-semibold text-[#FDF0F2] bg-[#C83E4D]/20 border border-[#C83E4D]/35 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  {t("Sortir")}
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <nav
        aria-label={t("Accès rapide mobile admin")}
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 h-14 bg-[#0F1B1D] border-t border-white/10 grid grid-cols-5 items-center px-1"
      >
        {mobileTabs.map((tab) => {
          const isActive = tab.end
            ? location.pathname === tab.to
            : location.pathname === tab.to || location.pathname.startsWith(tab.to + "/");
          return (
            <NavLink
              key={tab.to}
              to={tab.to}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 rounded-lg transition-colors ${
                isActive ? "text-[#E59A42]" : "text-[#C3D3CB]/75 hover:text-white"
              }`}
            >
              <tab.icon className="w-4 h-4" />
              <span className="text-[10px] font-semibold truncate max-w-[64px]">{tab.label}</span>
            </NavLink>
          );
        })}
        <button
          type="button"
          onClick={onOpen}
          className="min-h-[44px] flex flex-col items-center justify-center gap-0.5 rounded-lg text-[#C3D3CB]/80 hover:text-white bg-transparent border-none cursor-pointer"
        >
          <Menu className="w-4 h-4 text-[#E59A42]" />
          <span className="text-[10px] font-semibold tabular-nums">Menu ({totalNavItems})</span>
        </button>
      </nav>
    </>
  );
};
