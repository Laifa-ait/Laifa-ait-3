import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Share2, Check, Sparkles, ShieldCheck, UserPlus, UserCheck } from "lucide-react";
import { toast } from "react-hot-toast";
import { PublicStoreInfo } from "../../pages/Public/StoreProfile";

interface StoreBoutiqueNavbarProps {
  storeInfo: PublicStoreInfo;
  isOwner?: boolean;
  isDraftPreview?: boolean;
  isFollowing?: boolean;
  followLoading?: boolean;
  onFollowToggle?: () => void;
}

export const StoreBoutiqueNavbar: React.FC<StoreBoutiqueNavbarProps> = ({
  storeInfo,
  isOwner = false,
  isDraftPreview = false,
  isFollowing = false,
  followLoading = false,
  onFollowToggle,
}) => {
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);

  const shopName =
    storeInfo.shopName || storeInfo.displayName || storeInfo.brand || "Boutique Officielle";

  const handleBack = () => {
    if (isDraftPreview) {
      navigate("/dashboard/seller/studio");
      return;
    }
    if (window.history.length > 2) {
      navigate(-1);
    } else {
      navigate("/shop");
    }
  };

  const handleShare = async () => {
    const cleanUrl = `${window.location.origin}${window.location.pathname}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: shopName,
          text: `Découvrez la boutique ${shopName} sur Olmart`,
          url: cleanUrl,
        });
        return;
      } catch {
        // Fallback to clipboard
      }
    }

    try {
      await navigator.clipboard.writeText(cleanUrl);
      setCopied(true);
      toast.success("Lien de la boutique copié !");
      setTimeout(() => setCopied(false), 2500);
    } catch {
      toast.success("Lien disponible");
    }
  };

  return (
    <div
      data-testid="storefront-utility-bar"
      className="w-full bg-slate-950 text-slate-200 border-b border-white/10"
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-6 h-10 flex items-center justify-between gap-2 text-[11.5px]">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex items-center gap-1.5 text-slate-200 hover:text-white transition-colors font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            aria-label={isDraftPreview ? "Retour au Studio" : "Retour au catalogue"}
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{isDraftPreview ? "Retour au Studio" : "Olmart"}</span>
          </button>

          <span aria-hidden="true" className="text-white/20 hidden sm:inline">|</span>

          <span className="hidden sm:inline-flex items-center gap-1 text-slate-300 font-medium truncate">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span className="truncate">
              Boutique vérifiée{storeInfo.wilaya ? ` · ${storeInfo.wilaya}` : ""}
            </span>
          </span>

          {isDraftPreview && (
            <span
              data-testid="storefront-draft-preview-badge"
              className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm bg-sky-500/20 text-sky-200 border border-sky-400/30 text-[10.5px] font-semibold whitespace-nowrap shrink-0"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-pulse" />
              Aperçu Brouillon
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!isOwner && onFollowToggle && (
            <button
              type="button"
              data-testid="boutique-utility-follow-btn"
              disabled={followLoading}
              onClick={onFollowToggle}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                isFollowing
                  ? "bg-white/15 text-white hover:bg-white/20"
                  : "bg-white text-slate-950 hover:bg-slate-100"
              }`}
            >
              {isFollowing ? (
                <>
                  <UserCheck className="w-3 h-3" />
                  <span>Abonné</span>
                </>
              ) : (
                <>
                  <UserPlus className="w-3 h-3" />
                  <span>Suivre</span>
                </>
              )}
            </button>
          )}

          {(isOwner || isDraftPreview) && (
            <button
              type="button"
              data-testid="open-seller-studio-btn"
              onClick={() => navigate("/dashboard/seller/studio")}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/10 hover:bg-white/20 text-white text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title="Personnaliser cette boutique dans le Studio Vendeur"
            >
              <Sparkles className="w-3 h-3 text-sky-400" />
              <span>Studio Vendeur</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-slate-300 hover:text-white hover:bg-white/10 transition-colors text-[11px] font-medium whitespace-nowrap shrink-0 cursor-pointer"
            title="Partager cette boutique"
            aria-label="Partager cette boutique"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span className="hidden sm:inline">Copié</span>
              </>
            ) : (
              <>
                <Share2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Partager</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

