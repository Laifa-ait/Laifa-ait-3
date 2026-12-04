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
  { href: "https://facebook.com/olmart.dz", label: "Facebook Olmart", icon: "facebook" as const, size: 16 },
  { href: "https://instagram.com/olmart.dz", label: "Instagram Olmart", icon: "instagram" as const, size: 16 },
  { href: "https://tiktok.com/@olmart.dz", label: "TikTok Olmart", icon: "tiktok" as const, size: 16 },
  { href: "https://youtube.com/@olmart", label: "YouTube Olmart", icon: "youtube" as const, size: 16 },
  { href: "https://linkedin.com/company/olmart", label: "LinkedIn Olmart", icon: "linkedin" as const, size: 16 },
  { href: "https://x.com/olmart_dz", label: "X (Twitter) Olmart", icon: "x" as const, size: 15 },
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
        className={`relative overflow-hidden bg-gradient-to-b from-[#161616] via-[#111111] to-[#0A0A0A] text-white ${
          isHomepage ? "pb-24 sm:pb-10" : "pb-24 md:pb-10"
        }`}
      >
        <div className="h-[3px] w-full bg-gradient-to-r from-[#9F1239] via-[#BE123C] to-[#141414]" />

        <div className="relative z-10 w-full max-w-[90rem] mx-auto px-4 sm:px-6 md:px-8 pt-9 pb-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-5 lg:gap-8 items-start">
          <div className="lg:col-span-4 space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-2xl bg-[#1F1F1F] border border-white/15 shadow-md shadow-black/40">
                <OlmaLogo className="w-7 h-7 text-white" />
              </div>
              <div className="flex flex-col">
                <span className="text-2xl font-display font-extrabold tracking-wider text-white flex items-center gap-0.5">
                  {isArabic ? "أولمارت" : "OLMA"}
                  {!isArabic && <span className="text-[#F43F5E]">RT</span>}
                </span>
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#FDA4AF]">
                  {t("footer_marketplace_subtitle", "Premier Marketplace Algérien")}
                </span>
              </div>
            </div>

            <p className="text-xs text-[#A8A29E] leading-relaxed max-w-sm font-medium">
              {t(
                "footer_brand_description",
                "Plateforme algérienne de mise en relation directe entre acheteurs et vendeurs indépendants sur les 69 Wilayas. Chaque boutique gère ses produits, ses tarifs et ses expéditions."
              )}
            </p>

            <div className="flex items-center flex-wrap gap-2 pt-0.5">
              {SOCIAL_LINKS.map((s) => (
                <a
                  key={s.icon}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={s.label}
                  className="w-8 h-8 rounded-xl bg-[#1E1E1E] hover:bg-[#9F1239] text-white border border-white/10 hover:border-[#F43F5E]/60 flex items-center justify-center transition-colors shadow-sm"
                >
                  <BrandIcon name={s.icon} size={s.size} />
                </a>
              ))}
            </div>

            <div className="p-4 rounded-2xl bg-[#1A1A1A] border border-white/10 shadow-lg shadow-black/30 space-y-2">
              <div className="flex items-center gap-2 text-white font-bold text-xs uppercase tracking-wider">
                <Store className="w-4 h-4 text-[#FDA4AF]" />
                <span>{t("footer_are_you_merchant", "Vous êtes commerçant ?")}</span>
              </div>
              <p className="text-[11px] text-[#A8A29E] leading-normal font-medium">
                {t(
                  "footer_merchant_desc",
                  "Ouvrez votre boutique sur Olmart et connectez-vous directement avec des milliers d'acheteurs en Algérie."
                )}
              </p>
              <button
                type="button"
                onClick={handleSellerAction}
                className="mt-1 inline-flex items-center gap-2 px-4 py-2 bg-[#9F1239] hover:bg-[#BE123C] text-white rounded-xl text-xs font-bold transition-colors shadow-md active:scale-95 cursor-pointer border-none"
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

          <div className="lg:col-span-4 space-y-3">
            <div className="rounded-2xl bg-[#1A1A1A] border border-white/10 hover:border-white/20 shadow-md overflow-hidden transition-colors">
              <button
                type="button"
                onClick={() => setIsBuyersOpen((prev) => !prev)}
                aria-expanded={isBuyersOpen}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-3 bg-transparent border-none cursor-pointer text-white hover:bg-white/[0.03] transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <span className="w-7 h-7 rounded-lg bg-[#9F1239]/25 border border-[#9F1239]/50 flex items-center justify-center">
                    <ShoppingBag className="w-4 h-4 text-[#FDA4AF]" />
                  </span>
                  <span className="text-xs sm:text-sm font-bold uppercase tracking-wider text-white">
                    {t("footer_buyers_heading", "Acheteurs")}
                  </span>
                </div>
                <span
                  className={`w-7 h-7 rounded-lg bg-[#262626] text-white flex items-center justify-center shadow-sm transition-transform duration-300 ${
                    isBuyersOpen ? "rotate-180 bg-[#9F1239]" : "rotate-0"
                  }`}
                >
                  <ArrowDown className="w-4 h-4 stroke-[2.5]" />
                </span>
              </button>

              {isBuyersOpen && (
                <ul className="px-4 pb-4 pt-2 space-y-2.5 text-xs text-[#D6D3D1] font-semibold border-t border-white/10 bg-[#121212]">
                  {[
                    { path: "/shop", label: t("footer_all_products", "Catalogue général") },
                    { path: "/shops", label: t("footer_shops_directory", "Boutiques des vendeurs") },
                    { path: "/shipping-calculator", label: t("footer_shipping_calc_link", "Simulateur de livraison") },
                    {
                      path: currentUser ? "/buyer/orders" : "/auth",
                      label: t("footer_my_orders", "Suivre mes commandes"),
                    },
                  ].map((item) => (
                    <li key={item.path}>
                      <button
                        type="button"
                        onClick={() => navigate(item.path)}
                        className="hover:text-[#FDA4AF] text-[#D6D3D1] transition-colors bg-transparent border-none p-0 cursor-pointer text-start flex items-center gap-2 w-full py-0.5"
                      >
                        <ChevronRight className="w-3.5 h-3.5 text-[#F43F5E] shrink-0 rtl:rotate-180" />
                        <span>{item.label}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-2xl bg-[#1A1A1A] border border-white/10 hover:border-white/20 shadow-md overflow-hidden transition-colors">
              <button
                type="button"
                onClick={() => setIsLegalOpen((prev) => !prev)}
                aria-expanded={isLegalOpen}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-3 bg-transparent border-none cursor-pointer text-white hover:bg-white/[0.03] transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <span className="w-7 h-7 rounded-lg bg-[#9F1239]/25 border border-[#9F1239]/50 flex items-center justify-center">
                    <ShieldCheck className="w-4 h-4 text-[#FDA4AF]" />
                  </span>
                  <span className="text-xs sm:text-sm font-bold uppercase tracking-wider text-white">
                    {t("footer_help_legal_heading", "Aide & Légal")}
                  </span>
                </div>
                <span
                  className={`w-7 h-7 rounded-lg bg-[#262626] text-white flex items-center justify-center shadow-sm transition-transform duration-300 ${
                    isLegalOpen ? "rotate-180 bg-[#9F1239]" : "rotate-0"
                  }`}
                >
                  <ArrowDown className="w-4 h-4 stroke-[2.5]" />
                </span>
              </button>

              {isLegalOpen && (
                <ul className="px-4 pb-4 pt-2 space-y-2.5 text-xs text-[#D6D3D1] font-semibold border-t border-white/10 bg-[#121212]">
                  {[
                    { onClick: () => navigate("/support"), label: t("footer_support", "Centre d'assistance") },
                    { onClick: () => navigate("/privacy-policy"), label: t("footer_privacy", "Protection des données") },
                    { onClick: () => navigate("/terms-of-service"), label: t("footer_terms", "Conditions d'utilisation") },
                    {
                      onClick: () => setIsUpdatesOpen(true),
                      label: t("footer_updates_log", "Nouveautés & Mises à jour"),
                    },
                  ].map((item, idx) => (
                    <li key={idx}>
                      <button
                        type="button"
                        onClick={item.onClick}
                        className="hover:text-[#FDA4AF] text-[#D6D3D1] transition-colors bg-transparent border-none p-0 cursor-pointer text-start flex items-center gap-2 w-full py-0.5"
                      >
                        <ChevronRight className="w-3.5 h-3.5 text-[#F43F5E] shrink-0 rtl:rotate-180" />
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
