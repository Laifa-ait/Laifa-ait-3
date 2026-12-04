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
    <div className="space-y-3">
      {shop && (
        <div className="bg-[#FAF8F5] rounded-2xl p-4 border border-[#E7E3DC] space-y-3.5">
          {/* Row 1: Seller Identity + Visit Link (Never collides with buttons on mobile) */}
          <div className="flex items-center justify-between gap-3">
            <Link
              to={`/shop/${shop.id}`}
              className="flex items-center gap-3 min-w-0 flex-1 group"
            >
              <div className="w-11 h-11 rounded-xl bg-[#141414] text-white border border-[#E7E3DC] overflow-hidden flex items-center justify-center shrink-0">
                {shop.logoUrl && !logoFailed ? (
                  <img
                    loading="lazy"
                    src={shop.logoUrl}
                    alt={shop.shopName}
                    onError={() => setLogoFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-sm font-extrabold tracking-tight">{shopInitial}</span>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1">
                  <span className="text-[10px] font-bold text-[#63605B] uppercase tracking-wider truncate">
                    {t("product.details.sold_by", { defaultValue: "Boutique vérifiée" })}
                  </span>
                  <BadgeCheck className="w-3.5 h-3.5 text-[#9F1239] shrink-0" />
                </div>
                <p className="font-bold text-sm text-[#141414] group-hover:text-[#9F1239] transition-colors truncate">
                  {shop.shopName}
                </p>
                {shop.wilaya && (
                  <p className="text-[11px] text-[#63605B] flex items-center gap-1 mt-0.5 truncate">
                    <MapPin className="w-3 h-3 shrink-0" />
                    <span className="truncate">{shop.wilaya}</span>
                  </p>
                )}
              </div>
            </Link>

            <Link
              to={`/shop/${shop.id}`}
              className="text-[11px] font-semibold text-[#63605B] hover:text-[#9F1239] flex items-center gap-0.5 shrink-0 transition-colors"
            >
              <span>{t("product.details.visit_shop", { defaultValue: "Voir la boutique" })}</span>
              <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180" />
            </Link>
          </div>

          {/* Row 2: Clean Evenly-Spaced Action Bar (Zero green, zero truncation) */}
          <div className="flex items-center gap-2 pt-2.5 border-t border-[#E7E3DC]/80">
            <button
              type="button"
              onClick={onFollowToggle}
              disabled={followLoading}
              className={`flex-1 h-9 px-3 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer border active:scale-95 ${
                isFollowing
                  ? "bg-white text-[#141414] border-[#141414]/25 hover:border-[#141414]"
                  : "bg-[#141414] text-white border-[#141414] hover:bg-[#262626]"
              }`}
            >
              {isFollowing ? (
                <>
                  <UserCheck className="w-3.5 h-3.5 text-[#9F1239]" />
                  <span>{t("product.details.following", { defaultValue: "Abonné" })}</span>
                </>
              ) : (
                <>
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>{t("product.details.follow", { defaultValue: "Suivre" })}</span>
                </>
              )}
            </button>

            {sellerPhone && (
              <a
                href={`tel:${sellerPhone}`}
                aria-label="Appeler le vendeur"
                className="flex-1 h-9 px-3 rounded-xl bg-white hover:bg-[#F0EDE7] text-[#141414] border border-[#E7E3DC] font-semibold text-xs flex items-center justify-center gap-1.5 transition-all active:scale-95"
              >
                <Phone className="w-3.5 h-3.5 text-[#141414]" />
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
                className="flex-1 h-9 px-3 rounded-xl bg-white hover:bg-[#FFF1F2] text-[#141414] hover:text-[#9F1239] border border-[#E7E3DC] hover:border-[#FECDD3] font-semibold text-xs flex items-center justify-center gap-1.5 transition-all active:scale-95"
              >
                <MessageCircle className="w-3.5 h-3.5" />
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
