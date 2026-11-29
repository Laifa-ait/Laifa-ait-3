import React from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { OlmaLanguageSelector } from "../../common/OlmaLanguageSelector";
import { ARTISAN_UI } from "../design/artisanTheme";
import { OlmaArtisanBrandMark } from "./OlmaArtisanBrandMark";

export const ArtisanFooter: React.FC = React.memo(() => {
  const { t } = useTranslation();

  return (
    <footer className="bg-[#1E242B] text-[#F5F6F7] mt-auto border-t border-white/10">
      <div className={`${ARTISAN_UI.container} py-10 sm:py-12`}>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-8 border-b border-white/10">
          <div className="md:col-span-5 space-y-3">
            <OlmaArtisanBrandMark tone="dark" />
            <p className="text-xs sm:text-[13px] text-[#F5F6F7]/70 leading-relaxed max-w-sm">
              {t(
                "oa.footer.desc",
                "Mise en relation directe entre particuliers et artisans vérifiés en Algérie. Devis détaillés, suivi de mission et messagerie sécurisée sur les 69 wilayas."
              )}
            </p>
          </div>

          <div className="md:col-span-3 space-y-2.5">
            <p className="text-xs font-semibold text-[#F5F6F7]">
              {t("oa.footer.services", "Services")}
            </p>
            <ul className="space-y-2 text-xs text-[#F5F6F7]/70">
              <li>
                <Link to="/artisans" className="hover:text-[#F2A900] transition-colors">
                  {t("oa.footer.offers_catalog", "Catalogue d'offres")}
                </Link>
              </li>
              <li>
                <Link to="/artisans/annonces" className="hover:text-[#F2A900] transition-colors">
                  {t("oa.nav.client_broadcasts", "Annonces clients")}
                </Link>
              </li>
              <li>
                <Link to="/artisans/devenir-artisan" className="hover:text-[#F2A900] transition-colors">
                  {t("oa.nav.open_artisan_space", "Ouvrir un espace artisan")}
                </Link>
              </li>
              <li>
                <Link to="/artisans/mes-demandes" className="hover:text-[#F2A900] transition-colors">
                  {t("oa.footer.quote_tracking", "Suivi des devis")}
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-2.5">
            <p className="text-xs font-semibold text-[#F5F6F7]">Olmart</p>
            <ul className="space-y-2 text-xs text-[#F5F6F7]/70">
              <li>
                <Link to="/shops" className="hover:text-[#F2A900] transition-colors">
                  {t("oa.footer.shops", "Boutiques")}
                </Link>
              </li>
              <li>
                <Link to="/support" className="hover:text-[#F2A900] transition-colors">
                  {t("oa.footer.help_center", "Centre d'aide")}
                </Link>
              </li>
              <li>
                <Link to="/terms-of-service" className="hover:text-[#F2A900] transition-colors">
                  {t("oa.footer.terms", "Conditions générales")}
                </Link>
              </li>
              <li>
                <Link to="/privacy-policy" className="hover:text-[#F2A900] transition-colors">
                  {t("oa.footer.privacy", "Confidentialité")}
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-2.5">
            <p className="text-xs font-semibold text-[#F5F6F7]">
              {t("oa.footer.language", "Langue")}
            </p>
            <OlmaLanguageSelector variant="compact" />
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11.5px] text-[#F5F6F7]/55">
          <p>© {new Date().getFullYear()} {t("oa.footer.copyright", "Olmart — Olma Artisans. Tous droits réservés.")}</p>
          <p>{t("oa.footer.coverage", "Couverture nationale · 69 wilayas d'Algérie")}</p>
        </div>
      </div>
    </footer>
  );
});

ArtisanFooter.displayName = "ArtisanFooter";
