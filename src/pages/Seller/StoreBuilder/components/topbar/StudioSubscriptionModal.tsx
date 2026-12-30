import React, { useEffect, useState } from "react";
import { X, CheckCircle2, CreditCard, Loader2, Sparkles, AlertCircle } from "lucide-react";
import { toast } from "react-hot-toast";
import { subscriptionApi } from "../../../../../services/api/subscription.api";
import type {
  SubscriptionPlan,
  SubscriptionStatusSummary,
} from "../../../../../domains/seller/subscription.types";
import { StudioSubscriptionPendingPanel } from "./StudioSubscriptionPendingPanel";

interface StudioSubscriptionModalProps {
  isOpen: boolean;
  onClose: () => void;
  statusSummary: SubscriptionStatusSummary | null;
  onStatusUpdated: () => Promise<void>;
}

const formatDzd = (amount: number): string =>
  `${new Intl.NumberFormat("fr-DZ").format(Math.round(amount))} DA`;

export const StudioSubscriptionModal: React.FC<StudioSubscriptionModalProps> = ({
  isOpen,
  onClose,
  statusSummary,
  onStatusUpdated,
}) => {
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [loadingPlans, setLoadingPlans] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    setLoadingPlans(true);
    setError(null);
    subscriptionApi
      .getAvailablePlans()
      .then((res) => { if (active) setPlans(res); })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : "Impossible de charger les offres.");
      })
      .finally(() => { if (active) setLoadingPlans(false); });
    return () => { active = false; };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !submitting) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, submitting, onClose]);

  if (!isOpen) return null;

  const pendingRequest = statusSummary?.pendingRequest ?? null;

  const handleSelectPlan = async (planId: string) => {
    setSubmitting(true);
    setError(null);
    try {
      await subscriptionApi.requestSubscription(planId);
      toast.success("Demande enregistrée ! Suivez les étapes pour activer votre Studio.");
      await onStatusUpdated();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Échec de la demande d'abonnement.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
      onClick={() => { if (!submitting) onClose(); }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="subscription-modal-title"
        data-testid="studio-subscription-modal"
        className="bg-[var(--studio-surface-elevated)] text-[var(--studio-black)] rounded-2xl border border-[var(--studio-border-strong)] shadow-[var(--studio-shadow-float)] max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-[var(--studio-border)] flex items-center justify-between gap-3 shrink-0 bg-[var(--studio-surface-subtle)]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-[#D91E49] shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 id="subscription-modal-title" className="text-sm sm:text-base font-bold text-[var(--studio-black)] truncate">
                Activer le Studio pour publier votre boutique
              </h3>
              <p className="text-[11.5px] text-[var(--studio-muted)] truncate">
                Votre brouillon est conservé. Sans abonnement, votre profil simple reste visible avec vos produits.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Fermer"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--studio-muted)] hover:text-[var(--studio-black)] hover:bg-[var(--studio-surface-hover)] disabled:opacity-40 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto">
          {error && (
            <div role="alert" className="flex items-center gap-2 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-[var(--studio-red)]">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {!pendingRequest ? (
            <>
              <p className="text-xs sm:text-sm text-[var(--studio-text)] leading-relaxed">
                Testez librement le Studio. Pour finaliser, enregistrer et mettre en ligne votre boutique personnalisée, choisissez un abonnement mensuel ou annuel :
              </p>
              {loadingPlans ? (
                <div className="py-10 flex items-center justify-center text-[var(--studio-muted)] gap-2 text-xs">
                  <Loader2 className="w-4 h-4 animate-spin text-[#D91E49]" />
                  <span>Chargement des offres...</span>
                </div>
              ) : plans.length === 0 ? (
                <div className="p-6 rounded-xl border border-[var(--studio-border)] bg-[var(--studio-surface-subtle)] text-center text-xs text-[var(--studio-muted)]">
                  Aucune offre d&apos;abonnement n&apos;est disponible pour le moment.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {plans.map((plan) => {
                    const isAnnual = plan.durationDays >= 300;
                    return (
                      <div
                        key={plan.id}
                        className={`rounded-2xl p-4 flex flex-col justify-between gap-4 border transition-colors ${
                          plan.isPopular || isAnnual
                            ? "border-[#D91E49] bg-rose-500/10"
                            : "border-[var(--studio-border-strong)] bg-[var(--studio-surface-subtle)]"
                        }`}
                      >
                        <div className="space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="text-sm font-bold text-[var(--studio-black)]">{plan.name}</h4>
                            {(plan.badge || isAnnual) && (
                              <span className="px-2 py-0.5 rounded-md bg-[#D91E49] text-white text-[10px] font-bold whitespace-nowrap">
                                {plan.badge || "Annuel"}
                              </span>
                            )}
                          </div>
                          <div className="flex items-baseline gap-1.5 tabular-nums">
                            <span className="text-2xl font-black text-[var(--studio-black)]">{formatDzd(plan.price)}</span>
                            <span className="text-xs font-medium text-[var(--studio-muted)]">
                              / {isAnnual ? "an" : `${plan.durationDays} jours`}
                            </span>
                          </div>
                          <p className="text-xs text-[var(--studio-text)] leading-relaxed">{plan.description}</p>
                          <ul className="space-y-1.5 pt-2 border-t border-[var(--studio-border)] text-xs text-[var(--studio-text)]">
                            <li className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-[#D91E49] shrink-0" />Publication de la boutique Studio</li>
                            <li className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-[#D91E49] shrink-0" />Jusqu&apos;à {plan.limits?.maxPages ?? 10} pages personnalisées</li>
                            <li className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-[#D91E49] shrink-0" />Jusqu&apos;à {plan.limits?.maxCustomSections ?? 30} sections modulaires</li>
                            {plan.limits?.customDomainAllowed && (
                              <li className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-[#D91E49] shrink-0" />Domaine personnalisé inclus</li>
                            )}
                          </ul>
                        </div>
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => void handleSelectPlan(plan.id)}
                          data-testid={`select-plan-${plan.id}`}
                          className={`w-full h-10 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50 ${
                            plan.isPopular || isAnnual
                              ? "bg-[#D91E49] hover:bg-[#B8163B] text-white"
                              : "bg-[var(--studio-surface-elevated)] hover:bg-[var(--studio-surface-hover)] text-[var(--studio-black)] border border-[var(--studio-border-strong)]"
                          }`}
                        >
                          {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CreditCard className="w-3.5 h-3.5" />}
                          <span>Choisir {plan.name}</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          ) : (
            <StudioSubscriptionPendingPanel
              pendingRequest={pendingRequest}
              submitting={submitting}
              setSubmitting={setSubmitting}
              setError={setError}
              onStatusUpdated={onStatusUpdated}
              formatDzd={formatDzd}
            />
          )}
        </div>
      </div>
    </div>
  );
};
