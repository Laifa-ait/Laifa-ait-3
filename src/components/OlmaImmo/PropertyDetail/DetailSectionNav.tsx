import React from 'react';
import { useTranslation } from 'react-i18next';
import { LayoutGrid, Home, ShieldCheck, DollarSign, MapPin } from 'lucide-react';

export type DetailTabKey = 'all' | 'overview' | 'legal' | 'finance' | 'location';

interface DetailSectionNavProps {
  activeTab: DetailTabKey;
  onTabChange: (tab: DetailTabKey) => void;
  legalCount?: number;
  featuresCount?: number;
}

export const DetailSectionNav: React.FC<DetailSectionNavProps> = ({
  activeTab,
  onTabChange,
  legalCount = 0,
  featuresCount = 0,
}) => {
  const { t } = useTranslation();

  const tabs = [
    {
      key: 'all' as DetailTabKey,
      label: t('immo_tab_all', 'Tout voir'),
      icon: LayoutGrid,
    },
    {
      key: 'overview' as DetailTabKey,
      label: t('immo_tab_overview', 'Aperçu & Équipements'),
      icon: Home,
      badge: featuresCount > 0 ? featuresCount : undefined,
    },
    {
      key: 'legal' as DetailTabKey,
      label: t('immo_tab_legal', 'Foncier & Légal'),
      icon: ShieldCheck,
      badge: legalCount > 0 ? legalCount : undefined,
    },
    {
      key: 'finance' as DetailTabKey,
      label: t('immo_tab_finance', 'Conditions & Tarifs'),
      icon: DollarSign,
    },
    {
      key: 'location' as DetailTabKey,
      label: t('immo_tab_location', 'Quartier & Carte'),
      icon: MapPin,
    },
  ];

  return (
    <nav
      aria-label={t('immo_nav_sections_aria', "Navigation des sections de l'annonce")}
      className="sticky top-16 sm:top-20 z-30 bg-[#F7F9FC]/95 backdrop-blur-md py-2 px-1 rounded-full mb-5 overflow-x-auto no-scrollbar"
    >
      <div className="flex items-center gap-2 min-w-max px-0.5">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => onTabChange(tab.key)}
              className={`px-3.5 py-2 rounded-full text-xs transition-[transform,box-shadow,background-color] duration-150 flex items-center gap-1.5 cursor-pointer whitespace-nowrap active:scale-95 ${
                isActive
                  ? 'olma-soft-active-pill text-[#0D2B5B] font-bold'
                  : 'olma-soft-raised text-[#475870] font-semibold hover:text-[#0B1A33] hover:bg-[#F4F8FE]'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-[#1565F6]' : 'text-[#52637A]'}`} />
              <span>{tab.label}</span>
              {typeof tab.badge === 'number' && (
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums ${
                    isActive ? 'bg-[#1565F6] text-white' : 'bg-[#EDF2FA] text-[#475870]'
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
