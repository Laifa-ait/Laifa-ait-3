import React, { useEffect, useState, useMemo } from "react";
import { useParams, Link } from "react-router-dom";
import { CarFront, ArrowLeft } from "lucide-react";
import { autoClient } from "../../domains/auto/auto.client";
import { VehiclePublicDetailDto } from "../../domains/auto/auto.types";
import { PRICE_TYPE_LABELS } from "../../domains/auto/auto.utils";
import { useEphemeralAutoStudio } from "../../hooks/useEphemeralAutoStudio";
import { OlmaAutoFooter } from "../../components/Auto/OlmaAutoFooter";
import { VehiclePhotoGallery } from "../../components/Auto/VehiclePhotoGallery";
import { VehicleSpecsTable } from "../../components/Auto/VehicleSpecsTable";
import { VehiclePurchaseSidebar } from "../../components/Auto/VehiclePurchaseSidebar";
import { VehicleCard } from "../../components/Auto/VehicleCard";
import { ContactRevealModal } from "../../components/Auto/ContactRevealModal";
import { ReportListingModal } from "../../components/Auto/ReportListingModal";
import { StickyContactBar } from "../../components/Auto/StickyContactBar";
import { BrandImageLogo } from "../../domains/auto/data/brandLogosMap";

export const VehicleDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [remoteVehicle, setRemoteVehicle] = useState<VehiclePublicDetailDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [contactOpen, setContactOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);

  const { ephemeralVehicles, getEphemeralVehicleById, activeEphemeralVehicle } = useEphemeralAutoStudio();

  const ephemeralMatch = useMemo(() => {
    if (!id) return null;
    if (id.startsWith("ephemeral-")) {
      return getEphemeralVehicleById(id) || activeEphemeralVehicle;
    }
    return null;
  }, [id, getEphemeralVehicleById, activeEphemeralVehicle]);

  useEffect(() => {
    if (!id) return;
    if (id.startsWith("ephemeral-")) {
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    autoClient
      .getPublicListingById(id)
      .then((data) => {
        if (active) setRemoteVehicle(data);
      })
      .catch(() => {
        if (active) setRemoteVehicle(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const vehicle = ephemeralMatch || remoteVehicle;

  const similarVehicles = useMemo(() => {
    if (!vehicle) return [];
    return ephemeralVehicles.filter((v) => v.id !== vehicle.id).slice(0, 3);
  }, [vehicle, ephemeralVehicles]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F6F7F9] flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-[#E2E5EB] border-t-[#C81E2B]" />
      </div>
    );
  }

  if (!vehicle) {
    return (
      <div className="min-h-screen bg-[#F6F7F9] flex flex-col">
        <div className="flex-1 py-16 px-4 text-center space-y-4">
          <CarFront className="w-12 h-12 text-[#5B6270] mx-auto" />
          <h2 className="text-lg font-black text-[#111317]">Véhicule introuvable ou retiré</h2>
          <Link
            to="/auto"
            className="inline-flex items-center gap-2 px-5 h-10 bg-[#111317] hover:bg-[#C81E2B] text-white rounded-xl text-xs font-extrabold transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Retour aux annonces</span>
          </Link>
        </div>
        <OlmaAutoFooter />
      </div>
    );
  }

  const priceTypeLabel = PRICE_TYPE_LABELS[vehicle.priceType] || vehicle.priceType;

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-[#111317] flex flex-col">
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-16 space-y-8">
        {/* Breadcrumb Bar */}
        <div className="flex items-center justify-between gap-3">
          <Link
            to="/auto"
            className="inline-flex items-center gap-2 text-xs font-extrabold text-[#111317] hover:text-[#C81E2B] px-3.5 h-9 rounded-xl bg-white border border-[#E2E5EB] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Retour au showroom</span>
          </Link>

          <Link
            to={`/auto?brand=${encodeURIComponent(vehicle.brand)}`}
            className="inline-flex items-center gap-2 text-xs font-bold text-[#5B6270] hover:text-[#111317] transition-colors"
          >
            <BrandImageLogo brandName={vehicle.brand} className="w-4 h-4 object-contain" />
            <span>Tous les véhicules {vehicle.brand}</span>
          </Link>
        </div>

        {/* Main 2-Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 space-y-6">
            <VehiclePhotoGallery images={vehicle.images} title={`${vehicle.brand} ${vehicle.model}`} />
            <VehicleSpecsTable vehicle={vehicle} />
          </div>

          <div className="lg:col-span-4 space-y-5">
            <VehiclePurchaseSidebar
              vehicle={vehicle}
              onOpenContact={() => setContactOpen(true)}
              onOpenReport={() => setReportOpen(true)}
            />
          </div>
        </div>

        {/* Similar Vehicles */}
        {similarVehicles.length > 0 && (
          <section className="pt-8 border-t border-[#E2E5EB] space-y-5">
            <h2 className="text-lg sm:text-xl font-black tracking-tight text-[#111317]">
              Autres véhicules dans le showroom
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {similarVehicles.map((sim) => (
                <VehicleCard key={sim.id} vehicle={sim} />
              ))}
            </div>
          </section>
        )}
      </main>

      <StickyContactBar
        price={vehicle.price}
        priceTypeLabel={priceTypeLabel}
        onOpenContact={() => setContactOpen(true)}
      />

      <ContactRevealModal
        listingId={vehicle.id}
        vehicleTitle={`${vehicle.brand} ${vehicle.model}`}
        sellerDisplayName={vehicle.sellerDisplayName}
        isOpen={contactOpen}
        onClose={() => setContactOpen(false)}
      />

      <ReportListingModal
        listingId={vehicle.id}
        vehicleTitle={`${vehicle.brand} ${vehicle.model}`}
        isOpen={reportOpen}
        onClose={() => setReportOpen(false)}
      />

      <OlmaAutoFooter />
    </div>
  );
};

export default VehicleDetailPage;
