import React from "react";
import { Link } from "react-router-dom";
import { Car, ShieldCheck, ArrowUpRight } from "lucide-react";

export const OlmaAutoFooter: React.FC = () => {
  return (
    <footer className="bg-[#111317] text-neutral-300 border-t border-white/10 mt-16 pb-20 md:pb-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b border-white/10">
          {/* Brand Column */}
          <div className="md:col-span-5 space-y-4">
            <Link to="/auto" className="inline-flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-[#1D2129] border border-white/10 flex items-center justify-center relative overflow-hidden">
                <Car className="w-4.5 h-4.5 text-white" />
                <span className="absolute bottom-0 inset-x-0 h-[3px] bg-[#C81E2B]" />
              </div>
              <span className="text-lg font-black tracking-tight text-white">
                OLMA<span className="text-[#C81E2B]">AUTO</span>
              </span>
            </Link>
            <p className="text-sm text-neutral-400 leading-relaxed max-w-md">
              La plateforme automobile dédiée au marché algérien : annonces vérifiées sur 69 wilayas,
              estimation Cote Argus transparente et réseau de pièces détachées d&apos;origine.
            </p>
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-neutral-300">
              <ShieldCheck className="w-4 h-4 text-[#C81E2B] shrink-0" />
              <span>Contrôle carte grise Safia &amp; zéro paiement d&apos;avance avant visite</span>
            </div>
          </div>

          {/* Navigation */}
          <div className="md:col-span-3 space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-[0.14em] text-white">
              Showroom &amp; Services
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/auto" className="text-neutral-400 hover:text-white transition-colors">
                  Explorer les véhicules
                </Link>
              </li>
              <li>
                <Link to="/auto/estimation" className="text-neutral-400 hover:text-white transition-colors">
                  Cote Argus Algérie
                </Link>
              </li>
              <li>
                <Link to="/auto/pieces" className="text-neutral-400 hover:text-white transition-colors">
                  Pièces Détachées &amp; Casse
                </Link>
              </li>
              <li>
                <Link to="/auto/comparer" className="text-neutral-400 hover:text-white transition-colors">
                  Comparateur de véhicules
                </Link>
              </li>
            </ul>
          </div>

          {/* Espace Vendeur & Écosystème */}
          <div className="md:col-span-4 space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-[0.14em] text-white">
              Vendeurs &amp; Écosystème Olmart
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/auto/deposer" className="text-neutral-400 hover:text-white transition-colors">
                  Déposer une annonce gratuite
                </Link>
              </li>
              <li>
                <Link to="/auto/dashboard" className="text-neutral-400 hover:text-white transition-colors">
                  Mon Garage &amp; Favoris
                </Link>
              </li>
              <li>
                <Link
                  to="/"
                  className="inline-flex items-center gap-1.5 text-neutral-400 hover:text-white transition-colors"
                >
                  <span>Olmart Marketplace</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </li>
              <li>
                <Link
                  to="/artisans"
                  className="inline-flex items-center gap-1.5 text-neutral-400 hover:text-white transition-colors"
                >
                  <span>Olma Artisans</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-neutral-500">
          <span>© {new Date().getFullYear()} Olma Auto · Écosystème Olmart Algérie</span>
          <span>69 Wilayas · Cote Argus &amp; Annonces Vérifiées</span>
        </div>
      </div>
    </footer>
  );
};
