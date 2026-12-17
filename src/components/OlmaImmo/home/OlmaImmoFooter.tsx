import React from 'react';
import { Link } from 'react-router-dom';
import { BrandIcon } from '../../ui/BrandIcon';

const SOCIAL_LINKS = [
  { href: 'https://facebook.com/olmart.dz', label: 'Facebook Olmart', icon: 'facebook' as const },
  { href: 'https://instagram.com/olmart.dz', label: 'Instagram Olmart', icon: 'instagram' as const },
  { href: 'https://tiktok.com/@olmart.dz', label: 'TikTok Olmart', icon: 'tiktok' as const },
  { href: 'https://youtube.com/@olmart', label: 'YouTube Olmart', icon: 'youtube' as const },
  { href: 'https://linkedin.com/company/olmart', label: 'LinkedIn Olmart', icon: 'linkedin' as const },
  { href: 'https://x.com/olmart_dz', label: 'X Olmart', icon: 'x' as const },
];

export const OlmaImmoFooter: React.FC = () => {
  return (
    <footer className="w-full bg-[#FAF9F6] border-t border-[#E6E2DB] text-[#202A30]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-14">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10">
          {/* Identité */}
          <div className="lg:col-span-4 space-y-3">
            <Link
              to="/immo"
              className="inline-flex items-baseline gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#173F4F] rounded-md"
            >
              <span className="text-[24px] font-bold tracking-tight text-[#173F4F] font-['Playfair_Display',Georgia,serif]">
                OLMA
              </span>
              <span className="text-[13px] font-semibold tracking-[0.14em] text-[#557786]">
                IMMO
              </span>
            </Link>
            <p className="text-[14px] text-[#68747B] leading-relaxed max-w-sm">
              La plateforme immobilière de l’écosystème Olmart pour acheter, louer, réserver un séjour et publier des biens en Algérie.
            </p>
            <div className="flex items-center flex-wrap gap-2 pt-2">
              {SOCIAL_LINKS.map((s) => (
                <a
                  key={s.icon}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={s.label}
                  className="w-9 h-9 rounded-lg border border-[#E6E2DB] bg-white hover:bg-[#173F4F] hover:border-[#173F4F] text-[#536067] hover:text-white inline-flex items-center justify-center transition-colors duration-150"
                >
                  <BrandIcon name={s.icon} size={15} />
                </a>
              ))}
            </div>
          </div>

          {/* Navigation Olma Immo */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className="text-[14px] font-semibold text-[#173F4F]">Olma Immo</h3>
            <ul className="space-y-2.5 text-[14px] text-[#536067]">
              <li>
                <Link to="/immo" className="hover:text-[#173F4F] transition-colors duration-150">
                  Accueil immobilier
                </Link>
              </li>
              <li>
                <Link to="/immo?type=sale" className="hover:text-[#173F4F] transition-colors duration-150">
                  Biens à acheter
                </Link>
              </li>
              <li>
                <Link to="/immo?type=rent_long" className="hover:text-[#173F4F] transition-colors duration-150">
                  Locations longue durée
                </Link>
              </li>
              <li>
                <Link to="/immo?type=rent_short" className="hover:text-[#173F4F] transition-colors duration-150">
                  Séjours courte durée
                </Link>
              </li>
              <li>
                <Link to="/immo/publish" className="hover:text-[#173F4F] transition-colors duration-150">
                  Publier une annonce
                </Link>
              </li>
              <li>
                <Link to="/immo/owner" className="hover:text-[#173F4F] transition-colors duration-150">
                  Espace propriétaire
                </Link>
              </li>
            </ul>
          </div>

          {/* Écosystème Olmart */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="text-[14px] font-semibold text-[#173F4F]">Écosystème</h3>
            <ul className="space-y-2.5 text-[14px] text-[#536067]">
              <li>
                <Link to="/" className="hover:text-[#173F4F] transition-colors duration-150">
                  Olmart Marketplace
                </Link>
              </li>
              <li>
                <Link to="/shop" className="hover:text-[#173F4F] transition-colors duration-150">
                  Catalogue général
                </Link>
              </li>
              <li>
                <Link to="/auto" className="hover:text-[#173F4F] transition-colors duration-150">
                  Olma Auto
                </Link>
              </li>
              <li>
                <Link to="/artisans" className="hover:text-[#173F4F] transition-colors duration-150">
                  Olma Artisan
                </Link>
              </li>
            </ul>
          </div>

          {/* Légal & Contact */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className="text-[14px] font-semibold text-[#173F4F]">Aide & Légal</h3>
            <ul className="space-y-2.5 text-[14px] text-[#536067]">
              <li>
                <Link to="/support" className="hover:text-[#173F4F] transition-colors duration-150">
                  Centre d’assistance
                </Link>
              </li>
              <li>
                <Link to="/privacy-policy" className="hover:text-[#173F4F] transition-colors duration-150">
                  Protection des données
                </Link>
              </li>
              <li>
                <Link to="/terms-of-service" className="hover:text-[#173F4F] transition-colors duration-150">
                  Conditions d’utilisation
                </Link>
              </li>
              <li>
                <a
                  href="mailto:contact@olmart.dz"
                  className="hover:text-[#173F4F] transition-colors duration-150"
                >
                  contact@olmart.dz
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-[#E6E2DB] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-[13px] text-[#68747B]">
          <p>© {new Date().getFullYear()} Olmart — Olma Immo. Tous droits réservés.</p>
          <p>Plateforme immobilière algérienne.</p>
        </div>
      </div>
    </footer>
  );
};
