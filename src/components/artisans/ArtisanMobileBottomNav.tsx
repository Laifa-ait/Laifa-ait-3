import React, { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Home, FileText, Plus, MessageSquare, LayoutGrid } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../../context/AuthContext";
import { useArtisanSessionSummary } from "../../hooks/useArtisanSessionSummary";
import { SuperAppSwitcherModal } from "../common/SuperAppSwitcherModal";
import { buildArtisanAuthUrl } from "../../utils/authRedirect";

export const ArtisanMobileBottomNav: React.FC = () => {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { myArtisanProfile, clientQuotesCount } = useArtisanSessionSummary();
  const [isSwitcherOpen, setIsSwitcherOpen] = useState(false);

  const isExplorerActive =
    location.pathname === "/artisans" ||
    location.pathname.startsWith("/artisans/offres") ||
    location.pathname.startsWith("/artisans/profile") ||
    location.pathname.startsWith("/artisans/annonces");
  const isQuotesActive = location.pathname === "/artisans/mes-demandes";
  const isMessagesActive = location.pathname.startsWith("/artisans/messages");
  const isArtisanSpaceActive =
    location.pathname.startsWith("/artisans/dashboard") ||
    location.pathname === "/artisans/devenir-artisan";

  const handleOpenArtisanSpace = () => {
    if (!currentUser) {
      navigate(buildArtisanAuthUrl("/artisans/devenir-artisan", "signup"));
    } else if (myArtisanProfile) {
      navigate("/artisans/dashboard");
    } else {
      navigate("/artisans/devenir-artisan");
    }
  };

  const navItems = [
    {
      id: "explorer",
      label: t("oa.nav.offers", "Offres"),
      icon: Home,
      isActive: isExplorerActive,
      onClick: () => navigate("/artisans"),
    },
    {
      id: "quotes",
      label: t("oa.nav.quotes_short", "Devis"),
      icon: FileText,
      isActive: isQuotesActive,
      badgeCount: clientQuotesCount,
      onClick: () =>
        navigate(
          currentUser
            ? "/artisans/mes-demandes"
            : buildArtisanAuthUrl("/artisans/mes-demandes")
        ),
    },
    {
      id: "artisan-space",
      label: myArtisanProfile
        ? t("oa.nav.space_short", "Espace")
        : t("oa.nav.publish", "Publier"),
      icon: Plus,
      isPrimaryAction: true,
      isActive: isArtisanSpaceActive,
      onClick: handleOpenArtisanSpace,
    },
    {
      id: "messages",
      label: t("oa.nav.messages", "Messages"),
      icon: MessageSquare,
      isActive: isMessagesActive,
      onClick: () =>
        navigate(
          currentUser
            ? "/artisans/messages"
            : buildArtisanAuthUrl("/artisans/messages")
        ),
    },
    {
      id: "switcher",
      label: "Olmart",
      icon: LayoutGrid,
      isActive: isSwitcherOpen,
      onClick: () => setIsSwitcherOpen(true),
    },
  ];

  return (
    <>
      <div
        className="md:hidden fixed bottom-0 inset-x-0 w-full z-50 bg-white/95 backdrop-blur-md border-t border-[var(--oa-border)]"
        style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
      >
        <nav className="w-full max-w-lg mx-auto grid grid-cols-5 items-center h-[56px] px-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const badge =
              "badgeCount" in item && typeof item.badgeCount === "number" && item.badgeCount > 0
                ? item.badgeCount
                : null;
            const isPrimary = "isPrimaryAction" in item && item.isPrimaryAction;

            return (
              <button
                key={item.id}
                type="button"
                onClick={item.onClick}
                aria-label={item.label}
                className={`min-h-[44px] flex flex-col items-center justify-center transition-colors relative cursor-pointer ${
                  item.isActive ? "text-[#1E242B] font-semibold" : "text-[#5C6670]"
                }`}
              >
                {item.isActive && !isPrimary && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 w-7 h-[2.5px] bg-[#F2A900]"
                  />
                )}

                {isPrimary ? (
                  <span className="w-9 h-9 rounded-lg bg-[#E85D04] text-[#F5F6F7] flex items-center justify-center">
                    <Icon className="w-4 h-4 stroke-[2.2]" />
                  </span>
                ) : (
                  <div className="relative flex items-center justify-center h-5">
                    <Icon className="w-[18px] h-[18px] stroke-[1.8]" />
                    {badge !== null && (
                      <span className="absolute -top-1.5 -end-2.5 bg-[var(--oa-accent)] text-white text-[9.5px] font-semibold px-1.5 py-0.5 rounded min-w-[15px] text-center tabular-nums leading-none">
                        {badge}
                      </span>
                    )}
                  </div>
                )}

                {!isPrimary && (
                  <span className="text-[10px] mt-1 leading-none tracking-tight">{item.label}</span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <SuperAppSwitcherModal
        isOpen={isSwitcherOpen}
        onClose={() => setIsSwitcherOpen(false)}
      />
    </>
  );
};
