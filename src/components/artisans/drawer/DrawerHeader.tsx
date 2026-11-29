import React from "react";
import { useNavigate } from "react-router-dom";
import { X, LogIn } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../../../context/AuthContext";
import { ArtisanProfile } from "../../../types/artisan";
import { ARTISAN_UI } from "../design/artisanTheme";
import { OlmaArtisanBrandMark } from "../shell/OlmaArtisanBrandMark";
import { buildArtisanAuthUrl } from "../../../utils/authRedirect";
import { localizeTradeName } from "../../../utils/artisanI18n";

interface DrawerHeaderProps {
  onClose: () => void;
  artisanProfile: ArtisanProfile | null;
}

export const DrawerHeader: React.FC<DrawerHeaderProps> = ({
  onClose,
  artisanProfile,
}) => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { user, currentUser } = useAuth();
  const displayName =
    user?.displayName ||
    currentUser?.displayName ||
    t("oa.nav.client_olmart", "Client Olmart");
  const initial = displayName.charAt(0).toUpperCase();

  return (
    <div className="px-5 pt-5 pb-4 bg-[var(--oa-surface)] border-b border-[var(--oa-border)] shrink-0 space-y-4">
      <div className="flex items-center justify-between">
        <OlmaArtisanBrandMark tone="light" />

        <button
          type="button"
          onClick={onClose}
          className="w-8 h-8 rounded-lg hover:bg-[var(--oa-surface-subtle)] text-[var(--oa-ink-muted)] hover:text-[var(--oa-ink)] flex items-center justify-center transition-colors cursor-pointer"
          aria-label={t("oa.nav.close_menu", "Fermer le menu")}
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {currentUser ? (
        <button
          type="button"
          onClick={() => {
            onClose();
            navigate(artisanProfile ? "/artisans/dashboard" : "/artisans/mes-demandes");
          }}
          className="w-full p-2.5 rounded-lg bg-[var(--oa-canvas)] hover:bg-[var(--oa-surface-subtle)] border border-[var(--oa-border)] flex items-center gap-3 text-start transition-colors cursor-pointer"
        >
          <div className="w-9 h-9 rounded-md bg-[#1E242B] text-[#F2A900] font-bold flex items-center justify-center text-xs shrink-0">
            {initial}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-[var(--oa-ink)] truncate">{displayName}</p>
            <p className="text-[11px] text-[var(--oa-ink-muted)] truncate">
              {artisanProfile
                ? `${t("oa.nav.verified_artisan", "Artisan")} · ${localizeTradeName(
                    artisanProfile.tradeId,
                    artisanProfile.tradeName,
                    i18n.language
                  )}`
                : user?.email || t("oa.nav.my_account", "Mon compte")}
            </p>
          </div>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => {
            onClose();
            navigate(buildArtisanAuthUrl("/artisans", "login"));
          }}
          className={`${ARTISAN_UI.primaryBtn} w-full h-10 px-3.5 text-xs`}
        >
          <LogIn className="w-4 h-4" />
          <span>{t("oa.nav.login_signup", "Se connecter / S'inscrire")}</span>
        </button>
      )}
    </div>
  );
};
