import React, { useState } from "react";
import { X, Phone, MessageSquare, ShieldAlert, Loader2, ShieldCheck } from "lucide-react";
import { autoClient } from "../../domains/auto/auto.client";
import { VehicleContactRevealDto } from "../../domains/auto/auto.types";

export interface ContactRevealModalProps {
  listingId: string;
  vehicleTitle: string;
  sellerDisplayName: string;
  isOpen: boolean;
  onClose: () => void;
}

export const ContactRevealModal: React.FC<ContactRevealModalProps> = ({
  listingId,
  vehicleTitle,
  sellerDisplayName,
  isOpen,
  onClose,
}) => {
  const [loading, setLoading] = useState(false);
  const [revealed, setRevealed] = useState<VehicleContactRevealDto | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const isEphemeral = listingId.startsWith("ephemeral-");

  const handleReveal = async () => {
    if (isEphemeral) {
      setRevealed({
        listingId,
        sellerDisplayName,
        phoneNumber: "",
        whatsappUrl: "",
        expiresInSeconds: 900,
      });
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const data = await autoClient.revealContact(listingId);
      setRevealed(data);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Erreur de contact";
      if (msg.includes("429") || msg.toLowerCase().includes("limite")) {
        setError("Limite de sécurité atteinte. Veuillez patienter avant de solliciter un nouveau contact.");
      } else {
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-[#111317]/65 backdrop-blur-xs" onClick={onClose} />

      <div className="relative bg-white text-[#111317] rounded-2xl max-w-md w-full p-6 shadow-2xl border border-[#E2E5EB] z-10">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h3 className="text-lg font-black text-[#111317]">Contacter le vendeur</h3>
            <p className="text-xs font-semibold text-[#5B6270] mt-0.5">{vehicleTitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#5B6270] hover:text-[#111317] hover:bg-[#F6F7F9] transition-colors cursor-pointer bg-transparent border-none"
            aria-label="Fermer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-[#FDF2F3] border border-[#F5C2C7] rounded-xl flex items-start gap-2.5 text-xs text-[#A61722]">
            <ShieldAlert className="w-4 h-4 text-[#C81E2B] shrink-0 mt-0.5" />
            <p className="leading-relaxed">{error}</p>
          </div>
        )}

        {!revealed ? (
          <div className="space-y-4">
            <div className="p-4 bg-[#F6F7F9] rounded-xl border border-[#E2E5EB] text-xs text-[#5B6270] space-y-2">
              <div className="flex items-center gap-2 font-bold text-[#111317]">
                <ShieldCheck className="w-4 h-4 text-[#C81E2B] shrink-0" />
                <span>Mise en relation directe sans commission</span>
              </div>
              <p>
                Annonceur : <strong className="text-[#111317]">{sellerDisplayName}</strong>
              </p>
              <p className="text-[11px] leading-relaxed">
                Ne versez jamais d&apos;acompte avant d&apos;avoir inspecté le véhicule et contrôlé ses papiers originaux.
              </p>
            </div>

            <button
              type="button"
              onClick={handleReveal}
              disabled={loading}
              className="w-full h-11 px-4 bg-[#C81E2B] hover:bg-[#A61722] disabled:opacity-50 text-white font-extrabold text-xs rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer border-none"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Affichage du numéro...</span>
                </>
              ) : (
                <>
                  <Phone className="w-4 h-4" />
                  <span>Afficher le numéro de téléphone</span>
                </>
              )}
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="p-4 bg-[#F6F7F9] border border-[#E2E5EB] rounded-xl text-center space-y-1">
              <span className="text-[11px] uppercase tracking-wider text-[#5B6270] font-bold">
                Numéro direct du vendeur
              </span>
              {revealed.phoneNumber ? (
                <div className="text-xl font-mono font-black text-[#111317] tracking-wider tabular-nums">
                  {revealed.phoneNumber}
                </div>
              ) : (
                <p className="text-xs font-bold text-[#5B6270]">
                  Numéro non renseigné par le vendeur
                </p>
              )}
            </div>

            {(revealed.phoneNumber || revealed.whatsappUrl) && (
              <div className="grid grid-cols-2 gap-3">
                {revealed.phoneNumber && (
                  <a
                    href={`tel:${revealed.phoneNumber}`}
                    className="h-11 px-3 bg-[#C81E2B] hover:bg-[#A61722] text-white text-xs font-extrabold rounded-xl flex items-center justify-center gap-2 transition-colors"
                  >
                    <Phone className="w-4 h-4" />
                    <span>Appeler</span>
                  </a>
                )}

                {revealed.whatsappUrl && (
                  <a
                    href={revealed.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-11 px-3 bg-[#111317] hover:bg-[#1D2129] text-white text-xs font-extrabold rounded-xl flex items-center justify-center gap-2 transition-colors"
                  >
                    <MessageSquare className="w-4 h-4" />
                    <span>WhatsApp</span>
                  </a>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
