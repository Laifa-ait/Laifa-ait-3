import React from "react";
import { useTranslation } from "react-i18next";
import { ArtisanNavbar } from "../ArtisanNavbar";
import { ArtisanMobileBottomNav } from "../ArtisanMobileBottomNav";
import { ArtisanFooter } from "./ArtisanFooter";
import { ARTISAN_UI } from "../design/artisanTheme";
import { cn } from "../../../lib/utils";

export interface OlmaArtisanShellProps {
  children: React.ReactNode;
  showBottomNav?: boolean;
  showFooter?: boolean;
  fullWidth?: boolean;
  className?: string;
  header?: React.ReactNode;
  bottomNav?: React.ReactNode;
  activeTab?: string;
}

export const OlmaArtisanShell: React.FC<OlmaArtisanShellProps> = React.memo(
  ({
    children,
    showBottomNav = true,
    showFooter = true,
    fullWidth = false,
    className,
    header,
    bottomNav,
    activeTab = "explorer",
  }) => {
    const { t } = useTranslation();
    const headerNode = header !== undefined ? header : <ArtisanNavbar activeTab={activeTab} />;
    const bottomNavNode =
      bottomNav !== undefined
        ? bottomNav
        : showBottomNav
        ? <ArtisanMobileBottomNav />
        : null;

    return (
      <div className={ARTISAN_UI.canvas} data-testid="olma-artisan-shell">
        <a
          href="#olma-artisan-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:start-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-[var(--oa-accent)] focus:text-white focus:rounded-full focus:shadow-lg focus:outline-none text-xs font-semibold"
        >
          {t("oa.skip_to_content", "Aller au contenu")}
        </a>

        {headerNode}

        <main
          id="olma-artisan-content"
          tabIndex={-1}
          className={cn(
            "flex-1 w-full focus:outline-none",
            !fullWidth && ARTISAN_UI.container,
            showBottomNav && "pb-20 md:pb-0",
            className
          )}
        >
          {children}
        </main>

        {showFooter && <ArtisanFooter />}

        {bottomNavNode}
      </div>
    );
  }
);

OlmaArtisanShell.displayName = "OlmaArtisanShell";
