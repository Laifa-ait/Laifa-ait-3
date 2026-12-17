import React, { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { LogOut, Building2, ArrowLeft, PlusCircle } from 'lucide-react';
import { OlmaImmoShell } from '../../components/OlmaImmo/OlmaImmoShell';
import { ProApplicationSection } from '../../components/OlmaImmo/ProApplicationSection';
import { ProfileFavoritesSection } from '../../components/OlmaImmo/ProfileFavoritesSection';
import { ProfileSettingsSection } from '../../components/OlmaImmo/ProfileSettingsSection';
import { ProfileStaysSection } from '../../components/OlmaImmo/ProfileStaysSection';
import { ProfileOverviewSection, ProfileDashboardMetrics } from '../../components/OlmaImmo/ProfileOverviewSection';
import { ProfileNavTabs, ProfileTab } from '../../components/OlmaImmo/ProfileNavTabs';
import { ImmoAuthGate } from '../../components/OlmaImmo/common/ImmoAuthGate';
import { UnifiedStayItem } from '../../components/OlmaImmo/ProfileStayCard';
import { getFavoritePropertyIds } from '../../utils/realEstateFavorites';
import { apiGet } from '../../lib/api';
import { Booking, PropertyVisit, StoredProperty, VisitRequest } from '../../types/realEstate';

const VALID_TABS: ProfileTab[] = ['overview', 'favorites', 'stays', 'pro', 'settings'];

export const OlmaImmoProfile: React.FC = () => {
  const { t } = useTranslation();
  const { currentUser, userProfile, logout, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialParam = searchParams.get('tab') as ProfileTab | null;
  const [activeTab, setActiveTab] = useState<ProfileTab>(
    initialParam && VALID_TABS.includes(initialParam) ? initialParam : 'overview'
  );

  const [metrics, setMetrics] = useState<ProfileDashboardMetrics>({
    favoritesCount: getFavoritePropertyIds().length,
    staysAndVisitsCount: 0,
    upcomingStaysCount: 0,
    ownerPropertiesCount: 0,
    ownerPendingRequestsCount: 0,
    recentActivity: [],
  });
  const [isMetricsLoading, setIsMetricsLoading] = useState(true);

  const handleTabChange = useCallback(
    (tab: ProfileTab) => {
      setActiveTab(tab);
      setSearchParams(tab === 'overview' ? {} : { tab }, { replace: true });
    },
    [setSearchParams]
  );

  useEffect(() => {
    const param = searchParams.get('tab') as ProfileTab | null;
    if (param && VALID_TABS.includes(param) && param !== activeTab) {
      setActiveTab(param);
    }
  }, [searchParams, activeTab]);

  const loadSummary = useCallback(async () => {
    if (!currentUser) {
      setIsMetricsLoading(false);
      return;
    }
    setIsMetricsLoading(true);
    try {
      const [bookingsRes, visitsRes, ownerPropsRes, ownerVisitsRes, ownerBookingsRes] =
        await Promise.allSettled([
          apiGet<{ success: boolean; data?: Booking[] }>('/api/v1/real-estate/my-bookings'),
          apiGet<{ success: boolean; data?: PropertyVisit[] }>('/api/v1/real-estate/my-visits'),
          apiGet<{ success: boolean; data?: StoredProperty[] }>('/api/v1/real-estate/owner/properties'),
          apiGet<{ success: boolean; data?: VisitRequest[] }>('/api/v1/real-estate/owner/visits'),
          apiGet<{ success: boolean; data?: Booking[] }>('/api/v1/real-estate/bookings?role=owner'),
        ]);

      const unwrap = <T,>(r: PromiseSettledResult<{ success: boolean; data?: T[] }>): T[] =>
        r.status === 'fulfilled' && r.value?.success && Array.isArray(r.value.data) ? r.value.data : [];

      const myBookings = unwrap(bookingsRes);
      const myVisits = unwrap(visitsRes);
      const ownerProps = unwrap(ownerPropsRes);
      const ownerVisits = unwrap(ownerVisitsRes);
      const ownerBookings = unwrap(ownerBookingsRes);

      const recentActivity: UnifiedStayItem[] = [
        ...myBookings.map((b) => ({
          id: b.id,
          propertyId: b.propertyId,
          propertyTitle: b.propertyTitle || t('immo_stay_badge', 'Séjour Vacances'),
          wilaya: b.propertyWilaya || 'Algérie',
          commune: b.propertyCommune || '',
          type: 'stay' as const,
          date: `${b.startDate} → ${b.endDate}`,
          status: b.status,
          price: b.totalPriceDZD,
          imageUrl: b.propertyImage,
        })),
        ...myVisits.map((v) => ({
          id: v.id,
          propertyId: v.propertyId,
          propertyTitle: t('immo_visit_badge', 'Rendez-vous Visite'),
          wilaya: 'Algérie',
          commune: '',
          type: 'visit' as const,
          date: `${v.preferredDate}${v.timeSlot ? ` (${v.timeSlot})` : ''}`,
          status: v.status,
        })),
      ];

      setMetrics({
        favoritesCount: getFavoritePropertyIds().length,
        staysAndVisitsCount: myBookings.length + myVisits.length,
        upcomingStaysCount:
          myBookings.filter((b) => b.status === 'pending' || b.status === 'confirmed').length +
          myVisits.filter((v) => v.status === 'pending' || v.status === 'accepted').length,
        ownerPropertiesCount: ownerProps.length,
        ownerPendingRequestsCount:
          ownerVisits.filter((v) => v.status === 'pending').length +
          ownerBookings.filter((b) => b.status === 'pending').length,
        recentActivity,
      });
    } finally {
      setIsMetricsLoading(false);
    }
  }, [currentUser, t]);

  useEffect(() => {
    if (!authLoading) loadSummary();
  }, [authLoading, loadSummary]);

  useEffect(() => {
    const syncFavs = () => setMetrics((prev) => ({ ...prev, favoritesCount: getFavoritePropertyIds().length }));
    window.addEventListener('olma_immo:favorites_updated', syncFavs);
    return () => window.removeEventListener('olma_immo:favorites_updated', syncFavs);
  }, []);

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/immo');
    } catch {
      // Ignored
    }
  };

  const missingProfileFields: string[] = [];
  if (!userProfile?.displayName && !currentUser?.displayName) missingProfileFields.push(t('immo_field_name', 'votre nom'));
  if (!userProfile?.phoneNumber) missingProfileFields.push(t('immo_field_phone', 'votre téléphone'));
  if (!userProfile?.wilaya) missingProfileFields.push(t('immo_field_wilaya', 'votre wilaya'));
  const profileCompleteness = Math.round(((4 - missingProfileFields.length) / 4) * 100);

  if (authLoading) {
    return (
      <OlmaImmoShell>
        <div className="py-12 space-y-4 animate-pulse">
          <div className="h-24 rounded-[24px] bg-[#E8EFF8]" />
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            {[1, 2, 3, 4].map((i) => <div key={i} className="h-28 rounded-[20px] bg-[#E8EFF8]" />)}
          </div>
        </div>
      </OlmaImmoShell>
    );
  }

  if (!currentUser) {
    return (
      <ImmoAuthGate
        title={t('immo_auth_member_title', 'Espace Membre Olma Immo')}
        description={t('immo_auth_member_desc', 'Connectez-vous pour accéder à votre tableau de bord, vos favoris, vos séjours et vos annonces.')}
        showBackToExplore
      />
    );
  }

  return (
    <OlmaImmoShell className="py-5 md:py-8 space-y-5">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <button
          type="button"
          onClick={() => navigate('/immo')}
          className="olma-soft-raised inline-flex items-center gap-2 text-xs font-semibold text-[#0B1A33] hover:text-[#1565F6] px-4 py-2 rounded-full transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 text-[#1565F6] rtl:rotate-180" />
          <span>{t('immo_back_to_immo', 'Retour à Olma Immo')}</span>
        </button>

        <Link
          to="/immo/publish"
          className="olma-soft-navy-cta inline-flex items-center gap-1.5 px-4 py-2 text-white rounded-full text-xs font-semibold transition-[transform,box-shadow] active:scale-[0.97]"
        >
          <PlusCircle className="w-4 h-4 text-[#93C5FD]" />
          <span>{t('immo_publish_property', 'Publier un bien')}</span>
        </Link>
      </div>

      {/* Top Account Identity Header */}
      <div className="olma-soft-card rounded-[24px] p-5 md:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <div className="w-14 h-14 bg-[#E7F0FD] text-[#1565F6] border border-white rounded-[18px] flex items-center justify-center font-extrabold text-xl uppercase shrink-0">
            {userProfile?.displayName?.charAt(0) || currentUser?.email?.charAt(0) || 'U'}
          </div>
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-extrabold text-[#0B1A33] tracking-tight truncate">
              {userProfile?.displayName || t('immo_my_space', 'Mon Espace Immo')}
            </h1>
            <p className="text-xs text-[#52637A] font-medium mt-0.5 truncate">
              <span dir="ltr" className="inline-block">{currentUser?.email}</span>
              {userProfile?.wilaya ? ` · ${userProfile.wilaya}` : ''}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <Link
            to="/immo/owner"
            className="olma-soft-navy-cta inline-flex items-center gap-1.5 px-4 py-2.5 text-white rounded-full text-xs font-semibold transition-[transform,box-shadow] active:scale-[0.97] whitespace-nowrap"
          >
            <Building2 className="w-4 h-4 text-[#93C5FD]" />
            <span>{t('immo_owner_space_btn', 'Espace Annonceur')}</span>
            {metrics.ownerPendingRequestsCount > 0 && (
              <span className="ms-1 px-1.5 py-0.5 rounded-full bg-amber-400 text-[#0B1A33] text-[10px] font-extrabold tabular-nums">
                {metrics.ownerPendingRequestsCount}
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            className="hidden md:flex items-center gap-2 px-4 py-2.5 olma-soft-raised text-[#475870] rounded-full hover:text-rose-600 transition-colors font-semibold text-xs cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-4 h-4 rtl:rotate-180" />
            <span>{t('immo_sign_out', 'Se déconnecter')}</span>
          </button>
        </div>
      </div>

      <ProfileNavTabs
        variant="mobile"
        activeTab={activeTab}
        favoritesCount={metrics.favoritesCount}
        staysAndVisitsCount={metrics.staysAndVisitsCount}
        onSelectTab={handleTabChange}
      />

      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
        <ProfileNavTabs
          variant="desktop"
          activeTab={activeTab}
          favoritesCount={metrics.favoritesCount}
          staysAndVisitsCount={metrics.staysAndVisitsCount}
          onSelectTab={handleTabChange}
        />

        <section className="md:col-span-8 lg:col-span-9 min-w-0">
          {activeTab === 'overview' && (
            <ProfileOverviewSection
              metrics={metrics}
              isLoading={isMetricsLoading}
              profileCompleteness={profileCompleteness}
              missingProfileFields={missingProfileFields}
              onNavigateTab={handleTabChange}
            />
          )}
          {activeTab === 'favorites' && <ProfileFavoritesSection />}
          {activeTab === 'stays' && <ProfileStaysSection />}
          {activeTab === 'pro' && <ProApplicationSection />}
          {activeTab === 'settings' && <ProfileSettingsSection />}

          <button
            type="button"
            onClick={handleLogout}
            className="md:hidden w-full flex items-center justify-center gap-2 px-4 py-3 rounded-full bg-white hover:bg-rose-50 text-rose-600 font-semibold text-xs border border-rose-200 transition-colors mt-6 cursor-pointer"
          >
            <LogOut className="w-4 h-4 rtl:rotate-180" />
            <span>{t('immo_sign_out', 'Se déconnecter')}</span>
          </button>
        </section>
      </div>
    </OlmaImmoShell>
  );
};
