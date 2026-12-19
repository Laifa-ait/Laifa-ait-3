import React, { useState, useEffect, useMemo, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Search, ArrowRight, Command, SlidersHorizontal, PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { AdminNavGroup } from "../../pages/Admin/navigation";
import { AdminDensity } from "../../types/adminSettings";

interface AdminCommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  navGroups: AdminNavGroup[];
  density: AdminDensity;
  sidebarCollapsed: boolean;
  onToggleDensity: () => void;
  onToggleSidebar: () => void;
}

interface PaletteEntry {
  id: string;
  label: string;
  group: string;
  icon: React.ComponentType<{ className?: string }>;
  action: () => void;
  shortcut?: string;
}

export const AdminCommandPalette: React.FC<AdminCommandPaletteProps> = ({
  isOpen,
  onClose,
  navGroups,
  density,
  sidebarCollapsed,
  onToggleDensity,
  onToggleSidebar,
}) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const allEntries = useMemo<PaletteEntry[]>(() => {
    const routeEntries: PaletteEntry[] = navGroups.flatMap((group) =>
      group.items.map((item) => ({
        id: item.to,
        label: item.label,
        group: group.title,
        icon: item.icon,
        action: () => {
          navigate(item.to);
          onClose();
        },
      }))
    );

    const utilityEntries: PaletteEntry[] = [
      {
        id: "action:density",
        label:
          density === "compact"
            ? t("Passer en densité Confortable")
            : t("Passer en densité Haute Densité (Compact)"),
        group: t("Commandes Interface 2.0"),
        icon: SlidersHorizontal,
        shortcut: "UI",
        action: () => {
          onToggleDensity();
          onClose();
        },
      },
      {
        id: "action:sidebar",
        label: sidebarCollapsed ? t("Déplier la barre latérale") : t("Réduire la barre latérale en rail"),
        group: t("Commandes Interface 2.0"),
        icon: sidebarCollapsed ? PanelLeftOpen : PanelLeftClose,
        shortcut: "NAV",
        action: () => {
          onToggleSidebar();
          onClose();
        },
      },
    ];

    return [...utilityEntries, ...routeEntries];
  }, [navGroups, density, sidebarCollapsed, navigate, onClose, onToggleDensity, onToggleSidebar, t]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allEntries.slice(0, 12);
    return allEntries.filter(
      (entry) => entry.label.toLowerCase().includes(q) || entry.group.toLowerCase().includes(q)
    );
  }, [allEntries, query]);

  useEffect(() => {
    if (isOpen) {
      setQuery("");
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [isOpen]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (evt: KeyboardEvent) => {
      if (evt.key === "Escape") {
        evt.preventDefault();
        onClose();
      } else if (evt.key === "ArrowDown") {
        evt.preventDefault();
        setActiveIndex((prev) => (filtered.length > 0 ? (prev + 1) % filtered.length : 0));
      } else if (evt.key === "ArrowUp") {
        evt.preventDefault();
        setActiveIndex((prev) => (filtered.length > 0 ? (prev - 1 + filtered.length) % filtered.length : 0));
      } else if (evt.key === "Enter" && filtered[activeIndex]) {
        evt.preventDefault();
        filtered[activeIndex].action();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, filtered, activeIndex, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[90] flex items-start justify-center pt-[12vh] px-4 bg-[#0F1B1D]/55 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t("Palette de commandes administrateur")}
    >
      <div
        className="w-full max-w-xl bg-white rounded-2xl border border-[#D4DFD9] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#E3E9E5]">
          <Search className="w-4 h-4 text-[#5F7073] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("Rechercher un module, un réglage ou une action...")}
            className="w-full bg-transparent text-sm font-medium text-[#0F1B1D] placeholder:text-[#839497] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label={t("Fermer la palette")}
            className="p-1.5 rounded-lg text-[#5F7073] hover:text-[#0F1B1D] hover:bg-[#EFF3F1] transition-colors bg-transparent border-none cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[380px] overflow-y-auto py-2">
          {filtered.length === 0 ? (
            <div className="py-10 px-4 text-center text-sm text-[#5F7073]">
              {t("Aucun module ou commande correspondant.")}
            </div>
          ) : (
            filtered.map((entry, idx) => {
              const Icon = entry.icon;
              const isSelected = idx === activeIndex;
              return (
                <button
                  key={entry.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={entry.action}
                  className={`w-full flex items-center justify-between gap-3 px-4 py-2.5 text-start transition-colors border-none cursor-pointer ${
                    isSelected ? "bg-[#E9F4F1] text-[#0D5C4B]" : "bg-transparent text-[#0F1B1D] hover:bg-[#F7F8F6]"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                        isSelected ? "bg-[#0D5C4B] text-white" : "bg-[#EFF3F1] text-[#2E4144]"
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate">{entry.label}</p>
                      <p className="text-xs text-[#5F7073] truncate">{entry.group}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {entry.shortcut && (
                      <span className="text-[11px] font-mono font-semibold text-[#5F7073]">
                        {entry.shortcut}
                      </span>
                    )}
                    <ArrowRight className={`w-3.5 h-3.5 ${isSelected ? "opacity-100" : "opacity-30"}`} />
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="px-4 py-2.5 bg-[#F7F8F6] border-t border-[#E3E9E5] flex items-center justify-between text-[11px] text-[#5F7073]">
          <span className="flex items-center gap-1.5">
            <Command className="w-3.5 h-3.5" />
            {t("Navigation clavier : ↑ ↓ Entrée • Échap pour fermer")}
          </span>
          <span className="font-mono tabular-nums">{filtered.length} résultats</span>
        </div>
      </div>
    </div>
  );
};
