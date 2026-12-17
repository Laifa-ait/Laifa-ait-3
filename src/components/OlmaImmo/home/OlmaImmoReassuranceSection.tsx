import React from 'react';

const PLATFORM_PILLARS = [
  {
    title: 'Recherche géographique précise',
    description:
      'Filtrez les biens par wilaya, daïra ou commune et explorez directement les annonces sur la carte interactive.',
  },
  {
    title: 'Critères immobiliers structurés',
    description:
      'Consultez d’un coup d’œil le prix en DZD, la surface, le nombre de pièces et les documents juridiques renseignés (acte notarié, livret foncier).',
  },
  {
    title: 'Contact et visites centralisés',
    description:
      'Échangez via la messagerie intégrée et envoyez vos demandes de visite ou de réservation de séjour sans quitter la plateforme.',
  },
  {
    title: 'Outils dédiés aux propriétaires et pros',
    description:
      'Publiez vos biens, gérez vos disponibilités et suivez vos demandes depuis un espace propriétaire dédié.',
  },
];

export const OlmaImmoReassuranceSection: React.FC = () => {
  return (
    <section
      aria-labelledby="olma-immo-why-heading"
      className="w-full bg-[#F1EEE8] border-y border-[#E6E2DB]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="max-w-2xl mb-10">
          <h2
            id="olma-immo-why-heading"
            className="font-['Playfair_Display',Georgia,serif] text-[26px] sm:text-[32px] font-semibold text-[#202A30] tracking-[-0.015em] leading-tight"
          >
            Pourquoi utiliser Olma Immo ?
          </h2>
          <p className="mt-2 text-[15px] text-[#536067] leading-relaxed">
            Des fonctionnalités concrètes conçues pour simplifier l’achat, la location et la gestion immobilière en Algérie.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-6">
          {PLATFORM_PILLARS.map((item) => (
            <div
              key={item.title}
              className="pt-5 border-t border-[#D4CEC4] flex flex-col gap-2"
            >
              <h3 className="text-[16px] font-semibold text-[#173F4F] leading-snug">
                {item.title}
              </h3>
              <p className="text-[14px] sm:text-[15px] text-[#536067] leading-relaxed">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
