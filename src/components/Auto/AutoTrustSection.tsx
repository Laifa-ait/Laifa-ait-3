import React from "react";
import { Link } from "react-router-dom";
import { Gauge, Wrench, ShieldCheck, ArrowRight, FileCheck2, Handshake } from "lucide-react";

export const AutoTrustSection: React.FC = () => {
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14">
      <div className="border-t border-[#E2E5EB] pt-12 space-y-10">
        {/* Two Flagship Services Strip */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Link
            to="/auto/estimation"
            className="group rounded-2xl bg-[#111317] text-white p-7 sm:p-8 flex flex-col justify-between gap-6 border border-[#111317] hover:border-[#C81E2B] transition-colors"
          >
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.14em] text-[#F87171]">
                <Gauge className="w-4 h-4" />
                <span>Cote Argus Algérie</span>
              </div>
              <h2 className="text-2xl font-black tracking-tight text-white">
                Connaissez la vraie valeur de votre véhicule en 30 secondes.
              </h2>
              <p className="text-sm text-neutral-300 leading-relaxed max-w-lg">
                Notre simulateur intègre le kilométrage, la motorisation, le statut des papiers (Safia,
                Moudjahid, Wekala) et l&apos;état carrosserie (Sbigha 00) sur le marché algérien.
              </p>
            </div>
            <div className="inline-flex items-center gap-2 text-sm font-extrabold text-white group-hover:text-[#F87171] transition-colors">
              <span>Lancer une estimation gratuite</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </div>
          </Link>

          <Link
            to="/auto/pieces"
            className="group rounded-2xl bg-white text-[#111317] p-7 sm:p-8 flex flex-col justify-between gap-6 border border-[#E2E5EB] hover:border-[#111317] transition-colors"
          >
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.14em] text-[#C81E2B]">
                <Wrench className="w-4 h-4" />
                <span>Pièces Détachées &amp; Casse</span>
              </div>
              <h2 className="text-2xl font-black tracking-tight text-[#111317]">
                Pièces OEM neuves et casse agréée livrées dans 69 wilayas.
              </h2>
              <p className="text-sm text-[#5B6270] leading-relaxed max-w-lg">
                Optiques, kits distribution, freinage ou carrosserie : filtrez par marque, modèle et état
                avec compatibilité mécanique vérifiée par nos comptoirs partenaires.
              </p>
            </div>
            <div className="inline-flex items-center gap-2 text-sm font-extrabold text-[#111317] group-hover:text-[#C81E2B] transition-colors">
              <span>Parcourir le catalogue pièces</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </div>
          </Link>
        </div>

        {/* 3-Pillar Charte de Sécurité Safia (Clean editorial columns, zero nested cards) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <FileCheck2 className="w-5 h-5 text-[#C81E2B] shrink-0" />
              <h3 className="text-sm font-black text-[#111317]">
                Transparence administrative Safia
              </h3>
            </div>
            <p className="text-xs sm:text-sm text-[#5B6270] leading-relaxed">
              Chaque annonce précise clairement la nature des papiers (Carte grise Safia, Licence
              Moudjahid ou Procuration) et l&apos;état exact de la tôlerie avant déplacement.
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-5 h-5 text-[#C81E2B] shrink-0" />
              <h3 className="text-sm font-black text-[#111317]">
                Zéro acompte à distance
              </h3>
            </div>
            <p className="text-xs sm:text-sm text-[#5B6270] leading-relaxed">
              Ne versez jamais d&apos;avance par CCP ou BaridiMob avant d&apos;avoir inspecté le véhicule,
              vérifié le numéro de châssis (VIN) et contrôlé le dossier original.
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <Handshake className="w-5 h-5 text-[#C81E2B] shrink-0" />
              <h3 className="text-sm font-black text-[#111317]">
                Rendez-vous &amp; contrôle mécanique
              </h3>
            </div>
            <p className="text-xs sm:text-sm text-[#5B6270] leading-relaxed">
              Privilégiez une visite en plein jour accompagné d&apos;un tôlier ou d&apos;un scanner OBD
              pour confirmer le kilométrage et l&apos;absence de choc structurel.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
