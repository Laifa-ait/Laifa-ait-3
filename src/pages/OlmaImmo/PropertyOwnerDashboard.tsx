import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { OlmaImmoShell } from '../../components/OlmaImmo/OlmaImmoShell';
import { UnifiedMessagingDrawer } from '../../components/Chat/UnifiedMessagingDrawer';
import {
  StoredProperty, VisitRequest, Booking, PropertyStatus,
  VisitStatus, BookingStatus, ProApplicationData, ProApplicationResponse,
} from '../../types/realEstate';
import { InitiateConversationDTO } from '../../types/messaging';
import { apiGet, apiPut, apiDelete } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

import { OwnerHeaderStats } from '../../components/OlmaImmo/OwnerDashboard/OwnerHeaderStats';
import { OwnerAnalyticsPanel } from '../../components/OlmaImmo/OwnerDashboard/OwnerAnalyticsPanel';
import { OwnerPropertiesList } from '../../components/OlmaImmo/OwnerDashboard/OwnerPropertiesList';
import { OwnerVisitsList } from '../../components/OlmaImmo/OwnerDashboard/OwnerVisitsList';
import { OwnerBookingsList } from '../../components/OlmaImmo/OwnerDashboard/OwnerBookingsList';
import { OwnerProBadge } from '../../components/OlmaImmo/OwnerDashboard/OwnerProBadge';
import { ImmoConfirmDialog } from '../../components/OlmaImmo/common/ImmoConfirmDialog';
import { ImmoAuthGate } from '../../components/OlmaImmo/common/ImmoAuthGate';

export const PropertyOwnerDashboard: React.FC = () => {
  const { t } = useTranslation();
  const { currentUser, loading: authLoading } = useAuth();
  const [activeTab, setActiveTab] = useState<'properties' | 'visits' | 'bookings'>('properties');
  const [properties, setProperties] = useState<StoredProperty[]>([]);
  const [visits, setVisits] = useState<VisitRequest[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [proApplication, setProApplication] = useState<ProApplicationData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [chatContext, setChatContext] = useState<InitiateConversationDTO | undefined>(undefined);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<{ id: string; title: string } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadDashboardData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [propsRes, visitsRes, bookingsRes, proRes] = await Promise.allSettled([
        apiGet<{ success: boolean; data?: StoredProperty[] }>('/api/v1/real-estate/owner/properties'),
        apiGet<{ success: boolean; data?: VisitRequest[] }>('/api/v1/real-estate/owner/visits'),
        apiGet<{ success: boolean; data?: Booking[] }>('/api/v1/real-estate/bookings?role=owner'),
        apiGet<ProApplicationResponse>('/api/v1/real-estate/pro-application'),
      ]);
      if (propsRes.status === 'fulfilled' && propsRes.value?.success && propsRes.value.data) setProperties(propsRes.value.data);
      if (visitsRes.status === 'fulfilled' && visitsRes.value?.success && visitsRes.value.data) setVisits(visitsRes.value.data);
      if (bookingsRes.status === 'fulfilled' && bookingsRes.value?.success && bookingsRes.value.data) setBookings(bookingsRes.value.data);
      if (proRes.status === 'fulfilled' && proRes.value?.success) setProApplication(proRes.value.data || null);
    } catch {
      toast.error('Impossible de charger les données du tableau de bord');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!currentUser && !authLoading) {
      setIsLoading(false);
      return;
    }
    if (currentUser) loadDashboardData();
  }, [currentUser, authLoading, loadDashboardData]);

  const handleUpdatePropertyStatus = async (propertyId: string, status: PropertyStatus) => {
    try {
      const res = await apiPut<{ success: boolean }>(`/api/v1/real-estate/properties/${propertyId}/status`, { status });
      if (res.success) {
        toast.success('Statut de l’annonce mis à jour');
        setProperties((prev) => prev.map((p) => (p.id === propertyId ? { ...p, status } : p)));
      }
    } catch {
      toast.error('Erreur lors de la mise à jour');
    }
  };

  const confirmDeleteProperty = async () => {
    if (!pendingDelete) return;
    setIsDeleting(true);
    try {
      const res = await apiDelete<{ success: boolean; error?: string }>(`/api/v1/real-estate/properties/${pendingDelete.id}`);
      if (res.success) {
        toast.success('Annonce supprimée avec succès');
        setProperties((prev) => prev.filter((p) => p.id !== pendingDelete.id));
        setPendingDelete(null);
      } else {
        toast.error(res.error || 'Erreur lors de la suppression');
      }
    } catch {
      toast.error("Erreur lors de la suppression de l'annonce");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleUpdateVisitStatus = async (visitId: string, status: VisitStatus) => {
    try {
      const res = await apiPut<{ success: boolean }>(`/api/v1/real-estate/visits/${visitId}/status`, { status });
      if (res.success) {
        toast.success(status === 'accepted' ? 'Visite acceptée' : status === 'completed' ? 'Visite marquée effectuée' : 'Visite refusée');
        setVisits((prev) => prev.map((v) => (v.id === visitId ? { ...v, status } : v)));
      }
    } catch {
      toast.error('Erreur lors de la mise à jour de la visite');
    }
  };

  const handleUpdateBookingStatus = async (bookingId: string, status: BookingStatus) => {
    try {
      const res = await apiPut<{ success: boolean }>(`/api/v1/real-estate/bookings/${bookingId}/status`, { status });
      if (res.success) {
        toast.success(status === 'confirmed' ? 'Réservation acceptée' : status === 'completed' ? 'Séjour marqué terminé' : 'Réservation refusée');
        setBookings((prev) => prev.map((b) => (b.id === bookingId ? { ...b, status } : b)));
      }
    } catch {
      toast.error('Erreur lors de la mise à jour de la réservation');
    }
  };

  if (!currentUser && !authLoading) {
    return (
      <ImmoAuthGate
        description={t('immo_auth_owner_desc', 'Connectez-vous à votre compte Olmart pour gérer vos annonces, demandes de visite et séjours.')}
        showBackToExplore
      />
    );
  }

  const totalViews = properties.reduce((acc, p) => acc + (p.viewsCount || 0), 0);
  const totalRevenue = bookings
    .filter((b) => b.status === 'confirmed' || b.status === 'completed')
    .reduce((acc, b) => acc + (b.totalPriceDZD || 0), 0);
  const pendingVisitsCount = visits.filter((v) => v.status === 'pending').length;
  const pendingBookingsCount = bookings.filter((b) => b.status === 'pending').length;

  return (
    <OlmaImmoShell className="py-6 sm:py-8 space-y-6">
      <Link to="/immo/profile" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#475870] hover:text-[#1565F6] transition-colors">
        <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" />
        <span>{t('immo_back_to_space', 'Retour à mon espace')}</span>
      </Link>

      <OwnerHeaderStats
        propertiesCount={properties.length}
        totalViews={totalViews}
        visitsCount={visits.length}
        bookingsCount={bookings.length}
        totalRevenueDZD={totalRevenue}
        pendingVisitsCount={pendingVisitsCount}
        pendingBookingsCount={pendingBookingsCount}
        isLoading={isLoading}
        onRefresh={loadDashboardData}
      />

      {!isLoading && (
        <OwnerAnalyticsPanel properties={properties} visits={visits} bookings={bookings} onJumpToTab={setActiveTab} />
      )}

      <OwnerProBadge proApplication={proApplication} />

      <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar pb-1" role="tablist">
        {[
          { id: 'properties' as const, label: `${t('immo_owner_tab_properties', 'Mes Annonces')} (${properties.length})`, pending: 0 },
          { id: 'visits' as const, label: `${t('immo_owner_tab_visits', 'Demandes de Visite')} (${visits.length})`, pending: pendingVisitsCount },
          { id: 'bookings' as const, label: `${t('immo_owner_tab_bookings', 'Réservations Séjours')} (${bookings.length})`, pending: pendingBookingsCount },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 rounded-full text-[13px] whitespace-nowrap transition-[transform,box-shadow,background-color] duration-150 active:scale-[0.97] cursor-pointer inline-flex items-center gap-2 tabular-nums ${
              activeTab === tab.id
                ? 'olma-soft-active-pill text-[#0D2B5B] font-bold'
                : 'olma-soft-raised text-[#475870] font-semibold hover:text-[#0B1A33] hover:bg-[#F4F8FE]'
            }`}
          >
            <span>{tab.label}</span>
            {tab.pending > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-extrabold tabular-nums">
                {tab.pending}
              </span>
            )}
          </button>
        ))}
      </div>

      {activeTab === 'properties' && (
        <OwnerPropertiesList
          properties={properties}
          isLoading={isLoading}
          onUpdateStatus={handleUpdatePropertyStatus}
          onDeleteProperty={(id, title) => setPendingDelete({ id, title })}
        />
      )}

      {activeTab === 'visits' && (
        <OwnerVisitsList
          visits={visits}
          isLoading={isLoading}
          onUpdateStatus={handleUpdateVisitStatus}
          onOpenChat={(visit) => {
            if (!visit.visitorId) return;
            setChatContext({
              type: 'REAL_ESTATE_INQUIRY',
              recipientId: visit.visitorId,
              context: { propertyId: visit.propertyId, referenceTitle: visit.propertyTitle || 'Demande de visite' },
              initialMessage: `Bonjour ${visit.visitorName}, suite à votre demande de visite pour le ${visit.preferredDate} (${visit.timeSlot})...`,
            });
            setIsChatOpen(true);
          }}
        />
      )}

      {activeTab === 'bookings' && (
        <OwnerBookingsList
          bookings={bookings}
          isLoading={isLoading}
          onUpdateStatus={handleUpdateBookingStatus}
          onOpenChat={(booking) => {
            if (!booking.tenantId) return;
            setChatContext({
              type: 'REAL_ESTATE_INQUIRY',
              recipientId: booking.tenantId,
              context: {
                propertyId: booking.propertyId,
                referenceTitle: booking.propertyTitle || 'Réservation',
                referenceImageUrl: booking.propertyImage,
                referencePriceDZD: booking.totalPriceDZD,
              },
              initialMessage: `Bonjour, concernant votre réservation de séjour du ${booking.startDate} au ${booking.endDate}...`,
            });
            setIsChatOpen(true);
          }}
        />
      )}

      <ImmoConfirmDialog
        isOpen={Boolean(pendingDelete)}
        title={t('immo_owner_delete_title', 'Supprimer cette annonce ?')}
        description={`L'annonce "${pendingDelete?.title || ''}" sera définitivement retirée de la plateforme Olma Immo.`}
        confirmLabel={t('immo_owner_delete_confirm', 'Supprimer définitivement')}
        cancelLabel={t('immo_bookings_keep', 'Conserver')}
        variant="danger"
        isProcessing={isDeleting}
        onConfirm={confirmDeleteProperty}
        onCancel={() => setPendingDelete(null)}
      />

      {isChatOpen && (
        <UnifiedMessagingDrawer isOpen={isChatOpen} onClose={() => setIsChatOpen(false)} initialContext={chatContext} />
      )}
    </OlmaImmoShell>
  );
};
