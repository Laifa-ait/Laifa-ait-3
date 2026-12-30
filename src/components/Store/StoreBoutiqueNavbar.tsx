import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Share2, Check, Sparkles, ShieldCheck, UserPlus, UserCheck } from "lucide-react";
import { toast } from "react-hot-toast";
import { PublicStoreInfo } from "../../pages/Public/StoreProfile";
import type { CustomPageTheme } from "../../domains/seller/customPage.types";
import { isDarkColor } from "./sections/themeColorUtils";

interface StoreBoutiqueNavbarProps {
  storeInfo: PublicStoreInfo;
  theme?: CustomPageTheme;
  isOwner?: boolean;
  isDraftPreview?: boolean;
  isFollowing?: boolean;
  followLoading?: boolean;
  onFollowToggle?: () => void;
}

export const StoreBoutiqueNavbar: React.FC<StoreBoutiqueNavbarProps> = ({
  storeInfo,
  theme,
  isOwner = false,
  isDraftPreview = false,
  isFollowing = false,
  followLoading = false,
  onFollowToggle,
}) => {
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
  }, []);

  const shopName =
    storeInfo.shopName || storeInfo.displayName || storeInfo.brand || "Boutique Officielle";
  const barBg = theme?.secondaryColor || theme?.primaryColor || "#141414";
  const barIsDark = isDarkColor(barBg);
  const barTextClass = barIsDark ? "text-white/85" : "text-neutral-800";
  const barMutedClass = barIsDark ? "text-white/60" : "text-neutral-500";
  const barHoverClass = barIsDark ? "hover:text-white" : "hover:text-neutral-950";
  const barBorderClass = barIsDark ? "border-white/10" : "border-black/10";
  const pillGhostClass = barIsDark
    ? "bg-white/10 text-white hover:bg-white/15"
    : "bg-black/5 text-neutral-900 hover:bg-black/10";
  const pillPrimaryClass = barIsDark
    ? "bg-white text-neutral-950 hover:bg-white/90"
    : "bg-neutral-950 text-white hover:bg-neutral-800";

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
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopied(false), 2500);
    } catch {
      toast.error("Impossible de copier le lien automatiquement.");
    }
  };

  return (
    <div
      data-testid="storefront-utility-bar"
      style={{ backgroundColor: barBg }}
      className={`w-full ${barTextClass} border-b ${barBorderClass}`}
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-6 h-9 flex items-center justify-between gap-2 text-[12px]">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={handleBack}
            className={`inline-flex items-center gap-1.5 ${barTextClass} ${barHoverClass} transition-colors font-medium whitespace-nowrap shrink-0 cursor-pointer`}
            aria-label={isDraftPreview ? "Retour au Studio" : "Retour au catalogue"}
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{isDraftPreview ? "Retour au Studio" : "Olmart"}</span>
          </button>

          <span aria-hidden="true" className={`${barMutedClass} hidden sm:inline opacity-40`}>|</span>

          <span className={`hidden sm:inline-flex items-center gap-1.5 ${barMutedClass} font-normal truncate`}>
            <ShieldCheck className="w-3.5 h-3.5 opacity-80 shrink-0" />
            <span className="truncate">
              Boutique vérifiée{storeInfo.wilaya ? ` · ${storeInfo.wilaya}` : ""}
            </span>
          </span>

          {isDraftPreview && (
            <span
              data-testid="storefront-draft-preview-badge"
              className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm border ${barBorderClass} ${pillGhostClass} text-[11px] font-medium whitespace-nowrap shrink-0`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-current opacity-80" />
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
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11.5px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                isFollowing ? pillGhostClass : pillPrimaryClass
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
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md ${pillGhostClass} text-[11.5px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0`}
              title="Personnaliser cette boutique dans le Studio Vendeur"
            >
              <Sparkles className="w-3 h-3 opacity-80" />
              <span>Studio Vendeur</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleShare}
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md ${barMutedClass} ${barHoverClass} transition-colors text-[11.5px] font-normal whitespace-nowrap shrink-0 cursor-pointer`}
            title="Partager cette boutique"
            aria-label="Partager cette boutique"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5" />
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
