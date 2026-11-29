import React, { useEffect, useState, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Filter, RefreshCw, PlusCircle, Briefcase, AlertCircle, Megaphone } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { OlmaArtisanShell } from "../../components/artisans/shell/OlmaArtisanShell";
import { ArtisanBroadcastItemCard } from "../../components/artisans/broadcast/ArtisanBroadcastItemCard";
import { ArtisanJobBroadcastModal } from "../../components/artisans/broadcast/ArtisanJobBroadcastModal";
import {
  BOOKING_CATEGORIES,
  BookingCategoryCard,
} from "../../components/artisans/data/artisanBookingCategories";
import { ALGERIA_WILAYAS_69 } from "../../data/artisanGeo";
import { fetchArtisanJobBroadcasts, fetchMyArtisanProfile } from "../../services/artisan.api";
import { fetchArtisanSponsoredFeed } from "../../services/artisanAds.api";
import { ArtisanNativeBannerAd } from "../../components/artisans/ads/ArtisanNativeBannerAd";
import { ArtisanJobBroadcast, ArtisanProfile } from "../../types/artisan";
import { ArtisanAdCampaign } from "../../types/artisanAds";
import { ARTISAN_UI } from "../../components/artisans/design/artisanTheme";
import { useArtisanSeo } from "../../hooks/useArtisanSeo";
import { localizeTradeName } from "../../utils/artisanI18n";

export const ArtisanBroadcastsPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const initialTrade = searchParams.get("tradeId") || "";

  const [broadcasts, setBroadcasts] = useState<ArtisanJobBroadcast[]>([]);
  const [nativeBanner, setNativeBanner] = useState<ArtisanAdCampaign | null>(null);
  const [myProfile, setMyProfile] = useState<ArtisanProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const [selectedTrade, setSelectedTrade] = useState<string>(initialTrade);
  const [selectedWilaya, setSelectedWilaya] = useState<string>("");
  const [selectedUrgency, setSelectedUrgency] = useState<string>("");

  const [modalCategory, setModalCategory] = useState<BookingCategoryCard | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    let isMounted = true;
    if (user) {
      fetchMyArtisanProfile().then((prof) => {
        if (isMounted && prof) {
          setMyProfile(prof);
          if (!initialTrade && prof.tradeId) {
            setSelectedTrade(prof.tradeId);
          }
        }
      });
    }
    return () => {
      isMounted = false;
    };
  }, [user, initialTrade]);

  const loadBroadcasts = useCallback(async () => {
    setLoading(true);
    try {
      const [data, ads] = await Promise.all([
        fetchArtisanJobBroadcasts({
          tradeId: selectedTrade || undefined,
          wilaya: selectedWilaya || undefined,
          urgency: selectedUrgency || undefined,
        }),
        fetchArtisanSponsoredFeed({
          tradeId: selectedTrade || undefined,
          wilaya: selectedWilaya || undefined,
        }),
      ]);
      setBroadcasts(data);
      setNativeBanner(ads.inFeedBanners[0] || null);
    } finally {
      setLoading(false);
    }
  }, [selectedTrade, selectedWilaya, selectedUrgency]);

  useEffect(() => {
    loadBroadcasts();
  }, [loadBroadcasts]);

  useArtisanSeo({
    title: t("oa.broadcasts.seo_title"),
    description: t("oa.broadcasts.seo_desc"),
    canonicalPath: "/artisans/annonces",
  });

  const handleOpenPublish = (category?: BookingCategoryCard) => {
    setModalCategory(category || BOOKING_CATEGORIES[0]);
    setIsModalOpen(true);
  };

  const myTradeLabel = myProfile
    ? localizeTradeName(myProfile.tradeId, myProfile.tradeName, i18n.language)
    : "";

  return (
    <OlmaArtisanShell activeTab="broadcasts" showBottomNav={!isModalOpen}>
      <div id="artisan-broadcasts-page" className="py-6 sm:py-8 space-y-6">
        {myProfile && (
          <div className="p-5 rounded-xl bg-[var(--oa-accent-tint)] border border-[var(--oa-accent)]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--oa-accent)]">
                <Briefcase className="w-4 h-4" />
                <span>
                  {t("oa.broadcasts.pro_banner_badge")} · {myProfile.professionalName || myProfile.fullName}
                </span>
              </div>
              <h2 className="font-display text-lg font-semibold text-[var(--oa-ink)]">
                {t("oa.broadcasts.pro_banner_title", { trade: myTradeLabel })}
              </h2>
              <p className="text-xs text-[var(--oa-ink-muted)]">
                {t("oa.broadcasts.pro_banner_desc")}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedTrade(myProfile.tradeId)}
              className={`${ARTISAN_UI.primaryBtn} h-9 px-4 text-xs`}
            >
              {t("oa.broadcasts.pro_banner_btn", { trade: myTradeLabel })}
            </button>
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[var(--oa-border)]">
          <div>
            <h1 className="font-display text-2xl sm:text-[28px] font-semibold text-[var(--oa-ink)] tracking-[-0.02em] leading-[1.15] flex items-center gap-2.5">
              <Megaphone className="w-5 h-5 text-[var(--oa-accent)] shrink-0" />
              <span>{t("oa.broadcasts.heading")}</span>
            </h1>
            <p className="text-xs sm:text-[13.5px] text-[var(--oa-ink-muted)] mt-1">
              {t("oa.broadcasts.subheading")}
            </p>
          </div>

          <button
            type="button"
            onClick={() => handleOpenPublish()}
            className={`${ARTISAN_UI.primaryBtn} h-10 px-5 text-xs self-start sm:self-auto`}
          >
            <PlusCircle className="w-4 h-4" />
            <span>{t("oa.broadcasts.publish_need")}</span>
          </button>
        </div>

        <div className="p-4 rounded-xl bg-[var(--oa-surface)] border border-[var(--oa-border)] shadow-[var(--oa-shadow-card)] space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--oa-ink)]">
            <Filter className="w-3.5 h-3.5 text-[var(--oa-accent)]" />
            <span>{t("oa.broadcasts.filter_bar_title")}</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <select
              value={selectedTrade}
              onChange={(e) => setSelectedTrade(e.target.value)}
              className="w-full h-10 px-3 rounded-lg bg-[var(--oa-canvas)] border border-[var(--oa-border-strong)] text-xs font-medium text-[var(--oa-ink)] focus:outline-none focus:border-[var(--oa-accent)] cursor-pointer"
            >
              <option value="">{t("oa.broadcasts.filter_trade")}</option>
              {BOOKING_CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {localizeTradeName(cat.id, cat.name, i18n.language)}
                </option>
              ))}
            </select>

            <select
              value={selectedWilaya}
              onChange={(e) => setSelectedWilaya(e.target.value)}
              className="w-full h-10 px-3 rounded-lg bg-[var(--oa-canvas)] border border-[var(--oa-border-strong)] text-xs font-medium text-[var(--oa-ink)] focus:outline-none focus:border-[var(--oa-accent)] cursor-pointer"
            >
              <option value="">{t("oa.broadcasts.all_wilayas_69")}</option>
              {ALGERIA_WILAYAS_69.map((w) => (
                <option key={w.code} value={w.fullName}>{w.fullName}</option>
              ))}
            </select>

            <select
              value={selectedUrgency}
              onChange={(e) => setSelectedUrgency(e.target.value)}
              className="w-full h-10 px-3 rounded-lg bg-[var(--oa-canvas)] border border-[var(--oa-border-strong)] text-xs font-medium text-[var(--oa-ink)] focus:outline-none focus:border-[var(--oa-accent)] cursor-pointer"
            >
              <option value="">{t("oa.broadcasts.filter_urgency")}</option>
              <option value="urgent">{t("oa.broadcasts.urgency_urgent")}</option>
              <option value="standard">{t("oa.broadcasts.urgency_standard")}</option>
              <option value="flexible">{t("oa.broadcasts.urgency_flexible")}</option>
            </select>
          </div>
        </div>

        {nativeBanner && <ArtisanNativeBannerAd banner={nativeBanner} />}

        {loading ? (
          <div className="py-16 text-center">
            <RefreshCw className="w-6 h-6 animate-spin text-[var(--oa-accent)] mx-auto mb-2" />
            <p className="text-xs text-[var(--oa-ink-muted)] font-medium">{t("oa.broadcasts.loading")}</p>
          </div>
        ) : broadcasts.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {broadcasts.map((broadcast) => (
              <ArtisanBroadcastItemCard
                key={broadcast.id}
                broadcast={broadcast}
                isRegisteredTrade={myProfile?.tradeId === broadcast.tradeId}
              />
            ))}
          </div>
        ) : (
          <div className="py-14 px-4 text-center rounded-xl bg-[var(--oa-surface)] border border-[var(--oa-border)] space-y-4">
            <div className="w-11 h-11 rounded-lg bg-[var(--oa-accent-tint)] text-[var(--oa-accent)] flex items-center justify-center mx-auto">
              <AlertCircle className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h3 className="font-display text-lg font-semibold text-[var(--oa-ink)]">
                {t("oa.broadcasts.empty_title")}
              </h3>
              <p className="text-xs text-[var(--oa-ink-muted)] max-w-sm mx-auto">
                {t("oa.broadcasts.empty_desc")}
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleOpenPublish()}
              className={`${ARTISAN_UI.primaryBtn} h-10 px-5 text-xs`}
            >
              <PlusCircle className="w-4 h-4" />
              <span>{t("oa.broadcasts.publish_first")}</span>
            </button>
          </div>
        )}
      </div>

      <ArtisanJobBroadcastModal
        category={modalCategory}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={() => {
          loadBroadcasts();
        }}
      />
    </OlmaArtisanShell>
  );
};
