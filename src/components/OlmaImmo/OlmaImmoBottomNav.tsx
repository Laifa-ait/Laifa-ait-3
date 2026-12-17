import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Search, Map, LayoutGrid, MessageSquare, User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { UnifiedMessagingDrawer } from '../Chat/UnifiedMessagingDrawer';
import { SuperAppSwitcherModal } from '../common/SuperAppSwitcherModal';

export const OlmaImmoBottomNav: React.FC<{ activeTab?: string }> = ({ activeTab }) => {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const { currentUser, openAuthModal } = useAuth();
  const [isMessagingOpen, setIsMessagingOpen] = useState(false);
  const [isSwitcherOpen, setIsSwitcherOpen] = useState(false);

  const isExplorerActive = location.pathname === '/immo' && !location.search.includes('view=map');
  const isMapActive = location.pathname === '/immo/map' || activeTab === 'map';
  const isProfileActive = location.pathname === '/immo/profile' || activeTab === 'profile';
  const isEditorActive =
    location.pathname.includes('/editor') ||
    location.pathname.includes('/new') ||
    location.pathname.includes('/publish');

  if (isProfileActive || isEditorActive) {
    return null;
  }

  const handleOpenMessaging = () => {
    if (!currentUser) {
      if (openAuthModal) openAuthModal();
      else window.dispatchEvent(new CustomEvent('auth:openModal', { detail: { mode: 'login' } }));
      return;
    }
    setIsMessagingOpen(true);
  };

  const handleProfileClick = () => {
    if (!currentUser) {
      if (openAuthModal) openAuthModal();
      else window.dispatchEvent(new CustomEvent('auth:openModal', { detail: { mode: 'login' } }));
      return;
    }
    navigate('/immo/profile');
  };

  const navItems = [
    {
      id: 'explorer',
      label: t('nav_explorer', 'Explorer'),
      icon: Search,
      isActive: isExplorerActive,
      onClick: () => navigate('/immo'),
    },
    {
      id: 'map',
      label: t('immo_view_map', 'Carte'),
      icon: Map,
      isActive: isMapActive,
      onClick: () => navigate('/immo/map'),
    },
    {
      id: 'univers',
      label: t('nav_applications', 'Apps'),
      icon: LayoutGrid,
      isActive: isSwitcherOpen,
      onClick: () => setIsSwitcherOpen(true),
    },
    {
      id: 'messages',
      label: t('nav_messages_exchanges', 'Messages'),
      icon: MessageSquare,
      isActive: isMessagingOpen,
      onClick: handleOpenMessaging,
    },
    {
      id: 'profile',
      label: t('nav_owner_space', 'Profil'),
      icon: User,
      isActive: isProfileActive,
      onClick: handleProfileClick,
    },
  ];

  return (
    <>
      <div
        className="md:hidden fixed bottom-0 inset-x-0 w-full z-50 bg-white/95 backdrop-blur-md border-t border-[#DCE5F2]"
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        <nav
          aria-label={t('immo_nav_aria', 'Navigation inférieure Olma Immo')}
          className="w-full max-w-lg mx-auto grid grid-cols-5 items-center h-[64px] px-1"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = item.isActive;

            return (
              <button
                key={item.id}
                id={`olma-immo-bottom-${item.id}`}
                type="button"
                onClick={item.onClick}
                title={item.label}
                aria-label={item.label}
                aria-current={active ? 'page' : undefined}
                className="flex flex-col items-center justify-center gap-1 h-full min-h-[44px] cursor-pointer bg-transparent border-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1565F6]"
              >
                <div
                  className={`relative flex items-center justify-center w-14 h-7 rounded-full transition-colors duration-150 ${
                    active ? 'bg-[#E7F0FD] text-[#1565F6]' : 'text-[#52637A]'
                  }`}
                >
                  <Icon className={`w-[20px] h-[20px] ${active ? 'stroke-[2.2]' : 'stroke-[1.8]'}`} />
                </div>
                <span
                  className={`text-[11px] leading-none text-center truncate max-w-full ${
                    active ? 'text-[#1565F6] font-semibold' : 'text-[#52637A] font-medium'
                  }`}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </nav>
      </div>

      {isMessagingOpen && (
        <UnifiedMessagingDrawer
          isOpen={isMessagingOpen}
          onClose={() => setIsMessagingOpen(false)}
        />
      )}

      {isSwitcherOpen && (
        <SuperAppSwitcherModal
          isOpen={isSwitcherOpen}
          onClose={() => setIsSwitcherOpen(false)}
        />
      )}
    </>
  );
};
