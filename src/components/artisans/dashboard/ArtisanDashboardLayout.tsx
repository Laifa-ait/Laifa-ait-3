import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  LayoutDashboard, Briefcase, PlusCircle, FileText, MessageSquare,
  Camera, Megaphone, Settings, ExternalLink, Menu, X, CheckCircle2, Clock, Compass,
} from "lucide-react";
import { ArtisanProfile } from "../../../types/artisan";
import { ARTISAN_UI } from "../design/artisanTheme";
import { OlmaArtisanBrandMark } from "../shell/OlmaArtisanBrandMark";
import { OlmaLanguageSelector } from "../../common/OlmaLanguageSelector";
import { isArtisanRtl, localizeTradeName } from "../../../utils/artisanI18n";

export type ArtisanDashboardTab =
  | "overview" | "offers" | "publish" | "quotes" | "messages" | "portfolio" | "ads" | "settings";

interface ArtisanDashboardLayoutProps {
  profile: ArtisanProfile;
  activeTab: ArtisanDashboardTab;
  onSelectTab: (tab: ArtisanDashboardTab) => void;
  offersCount: number;
  pendingQuotesCount: number;
  updatingAvailability: boolean;
  onToggleAvailability: () => void;
  children: React.ReactNode;
}

const TAB_LABEL_KEYS: Record<ArtisanDashboardTab, string> = {
  overview: "oa.dash.tab_overview",
  offers: "oa.dash.tab_offers_long",
  publish: "oa.dash.tab_publish",
  quotes: "oa.dash.tab_quotes_long",
  messages: "oa.dash.tab_messages_long",
  portfolio: "oa.dash.tab_portfolio_long",
  ads: "oa.dash.tab_ads_long",
  settings: "oa.dash.tab_settings_long",
};

export const ArtisanDashboardLayout: React.FC<ArtisanDashboardLayoutProps> = ({
  profile, activeTab, onSelectTab, offersCount, pendingQuotesCount,
  updatingAvailability, onToggleAvailability, children,
}) => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const rtl = isArtisanRtl(i18n.language);
  const tradeLabel = localizeTradeName(profile.tradeId, profile.tradeName, i18n.language);

  const navItems: Array<{
    id: ArtisanDashboardTab;
    label: string;
    icon: React.FC<{ className?: string }>;
    badge?: number;
  }> = [
    { id: "overview", label: t("oa.dash.tab_overview"), icon: LayoutDashboard },
    { id: "offers", label: t("oa.dash.tab_offers_long"), icon: Briefcase, badge: offersCount },
    { id: "publish", label: t("oa.dash.tab_publish"), icon: PlusCircle },
    { id: "quotes", label: t("oa.dash.tab_quotes_long"), icon: FileText, badge: pendingQuotesCount },
    { id: "messages", label: t("oa.dash.tab_messages"), icon: MessageSquare },
    { id: "portfolio", label: t("oa.dash.tab_portfolio"), icon: Camera, badge: profile.portfolio?.length || 0 },
    { id: "ads", label: t("oa.dash.tab_ads_long"), icon: Megaphone },
    { id: "settings", label: t("oa.dash.tab_settings_short"), icon: Settings },
  ];

  const handleSelect = (tab: ArtisanDashboardTab) => {
    onSelectTab(tab);
    setMobileMenuOpen(false);
  };

  const renderNavContent = () => (
    <div className="flex flex-col h-full bg-[var(--oa-surface-dark)] text-white">
      <div className="p-5 border-b border-white/10 space-y-3.5">
        <div className="flex items-center justify-between">
          <OlmaArtisanBrandMark tone="dark" />
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-white/70 hover:bg-white/10 cursor-pointer"
            aria-label={t("oa.dash.close_menu")}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 rounded-lg bg-white/[0.06] border border-white/10 space-y-1">
          <p className="text-xs font-semibold text-white truncate">
            {profile.professionalName || profile.fullName}
          </p>
          <p className="text-[11px] text-white/60 truncate">
            {tradeLabel} · {profile.wilaya}
          </p>
          <p className="pt-1 inline-flex items-center gap-1.5 text-[11px] font-medium text-[#7dd3bc]">
            {profile.status === "approved" ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{t("oa.dash.status_approved")}</span>
              </>
            ) : (
              <>
                <Clock className="w-3.5 h-3.5 text-[#d8a156]" />
                <span className="text-[#d8a156]">{t("oa.dash.status_verifying")}</span>
              </>
            )}
          </p>
        </div>
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                active
                  ? "bg-[var(--oa-accent)] text-white font-semibold"
                  : "text-white/70 hover:bg-white/[0.07] hover:text-white"
              }`}
            >
              <span className="flex items-center gap-2.5 truncate">
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              {typeof item.badge === "number" && item.badge > 0 && (
                <span
                  className={`px-1.5 py-0.5 rounded text-[10px] font-semibold tabular-nums ${
                    active ? "bg-white/20 text-white" : "bg-white/10 text-white/80"
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-white/10 space-y-2">
        <button
          type="button"
          onClick={() => navigate("/artisans/annonces")}
          className="w-full h-9 px-3 rounded-lg bg-white/[0.08] hover:bg-white/[0.14] text-white text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
        >
          <Compass className="w-3.5 h-3.5" />
          <span>{t("oa.dash.nav_broadcasts")}</span>
        </button>
        <button
          type="button"
          onClick={() => navigate("/artisans")}
          className="w-full h-9 px-3 rounded-lg border border-white/15 hover:bg-white/[0.07] text-white/75 hover:text-white text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          <span>{t("oa.dash.nav_public_showcase")}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div dir={rtl ? "rtl" : "ltr"} className="min-h-screen bg-[var(--oa-canvas)] flex font-sans">
      <aside className="hidden lg:block w-[264px] shrink-0 sticky top-0 h-screen">
        {renderNavContent()}
      </aside>

      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-black/55" onClick={() => setMobileMenuOpen(false)} />
          <aside className="relative w-72 max-w-[85vw] h-full shadow-xl z-10">
            {renderNavContent()}
          </aside>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-[#faf9f6]/95 backdrop-blur-md border-b border-[var(--oa-border)] px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden w-9 h-9 rounded-lg border border-[var(--oa-border-strong)] bg-[var(--oa-surface)] text-[var(--oa-ink)] flex items-center justify-center cursor-pointer"
              aria-label={t("oa.dash.open_nav")}
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-[var(--oa-ink-muted)]">{t("oa.dash.workspace_badge")}</p>
              <h1 className="font-display text-base sm:text-lg font-semibold text-[var(--oa-ink)] truncate">
                {t(TAB_LABEL_KEYS[activeTab])}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <OlmaLanguageSelector variant="compact" />
            <button
              type="button"
              disabled={updatingAvailability}
              onClick={onToggleAvailability}
              className={`h-9 px-3 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                profile.isAvailable
                  ? "bg-[var(--oa-accent-tint)] text-[var(--oa-accent)] border-[var(--oa-accent)]/25 hover:bg-[#dcece7]"
                  : "bg-[var(--oa-surface-subtle)] text-[var(--oa-ink-secondary)] border-[var(--oa-border-strong)]"
              }`}
            >
              {profile.isAvailable ? t("oa.dash.available") : t("oa.dash.unavailable")}
            </button>

            <button
              type="button"
              onClick={() => onSelectTab("publish")}
              className={`${ARTISAN_UI.primaryBtn} hidden sm:inline-flex h-9 px-4 text-xs`}
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>{t("oa.dash.offers_new")}</span>
            </button>
          </div>
        </header>

        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
};
