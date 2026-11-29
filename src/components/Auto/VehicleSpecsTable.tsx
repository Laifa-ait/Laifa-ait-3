import React from "react";
import {
  Calendar,
  Gauge,
  Fuel,
  Settings2,
  FileCheck2,
  Paintbrush,
  MapPin,
  Check,
} from "lucide-react";
import { VehiclePublicDetailDto } from "../../domains/auto/auto.types";
import {
  formatMileage,
  FUEL_LABELS,
  TRANSMISSION_LABELS,
  PAPER_STATUS_LABELS,
  BODY_CONDITION_LABELS,
} from "../../domains/auto/auto.utils";

export interface VehicleSpecsTableProps {
  vehicle: VehiclePublicDetailDto;
}

export const VehicleSpecsTable: React.FC<VehicleSpecsTableProps> = ({ vehicle }) => {
  const paper = PAPER_STATUS_LABELS[vehicle.paperStatus];
  const body = BODY_CONDITION_LABELS[vehicle.bodyCondition];

  const specs = [
    { label: "Année-modèle", value: String(vehicle.year), icon: Calendar },
    { label: "Kilométrage", value: formatMileage(vehicle.mileage), icon: Gauge },
    { label: "Énergie", value: FUEL_LABELS[vehicle.fuel] || vehicle.fuel, icon: Fuel },
    { label: "Boîte de vitesses", value: TRANSMISSION_LABELS[vehicle.transmission] || vehicle.transmission, icon: Settings2 },
    { label: "Papiers", value: paper?.label || vehicle.paperStatus, icon: FileCheck2 },
    { label: "État carrosserie", value: body?.label || vehicle.bodyCondition, icon: Paintbrush },
    { label: "Localisation", value: `${vehicle.commune}, ${vehicle.wilayaName}`, icon: MapPin },
  ];

  return (
    <div className="space-y-6">
      {/* Specification Matrix */}
      <section className="bg-white rounded-2xl border border-[#E2E5EB] p-6">
        <h2 className="text-base font-black text-[#111317] tracking-tight mb-4">
          Fiche technique &amp; état administratif
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:gap-x-8 gap-y-0">
          {specs.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className="flex items-center justify-between gap-3 py-3 border-b border-[#E2E5EB]/80 last:border-b-0"
              >
                <span className="flex items-center gap-2 text-xs font-semibold text-[#5B6270]">
                  <Icon className="w-4 h-4 text-[#111317] shrink-0" />
                  <span>{item.label}</span>
                </span>
                <span className="text-xs sm:text-sm font-extrabold text-[#111317] text-right tabular-nums">
                  {item.value}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Description */}
      <section className="bg-white rounded-2xl border border-[#E2E5EB] p-6 space-y-3">
        <h2 className="text-base font-black text-[#111317] tracking-tight">
          Présentation du véhicule
        </h2>
        <p className="text-sm text-[#3F4552] leading-relaxed whitespace-pre-line">
          {vehicle.description || "Aucune description détaillée fournie par le vendeur."}
        </p>
      </section>

      {/* Equipped Options */}
      {vehicle.options && vehicle.options.length > 0 && (
        <section className="bg-white rounded-2xl border border-[#E2E5EB] p-6 space-y-4">
          <h2 className="text-base font-black text-[#111317] tracking-tight">
            Équipements &amp; options ({vehicle.options.length})
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
            {vehicle.options.map((opt) => (
              <div
                key={opt}
                className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#111317] py-1.5"
              >
                <Check className="w-4 h-4 text-[#C81E2B] shrink-0" />
                <span>{opt}</span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
