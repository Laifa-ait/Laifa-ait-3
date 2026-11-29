import React from "react";
import { NavLink, useLocation } from "react-router-dom";
import { Search, ChevronDown } from "lucide-react";
import { useTranslation } from "react-i18next";
import { AdminNavGroup } from "../../pages/Admin/navigation";

interface AdminSidebarMenuProps {
  navGroups: AdminNavGroup[];
  menuSearch: string;
  setMenuSearch: (val: string) => void;
  collapsedGroups: Record<string, boolean>;
  toggleGroup: (id: string) => void;
  onItemClick?: () => void;
  railMode?: boolean;
}

export const AdminSidebarMenu: React.FC<AdminSidebarMenuProps> = ({
  navGroups,
  menuSearch,
  setMenuSearch,
  collapsedGroups,
  toggleGroup,
  onItemClick,
  railMode = false,
}) => {
  const { t } = useTranslation();
  const location = useLocation();

  const totalItems = navGroups.reduce((sum, g) => sum + g.items.length, 0);

  return (
    <div className="space-y-4">
      {!railMode && (
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#839497] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={menuSearch}
            onChange={(e) => setMenuSearch(e.target.value)}
            placeholder={t(`Filtrer ${totalItems} modules...`)}
            aria-label={t("Filtrer les modules administrateur")}
            className="w-full ps-9 pe-3 py-2 rounded-lg bg-white/[0.06] border border-white/10 text-xs text-white placeholder:text-[#839497] focus:outline-none focus:border-[#0D5C4B] focus:bg-white/[0.09] transition-colors"
          />
        </div>
      )}

      <div className={railMode ? "space-y-2" : "space-y-4"}>
        {navGroups.map((group) => {
          const filteredItems = railMode
            ? group.items
            : group.items.filter((item) =>
                item.label.toLowerCase().includes(menuSearch.trim().toLowerCase())
              );
          if (filteredItems.length === 0) return null;

          const hasActiveChild = filteredItems.some((item) =>
            item.end
              ? location.pathname === item.to
              : location.pathname === item.to || location.pathname.startsWith(item.to + "/")
          );
          const isCollapsed =
            !railMode && menuSearch.trim() === "" && Boolean(collapsedGroups[group.id]) && !hasActiveChild;

          return (
            <div key={group.id} className={railMode ? "pt-2 first:pt-0 border-t first:border-t-0 border-white/10" : ""}>
              {!railMode && (
                <button
                  type="button"
                  onClick={() => toggleGroup(group.id)}
                  className="w-full flex items-center justify-between px-2.5 py-1.5 text-[11px] font-sans font-semibold text-[#839497] hover:text-[#C3D3CB] transition-colors bg-transparent border-none cursor-pointer"
                >
                  <span className="truncate">{group.title}</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 shrink-0 transition-transform duration-150 ${
                      isCollapsed ? "-rotate-90" : "rotate-0"
                    }`}
                  />
                </button>
              )}

              {!isCollapsed && (
                <div className={railMode ? "space-y-1 flex flex-col items-center" : "space-y-0.5 mt-1"}>
                  {filteredItems.map((item) => {
                    const isActive = item.end
                      ? location.pathname === item.to
                      : location.pathname === item.to || location.pathname.startsWith(item.to + "/");
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        title={railMode ? `${group.title} — ${item.label}` : undefined}
                        onClick={onItemClick}
                        className={
                          railMode
                            ? `w-10 h-10 flex items-center justify-center rounded-lg transition-colors relative ${
                                isActive
                                  ? "bg-[#0D5C4B] text-white"
                                  : "text-[#C3D3CB]/75 hover:bg-white/[0.08] hover:text-white"
                              }`
                            : `min-h-[38px] flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-lg text-[13px] font-medium transition-colors relative ${
                                isActive
                                  ? "bg-[#0D5C4B] text-white font-semibold"
                                  : "text-[#C3D3CB]/85 hover:bg-white/[0.07] hover:text-white"
                              }`
                        }
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <item.icon
                            className={`w-4 h-4 shrink-0 ${
                              isActive ? "text-[#E59A42]" : "text-[#839497]"
                            }`}
                          />
                          {!railMode && <span className="truncate">{item.label}</span>}
                        </span>
                        {!railMode && item.badge && (
                          <span
                            className={`text-[10px] font-mono font-semibold tracking-tight shrink-0 ${
                              isActive ? "text-[#E59A42]" : "text-[#839497]"
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </NavLink>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
