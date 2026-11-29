import React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  X,
  Search,
  Gauge,
  Wrench,
  Scale,
  Heart,
  User,
  PlusCircle,
  Store,
  ChevronRight,
  Car,
} from "lucide-react";

interface OlmaAutoDrawerMenuProps {
  isOpen: boolean;
  onClose: () => void;
  favoritesCount: number;
}

export const OlmaAutoDrawerMenu: React.FC<OlmaAutoDrawerMenuProps> = ({
  isOpen,
  onClose,
  favoritesCount,
}) => {
  const navigate = useNavigate();
  const location = useLocation();

  if (!isOpen) return null;

  const goTo = (path: string) => {
    navigate(path);
    onClose();
  };

  const navItems = [
    { label: "Explorer les véhicules", path: "/auto", icon: Search },
    { label: "Cote Argus Algérie", path: "/auto/estimation", icon: Gauge },
    { label: "Pièces Détachées & Casse", path: "/auto/pieces", icon: Wrench },
    { label: "Comparateur côte à côte", path: "/auto/comparer", icon: Scale },
    { label: "Mes favoris", path: "/auto/dashboard?tab=favorites", icon: Heart, badge: favoritesCount },
    { label: "Mon Garage & Annonces", path: "/auto/dashboard", icon: User },
  ];

  return (
    <div className="fixed inset-0 z-50 flex">
      <div
        className="fixed inset-0 bg-[#111317]/60 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside className="relative z-10 w-[85vw] max-w-[330px] bg-white h-full flex flex-col shadow-2xl">
        {/* Header */}
        <div className="px-5 py-4 bg-[#111317] text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#1D2129] border border-white/10 flex items-center justify-center relative overflow-hidden">
              <Car className="w-4 h-4 text-white" />
              <span className="absolute bottom-0 inset-x-0 h-[2.5px] bg-[#C81E2B]" />
            </div>
            <div>
              <span className="text-base font-black tracking-tight block leading-none">
                OLMA<span className="text-[#C81E2B]">AUTO</span>
              </span>
              <span className="text-[10px] uppercase tracking-[0.12em] text-neutral-400 font-semibold">
                Showroom Algérie
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg flex items-center justify-center text-neutral-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer bg-transparent border-none"
            aria-label="Fermer le menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <div className="flex-1 overflow-y-auto px-4 py-5 space-y-1">
          <div className="px-2 pb-2 text-[11px] font-bold uppercase tracking-[0.12em] text-[#5B6270]">
            Navigation Automobile
          </div>

          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.path === "/auto"
                ? location.pathname === "/auto"
                : location.pathname.startsWith(item.path.split("?")[0]);

            return (
              <button
                key={item.path}
                type="button"
                onClick={() => goTo(item.path)}
                className={`w-full flex items-center justify-between px-3 py-3 rounded-xl text-sm font-bold transition-colors cursor-pointer border-none ${
                  isActive
                    ? "bg-[#FDF2F3] text-[#C81E2B]"
                    : "bg-transparent text-[#111317] hover:bg-[#F6F7F9]"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className={`w-4.5 h-4.5 ${isActive ? "text-[#C81E2B]" : "text-[#5B6270]"}`} />
                  <span>{item.label}</span>
                </span>
                <span className="flex items-center gap-1.5">
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="px-2 py-0.5 rounded-md bg-[#C81E2B] text-white text-[11px] font-extrabold tabular-nums">
                      {item.badge}
                    </span>
                  )}
                  <ChevronRight className="w-4 h-4 text-[#9AA1AE]" />
                </span>
              </button>
            );
          })}

          <div className="pt-4 mt-4 border-t border-[#E2E5EB]">
            <button
              type="button"
              onClick={() => goTo("/auto/deposer")}
              className="w-full py-3 px-4 rounded-xl bg-[#C81E2B] hover:bg-[#A61722] text-white text-sm font-extrabold flex items-center justify-center gap-2 transition-colors cursor-pointer border-none"
            >
              <PlusCircle className="w-4.5 h-4.5" />
              <span>Vendre un véhicule</span>
            </button>
          </div>
        </div>

        {/* Footer Ecosystem Switch */}
        <div className="p-4 border-t border-[#E2E5EB] bg-[#F6F7F9]">
          <button
            type="button"
            onClick={() => goTo("/")}
            className="w-full py-2.5 px-3 rounded-xl bg-white border border-[#E2E5EB] hover:border-[#111317] text-[#111317] text-xs font-bold flex items-center justify-between transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <Store className="w-4 h-4 text-[#5B6270]" />
              <span>Retour à Olmart Marketplace</span>
            </span>
            <ChevronRight className="w-4 h-4 text-[#5B6270]" />
          </button>
        </div>
      </aside>
    </div>
  );
};
