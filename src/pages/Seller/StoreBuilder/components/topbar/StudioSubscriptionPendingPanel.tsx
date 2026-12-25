import React, { useState } from "react";
import { CheckCircle2, Clock, Loader2, RefreshCw, Send } from "lucide-react";
import { toast } from "react-hot-toast";
import { subscriptionApi } from "../../../../../services/api/subscription.api";
import type { SubscriptionRequest } from "../../../../../domains/seller/subscription.types";

interface StudioSubscriptionPendingPanelProps {
  pendingRequest: SubscriptionRequest;
  submitting: boolean;
  setSubmitting: (val: boolean) => void;
  setError: (err: string | null) => void;
  onStatusUpdated: () => Promise<void>;
  formatDzd: (amount: number) => string;
}

export const StudioSubscriptionPendingPanel: React.FC<StudioSubscriptionPendingPanelProps> = ({
  pendingRequest,
  submitting,
  setSubmitting,
  setError,
  onStatusUpdated,
  formatDzd,
}) => {
  const [txRef, setTxRef] = useState("");
  const [paymentDate, setPaymentDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [receiptNote, setReceiptNote] = useState("");

  const handleRefresh = async () => {
    setSubmitting(true);
    setError(null);
    try {
      await onStatusUpdated();
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeclarePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (txRef.trim().length < 2) {
      setError("Veuillez saisir la référence de votre virement / BaridiMob.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await subscriptionApi.declarePayment({
        requestId: pendingRequest.id,
        transactionReference: txRef.trim(),
        paymentDate,
        ...(receiptNote.trim() ? { receiptNote: receiptNote.trim() } : {}),
      });
      toast.success("Justificatif transmis ! Votre paiement va être vérifié.");
      setTxRef("");
      setReceiptNote("");
      await onStatusUpdated();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Erreur lors de l'envoi du justificatif.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-xl bg-[#F6F8FB] border border-[#E5E9F0] flex items-start justify-between gap-3">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#D91E49]" />
            <span className="text-xs font-bold text-[#1F2937]">
              Demande en cours : {pendingRequest.planSnapshot.name}
            </span>
          </div>
          <p className="text-xs text-[#64748B] tabular-nums">
            Montant : <strong className="text-[#1F2937]">{formatDzd(pendingRequest.planSnapshot.price)}</strong> · Durée : {pendingRequest.planSnapshot.durationDays} jours
          </p>
        </div>
        <button
          type="button"
          disabled={submitting}
          onClick={() => void handleRefresh()}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-[#E5E9F0] text-[11.5px] font-semibold text-[#475569] hover:text-[#1F2937] cursor-pointer shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${submitting ? "animate-spin" : ""}`} />
          <span>Actualiser</span>
        </button>
      </div>

      {pendingRequest.paymentInstructions && (
        <div className="p-4 rounded-xl bg-[#FFF1F3]/60 border border-[#FECDD3] space-y-1.5 text-xs text-[#1F2937]">
          <p className="font-bold text-[#D91E49]">Coordonnées de paiement</p>
          <p>Titulaire : <strong>{pendingRequest.paymentInstructions.accountHolder}</strong></p>
          <p>Banque / CCP : <strong>{pendingRequest.paymentInstructions.bankName}</strong></p>
          {pendingRequest.paymentInstructions.rib && <p className="tabular-nums">RIB : <strong>{pendingRequest.paymentInstructions.rib}</strong></p>}
          <p className="tabular-nums">Référence à indiquer : <strong>{pendingRequest.paymentInstructions.referenceCode}</strong></p>
          <p className="text-[#475569] pt-1">{pendingRequest.paymentInstructions.instructions}</p>
        </div>
      )}

      {(pendingRequest.status === "pending" || pendingRequest.status === "payment_requested") ? (
        <form onSubmit={handleDeclarePayment} className="space-y-3">
          <p className="text-xs text-[#475569]">
            {pendingRequest.status === "pending"
              ? "Votre demande est en attente de validation des instructions RIB par l'équipe Olmart. Si vous avez déjà effectué le paiement, déclarez votre référence ci-dessous :"
              : "Une fois votre virement effectué, saisissez la référence de transaction ci-dessous :"}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-[#475569] mb-1">Référence de transaction *</label>
              <input
                type="text"
                required
                value={txRef}
                onChange={(e) => setTxRef(e.target.value)}
                placeholder="Ex: BRM-2026-12345"
                className="w-full h-9 px-3 rounded-xl border border-[#E5E9F0] text-xs text-[#1F2937] focus:outline-none focus:border-[#D91E49]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[#475569] mb-1">Date du paiement *</label>
              <input
                type="date"
                required
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                className="w-full h-9 px-3 rounded-xl border border-[#E5E9F0] text-xs text-[#1F2937] focus:outline-none focus:border-[#D91E49]"
              />
            </div>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[#475569] mb-1">Note / précision (optionnel)</label>
            <input
              type="text"
              value={receiptNote}
              onChange={(e) => setReceiptNote(e.target.value)}
              placeholder="Nom de l'émetteur ou commentaire..."
              className="w-full h-9 px-3 rounded-xl border border-[#E5E9F0] text-xs text-[#1F2937] focus:outline-none focus:border-[#D91E49]"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="h-10 px-4 rounded-xl bg-[#D91E49] hover:bg-[#B8163B] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
            <span>Envoyer mon justificatif</span>
          </button>
        </form>
      ) : (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 space-y-1">
          <p className="font-bold flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              {pendingRequest.status === "payment_confirmed"
                ? "Paiement confirmé — activation finale en cours"
                : "Justificatif transmis — vérification en cours"}
            </span>
          </p>
          <p className="text-emerald-800/90">
            Dès l&apos;activation par l&apos;administrateur, vous pourrez publier votre boutique Studio en un clic.
          </p>
        </div>
      )}
    </div>
  );
};
