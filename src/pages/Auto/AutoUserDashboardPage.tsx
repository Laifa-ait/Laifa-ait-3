import React, { useState, useEffect, useMemo } from "react";
import { Link, useSearchParams, useNavigate } from "react-router-dom";
import { PlusCircle, Heart, Car, Gauge, ArrowRight, Eye, MapPin } from "lucide-react";
import { OlmaAutoFooter } from "../../components/Auto/OlmaAutoFooter";
import { VehicleCard } from "../../components/Auto/VehicleCard";
import { useVehicleFavorites } from "../../hooks/useVehicleFavorites";
import { useEphemeralAutoStudio } from "../../hooks/useEphemeralAutoStudio";
import { autoClient } from "../../domains/auto/auto.client";
import { VehicleSellerPrivateDto } from "../../domains/auto/auto.types";
import { formatPriceMillions } from "../../domains/auto/auto.utils";

export interface AutoUserDashboardPageProps {
  defaultTab?: "listings" | "favorites" | "garage";
}

export const AutoUserDashboardPage: React.FC<AutoUserDashboardPageProps> = ({ defaultTab }) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const tabParamInit = searchParams.get("tab");
  const initialTab: "listings" | "favorites" =
    tabParamInit === "favorites" || (!tabParamInit && defaultTab === "favorites")
      ? "favorites"
      : "listings";
  const [activeTab, setActiveTab] = useState<"listings" | "favorites">(initialTab);
  const [sellerListings, setSellerListings] = useState<VehicleSellerPrivateDto[]>([]);
  const [loading, setLoading] = useState(true);

  const { favorites } = useVehicleFavorites();
  const { ephemeralVehicles, ephemeralSellerListings } = useEphemeralAutoStudio();

  useEffect(() => {
    const tabParam = searchParams.get("tab");
    if (tabParam === "favorites") setActiveTab("favorites");
    else if (tabParam === "listings") setActiveTab("listings");
  }, [searchParams]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    autoClient
      .getMyListings()
      .then((res) => {
        if (active) setSellerListings(res || []);
      })
      .catch(() => {
        if (active) setSellerListings([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const displayedListings = sellerListings.length > 0 ? sellerListings : ephemeralSellerListings;

  const favoriteVehicles = useMemo(() => {
    const idSet = new Set(favorites);
    return ephemeralVehicles.filter((v) => idSet.has(v.id));
  }, [favorites, ephemeralVehicles]);

  const switchTab = (tab: "listings" | "favorites") => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-[#111317] flex flex-col">
      {/* Header */}
      <section className="bg-[#111317] text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-9 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2">
            <span className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#F87171]">
              Espace Personnel Olma Auto
            </span>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              Mon Garage &amp; Mes Favoris
            </h1>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              to="/auto/estimation"
              className="h-10 px-4 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors border border-white/15"
            >
              <Gauge className="w-4 h-4 text-[#F87171]" />
              <span>Cote Argus</span>
            </Link>
            <button
              type="button"
              onClick={() => navigate("/auto/deposer")}
              className="h-10 px-4 rounded-xl bg-[#C81E2B] hover:bg-[#A61722] text-white text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors cursor-pointer border-none"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Nouvelle annonce</span>
            </button>
          </div>
        </div>
      </section>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Segmented Tabs */}
        <div className="inline-flex bg-white p-1.5 rounded-xl border border-[#E2E5EB]">
          <button
            type="button"
            onClick={() => switchTab("listings")}
            className={`h-9 px-4 rounded-lg text-xs font-extrabold inline-flex items-center gap-2 transition-colors cursor-pointer border-none ${
              activeTab === "listings"
                ? "bg-[#111317] text-white"
                : "bg-transparent text-[#5B6270] hover:text-[#111317]"
            }`}
          >
            <Car className="w-4 h-4" />
            <span>Mes annonces ({displayedListings.length})</span>
          </button>
          <button
            type="button"
            onClick={() => switchTab("favorites")}
            className={`h-9 px-4 rounded-lg text-xs font-extrabold inline-flex items-center gap-2 transition-colors cursor-pointer border-none ${
              activeTab === "favorites"
                ? "bg-[#111317] text-white"
                : "bg-transparent text-[#5B6270] hover:text-[#111317]"
            }`}
          >
            <Heart className="w-4 h-4" />
            <span>Mes favoris ({favorites.length})</span>
          </button>
        </div>

        {/* Tab Content */}
        {activeTab === "listings" ? (
          loading && displayedListings.length === 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[1, 2].map((n) => (
                <div key={n} className="h-32 bg-white rounded-2xl border border-[#E2E5EB] animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {displayedListings.map((item) => {
                const pub = item.publicData;
                const statusLabel =
                  item.status === "active"
                    ? "En ligne"
                    : item.status === "pending_review"
                    ? "En vérification"
                    : item.status;

                return (
                  <Link
                    key={item.id}
                    to={`/auto/vehicules/${pub.id}`}
                    className="bg-white rounded-2xl border border-[#E2E5EB] hover:border-[#111317]/40 p-4 flex items-center gap-4 transition-all hover:shadow-md"
                  >
                    <div className="w-28 h-20 rounded-xl overflow-hidden bg-[#111317] shrink-0">
                      <img src={pub.primaryImageUrl} alt={pub.title} className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#C81E2B]">
                          {statusLabel}
                        </span>
                        <span className="text-[11px] font-semibold text-[#5B6270] inline-flex items-center gap-1 tabular-nums">
                          <Eye className="w-3.5 h-3.5" />
                          {pub.viewCount}
                        </span>
                      </div>
                      <h3 className="text-sm font-black text-[#111317] truncate">{pub.title}</h3>
                      <div className="flex items-center justify-between text-xs text-[#5B6270] tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" />
                          {pub.wilayaName}
                        </span>
                        <span className="font-black text-[#111317]">{formatPriceMillions(pub.price)}</span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )
        ) : favoriteVehicles.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#E2E5EB] py-16 px-6 text-center space-y-4">
            <Heart className="w-10 h-10 text-[#5B6270] mx-auto" />
            <div className="space-y-1">
              <h2 className="text-base font-black text-[#111317]">Aucun véhicule sauvegardé</h2>
              <p className="text-sm text-[#5B6270]">
                Ajoutez vos voitures préférées en favoris pour les retrouver et suivre leur prix ici.
              </p>
            </div>
            <Link
              to="/auto"
              className="inline-flex items-center gap-2 px-5 h-10 rounded-xl bg-[#111317] hover:bg-[#C81E2B] text-white text-xs font-extrabold transition-colors"
            >
              <span>Explorer le showroom</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {favoriteVehicles.map((v) => (
              <VehicleCard key={v.id} vehicle={v} />
            ))}
          </div>
        )}
      </main>

      <OlmaAutoFooter />
    </div>
  );
};

export default AutoUserDashboardPage;
