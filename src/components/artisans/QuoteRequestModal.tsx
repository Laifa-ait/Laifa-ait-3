import React, { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { X, Send, AlertCircle, Lock, ArrowRight } from "lucide-react";
import { ArtisanProfile } from "../../types/artisan";
import { submitClientQuoteRequest } from "../../services/artisan.api";
import { messagingApi } from "../../services/messagingApi";
import { buildOfferQuoteInitialMessage } from "../../utils/artisanQuoteMessage";
import { useAuth } from "../../context/AuthContext";
import { QuoteRequestSuccess } from "./QuoteRequestSuccess";
import { QuoteRequestFormFields } from "./quotes/QuoteRequestFormFields";
import { ARTISAN_UI } from "./design/artisanTheme";
import { buildArtisanAuthUrl } from "../../utils/authRedirect";
import { invalidateArtisanSessionSummary } from "../../hooks/useArtisanSessionSummary";
import { localizeArtisanError, localizeTradeName } from "../../utils/artisanI18n";

interface QuoteRequestModalProps {
  artisan: ArtisanProfile | null;
  isOpen: boolean;
  onClose: () => void;
  selectedServiceTitle?: string;
}

export const QuoteRequestModal: React.FC<QuoteRequestModalProps> = ({
  artisan,
  isOpen,
  onClose,
  selectedServiceTitle = "",
}) => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, currentUser } = useAuth();

  const tradeLabel = artisan
    ? localizeTradeName(artisan.tradeId, artisan.tradeName, i18n.language)
    : t("oa.quotes.service_fallback");

  const [clientName, setClientName] = useState<string>(user?.displayName || currentUser?.displayName || "");
  const [clientPhone, setClientPhone] = useState(user?.phone || "");
  const [clientEmail, setClientEmail] = useState(currentUser?.email || "");
  const [title, setTitle] = useState(
    selectedServiceTitle
      ? t("oa.quotes.default_req_prefix", { service: selectedServiceTitle })
      : t("oa.quotes.default_work_prefix", { trade: tradeLabel })
  );
  const [description, setDescription] = useState("");
  const [wilaya, setWilaya] = useState(artisan?.wilaya || "Alger");
  const [commune, setCommune] = useState(artisan?.commune || "");
  const [address, setAddress] = useState("");
  const [urgency, setUrgency] = useState<"urgent" | "standard" | "flexible">("standard");
  const [preferredDate, setPreferredDate] = useState("");
  const [estimatedBudget, setEstimatedBudget] = useState<number | undefined>(undefined);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const originalOverflow = document.body.style.overflow;
    const originalTouchAction = document.body.style.touchAction;
    document.body.style.overflow = "hidden";
    document.body.style.touchAction = "none";
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleEscape);
    return () => {
      document.body.style.overflow = originalOverflow;
      document.body.style.touchAction = originalTouchAction;
      window.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen, onClose]);

  if (!isOpen || !artisan) return null;

  const returnPath = `${location.pathname}${location.search}`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!currentUser) {
      navigate(buildArtisanAuthUrl(returnPath, "login"));
      return;
    }

    if (!clientName.trim() || !clientPhone.trim() || !title.trim() || !description.trim() || !wilaya || !commune) {
      setErrorMsg(t("oa.quotes.err_required"));
      return;
    }

    setSubmitting(true);
    try {
      const res = await submitClientQuoteRequest({
        artisanId: artisan.id,
        clientName: clientName.trim(),
        clientPhone: clientPhone.trim(),
        clientEmail: clientEmail.trim(),
        tradeId: artisan.tradeId,
        serviceTitle: selectedServiceTitle,
        title: title.trim(),
        description: description.trim(),
        wilaya,
        commune,
        address: address.trim(),
        urgency,
        preferredDate,
        estimatedBudget,
      });

      if (!res.success || !res.data) {
        setErrorMsg(localizeArtisanError(res.error, i18n.language) || t("oa.quotes.err_send"));
        return;
      }

      if (artisan.userId) {
        await messagingApi
          .initiateConversation({
            type: "BRICOLAGE_QUOTE",
            recipientId: artisan.userId,
            context: { quoteRequestId: res.data.id },
            initialMessage: buildOfferQuoteInitialMessage({
              offerTitle: selectedServiceTitle || title.trim(),
              description: description.trim(),
              wilaya,
              commune,
              urgency,
              preferredDate,
              estimatedBudget,
              language: i18n.language,
            }),
          })
          .catch(() => undefined);
      }

      invalidateArtisanSessionSummary();
      setSuccess(true);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? localizeArtisanError(err.message, i18n.language)
          : t("oa.quotes.err_unavailable")
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs overflow-y-auto"
      onTouchMove={(e) => e.stopPropagation()}
    >
      <div className="bg-[var(--oa-surface)] rounded-2xl max-w-lg w-full p-6 sm:p-7 shadow-2xl border border-[var(--oa-border)] relative my-8">
        <button
          type="button"
          onClick={onClose}
          aria-label={t("oa.common.close")}
          className="absolute top-4 end-4 p-1.5 rounded-lg text-[var(--oa-ink-muted)] hover:text-[var(--oa-ink)] hover:bg-[var(--oa-surface-subtle)] transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {!currentUser ? (
          <div className="py-4 text-center space-y-4">
            <div className="w-11 h-11 rounded-lg bg-[var(--oa-accent-tint)] text-[var(--oa-accent)] flex items-center justify-center mx-auto">
              <Lock className="w-5 h-5" />
            </div>
            <div className="space-y-1.5">
              <h3 className="font-display text-xl font-semibold text-[var(--oa-ink)]">
                {t("oa.quotes.login_required_title")}
              </h3>
              <p className="text-xs text-[var(--oa-ink-muted)] max-w-sm mx-auto leading-relaxed">
                {t("oa.quotes.login_required_desc")}
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5 justify-center pt-1">
              <button
                type="button"
                onClick={() => navigate(buildArtisanAuthUrl(returnPath, "login"))}
                className={`${ARTISAN_UI.secondaryBtn} h-10 px-5 text-xs`}
              >
                {t("oa.nav.login")}
              </button>
              <button
                type="button"
                onClick={() => navigate(buildArtisanAuthUrl(returnPath, "signup"))}
                className={`${ARTISAN_UI.primaryBtn} h-10 px-5 text-xs`}
              >
                <span>{t("oa.nav.signup")}</span>
                <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
              </button>
            </div>
          </div>
        ) : success ? (
          <QuoteRequestSuccess artisan={artisan} onClose={onClose} />
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="pe-8">
              <h3 className="font-display text-xl font-semibold text-[var(--oa-ink)] leading-snug">
                {t("oa.quotes.modal_title")} {artisan.professionalName || artisan.fullName}
              </h3>
              <p className="text-xs text-[var(--oa-ink-muted)] mt-0.5">
                {tradeLabel} · {t("oa.quotes.free_no_commitment")}
              </p>
            </div>

            {errorMsg && (
              <div role="alert" className="p-3 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <QuoteRequestFormFields
              clientName={clientName} setClientName={setClientName}
              clientPhone={clientPhone} setClientPhone={setClientPhone}
              clientEmail={clientEmail} setClientEmail={setClientEmail}
              estimatedBudget={estimatedBudget} setEstimatedBudget={setEstimatedBudget}
              title={title} setTitle={setTitle}
              description={description} setDescription={setDescription}
              wilaya={wilaya} setWilaya={setWilaya}
              commune={commune} setCommune={setCommune}
              address={address} setAddress={setAddress}
              urgency={urgency} setUrgency={setUrgency}
              preferredDate={preferredDate} setPreferredDate={setPreferredDate}
            />

            <div className="flex justify-end gap-2 pt-2 border-t border-[var(--oa-border)]">
              <button type="button" onClick={onClose} className={`${ARTISAN_UI.secondaryBtn} h-9 px-4 text-xs`}>
                {t("oa.quotes.cancel_request")}
              </button>
              <button type="submit" disabled={submitting} className={`${ARTISAN_UI.primaryBtn} h-9 px-5 text-xs`}>
                <Send className="w-3.5 h-3.5 rtl:rotate-180" />
                <span>{submitting ? t("oa.quotes.sending") : t("oa.quotes.modal_submit")}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
