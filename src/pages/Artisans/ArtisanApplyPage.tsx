import React, { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight, UserPlus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../../context/AuthContext";
import { fetchArtisanTrades, fetchMyArtisanProfile } from "../../services/artisan.api";
import { ArtisanProfile, ArtisanTrade } from "../../types/artisan";
import { OlmaArtisanShell } from "../../components/artisans/shell/OlmaArtisanShell";
import { ArtisanApplyForm } from "../../components/artisans/ArtisanApplyForm";
import { ArtisanApplySuccess } from "../../components/artisans/ArtisanApplySuccess";
import { ARTISAN_UI, isExcludedArtisanTrade } from "../../components/artisans/design/artisanTheme";
import { buildArtisanAuthUrl } from "../../utils/authRedirect";
import { useArtisanSeo } from "../../hooks/useArtisanSeo";

export const ArtisanApplyPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preSelectedTradeId = searchParams.get("tradeId") || "";

  const { currentUser } = useAuth();
  const [trades, setTrades] = useState<ArtisanTrade[]>([]);
  const [submittedProfile, setSubmittedProfile] = useState<ArtisanProfile | null>(null);

  const returnPath = preSelectedTradeId
    ? `/artisans/devenir-artisan?tradeId=${encodeURIComponent(preSelectedTradeId)}`
    : "/artisans/devenir-artisan";

  useEffect(() => {
    fetchArtisanTrades().then((data) =>
      setTrades(data.filter((tr) => !isExcludedArtisanTrade(tr)))
    );

    if (currentUser) {
      fetchMyArtisanProfile().then((existing) => {
        if (existing) {
          navigate("/artisans/dashboard", { replace: true });
        }
      });
    }
  }, [currentUser, navigate]);

  useArtisanSeo({
    title: t("oa.apply.seo_title", "Devenir Artisan sur Olma — Inscription gratuite"),
    description: t(
      "oa.apply.subtitle",
      "Recevez des demandes qualifiées dans votre wilaya, publiez vos prestations et développez votre clientèle sans commission."
    ),
    canonicalPath: "/artisans/devenir-artisan",
  });

  return (
    <OlmaArtisanShell fullWidth activeTab="apply">
      <div id="artisan-apply-page" className="w-full">
        <section className="w-full bg-[var(--oa-surface)] border-b border-[var(--oa-border)] py-8 sm:py-11">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center space-y-2.5">
            <p className="text-xs font-semibold text-[var(--oa-accent)]">
              {t("oa.nav.artisan_space", "Espace Artisan")} · Olma Artisans
            </p>
            <h1 className="font-display text-[clamp(1.75rem,3.4vw,2.5rem)] font-semibold text-[var(--oa-ink)] tracking-[-0.02em] leading-[1.12] text-balance">
              {t("oa.apply.heading_2min", "Créez votre profil en 2 minutes.")}
            </h1>
            <p className="text-xs sm:text-sm text-[var(--oa-ink-muted)] max-w-md mx-auto">
              {t("oa.apply.sub_no_rc", "Gratuit, sans registre de commerce — relié directement à votre compte Olmart.")}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 pt-1 text-xs font-medium text-[var(--oa-ink-secondary)]">
              <span>{t("oa.home.join_perk1", "Inscription gratuite")}</span>
              <span aria-hidden="true" className="text-[var(--oa-border-strong)]">·</span>
              <span>{t("oa.apply.perk_quotes", "Devis & messagerie")}</span>
              <span aria-hidden="true" className="text-[var(--oa-border-strong)]">·</span>
              <span>{t("oa.apply.perk_verified", "Profil vérifié")}</span>
            </div>
          </div>
        </section>

        <div className="max-w-3xl w-full mx-auto px-4 sm:px-6 py-7 sm:py-9">
          {submittedProfile ? (
            <ArtisanApplySuccess artisan={submittedProfile} />
          ) : (
            <div className="space-y-5">
              {!currentUser && (
                <div className="p-4 sm:p-5 rounded-xl bg-[var(--oa-accent-tint)] border border-[var(--oa-accent)]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-sm">
                  <div className="space-y-0.5">
                    <p className="font-semibold text-[var(--oa-ink)]">
                      {t("oa.apply.connect_prompt", "Connectez-vous ou créez votre compte Olmart")}
                    </p>
                    <p className="text-xs text-[var(--oa-ink-muted)]">
                      {t("oa.apply.draft_saved_note", "Vous pouvez remplir le formulaire maintenant — votre brouillon sera conservé automatiquement.")}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => navigate(buildArtisanAuthUrl(returnPath, "login"))}
                      className={`${ARTISAN_UI.secondaryBtn} h-9 px-3.5 text-xs`}
                    >
                      <span>{t("oa.nav.login", "Connexion")}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate(buildArtisanAuthUrl(returnPath, "signup"))}
                      className={`${ARTISAN_UI.primaryBtn} h-9 px-4 text-xs`}
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>{t("oa.apply.signup_btn", "S'inscrire")}</span>
                      <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
                    </button>
                  </div>
                </div>
              )}

              <div className="bg-[var(--oa-surface)] rounded-2xl border border-[var(--oa-border)] shadow-[var(--oa-shadow-card)] overflow-hidden">
                <ArtisanApplyForm
                  trades={trades}
                  initialTradeId={preSelectedTradeId}
                  returnPath={returnPath}
                  onSuccess={(profile) => setSubmittedProfile(profile)}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </OlmaArtisanShell>
  );
};
