import React, { useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ChevronLeft } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { OlmaArtisanShell } from "../../components/artisans/shell/OlmaArtisanShell";
import { ArtisanIntegratedInbox } from "../../components/artisans/messaging/ArtisanIntegratedInbox";
import { buildArtisanAuthUrl } from "../../utils/authRedirect";
import { useArtisanSeo } from "../../hooks/useArtisanSeo";

export const ClientArtisanMessagesPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { currentUser, loading } = useAuth();
  const initialConversationId = searchParams.get("conversationId");

  useArtisanSeo({
    title: t("oa.inbox.seo_title"),
    description: t("oa.inbox.seo_desc"),
    canonicalPath: "/artisans/messages",
    noIndex: true,
  });

  useEffect(() => {
    if (!loading && !currentUser) {
      navigate(buildArtisanAuthUrl("/artisans/messages", "login"));
    }
  }, [currentUser, loading, navigate]);

  return (
    <OlmaArtisanShell activeTab="messages">
      <div className="max-w-5xl mx-auto py-6 sm:py-8 pb-16 space-y-5">
        <div className="flex items-center gap-2 text-xs text-[var(--oa-ink-muted)]">
          <button
            type="button"
            onClick={() => navigate("/artisans")}
            className="hover:text-[var(--oa-ink)] inline-flex items-center gap-1 cursor-pointer transition-colors"
          >
            <ChevronLeft className="w-3.5 h-3.5 rtl:rotate-180" />
            <span>{t("oa.inbox.breadcrumb_services")}</span>
          </button>
          <span aria-hidden="true">/</span>
          <span className="font-semibold text-[var(--oa-ink)]">{t("oa.inbox.breadcrumb_current")}</span>
        </div>

        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-[28px] font-semibold text-[var(--oa-ink)] tracking-[-0.02em]">
            {t("oa.inbox.title")}
          </h1>
          <p className="text-xs sm:text-sm text-[var(--oa-ink-muted)]">
            {t("oa.inbox.page_subtitle")}
          </p>
        </div>

        <ArtisanIntegratedInbox
          initialConversationId={initialConversationId}
          emptySubtitle={t("oa.inbox.empty_cta_desc")}
        />
      </div>
    </OlmaArtisanShell>
  );
};

export default ClientArtisanMessagesPage;
