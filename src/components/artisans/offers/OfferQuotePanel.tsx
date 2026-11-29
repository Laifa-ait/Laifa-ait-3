import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Send, ShieldCheck, MessageSquare, CheckCircle2, AlertCircle, Lock } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ArtisanOffer, formatOfferPriceLabel } from "../../../types/artisanOffers";
import { submitOfferQuoteAndOpenChat } from "../../../services/artisanOffers.api";
import { useAuth } from "../../../context/AuthContext";
import { WilayaCommuneSelector } from "../WilayaCommuneSelector";
import { ARTISAN_UI } from "../design/artisanTheme";
import { buildArtisanAuthUrl } from "../../../utils/authRedirect";
import { localizeArtisanError } from "../../../utils/artisanI18n";

interface OfferQuotePanelProps {
  offer: ArtisanOffer;
}

const INPUT_CLASS =
  "w-full h-10 px-3 rounded-lg bg-[var(--oa-canvas)] border border-[var(--oa-border-strong)] focus:border-[var(--oa-accent)] focus:bg-[var(--oa-surface)] text-xs text-[var(--oa-ink)] outline-none transition-colors";

export const OfferQuotePanel: React.FC<OfferQuotePanelProps> = ({ offer }) => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { currentUser, user } = useAuth();

  const [description, setDescription] = useState("");
  const [wilaya, setWilaya] = useState(offer.wilaya || "Alger");
  const [commune, setCommune] = useState(offer.communes[0] || "");
  const [urgency, setUrgency] = useState<"urgent" | "standard" | "flexible">("standard");
  const [preferredDate, setPreferredDate] = useState("");
  const [estimatedBudget, setEstimatedBudget] = useState<string>("");

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [chatWarning, setChatWarning] = useState<string | null>(null);
  const [createdConversationId, setCreatedConversationId] = useState<string | null>(null);
  const [quoteSent, setQuoteSent] = useState(false);

  const isOwnOffer = Boolean(currentUser && currentUser.uid === offer.ownerId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!currentUser) {
      navigate(buildArtisanAuthUrl(`/artisans/offres/${offer.id}`, "login"));
      return;
    }

    if (!description.trim() || !wilaya || !commune) {
      setErrorMsg(t("oa.offer.err_fill_fields", "Veuillez décrire votre besoin et préciser votre wilaya et commune."));
      return;
    }

    setSubmitting(true);
    try {
      const res = await submitOfferQuoteAndOpenChat({
        offerId: offer.id,
        artisanId: offer.artisanId,
        tradeId: offer.tradeId,
        offerTitle: offer.title,
        offerImageUrl: offer.coverImageUrl || offer.images[0],
        clientName: user?.displayName || currentUser.displayName || t("oa.nav.client_olmart", "Client Olmart"),
        description: description.trim(),
        wilaya,
        commune,
        urgency,
        preferredDate: preferredDate || undefined,
        estimatedBudget: estimatedBudget ? Number(estimatedBudget) : undefined,
      });

      if (!res.success) {
        setErrorMsg(
          localizeArtisanError(res.error, i18n.language) ||
            t("oa.offer.err_send_failed", "Impossible d'envoyer la demande pour le moment.")
        );
        return;
      }

      setQuoteSent(true);
      setChatWarning(res.chatWarning || null);
      if (res.conversationId) setCreatedConversationId(res.conversationId);
    } catch {
      setErrorMsg(t("oa.offer.err_network", "Erreur réseau. Veuillez réessayer."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <aside className="bg-[var(--oa-surface)] rounded-xl border border-[var(--oa-border-strong)] p-5 sm:p-6 space-y-5 lg:sticky lg:top-24">
      <div className="border-b border-[var(--oa-border)] pb-4 space-y-1">
        <p className="text-xs font-medium text-[var(--oa-ink-muted)]">
          {t("oa.offer.indicative_pricing", "Tarification indicative")}
        </p>
        <p className="text-2xl font-bold text-[var(--oa-ink)] tabular-nums">
          {formatOfferPriceLabel(offer, i18n.language)}
        </p>
        <p className="text-xs text-[var(--oa-ink-muted)]">
          {t("oa.offer.free_quote_secure", "Devis gratuit et échange sécurisé via Olma Artisans.")}
        </p>
      </div>

      {quoteSent ? (
        <div className="space-y-3.5 py-1">
          <div className="p-4 rounded-lg bg-[var(--oa-accent-tint)] border border-[var(--oa-accent)]/20 space-y-1.5">
            <p className="text-sm font-semibold text-[var(--oa-ink)] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[var(--oa-accent)] shrink-0" />
              <span>{t("oa.offer.request_sent", "Demande transmise")}</span>
            </p>
            <p className="text-xs text-[var(--oa-ink-secondary)] leading-relaxed">
              {offer.artisanName} {t("oa.offer.received_by", "a bien reçu votre demande. Poursuivez l'échange dans la messagerie directe.")}
            </p>
          </div>

          {chatWarning && (
            <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>{chatWarning}</span>
            </div>
          )}

          <button
            type="button"
            onClick={() =>
              navigate(createdConversationId ? `/artisans/messages?conversationId=${encodeURIComponent(createdConversationId)}` : "/artisans/messages")
            }
            className={`${ARTISAN_UI.primaryBtn} w-full h-11 text-xs`}
          >
            <MessageSquare className="w-4 h-4" />
            <span>{t("oa.offer.open_inbox", "Ouvrir la messagerie")}</span>
          </button>

          <button type="button" onClick={() => navigate("/artisans/mes-demandes")} className={`${ARTISAN_UI.secondaryBtn} w-full h-10 text-xs`}>
            {t("oa.offer.track_quotes", "Suivre mes commandes & devis")}
          </button>
        </div>
      ) : isOwnOffer ? (
        <div className="p-4 rounded-lg bg-[var(--oa-canvas)] border border-[var(--oa-border)] space-y-3">
          <p className="text-xs font-medium text-[var(--oa-ink-secondary)]">
            {t("oa.offer.own_offer", "Ceci est votre propre offre publiée.")}
          </p>
          <button
            type="button"
            onClick={() => navigate("/artisans/dashboard")}
            className={`${ARTISAN_UI.primaryBtn} w-full h-10 text-xs`}
          >
            {t("oa.offer.manage_in_space", "Gérer dans mon Espace Artisan")}
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-3.5">
          {errorMsg && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--oa-ink)]">
              {t("oa.offer.your_need", "Votre besoin *")}
            </label>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t("oa.offer.need_placeholder", "Décrivez votre projet (surface, état actuel, précisions...)")}
              className="w-full p-3 rounded-lg bg-[var(--oa-canvas)] border border-[var(--oa-border-strong)] focus:border-[var(--oa-accent)] focus:bg-[var(--oa-surface)] text-xs text-[var(--oa-ink)] outline-none transition-colors"
            />
          </div>

          <WilayaCommuneSelector
            selectedWilaya={wilaya}
            selectedCommune={commune}
            onWilayaChange={(w) => setWilaya(w)}
            onCommuneChange={(c) => setCommune(c)}
          />

          <div className="grid grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[var(--oa-ink)]">
                {t("oa.offer.delay_field", "Délai")}
              </label>
              <select
                value={urgency}
                onChange={(e) => setUrgency(e.target.value as "urgent" | "standard" | "flexible")}
                className={INPUT_CLASS}
              >
                <option value="urgent">{t("oa.offer.urgency_24_48", "Urgent (24-48h)")}</option>
                <option value="standard">{t("oa.offer.urgency_week", "Cette semaine")}</option>
                <option value="flexible">{t("oa.offer.urgency_flexible", "Flexible")}</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-[var(--oa-ink)]">
                {t("oa.offer.preferred_date", "Date souhaitée")}
              </label>
              <input
                type="date"
                value={preferredDate}
                onChange={(e) => setPreferredDate(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-[var(--oa-ink)]">
              {t("oa.offer.budget_optional", "Budget estimatif (DA, facultatif)")}
            </label>
            <input
              type="number"
              min={0}
              placeholder={t("oa.offer.budget_example", "Ex : 15000")}
              value={estimatedBudget}
              onChange={(e) => setEstimatedBudget(e.target.value)}
              className={`${INPUT_CLASS} tabular-nums`}
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className={`${ARTISAN_UI.primaryBtn} w-full h-11 text-xs disabled:opacity-60`}
          >
            {!currentUser ? <Lock className="w-3.5 h-3.5" /> : <Send className="w-3.5 h-3.5" />}
            <span>
              {submitting
                ? t("oa.offer.sending", "Envoi en cours...")
                : currentUser
                ? t("oa.offer.request_and_chat", "Demander un devis & discuter")
                : t("oa.offer.login_to_request", "Se connecter pour demander un devis")}
            </span>
          </button>

          <div className="flex items-start gap-2 pt-1 text-[11px] text-[var(--oa-ink-muted)] leading-relaxed">
            <ShieldCheck className="w-4 h-4 text-[var(--oa-accent)] shrink-0 mt-0.5" />
            <span>
              {t("oa.offer.protected_chat", "Échanges archivés et protégés dans la messagerie intégrée Olma Artisans.")}
            </span>
          </div>
        </form>
      )}
    </aside>
  );
};
