import React from 'react';
import { Calendar, Settings, Heart, Building2, LayoutDashboard, LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export type ProfileTab = 'overview' | 'favorites' | 'stays' | 'pro' | 'settings';

export interface ProfileNavItem {
  id: ProfileTab;
  label: string;
  icon: LucideIcon;
  badge?: number;
}

interface ProfileNavTabsProps {
  activeTab: ProfileTab;
  favoritesCount: number;
  staysAndVisitsCount: number;
  onSelectTab: (tab: ProfileTab) => void;
  variant: 'mobile' | 'desktop';
}

export const ProfileNavTabs: React.FC<ProfileNavTabsProps> = ({
  activeTab,
  favoritesCount,
  staysAndVisitsCount,
  onSelectTab,
  variant,
}) => {
  const { t } = useTranslation();

  const navTabs: ProfileNavItem[] = [
    { id: 'overview', label: t('immo_tab_overview', 'Vue d’ensemble'), icon: LayoutDashboard },
    { id: 'favorites', label: t('immo_tab_favorites', 'Favoris'), icon: Heart, badge: favoritesCount },
    { id: 'stays', label: t('immo_tab_stays', 'Séjours & Visites'), icon: Calendar, badge: staysAndVisitsCount },
    { id: 'pro', label: t('immo_tab_pro', 'Compte Pro'), icon: Building2 },
    { id: 'settings', label: t('immo_tab_settings', 'Paramètres'), icon: Settings },
  ];

  if (variant === 'mobile') {
    return (
      <div className="md:hidden flex items-center gap-2 overflow-x-auto no-scrollbar pb-1" role="tablist">
        {navTabs.map((tab) => {
          const Icon = tab.icon;
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => onSelectTab(tab.id)}
              className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-full text-xs whitespace-nowrap transition-[transform,box-shadow,background-color] duration-150 active:scale-[0.97] cursor-pointer min-h-[42px] ${
                isSelected ? 'olma-soft-active-pill text-[#1565F6] font-bold' : 'olma-soft-raised text-[#475870] font-semibold'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{tab.label}</span>
              {typeof tab.badge === 'number' && tab.badge > 0 && (
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums ${
                    isSelected ? 'bg-[#1565F6] text-white' : 'bg-[#EDF2FA] text-[#52637A]'
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <aside className="hidden md:block md:col-span-4 lg:col-span-3 space-y-2 sticky top-20" role="tablist" aria-orientation="vertical">
      {navTabs.map((tab) => {
        const Icon = tab.icon;
        const isSelected = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isSelected}
            onClick={() => onSelectTab(tab.id)}
            className={`w-full flex items-center justify-between gap-2 px-4 py-3.5 rounded-[18px] text-[13px] transition-[transform,box-shadow,background-color] duration-150 active:scale-[0.98] cursor-pointer ${
              isSelected ? 'olma-soft-active-pill text-[#1565F6] font-bold' : 'olma-soft-raised text-[#0B1A33] font-semibold hover:bg-[#F4F8FE]'
            }`}
          >
            <span className="flex items-center gap-3 min-w-0">
              <Icon className={`w-4 h-4 shrink-0 ${isSelected ? 'text-[#1565F6]' : 'text-[#52637A]'}`} />
              <span className="truncate">{tab.label}</span>
            </span>
            {typeof tab.badge === 'number' && (
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-bold tabular-nums shrink-0 ${
                  isSelected ? 'bg-[#1565F6] text-white' : 'bg-[#EDF2FA] text-[#52637A]'
                }`}
              >
                {tab.badge}
              </span>
            )}
          </button>
        );
      })}
    </aside>
  );
};
