import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export const OlmaImmoSellerBanner: React.FC = () => {
  return (
    <section
      aria-labelledby="olma-immo-owner-heading"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16"
    >
      <div className="rounded-2xl bg-[#173F4F] text-white border-t-2 border-[#C9795D] px-6 py-10 sm:px-10 sm:py-12 lg:px-14 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
        <div className="max-w-2xl">
          <h2
            id="olma-immo-owner-heading"
            className="font-['Playfair_Display',Georgia,serif] text-[26px] sm:text-[34px] font-semibold text-white tracking-[-0.015em] leading-tight"
          >
            Propriétaire ou agence immobilière ?
          </h2>
          <p className="mt-3 text-[15px] sm:text-[16px] text-[#FAF9F6]/85 leading-relaxed">
            Publiez vos biens à vendre, à louer ou en séjour courte durée et gérez vos demandes de visite depuis votre espace dédié.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 shrink-0">
          <Link
            to="/immo/publish"
            className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#FAF9F6] hover:bg-white text-[#173F4F] text-[14px] font-semibold transition-colors duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#173F4F]"
          >
            <span>Publier une annonce</span>
            <ArrowRight className="w-4 h-4" />
          </Link>

          <Link
            to="/immo/owner"
            className="inline-flex items-center justify-center px-3 py-2 text-[14px] font-medium text-[#FAF9F6]/90 hover:text-white underline underline-offset-4 transition-colors duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white rounded-md"
          >
            Accéder à l’espace propriétaire
          </Link>
        </div>
      </div>
    </section>
  );
};
