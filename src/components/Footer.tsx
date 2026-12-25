import React, { Suspense, useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { OlmaLogo } from "./Navbar";
import { Store, ShoppingBag, ChevronRight, ChevronLeft, ShieldCheck, ArrowDown } from "lucide-react";
import { BrandIcon } from "./ui/BrandIcon";
import { safeLogger } from "../utils/logger";
import { apiGet } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { FooterBottomBar } from "./Layout/FooterBottomBar";
import { FooterNewsletterColumn } from "./Layout/FooterNewsletterColumn";
import { lazyWithRetry } from "../utils/lazyWithRetry";

const MonthlyUpdatesModal = lazyWithRetry(
  () => import("./Layout/MonthlyUpdatesModal"),
  "MonthlyUpdatesModal",
  { fallbackToNull: true }
);

const SOCIAL_LINKS = [
  { href: "https://facebook.com/olmart.dz", label: "Facebook Olmart", icon: "facebook" as const, size: 15 },
  { href: "https://instagram.com/olmart.dz", label: "Instagram Olmart", icon: "instagram" as const, size: 15 },
  { href: "https://tiktok.com/@olmart.dz", label: "TikTok Olmart", icon: "tiktok" as const, size: 15 },
  { href: "https://youtube.com/@olmart", label: "YouTube Olmart", icon: "youtube" as const, size: 15 },
  { href: "https://linkedin.com/company/olmart", label: "LinkedIn Olmart", icon: "linkedin" as const, size: 15 },
  { href: "https://x.com/olmart_dz", label: "X (Twitter) Olmart", icon: "x" as const, size: 14 },
];

export const Footer: React.FC<{ isHomepage?: boolean }> = ({ isHomepage = false }) => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { currentUser, userProfile } = useAuth();
  const [supportEmail, setSupportEmail] = useState("contact@olmart.dz");
  const [isBuyersOpen, setIsBuyersOpen] = useState(false);
  const [isLegalOpen, setIsLegalOpen] = useState(false);
  const [isUpdatesOpen, setIsUpdatesOpen] = useState(false);
  const isArabic = i18n.language === "ar" || i18n.language?.startsWith("ar");

  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(() => {
      apiGet<{ supportEmail?: string }>("/api/v1/public/settings")
        .then((data) => {
          if (!cancelled && data?.supportEmail) setSupportEmail(data.supportEmail);
        })
        .catch((error) => {
          if (!cancelled) {
            safeLogger.warn("Notice: could not load dynamic support email, using standard fallback", {
              err: error instanceof Error ? error.message : String(error),
            });
          }
        });
    }, 900);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    const handleOpenUpdates = () => setIsUpdatesOpen(true);
    window.addEventListener("open-olma-updates", handleOpenUpdates);
    return () => window.removeEventListener("open-olma-updates", handleOpenUpdates);
  }, []);

  const handleSellerAction = () => {
    const role = userProfile?.role;
    if (role === "seller" || role === "admin" || role === "superadmin") {
      navigate("/dashboard/seller");
    } else if (currentUser) {
      navigate("/seller-onboarding");
    } else {
      navigate("/auth?role=seller");
    }
  };

  return (
    <>
      <footer
        id="olmart-main-footer"
        className={`relative overflow-hidden bg-white text-[#1F2937] border-t border-[#E5E9F0] ${
          isHomepage ? "pb-20 md:pb-6" : "pb-20 md:pb-6"
        }`}
      >
        <div className="h-[2px] w-full bg-[#D91E49]/80" />

        <div className="relative z-10 w-full max-w-[90rem] mx-auto px-3.5 sm:px-6 md:px-8 pt-6 pb-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-4 lg:gap-6 items-start">
          <div className="lg:col-span-4 space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#FFF1F3] border border-[#FECDD3] text-[#D91E49] flex items-center justify-center">
                <OlmaLogo className="w-5.5 h-5.5" />
              </div>
              <div className="flex flex-col">
                <span className="text-xl font-display font-extrabold tracking-tight text-[#1F2937] flex items-center">
                  {isArabic ? "أولمارت" : "OLMA"}
                  {!isArabic && <span className="text-[#D91E49]">RT</span>}
                </span>
                <span className="text-[10px] font-semibold text-[#64748B] leading-none">
                  {t("footer_marketplace_subtitle", "Premier Marketplace Algérien")}
                </span>
              </div>
            </div>

            <p className="text-xs text-[#475569] leading-relaxed max-w-sm">
              {t(
                "footer_brand_description",
                "Plateforme algérienne de mise en relation directe entre acheteurs et vendeurs indépendants sur les 69 Wilayas. Chaque boutique gère ses produits, ses tarifs et ses expéditions."
              )}
            </p>

            <div className="flex items-center flex-wrap gap-1.5">
              {SOCIAL_LINKS.map((s) => (
                <a
                  key={s.icon}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={s.label}
                  className="w-8 h-8 rounded-lg bg-[#F0F2F6] hover:bg-[#FFF1F3] text-[#475569] hover:text-[#D91E49] border border-[#E5E9F0] hover:border-[#FECDD3] flex items-center justify-center transition-colors"
                >
                  <BrandIcon name={s.icon} size={s.size} />
                </a>
              ))}
            </div>

            <div className="p-3 rounded-xl bg-[#FFF1F3]/70 border border-[#FECDD3] space-y-1.5">
              <div className="flex items-center gap-1.5 text-[#1F2937] font-bold text-xs">
                <Store className="w-3.5 h-3.5 text-[#D91E49]" />
                <span>{t("footer_are_you_merchant", "Vous êtes commerçant ?")}</span>
              </div>
              <p className="text-[11px] text-[#475569] leading-snug">
                {t(
                  "footer_merchant_desc",
                  "Ouvrez votre boutique sur Olmart et connectez-vous directement avec des milliers d'acheteurs en Algérie."
                )}
              </p>
              <button
                type="button"
                onClick={handleSellerAction}
                className="mt-1 inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#D91E49] hover:bg-[#B8163B] text-white rounded-lg text-xs font-semibold transition-colors active:scale-95 cursor-pointer border-none"
              >
                <span>
                  {userProfile?.role === "seller" || userProfile?.role === "admin" || userProfile?.role === "superadmin"
                    ? t("seller_space", "Espace Vendeur")
                    : t("footer_become_seller_btn", "Ouvrir ma boutique")}
                </span>
                {isArabic ? <ChevronLeft className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          <div className="lg:col-span-4 space-y-2.5">
            <div className="rounded-xl bg-[#F6F8FB] border border-[#E5E9F0] overflow-hidden transition-colors">
              <button type="button" onClick={() => setIsBuyersOpen((prev) => !prev)} aria-expanded={isBuyersOpen} className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2.5 bg-transparent border-none cursor-pointer text-[#1F2937] hover:bg-[#F0F2F6] transition-colors">
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-lg bg-[#FFF1F3] border border-[#FECDD3] flex items-center justify-center"><ShoppingBag className="w-3.5 h-3.5 text-[#D91E49]" /></span>
                  <span className="text-xs font-bold text-[#1F2937]">{t("footer_buyers_heading", "Acheteurs")}</span>
                </div>
                <span className={`w-6 h-6 rounded-lg border flex items-center justify-center transition-all duration-200 ${isBuyersOpen ? "rotate-180 bg-[#D91E49] border-[#D91E49] text-white" : "rotate-0 bg-white border-[#E5E9F0] text-[#475569]"}`}>
                  <ArrowDown className="w-3.5 h-3.5 stroke-[2.2]" />
                </span>
              </button>
              {isBuyersOpen && (
                <ul className="px-3.5 pb-3 pt-2 space-y-2 text-xs text-[#475569] font-medium border-t border-[#E5E9F0] bg-white">
                  {[
                    { path: "/shop", label: t("footer_all_products", "Catalogue général") },
                    { path: "/shops", label: t("footer_shops_directory", "Boutiques des vendeurs") },
                    { path: "/shipping-calculator", label: t("footer_shipping_calc_link", "Simulateur de livraison") },
                    { path: currentUser ? "/buyer/orders" : "/auth", label: t("footer_my_orders", "Suivre mes commandes") },
                  ].map((item) => (
                    <li key={item.path}>
                      <button type="button" onClick={() => navigate(item.path)} className="hover:text-[#D91E49] text-[#475569] transition-colors bg-transparent border-none p-0 cursor-pointer text-start flex items-center gap-1.5 w-full py-0.5">
                        <ChevronRight className="w-3.5 h-3.5 text-[#D91E49] shrink-0 rtl:rotate-180" />
                        <span>{item.label}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-xl bg-[#F6F8FB] border border-[#E5E9F0] overflow-hidden transition-colors">
              <button type="button" onClick={() => setIsLegalOpen((prev) => !prev)} aria-expanded={isLegalOpen} className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2.5 bg-transparent border-none cursor-pointer text-[#1F2937] hover:bg-[#F0F2F6] transition-colors">
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-lg bg-[#FFF1F3] border border-[#FECDD3] flex items-center justify-center"><ShieldCheck className="w-3.5 h-3.5 text-[#D91E49]" /></span>
                  <span className="text-xs font-bold text-[#1F2937]">{t("footer_help_legal_heading", "Aide & Légal")}</span>
                </div>
                <span className={`w-6 h-6 rounded-lg border flex items-center justify-center transition-all duration-200 ${isLegalOpen ? "rotate-180 bg-[#D91E49] border-[#D91E49] text-white" : "rotate-0 bg-white border-[#E5E9F0] text-[#475569]"}`}>
                  <ArrowDown className="w-3.5 h-3.5 stroke-[2.2]" />
                </span>
              </button>
              {isLegalOpen && (
                <ul className="px-3.5 pb-3 pt-2 space-y-2 text-xs text-[#475569] font-medium border-t border-[#E5E9F0] bg-white">
                  {[
                    { onClick: () => navigate("/support"), label: t("footer_support", "Centre d'assistance") },
                    { onClick: () => navigate("/privacy-policy"), label: t("footer_privacy", "Protection des données") },
                    { onClick: () => navigate("/terms-of-service"), label: t("footer_terms", "Conditions d'utilisation") },
                    { onClick: () => setIsUpdatesOpen(true), label: t("footer_updates_log", "Nouveautés & Mises à jour") },
                  ].map((item, idx) => (
                    <li key={idx}>
                      <button type="button" onClick={item.onClick} className="hover:text-[#D91E49] text-[#475569] transition-colors bg-transparent border-none p-0 cursor-pointer text-start flex items-center gap-1.5 w-full py-0.5">
                        <ChevronRight className="w-3.5 h-3.5 text-[#D91E49] shrink-0 rtl:rotate-180" />
                        <span>{item.label}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <FooterNewsletterColumn />
        </div>

        <FooterBottomBar supportEmail={supportEmail} />
      </footer>

      {isUpdatesOpen && (
        <Suspense fallback={null}>
          <MonthlyUpdatesModal isOpen={isUpdatesOpen} onClose={() => setIsUpdatesOpen(false)} />
        </Suspense>
      )}
    </>
  );
};
