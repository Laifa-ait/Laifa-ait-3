import React, { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import { RefreshCw } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import {
  fetchMyArtisanProfile,
  fetchArtisanMyQuotes,
  fetchArtisanTrades,
  updateArtisanMyProfile,
} from "../../services/artisan.api";
import { fetchMyArtisanOffers } from "../../services/artisanOffers.api";
import { ArtisanProfile, ArtisanQuoteRequest, ArtisanTrade } from "../../types/artisan";
import { ArtisanOffer } from "../../types/artisanOffers";
import {
  ArtisanDashboardLayout,
  ArtisanDashboardTab,
} from "../../components/artisans/dashboard/ArtisanDashboardLayout";
import { ArtisanOverviewTab } from "../../components/artisans/dashboard/ArtisanOverviewTab";
import { ArtisanOffersTab } from "../../components/artisans/dashboard/ArtisanOffersTab";
import { ArtisanOfferForm } from "../../components/artisans/dashboard/ArtisanOfferForm";
import { ArtisanQuotesTab } from "../../components/artisans/dashboard/ArtisanQuotesTab";
import { ArtisanPortfolioTab } from "../../components/artisans/dashboard/ArtisanPortfolioTab";
import { ArtisanAdsCampaignTab } from "../../components/artisans/dashboard/ArtisanAdsCampaignTab";
import { ArtisanSettingsTab } from "../../components/artisans/dashboard/ArtisanSettingsTab";
import { ArtisanIntegratedInbox } from "../../components/artisans/messaging/ArtisanIntegratedInbox";
import { buildArtisanAuthUrl } from "../../utils/authRedirect";
import { invalidateArtisanSessionSummary } from "../../hooks/useArtisanSessionSummary";
import { useArtisanSeo } from "../../hooks/useArtisanSeo";
import { localizeArtisanError } from "../../utils/artisanI18n";

export const ArtisanDashboardPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { currentUser, loading: authLoading } = useAuth();
  const [profile, setProfile] = useState<ArtisanProfile | null>(null);
  const [offers, setOffers] = useState<ArtisanOffer[]>([]);
  const [quotes, setQuotes] = useState<ArtisanQuoteRequest[]>([]);
  const [trades, setTrades] = useState<ArtisanTrade[]>([]);
  const [activeTab, setActiveTab] = useState<ArtisanDashboardTab>("overview");
  const [editingOffer, setEditingOffer] = useState<ArtisanOffer | null>(null);
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [updatingAvailability, setUpdatingAvailability] = useState(false);

  useArtisanSeo({
    title: t("oa.dash.seo_title"),
    description: t("oa.dash.seo_desc"),
    canonicalPath: "/artisans/dashboard",
    noIndex: true,
  });

  const loadData = useCallback(async () => {
    if (!currentUser) return;
    setLoading(true);
    try {
      const myProf = await fetchMyArtisanProfile();
      if (!myProf) {
        navigate("/artisans/devenir-artisan", { replace: true });
        return;
      }
      setProfile(myProf);

      const [myOffers, myQuotes, tradesList] = await Promise.all([
        fetchMyArtisanOffers(),
        fetchArtisanMyQuotes(),
        fetchArtisanTrades(),
      ]);
      setOffers(myOffers);
      setQuotes(myQuotes);
      setTrades(tradesList);
    } finally {
      setLoading(false);
    }
  }, [currentUser, navigate]);

  useEffect(() => {
    if (authLoading) return;
    if (!currentUser) {
      navigate(buildArtisanAuthUrl("/artisans/dashboard", "login"), { replace: true });
      return;
    }
    loadData();
  }, [currentUser, authLoading, loadData, navigate]);

  const handleToggleAvailability = async () => {
    if (!profile) return;
    setUpdatingAvailability(true);
    try {
      const nextVal = !profile.isAvailable;
      const res = await updateArtisanMyProfile({ isAvailable: nextVal });
      if (!res.success) {
        toast.error(localizeArtisanError(res.error, i18n.language) || t("oa.dash.err_availability"));
        return;
      }
      setProfile(res.data || { ...profile, isAvailable: nextVal });
      invalidateArtisanSessionSummary();
      toast.success(nextVal ? t("oa.dash.toast_available") : t("oa.dash.toast_unavailable"));
    } catch {
      toast.error(t("oa.dash.err_availability"));
    } finally {
      setUpdatingAvailability(false);
    }
  };

  if ((loading || authLoading) && !profile) {
    return (
      <div className="min-h-screen bg-[var(--oa-canvas)] flex items-center justify-center">
        <RefreshCw className="w-6 h-6 animate-spin text-[var(--oa-accent)]" />
      </div>
    );
  }

  if (!profile) return null;

  const pendingQuotesCount = quotes.filter((q) => q.status === "pending").length;

  return (
    <ArtisanDashboardLayout
      profile={profile}
      activeTab={activeTab}
      onSelectTab={(tab) => {
        if (tab === "publish" && activeTab !== "publish") {
          setEditingOffer(null);
        }
        setActiveTab(tab);
      }}
      offersCount={offers.length}
      pendingQuotesCount={pendingQuotesCount}
      updatingAvailability={updatingAvailability}
      onToggleAvailability={handleToggleAvailability}
    >
      {activeTab === "overview" && (
        <ArtisanOverviewTab
          profile={profile}
          offers={offers}
          quotes={quotes}
          onNavigateTab={(tab) => {
            if (tab === "publish") setEditingOffer(null);
            setActiveTab(tab);
          }}
        />
      )}

      {activeTab === "offers" && (
        <ArtisanOffersTab
          offers={offers}
          onCreateNew={() => {
            setEditingOffer(null);
            setActiveTab("publish");
          }}
          onEditOffer={(offer) => {
            setEditingOffer(offer);
            setActiveTab("publish");
          }}
          onRefresh={loadData}
        />
      )}

      {activeTab === "publish" && (
        <ArtisanOfferForm
          profile={profile}
          trades={trades}
          editingOffer={editingOffer}
          onSaved={async () => {
            setEditingOffer(null);
            await loadData();
            setActiveTab("offers");
          }}
          onCancel={() => {
            setEditingOffer(null);
            setActiveTab("offers");
          }}
        />
      )}

      {activeTab === "quotes" && (
        <ArtisanQuotesTab
          quotes={quotes}
          onRefreshQuotes={loadData}
          onOpenChat={(convId) => {
            if (convId) setSelectedConversationId(convId);
            setActiveTab("messages");
          }}
        />
      )}

      {activeTab === "messages" && (
        <ArtisanIntegratedInbox
          initialConversationId={selectedConversationId}
          emptySubtitle={t("oa.dash.inbox_empty_pro")}
        />
      )}

      {activeTab === "portfolio" && (
        <ArtisanPortfolioTab profile={profile} onProfileUpdated={loadData} />
      )}

      {activeTab === "ads" && <ArtisanAdsCampaignTab profile={profile} />}

      {activeTab === "settings" && (
        <ArtisanSettingsTab profile={profile} onProfileUpdated={loadData} />
      )}
    </ArtisanDashboardLayout>
  );
};

export default ArtisanDashboardPage;
