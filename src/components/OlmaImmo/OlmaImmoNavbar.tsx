import React, { useState, useCallback } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { LayoutGrid, Plus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { UnifiedMessagingDrawer } from '../Chat/UnifiedMessagingDrawer';
import { SuperAppSwitcherModal } from '../common/SuperAppSwitcherModal';
import { OlmaImmoUserMenu } from './OlmaImmoUserMenu';
import { OlmaLanguageSelector } from '../common/OlmaLanguageSelector';

export const OlmaImmoNavbar: React.FC = React.memo(() => {
  const { t } = useTranslation();
  const location = useLocation();
  const { currentUser, openAuthModal } = useAuth();
  const [isMessagingOpen, setIsMessagingOpen] = useState(false);
  const [isSwitcherOpen, setIsSwitcherOpen] = useState(false);

  const handleOpenMessaging = useCallback(() => {
    if (!currentUser) {
      if (openAuthModal) openAuthModal();
      else window.dispatchEvent(new CustomEvent('auth:openModal', { detail: { mode: 'login' } }));
      return;
    }
    setIsMessagingOpen(true);
  }, [currentUser, openAuthModal]);

  const isHome = location.pathname === '/immo' && !location.search;
  const isMap = location.pathname === '/immo/map';
  const isBuy = location.search.includes('type=sale');
  const isRent = location.search.includes('type=rent_long');
  const isOwner =
    location.pathname.startsWith('/immo/owner') || location.pathname.startsWith('/immo/publish');

  const navLinks = [
    { to: '/immo', label: t('nav_explorer', 'Explorer'), active: isHome },
    { to: '/immo/map', label: t('immo_view_map', 'Carte'), active: isMap },
    { to: '/immo?type=sale', label: t('nav_buy', 'Acheter'), active: isBuy },
    { to: '/immo?type=rent_long', label: t('nav_rent', 'Louer'), active: isRent },
    { to: '/immo/owner', label: t('nav_sell', 'Vendre'), active: isOwner },
  ];

  return (
    <header className="sticky top-0 z-40 bg-[#F7F9FC]/95 backdrop-blur-md md:border-b md:border-[#DCE5F2]/80">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-[58px] sm:h-16 gap-2.5">
          {/* Marque OLMA (noir marine gras) + IMMO (bleu cobalt) */}
          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/immo"
              dir="ltr"
              className="inline-flex items-baseline gap-1.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1565F6] rounded-md"
            >
              <span className="text-[22px] sm:text-[24px] font-extrabold tracking-[-0.03em] text-[#0B1A33] leading-none">
                OLMA
              </span>
              <span className="text-[17px] sm:text-[18px] font-semibold tracking-[-0.01em] text-[#1565F6] leading-none">
                IMMO
              </span>
            </Link>

            <button
              type="button"
              onClick={() => setIsSwitcherOpen(true)}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[13px] font-medium text-[#475870] hover:text-[#0D2B5B] hover:bg-[#EDF2FA] transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1565F6]"
              title={t('immo_open_apps_title', 'Ouvrir les applications Olmart')}
              aria-label={t('nav_applications', 'Applications')}
            >
              <LayoutGrid className="w-4 h-4 text-[#1565F6]" />
              <span>{t('nav_applications', 'Applications')}</span>
            </button>
          </div>

          {/* Navigation desktop épurée Soft-UI */}
          <nav
            aria-label={t('immo_nav_aria', 'Navigation Olma Immo')}
            className="hidden md:flex items-center gap-1 bg-[#EDF2FA] p-1 rounded-full border border-white/90"
          >
            {navLinks.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                aria-current={item.active ? 'page' : undefined}
                className={`px-3.5 py-1.5 rounded-full text-[13px] font-medium whitespace-nowrap shrink-0 transition-[background-color,color,box-shadow] duration-150 inline-flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1565F6] ${
                  item.active
                    ? 'bg-white text-[#0D2B5B] font-semibold shadow-[0_3px_10px_rgba(13,43,91,0.08)]'
                    : 'text-[#52637A] hover:text-[#0B1A33]'
                }`}
              >
                <span>{item.label}</span>
              </Link>
            ))}
          </nav>

          {/* Actions droite fidèles à la maquette : + Ajouter, FR, Profil */}
          <div className="flex items-center gap-2 shrink-0">
            <Link
              to="/immo/publish"
              id="olma-immo-nav-owner-link"
              className="olma-soft-navy-cta inline-flex items-center justify-center gap-1 h-9 px-3.5 rounded-full text-white text-[13px] font-semibold transition-[transform,box-shadow,background-color] duration-150 active:scale-[0.97] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1565F6] focus-visible:ring-offset-1"
              aria-label={t('nav_publish_property', 'Publier une annonce')}
            >
              <Plus className="w-[15px] h-[15px] stroke-[2.4] shrink-0" />
              <span>{t('nav_add_short', 'Ajouter')}</span>
            </Link>

            <OlmaLanguageSelector variant="immo-soft" />

            <OlmaImmoUserMenu onOpenMessaging={handleOpenMessaging} />
          </div>
        </div>
      </div>

      {isMessagingOpen && (
        <UnifiedMessagingDrawer
          isOpen={isMessagingOpen}
          onClose={() => setIsMessagingOpen(false)}
        />
      )}

      <SuperAppSwitcherModal
        isOpen={isSwitcherOpen}
        onClose={() => setIsSwitcherOpen(false)}
      />
    </header>
  );
});

OlmaImmoNavbar.displayName = 'OlmaImmoNavbar';
