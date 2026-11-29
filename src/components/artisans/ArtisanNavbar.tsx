import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Menu } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../../context/AuthContext";
import { useArtisanSessionSummary } from "../../hooks/useArtisanSessionSummary";
import { ArtisanSideDrawer } from "./ArtisanSideDrawer";
import { OlmaArtisanUserMenu } from "./shell/OlmaArtisanUserMenu";
import { OlmaArtisanBrandMark } from "./shell/OlmaArtisanBrandMark";
import { OlmaLanguageSelector } from "../common/OlmaLanguageSelector";
import { ARTISAN_UI } from "./design/artisanTheme";
import { buildArtisanAuthUrl } from "../../utils/authRedirect";

interface ArtisanNavbarProps {
  activeTab?: string;
}

export const ArtisanNavbar: React.FC<ArtisanNavbarProps> = ({
  activeTab = "explorer",
}) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { myArtisanProfile, clientQuotesCount, loadingProfile } = useArtisanSessionSummary();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const navLinkClass = (isActive: boolean) =>
    `relative py-5 text-[13.5px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
      isActive
        ? "text-[#F5F6F7] font-semibold after:content-[''] after:absolute after:bottom-0 after:inset-x-0 after:h-[2px] after:bg-[#F2A900]"
        : "text-[#F5F6F7]/75 hover:text-[#F5F6F7]"
    }`;

  return (
    <>
      <header className="sticky top-0 z-40 bg-[#1E242B]/96 backdrop-blur-md border-b border-white/10">
        <div className={`${ARTISAN_UI.container} h-14 md:h-16 flex items-center justify-between gap-4 sm:gap-8`}>
          <OlmaArtisanBrandMark tone="dark" />

          <nav
            aria-label={t("oa.nav.aria", "Navigation Olma Artisans")}
            className="hidden md:flex items-center gap-7"
          >
            <button
              type="button"
              onClick={() => navigate("/artisans")}
              className={navLinkClass(activeTab === "explorer")}
            >
              {t("oa.nav.offers", "Offres")}
            </button>

            <button
              type="button"
              onClick={() => navigate("/artisans/annonces")}
              className={navLinkClass(activeTab === "broadcasts")}
            >
              {t("oa.nav.broadcasts", "Annonces")}
            </button>

            <button
              type="button"
              onClick={() =>
                navigate(
                  currentUser
                    ? "/artisans/mes-demandes"
                    : buildArtisanAuthUrl("/artisans/mes-demandes")
                )
              }
              className={navLinkClass(activeTab === "quotes")}
            >
              {t("oa.nav.my_quotes", "Mes devis")}
              {clientQuotesCount > 0 && (
                <span className="ms-1.5 text-[11px] font-semibold text-[#F2A900] tabular-nums">
                  {clientQuotesCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() =>
                navigate(
                  currentUser
                    ? "/artisans/messages"
                    : buildArtisanAuthUrl("/artisans/messages")
                )
              }
              className={navLinkClass(activeTab === "messages")}
            >
              {t("oa.nav.messages", "Messagerie")}
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <OlmaLanguageSelector variant="compact" />

            <OlmaArtisanUserMenu
              artisanProfile={myArtisanProfile}
              clientQuotesCount={clientQuotesCount}
            />

            <button
              type="button"
              onClick={() => setIsDrawerOpen(true)}
              className="md:hidden w-9 h-9 rounded-lg border border-white/15 bg-white/8 hover:bg-white/15 hover:border-[#F2A900]/70 text-[#F5F6F7] flex items-center justify-center transition-colors cursor-pointer"
              aria-label={t("oa.nav.open_menu", "Ouvrir le menu")}
            >
              <Menu className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <ArtisanSideDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        artisanProfile={myArtisanProfile}
        loadingProfile={loadingProfile}
      />
    </>
  );
};
