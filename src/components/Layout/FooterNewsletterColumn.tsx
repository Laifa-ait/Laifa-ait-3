import React, { useState } from "react";
import { Sparkles, Mail, ArrowRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { QRCodeSVG } from "qrcode.react";
import toast from "react-hot-toast";
import { subscribeToNewsletter } from "../../services/newsletterService";
import { safeLogger } from "../../utils/logger";

export const FooterNewsletterColumn: React.FC = () => {
  const { t } = useTranslation();
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validateEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.trim());

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !validateEmail(email)) {
      toast.error(t("invalid_email", "Veuillez entrer un email valide"));
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await subscribeToNewsletter(email.trim());
      if (res?.alreadySubscribed) {
        toast(t("already_subscribed", "Vous êtes déjà inscrit à notre newsletter !"));
      } else {
        toast.success(t("newsletter_success", "Inscription réussie aux alertes Olmart !"));
      }
      setEmail("");
    } catch (error: unknown) {
      safeLogger.error("Erreur lors de l'inscription à la newsletter", {
        err: error instanceof Error ? error.message : String(error),
      });
      if (error instanceof Error && error.message.includes("ALREADY_SUBSCRIBED")) {
        toast(t("already_subscribed", "Vous êtes déjà inscrit à notre newsletter !"));
      } else {
        toast.error(t("error_try_later", "Erreur, veuillez réessayer ultérieurement"));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="lg:col-span-4 space-y-2.5">
      <div className="p-3.5 rounded-xl bg-[#F6F8FB] border border-[#E5E9F0] space-y-2.5">
        <h5 className="text-xs font-bold text-[#1F2937] flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-[#D91E49]" />
          <span>{t("footer_offers_app_heading", "Restez Informé")}</span>
        </h5>

        <p className="text-[11px] text-[#475569] leading-snug">
          {t(
            "footer_newsletter_promo_desc",
            "Recevez les meilleures offres des boutiques partenaires chaque semaine."
          )}
        </p>

        <form className="flex gap-1.5" onSubmit={handleNewsletterSubmit}>
          <div className="relative flex-1 min-w-0">
            <Mail className="w-3.5 h-3.5 text-[#64748B] absolute start-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t("footer_email_placeholder", "Votre adresse email")}
              aria-label={t("footer_email_placeholder", "Votre adresse email")}
              className="w-full h-9 bg-white border border-[#D1D8E3] ps-8 pe-2.5 text-xs text-[#1F2937] rounded-lg focus:outline-none focus:border-[#D91E49] focus:ring-2 focus:ring-[#D91E49]/15 transition-colors placeholder:text-[#64748B]"
            />
          </div>
          <button
            type="submit"
            disabled={isSubmitting}
            className="h-9 bg-[#D91E49] hover:bg-[#B8163B] text-white font-semibold px-3 rounded-lg text-xs transition-colors cursor-pointer shrink-0 active:scale-95 disabled:opacity-50 flex items-center gap-1 border-none"
          >
            {isSubmitting ? (
              <span>...</span>
            ) : (
              <>
                <span>{t("footer_subscribe_btn", "S'inscrire")}</span>
                <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
              </>
            )}
          </button>
        </form>

        <div className="pt-2.5 border-t border-[#E5E9F0] flex items-center gap-2.5">
          <div className="w-10 h-10 bg-white p-1 rounded-lg shrink-0 flex items-center justify-center border border-[#E5E9F0]">
            <QRCodeSVG value="https://olmart.dz" size={32} level="M" fgColor="#1F2937" />
          </div>
          <div className="text-[11px] leading-tight">
            <p className="font-bold text-[#1F2937] text-xs">
              {t("footer_app_title", "Application Olmart")}
            </p>
            <p className="text-[10px] text-[#475569] mt-0.5">
              {t("footer_app_scan", "Scannez pour naviguer sur mobile")}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
