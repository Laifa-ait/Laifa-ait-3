import React from "react";
import { Handshake } from "lucide-react";
import { useTranslation } from "react-i18next";

interface FooterBottomBarProps {
  supportEmail: string;
}

export const FooterBottomBar: React.FC<FooterBottomBarProps> = ({
  supportEmail,
}) => {
  const { t } = useTranslation();

  return (
    <div className="relative z-10 w-full max-w-[90rem] mx-auto px-3.5 sm:px-6 md:px-8 pt-3.5 border-t border-[#E5E9F0] flex flex-col sm:flex-row justify-between items-center gap-2 text-xs text-[#64748B]">
      <div className="flex items-center gap-1.5 text-center sm:text-start flex-wrap justify-center sm:justify-start">
        <span className="font-semibold text-[11px] text-[#1F2937]">
          © {new Date().getFullYear()}{" "}
          {t(
            "footer_copyright",
            "Olmart Marketplace Algérie. Tous droits réservés."
          )}
        </span>
        {supportEmail && (
          <span className="text-[10px] text-[#D91E49] font-mono hidden sm:inline">
            · {supportEmail}
          </span>
        )}
      </div>

      <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#475569] text-center">
        <Handshake className="w-3.5 h-3.5 text-[#D91E49] shrink-0" />
        <span>
          {t(
            "footer_intermediation_badge",
            "Plateforme d'intermédiation Acheteurs & Vendeurs indépendants"
          )}
        </span>
      </div>
    </div>
  );
};
