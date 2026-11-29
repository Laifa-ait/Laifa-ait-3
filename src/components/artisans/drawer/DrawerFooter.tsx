import React from "react";
import { LogOut } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../../../context/AuthContext";
import { OlmaLanguageSelector } from "../../common/OlmaLanguageSelector";

interface DrawerFooterProps {
  onLogout: () => void;
}

export const DrawerFooter: React.FC<DrawerFooterProps> = ({ onLogout }) => {
  const { t } = useTranslation();
  const { currentUser } = useAuth();

  return (
    <div className="px-5 py-4 bg-[var(--oa-surface)] border-t border-[var(--oa-border)] shrink-0 space-y-3">
      <OlmaLanguageSelector variant="drawer" />

      {currentUser && (
        <button
          type="button"
          onClick={onLogout}
          className="w-full h-9 px-3 rounded-lg hover:bg-rose-50 text-[var(--oa-ink-secondary)] hover:text-rose-700 text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>{t("oa.nav.logout", "Se déconnecter")}</span>
        </button>
      )}
    </div>
  );
};
