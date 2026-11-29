import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  PlusCircle, Edit3, Trash2, PauseCircle, PlayCircle,
  Eye, ExternalLink, Briefcase, AlertCircle,
} from "lucide-react";
import {
  ArtisanOffer,
  ArtisanOfferStatus,
  formatOfferPriceLabel,
} from "../../../types/artisanOffers";
import { deleteArtisanOffer, updateArtisanOffer } from "../../../services/artisanOffers.api";
import { ARTISAN_UI } from "../design/artisanTheme";
import { localizeTradeName } from "../../../utils/artisanI18n";

interface ArtisanOffersTabProps {
  offers: ArtisanOffer[];
  onCreateNew: () => void;
  onEditOffer: (offer: ArtisanOffer) => void;
  onRefresh: () => Promise<void>;
}

const STATUS_META: Record<ArtisanOfferStatus, { labelKey: string; cls: string }> = {
  active: { labelKey: "oa.dash.offer_st_active", cls: "text-[var(--oa-accent)]" },
  pending_review: { labelKey: "oa.dash.offer_st_pending", cls: "text-[var(--oa-gold)]" },
  paused: { labelKey: "oa.dash.offer_st_paused", cls: "text-[var(--oa-ink-muted)]" },
  draft: { labelKey: "oa.dash.offer_st_draft", cls: "text-[var(--oa-ink-muted)]" },
  rejected: { labelKey: "oa.dash.offer_st_rejected", cls: "text-rose-700" },
};

export const ArtisanOffersTab: React.FC<ArtisanOffersTabProps> = ({
  offers, onCreateNew, onEditOffer, onRefresh,
}) => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [filterStatus, setFilterStatus] = useState<ArtisanOfferStatus | "all">("all");
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = offers.filter((o) => filterStatus === "all" || o.status === filterStatus);

  const handleTogglePause = async (offer: ArtisanOffer) => {
    setBusyId(offer.id);
    try {
      const nextStatus = offer.status === "active" ? "paused" : "active";
      await updateArtisanOffer(offer.id, { status: nextStatus });
      await onRefresh();
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (offerId: string) => {
    setBusyId(offerId);
    try {
      await deleteArtisanOffer(offerId);
      await onRefresh();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(["all", "active", "pending_review", "paused", "draft", "rejected"] as const).map(
            (st) => (
              <button
                key={st}
                type="button"
                onClick={() => setFilterStatus(st)}
                className={`${ARTISAN_UI.filterControl} ${
                  filterStatus === st ? ARTISAN_UI.filterActive : ARTISAN_UI.filterIdle
                }`}
              >
                {st === "all"
                  ? t("oa.dash.offers_all", { count: offers.length })
                  : t(STATUS_META[st].labelKey)}
              </button>
            )
          )}
        </div>

        <button
          type="button"
          onClick={onCreateNew}
          className={`${ARTISAN_UI.primaryBtn} h-9 px-4 text-xs self-start`}
        >
          <PlusCircle className="w-3.5 h-3.5" />
          <span>{t("oa.dash.action_new_offer")}</span>
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-[var(--oa-surface)] rounded-xl border border-[var(--oa-border)] p-10 text-center space-y-3">
          <div className="w-11 h-11 rounded-lg bg-[var(--oa-surface-subtle)] text-[var(--oa-ink)] flex items-center justify-center mx-auto">
            <Briefcase className="w-5 h-5" />
          </div>
          <h3 className="font-display text-lg font-semibold text-[var(--oa-ink)]">
            {offers.length === 0 ? t("oa.dash.offers_empty") : t("oa.dash.offers_empty_status")}
          </h3>
          <p className="text-xs text-[var(--oa-ink-muted)] max-w-md mx-auto">
            {t("oa.dash.offers_empty_desc")}
          </p>
          <button
            type="button"
            onClick={onCreateNew}
            className={`${ARTISAN_UI.primaryBtn} h-9 px-4 text-xs`}
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>{t("oa.dash.offers_publish_first")}</span>
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((offer) => {
            const stInfo = STATUS_META[offer.status] || STATUS_META.draft;
            const isBusy = busyId === offer.id;
            const tradeLabel = localizeTradeName(offer.tradeId, offer.tradeName, i18n.language);
            return (
              <div
                key={offer.id}
                className="bg-[var(--oa-surface)] rounded-xl border border-[var(--oa-border)] p-4 flex flex-col sm:flex-row gap-4"
              >
                <div className="w-full sm:w-36 h-24 rounded-lg bg-[var(--oa-surface-subtle)] overflow-hidden shrink-0">
                  {offer.coverImageUrl || offer.images[0] ? (
                    <img
                      src={offer.coverImageUrl || offer.images[0]}
                      alt={offer.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[var(--oa-ink-muted)]">
                      <Briefcase className="w-5 h-5" />
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0 flex flex-col justify-between gap-2.5">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--oa-ink-muted)]">
                        <span className={`font-semibold ${stInfo.cls}`}>{t(stInfo.labelKey)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{tradeLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span>{offer.wilaya}</span>
                      </div>
                      <h3 className="text-sm font-semibold text-[var(--oa-ink)] truncate mt-1">
                        {offer.title}
                      </h3>
                    </div>

                    <p className="text-sm font-bold text-[var(--oa-ink)] tabular-nums shrink-0">
                      {formatOfferPriceLabel(offer, i18n.language)}
                    </p>
                  </div>

                  {offer.status === "rejected" && offer.rejectionReason && (
                    <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-[11px] flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{t("oa.dash.offer_reason", { reason: offer.rejectionReason })}</span>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2.5 border-t border-[var(--oa-border)]">
                    <div className="flex items-center gap-4 text-xs text-[var(--oa-ink-muted)] tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <Eye className="w-3.5 h-3.5" />
                        {t("oa.dash.offer_views", { count: offer.viewsCount || 0 })}
                      </span>
                      <span>{t("oa.dash.offer_quotes", { count: offer.quoteRequestsCount || 0 })}</span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {offer.status === "active" && (
                        <button
                          type="button"
                          onClick={() => navigate(`/artisans/offres/${offer.id}`)}
                          className="h-8 px-2.5 rounded-lg bg-[var(--oa-surface-subtle)] hover:bg-[#e5e2da] text-[var(--oa-ink)] text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>{t("oa.dash.action_view")}</span>
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onEditOffer(offer)}
                        className="h-8 px-2.5 rounded-lg bg-[var(--oa-surface-subtle)] hover:bg-[#e5e2da] text-[var(--oa-ink)] text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>{t("oa.dash.action_edit")}</span>
                      </button>

                      {(offer.status === "active" || offer.status === "paused") && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleTogglePause(offer)}
                          className="h-8 px-2.5 rounded-lg bg-[var(--oa-surface-subtle)] hover:bg-[#e5e2da] text-[var(--oa-ink)] text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                        >
                          {offer.status === "active" ? (
                            <>
                              <PauseCircle className="w-3.5 h-3.5" />
                              <span>{t("oa.dash.action_pause")}</span>
                            </>
                          ) : (
                            <>
                              <PlayCircle className="w-3.5 h-3.5 text-[var(--oa-accent)]" />
                              <span>{t("oa.dash.action_activate")}</span>
                            </>
                          )}
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleDelete(offer.id)}
                        className="h-8 px-2.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{t("oa.dash.offer_delete")}</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
