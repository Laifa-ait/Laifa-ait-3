import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Menu, Heart, PlusCircle, Car } from "lucide-react";
import { useVehicleFavorites } from "../../hooks/useVehicleFavorites";
import { useVehicleComparison } from "../../hooks/useVehicleComparison";
import { OlmaAutoDrawerMenu } from "./OlmaAutoDrawerMenu";

export const OlmaAutoNavbar: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { favorites } = useVehicleFavorites();
  const { count: compareCount } = useVehicleComparison();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const isExplorer =
    location.pathname === "/auto" ||
    location.pathname.startsWith("/auto/catalog") ||
    location.pathname.startsWith("/auto/vehicules");
  const isArgus =
    location.pathname.startsWith("/auto/estimation") ||
    location.pathname.startsWith("/auto/argus");
  const isParts =
    location.pathname.startsWith("/auto/pieces") ||
    location.pathname.startsWith("/auto/parts");
  const isCompare =
    location.pathname.startsWith("/auto/comparer") ||
    location.pathname.startsWith("/auto/compare");
  const isGarage =
    location.pathname.startsWith("/auto/dashboard") ||
    location.pathname.startsWith("/auto/mon-garage") ||
    location.pathname.startsWith("/auto/profile");

  const navLinkClass = (active: boolean) =>
    `relative px-3 py-2 text-[13px] font-bold tracking-tight transition-colors whitespace-nowrap ${
      active
        ? "text-[#111317] after:content-[''] after:absolute after:left-3 after:right-3 after:bottom-0 after:h-[2px] after:bg-[#C81E2B]"
        : "text-[#5B6270] hover:text-[#111317]"
    }`;

  return (
    <>
      <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b border-[#E2E5EB]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Zone 1: Brand Identity */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden w-10 h-10 -ml-1.5 rounded-xl flex items-center justify-center text-[#111317] hover:bg-[#F6F7F9] transition-colors cursor-pointer bg-transparent border-none"
              aria-label="Ouvrir le menu Olma Auto"
            >
              <Menu className="w-5 h-5" />
            </button>

            <Link to="/auto" className="flex items-center gap-2.5 group shrink-0">
              <div className="w-9 h-9 rounded-lg bg-[#111317] flex items-center justify-center relative overflow-hidden">
                <Car className="w-4.5 h-4.5 text-white" />
                <span className="absolute bottom-0 inset-x-0 h-[3px] bg-[#C81E2B]" />
              </div>
              <div className="flex flex-col leading-none">
                <span className="text-[17px] font-black tracking-tight text-[#111317]">
                  OLMA<span className="text-[#C81E2B]">AUTO</span>
                </span>
                <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#5B6270] hidden sm:block mt-0.5">
                  Showroom Algérie
                </span>
              </div>
            </Link>
          </div>

          {/* Zone 2: Primary Navigation (<= 5 links) */}
          <nav className="hidden lg:flex items-center gap-1" aria-label="Navigation principale Olma Auto">
            <Link to="/auto" className={navLinkClass(isExplorer)}>
              Explorer
            </Link>
            <Link to="/auto/estimation" className={navLinkClass(isArgus)}>
              Cote Argus
            </Link>
            <Link to="/auto/pieces" className={navLinkClass(isParts)}>
              Pièces Auto
            </Link>
            <Link to="/auto/comparer" className={`${navLinkClass(isCompare)} inline-flex items-center gap-1.5`}>
              <span>Comparateur</span>
              {compareCount > 0 && (
                <span className="text-[11px] font-black text-[#C81E2B] tabular-nums">
                  ({compareCount})
                </span>
              )}
            </Link>
            <Link to="/auto/dashboard" className={navLinkClass(isGarage)}>
              Mon Garage
            </Link>
          </nav>

          {/* Zone 3: Primary CTA & Compact Utility */}
          <div className="flex items-center gap-2 shrink-0">
            <Link
              to="/auto/dashboard?tab=favorites"
              className="relative w-10 h-10 rounded-xl flex items-center justify-center text-[#111317] hover:bg-[#F6F7F9] transition-colors"
              aria-label="Mes véhicules favoris"
              title="Mes favoris"
            >
              <Heart className="w-5 h-5" />
              {favorites.length > 0 && (
                <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-[#C81E2B] text-white text-[10px] font-extrabold flex items-center justify-center tabular-nums">
                  {favorites.length}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={() => navigate("/auto/deposer")}
              className="inline-flex items-center gap-2 px-4 h-10 rounded-xl bg-[#C81E2B] hover:bg-[#A61722] text-white text-xs sm:text-[13px] font-extrabold tracking-tight transition-colors cursor-pointer border-none"
            >
              <PlusCircle className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Vendre un véhicule</span>
              <span className="sm:hidden">Vendre</span>
            </button>
          </div>
        </div>
      </header>

      <OlmaAutoDrawerMenu
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        favoritesCount={favorites.length}
      />
    </>
  );
};

export default OlmaAutoNavbar;
