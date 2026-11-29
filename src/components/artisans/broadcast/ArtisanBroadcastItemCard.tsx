import React from "react";
import { useTranslation } from "react-i18next";
import { MapPin, Phone, MessageCircle, Calendar, User } from "lucide-react";
import { ArtisanJobBroadcast } from "../../../types/artisan";
import { ARTISAN_UI } from "../design/artisanTheme";
import {
  formatArtisanAmount,
  formatArtisanDate,
  localizeTradeName,
} from "../../../utils/artisanI18n";

interface ArtisanBroadcastItemCardProps {
  broadcast: ArtisanJobBroadcast;
  isRegisteredTrade?: boolean;
  onStatusChange?: (id: string, newStatus: ArtisanJobBroadcast["status"]) => void;
}

export const ArtisanBroadcastItemCard: React.FC<ArtisanBroadcastItemCardProps> = ({
  broadcast,
  isRegisteredTrade,
}) => {
  const { t, i18n } = useTranslation();
  const rawPhone = (broadcast.clientPhone || "").trim();
  const cleanPhone = rawPhone.replace(/\D/g, "");
  const waPhone = cleanPhone.startsWith("0") ? `213${cleanPhone.slice(1)}` : cleanPhone;

  const urgencyConfig =
    broadcast.urgency === "urgent"
      ? { label: t("oa.broadcasts.urgency_urgent"), cls: "text-rose-700" }
      : broadcast.urgency === "flexible"
      ? { label: t("oa.broadcasts.urgency_flexible"), cls: "text-[var(--oa-ink-muted)]" }
      : { label: t("oa.broadcasts.urgency_standard"), cls: "text-[var(--oa-accent)]" };

  const tradeLabel = localizeTradeName(broadcast.tradeId, broadcast.tradeName, i18n.language);

  return (
    <div
      className={`p-5 rounded-xl bg-[var(--oa-surface)] border transition-all duration-200 shadow-[var(--oa-shadow-card)] space-y-3.5 ${
        isRegisteredTrade ? "border-[var(--oa-accent)]/45" : "border-[var(--oa-border)]"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--oa-border)] pb-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold text-[var(--oa-ink)]">{tradeLabel}</span>
          {isRegisteredTrade && (
            <span className="text-[11px] font-semibold text-[var(--oa-accent)]">
              · {t("oa.broadcasts.your_trade")}
            </span>
          )}
          <span className={`text-[11px] font-semibold ${urgencyConfig.cls}`}>
            · {urgencyConfig.label}
          </span>
        </div>

        <div className="flex items-center gap-1 text-[11px] text-[var(--oa-ink-muted)] tabular-nums">
          <Calendar className="w-3.5 h-3.5" />
          <span>
            {formatArtisanDate(broadcast.createdAt, i18n.language, {
              day: "numeric",
              month: "short",
            })}
          </span>
        </div>
      </div>

      <div className="space-y-1.5">
        <h3 className="font-semibold text-[var(--oa-ink)] text-sm sm:text-[15px] tracking-tight leading-snug">
          {broadcast.title}
        </h3>
        <p className="text-xs sm:text-[13px] text-[var(--oa-ink-secondary)] leading-relaxed whitespace-pre-line">
          {broadcast.description}
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
        <div className="inline-flex items-center gap-1.5 text-[var(--oa-ink-secondary)] font-medium">
          <MapPin className="w-3.5 h-3.5 text-[var(--oa-accent)] shrink-0" />
          <span>{broadcast.commune}, {broadcast.wilaya}</span>
        </div>

        {broadcast.estimatedBudget ? (
          <span className="font-semibold text-[var(--oa-ink)] tabular-nums">
            {t("oa.broadcasts.budget")} : {formatArtisanAmount(broadcast.estimatedBudget, i18n.language)}
          </span>
        ) : (
          <span className="text-[var(--oa-ink-muted)] text-[11px]">{t("oa.broadcasts.on_quote")}</span>
        )}
      </div>

      <div className="pt-3 border-t border-[var(--oa-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[var(--oa-accent-tint)] text-[var(--oa-accent)] flex items-center justify-center shrink-0">
            <User className="w-4 h-4" />
          </div>
          <div>
            <p className="text-xs font-semibold text-[var(--oa-ink)]">{broadcast.clientName}</p>
            <p className="text-[11px] text-[var(--oa-ink-muted)]">{t("oa.broadcasts.requesting_client")}</p>
          </div>
        </div>

        {rawPhone ? (
          <div className="flex items-center gap-2">
            <a
              href={`tel:${rawPhone}`}
              className={`${ARTISAN_UI.primaryBtn} h-9 px-4 text-xs flex-1 sm:flex-none`}
            >
              <Phone className="w-3.5 h-3.5" />
              <span>{t("oa.broadcasts.call")}</span>
            </a>

            {waPhone && (
              <a
                href={`https://wa.me/${waPhone}`}
                target="_blank"
                rel="noopener noreferrer"
                className={`${ARTISAN_UI.secondaryBtn} w-9 h-9 px-0 shrink-0`}
                title={t("oa.broadcasts.whatsapp_aria")}
                aria-label={t("oa.broadcasts.whatsapp_aria")}
              >
                <MessageCircle className="w-4 h-4 text-[var(--oa-accent)]" />
              </a>
            )}
          </div>
        ) : (
          <span className="text-[11px] font-medium text-[var(--oa-ink-muted)]">
            {t("oa.broadcasts.contact_on_request")}
          </span>
        )}
      </div>
    </div>
  );
};
