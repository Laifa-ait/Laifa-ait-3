import React from "react";
import { useNavigate } from "react-router-dom";
import { MapPin, ArrowUpRight, ShieldCheck } from "lucide-react";
import { AUTO_STUDIO_IMAGES } from "../../domains/auto/autoAssets";

export interface ShowroomCardItem {
  id: string;
  name: string;
  city: string;
  wilayaId: number;
  specialty: string;
  vehiclesCount: number;
  imageUrl: string;
}

const SHOWROOMS: ShowroomCardItem[] = [
  {
    id: "alger-hydra",
    name: "Auto Prestige Hydra",
    city: "Hydra, Alger",
    wilayaId: 16,
    specialty: "Berlines & Citadines récentes",
    vehiclesCount: 38,
    imageUrl: AUTO_STUDIO_IMAGES.heroShowroom,
  },
  {
    id: "oran-motors",
    name: "Oran Sélection Motors",
    city: "Bir El Djir, Oran",
    wilayaId: 31,
    specialty: "SUV Familiaux & 4x4",
    vehiclesCount: 29,
    imageUrl: AUTO_STUDIO_IMAGES.tucson,
  },
  {
    id: "setif-distribution",
    name: "Sétif Auto Distribution",
    city: "El Eulma, Sétif",
    wilayaId: 19,
    specialty: "Compactes & Garanties Pro",
    vehiclesCount: 24,
    imageUrl: AUTO_STUDIO_IMAGES.golf8,
  },
];

export const AutoShowroomsSection: React.FC = () => {
  const navigate = useNavigate();

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div className="space-y-1">
          <span className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#C81E2B]">
            Partenaires Agréés
          </span>
          <h2 className="text-xl sm:text-2xl font-black tracking-tight text-[#111317]">
            Showrooms vérifiés en Algérie
          </h2>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {SHOWROOMS.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => navigate(`/auto?wilayaId=${s.wilayaId}`)}
            className="group text-left bg-white rounded-2xl border border-[#E2E5EB] hover:border-[#111317]/40 overflow-hidden transition-all hover:-translate-y-0.5 hover:shadow-lg cursor-pointer p-0"
          >
            <div className="aspect-16/10 bg-[#111317] relative overflow-hidden">
              <img
                src={s.imageUrl}
                alt={s.name}
                className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
              />
              <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#111317]/80 to-transparent" />
              <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-white text-xs font-bold">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#F87171]" />
                  <span>{s.city}</span>
                </span>
                <span className="tabular-nums">{s.vehiclesCount} véhicules</span>
              </div>
            </div>
            <div className="p-4 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-black text-[#111317] group-hover:text-[#C81E2B] transition-colors flex items-center gap-1.5">
                  <span>{s.name}</span>
                  <ShieldCheck className="w-3.5 h-3.5 text-[#C81E2B]" />
                </h3>
                <p className="text-xs text-[#5B6270] mt-0.5">{s.specialty}</p>
              </div>
              <ArrowUpRight className="w-4 h-4 text-[#5B6270] group-hover:text-[#111317] shrink-0" />
            </div>
          </button>
        ))}
      </div>
    </section>
  );
};
