import React, { useEffect, useState } from "react";
import { Tag, Copy, Check, Sparkles } from "lucide-react";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import { apiGet } from "../../lib/api";

interface PublicSellerCoupon {
  id: string;
  code: string;
  discountType: "percentage" | "fixed" | "percent";
  discountValue: number;
  minOrderAmount?: number;
  expiresAt?: string;
  sellerId: string;
}

interface SellerCouponBannerProps {
  sellerId?: string | null;
  className?: string;
  variant?: "compact" | "full";
}

export const SellerCouponBanner: React.FC<SellerCouponBannerProps> = ({
  sellerId,
  className = "",
  variant = "full",
}) => {
  const { t } = useTranslation();
  const [coupons, setCoupons] = useState<PublicSellerCoupon[]>([]);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  useEffect(() => {
    if (!sellerId) return;
    let isMounted = true;

    apiGet<{ success: boolean; coupons: PublicSellerCoupon[] }>(
      `/api/v1/public/shops/${sellerId}/coupons`
    )
      .then((res) => {
        if (isMounted && res && res.success && Array.isArray(res.coupons)) {
          setCoupons(res.coupons);
        }
      })
      .catch(() => {
        // Silently ignore if seller has no public coupons
      });

    return () => {
      isMounted = false;
    };
  }, [sellerId]);

  if (!sellerId || coupons.length === 0) {
    return null;
  }

  const primaryCoupon = coupons[0];
  const isPercentage =
    primaryCoupon.discountType === "percentage" ||
    primaryCoupon.discountType === "percent";
  const discountDisplay = isPercentage
    ? `-${primaryCoupon.discountValue}%`
    : `-${primaryCoupon.discountValue.toLocaleString()} DZD`;

  const handleCopy = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    toast.success(t("shop.coupon_copied", { defaultValue: "Code promo copié !" }));
    setTimeout(() => setCopiedCode(null), 2000);
  };

  if (variant === "compact") {
    return (
      <div
        className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#FFF1F2] border border-[#FECDD3] text-[#141414] text-xs font-medium ${className}`}
      >
        <Tag className="w-3.5 h-3.5 text-[#9F1239] shrink-0" />
        <span>
          {t("shop.code_label", { defaultValue: "Code" })}{" "}
          <strong className="font-mono font-bold tracking-wider">
            {primaryCoupon.code}
          </strong>{" "}
          : <strong className="text-[#9F1239]">{discountDisplay}</strong>{" "}
          {t("shop.at_this_seller", { defaultValue: "chez ce vendeur" })}
        </span>
        <button
          type="button"
          onClick={() => handleCopy(primaryCoupon.code)}
          className="ms-1 p-1 hover:bg-[#FECDD3]/60 rounded-md transition-colors text-[#9F1239] cursor-pointer"
          title={t("common.copy", { defaultValue: "Copier" })}
        >
          {copiedCode === primaryCoupon.code ? (
            <Check className="w-3.5 h-3.5 text-[#141414]" />
          ) : (
            <Copy className="w-3.5 h-3.5" />
          )}
        </button>
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden rounded-2xl bg-[#FFF1F2]/70 border border-[#FECDD3] p-3.5 sm:p-4 ${className}`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-white border border-[#FECDD3] text-[#9F1239] flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <div className="text-xs sm:text-sm text-[#141414]">
            <span>{t("shop.promo_offer", { defaultValue: "Offre exclusive :" })} </span>
            <span className="font-medium">
              {t("shop.code_label", { defaultValue: "Code" })}{" "}
              <span className="font-mono font-bold text-[#141414] bg-white px-2 py-0.5 rounded-md border border-[#FECDD3]">
                {primaryCoupon.code}
              </span>
            </span>
            <span className="mx-1.5 font-extrabold text-[#9F1239] text-sm tabular-nums">
              {discountDisplay}
            </span>
            <span className="text-[#63605B]">
              {t("shop.at_this_seller", { defaultValue: "chez ce vendeur" })}
            </span>
            {primaryCoupon.minOrderAmount && primaryCoupon.minOrderAmount > 0 ? (
              <span className="text-[11px] text-[#63605B] ms-1 tabular-nums">
                ({t("shop.from_min_order", { defaultValue: "dès" })}{" "}
                {primaryCoupon.minOrderAmount.toLocaleString()} DZD)
              </span>
            ) : null}
          </div>
        </div>

        <button
          type="button"
          onClick={() => handleCopy(primaryCoupon.code)}
          className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white hover:bg-[#141414] hover:text-white text-[#9F1239] font-bold text-xs border border-[#FECDD3] hover:border-[#141414] transition-all active:scale-95 cursor-pointer shrink-0"
        >
          {copiedCode === primaryCoupon.code ? (
            <>
              <Check className="w-3.5 h-3.5" />
              <span>{t("common.copied", { defaultValue: "Copié !" })}</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              <span>{t("shop.copy_code", { defaultValue: "Copier le code" })}</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
