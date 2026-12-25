import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  UserCheck,
  UserPlus,
  MessageCircle,
  Phone,
  BadgeCheck,
  MapPin,
  ChevronRight,
} from "lucide-react";
import { Shop } from "../../../domains/seller/shop.types";
import { Product } from "../../../domains/product/product.types";
import { SellerCouponBanner } from "../../Shop/SellerCouponBanner";

export interface ProductSellerAlcoveProps {
  shop: Shop | null;
  product: Product;
  isFollowing: boolean;
  followLoading: boolean;
  onFollowToggle: () => void;
}

export const ProductSellerAlcove: React.FC<ProductSellerAlcoveProps> = ({
  shop,
  product,
  isFollowing,
  followLoading,
  onFollowToggle,
}) => {
  const { t } = useTranslation();
  const [logoFailed, setLogoFailed] = useState(false);

  useEffect(() => {
    setLogoFailed(!shop?.logoUrl);
  }, [shop?.logoUrl]);

  const sellerPhone = shop?.supportPhone || shop?.phone || product.sellerPhone;
  const shopInitial = (shop?.shopName || "B").trim().charAt(0).toUpperCase();
  const whatsappNumber = sellerPhone
    ? `213${String(sellerPhone).replace(/^0/, "").replace(/[^0-9]/g, "")}`
    : "";

  return (
    <div className="space-y-2.5">
      {shop && (
        <div className="bg-[#F6F8FB] rounded-xl p-2.5 sm:p-3.5 border border-[#E5E9F0] space-y-2 sm:space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <Link
              to={`/shop/${shop.id}`}
              className="flex items-center gap-2.5 min-w-0 flex-1 group"
            >
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-[#FFF1F3] text-[#D91E49] border border-[#FECDD3] overflow-hidden flex items-center justify-center shrink-0">
                {shop.logoUrl && !logoFailed ? (
                  <img
                    loading="lazy"
                    src={shop.logoUrl}
                    alt={shop.shopName}
                    onError={() => setLogoFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-xs sm:text-sm font-bold">{shopInitial}</span>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1">
                  <span className="text-[9px] sm:text-[10px] font-semibold text-[#64748B] uppercase tracking-wider truncate">
                    {t("product.details.sold_by", { defaultValue: "Boutique vérifiée" })}
                  </span>
                  <BadgeCheck className="w-3 h-3 text-[#D91E49] shrink-0" />
                </div>
                <p className="font-bold text-xs sm:text-[13px] text-[#1F2937] group-hover:text-[#D91E49] transition-colors truncate leading-tight">
                  {shop.shopName}
                </p>
                {shop.wilaya && (
                  <p className="text-[10px] sm:text-[11px] text-[#64748B] flex items-center gap-0.5 truncate leading-tight mt-0.5">
                    <MapPin className="w-2.5 h-2.5 shrink-0" />
                    <span className="truncate">{shop.wilaya}</span>
                  </p>
                )}
              </div>
            </Link>

            <Link
              to={`/shop/${shop.id}`}
              className="text-[10px] sm:text-[11px] font-semibold text-[#D91E49] hover:text-[#B8163B] flex items-center gap-0.5 shrink-0 transition-colors whitespace-nowrap"
            >
              <span>{t("product.details.visit_shop", { defaultValue: "Voir la boutique" })}</span>
              <ChevronRight className="w-3 h-3 rtl:rotate-180" />
            </Link>
          </div>

          <div className="flex items-center gap-1.5 pt-2 border-t border-[#E5E9F0]">
            <button
              type="button"
              onClick={onFollowToggle}
              disabled={followLoading}
              className={`flex-1 h-8 sm:h-9 px-2 rounded-lg font-semibold text-[11px] transition-colors flex items-center justify-center gap-1 cursor-pointer border active:scale-95 ${
                isFollowing
                  ? "bg-white text-[#1F2937] border-[#D1D8E3] hover:border-[#FECDD3] hover:text-[#D91E49]"
                  : "bg-[#FFF1F3] text-[#D91E49] border-[#FECDD3] hover:bg-[#FEE4E8]"
              }`}
            >
              {isFollowing ? (
                <>
                  <UserCheck className="w-3 h-3 text-[#D91E49]" />
                  <span>{t("product.details.following", { defaultValue: "Abonné" })}</span>
                </>
              ) : (
                <>
                  <UserPlus className="w-3 h-3" />
                  <span>{t("product.details.follow", { defaultValue: "Suivre" })}</span>
                </>
              )}
            </button>

            {sellerPhone && (
              <a
                href={`tel:${sellerPhone}`}
                aria-label="Appeler le vendeur"
                className="flex-1 h-8 sm:h-9 px-2 rounded-lg bg-white hover:bg-[#F0F2F6] text-[#1F2937] border border-[#E5E9F0] font-semibold text-[11px] flex items-center justify-center gap-1 transition-colors active:scale-95"
              >
                <Phone className="w-3 h-3 text-[#475569]" />
                <span>{t("product.details.call_seller", { defaultValue: "Appeler" })}</span>
              </a>
            )}

            {sellerPhone && (
              <a
                href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
                  `Bonjour, je vous contacte concernant l'article ${product.name} sur Olmart.`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Contacter le vendeur sur WhatsApp"
                className="flex-1 h-8 sm:h-9 px-2 rounded-lg bg-white hover:bg-[#FFF1F3] text-[#1F2937] hover:text-[#D91E49] border border-[#E5E9F0] hover:border-[#FECDD3] font-semibold text-[11px] flex items-center justify-center gap-1 transition-colors active:scale-95"
              >
                <MessageCircle className="w-3 h-3 text-[#475569]" />
                <span>{t("product.details.whatsapp_seller", { defaultValue: "WhatsApp" })}</span>
              </a>
            )}
          </div>
        </div>
      )}

      <SellerCouponBanner sellerId={shop?.id || product.sellerId} />
    </div>
  );
};
