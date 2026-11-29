import React from "react";
import { useTranslation } from "react-i18next";
import { UserProfile, AuthUser as FirebaseUser } from "../../domains/user/user.types";
import { UserAvatar } from "../ui/UserAvatar";
import {
  ShieldCheck,
  Store,
  LogIn,
  ChevronRight,
  User as UserIcon,
  Wrench,
  Building2,
} from "lucide-react";

interface MobileUserCardProps {
  currentUser: FirebaseUser | null;
  userProfile: UserProfile | null;
  onNavigate: (path: string) => void;
}

export const MobileUserCard: React.FC<MobileUserCardProps> = ({
  currentUser,
  userProfile,
  onNavigate,
}) => {
  const { t } = useTranslation();

  if (!currentUser) {
    return (
      <div className="bg-[#141414] rounded-2xl p-4.5 border border-[#262626] shadow-md text-white space-y-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#9F1239]/25 text-[#FDA4AF] flex items-center justify-center shrink-0 border border-[#9F1239]/40">
            <LogIn className="w-5 h-5 stroke-[2]" />
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="font-display font-bold text-sm text-white leading-tight">
              {t("mobile_menu.welcome_title", "Bienvenue sur Olmart")}
            </h4>
            <p className="text-xs text-[#D6D3D1] font-normal mt-1 leading-relaxed">
              {t(
                "mobile_menu.welcome_subtitle",
                "Connectez-vous pour suivre vos commandes et gérer vos favoris."
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-2 pt-0.5">
          <button
            type="button"
            onClick={() => onNavigate("/auth")}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#9F1239] hover:bg-[#BE123C] text-white font-bold text-xs transition-colors shadow-xs cursor-pointer border-none"
          >
            <span>{t("mobile_menu.login_register", "Se connecter / S'inscrire")}</span>
            <ChevronRight className="w-4 h-4 rtl:rotate-180 stroke-[2.2]" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate("/auth?role=seller")}
            className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-white/8 hover:bg-white/14 text-[#E7E5E4] font-semibold text-[11px] transition-colors border border-white/12 cursor-pointer"
          >
            <Store className="w-3.5 h-3.5 text-[#FDA4AF]" />
            <span>{t("sell_on_olma", "Vendre sur Olmart")}</span>
          </button>
        </div>
      </div>
    );
  }

  const role = userProfile?.role || "buyer";
  const capabilities = Array.isArray(userProfile?.capabilities)
    ? (userProfile.capabilities as string[])
    : [];
  const isAdmin = role === "admin" || role === "superadmin";
  const isSeller = role === "seller" || capabilities.includes("seller") || isAdmin;
  const isArtisan = role === "artisan" || capabilities.includes("artisan");
  const isPropertyOwner = role === "property_owner" || capabilities.includes("property_owner");

  const displayName =
    userProfile?.displayName ||
    currentUser.displayName ||
    currentUser.email?.split("@")[0] ||
    t("mobile_menu.default_user", "Utilisateur");

  const roleLabel = isAdmin
    ? t("mobile_menu.role_admin", "Admin")
    : role === "seller"
    ? t("mobile_menu.role_seller", "Vendeur")
    : isArtisan
    ? t("mobile_menu.role_artisan", "Artisan")
    : isPropertyOwner
    ? t("mobile_menu.role_owner", "Bailleur")
    : t("mobile_menu.role_buyer", "Client");

  return (
    <div className="bg-white rounded-2xl p-4 border border-[#E5E2DC] shadow-2xs space-y-3.5">
      <div className="flex items-center gap-3.5">
        <UserAvatar
          photoURL={userProfile?.photoURL || currentUser.photoURL}
          displayName={displayName}
          email={currentUser.email}
          size="lg"
          showOnlineBadge={false}
          role={role}
          alt={displayName}
        />

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <h4 className="font-bold text-sm text-[#141414] truncate leading-snug">
              {displayName}
            </h4>
            <span className="text-[10px] font-semibold text-[#9F1239]">
              · {roleLabel}
            </span>
          </div>
          <p className="text-xs text-[#78716C] truncate mt-0.5 font-normal">
            {currentUser.email}
          </p>
        </div>
      </div>

      <div className="space-y-1.5 pt-2.5 border-t border-[#F1EFEA]">
        <button
          type="button"
          onClick={() => onNavigate("/dashboard/buyer")}
          className="w-full flex items-center justify-between py-2 px-3 rounded-xl bg-[#F7F6F4] hover:bg-[#EFECE6] text-[#141414] text-xs font-semibold transition-colors border border-[#E5E2DC] cursor-pointer"
        >
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-white flex items-center justify-center text-[#141414] border border-[#E5E2DC]">
              <UserIcon className="w-3.5 h-3.5 stroke-[2]" />
            </div>
            <span>{t("mobile_menu.buyer_space", "Mon Espace Client")}</span>
          </div>
          <ChevronRight className="w-4 h-4 text-[#78716C] rtl:rotate-180" />
        </button>

        {isAdmin && (
          <button
            type="button"
            onClick={() => onNavigate("/dashboard/admin")}
            className="w-full flex items-center justify-between py-2 px-3 rounded-xl bg-[#FFF1F2] hover:bg-[#FFE4E6] text-[#9F1239] text-xs font-bold transition-colors border border-[#FECDD3] cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-[#9F1239] text-white flex items-center justify-center">
                <ShieldCheck className="w-3.5 h-3.5 stroke-[2.2]" />
              </div>
              <span>{t("mobile_menu.admin_space", "Espace Administration")}</span>
            </div>
            <ChevronRight className="w-4 h-4 text-[#9F1239] rtl:rotate-180" />
          </button>
        )}

        {isSeller ? (
          <button
            type="button"
            onClick={() => onNavigate("/dashboard/seller")}
            className="w-full flex items-center justify-between py-2 px-3 rounded-xl bg-[#141414] hover:bg-[#262626] text-white text-xs font-bold transition-colors border border-[#262626] cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-[#9F1239] text-white flex items-center justify-center">
                <Store className="w-3.5 h-3.5 stroke-[2.2]" />
              </div>
              <span>{t("mobile_menu.seller_space", "Espace Vendeur Pro")}</span>
            </div>
            <ChevronRight className="w-4 h-4 text-[#FDA4AF] rtl:rotate-180" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onNavigate("/seller-onboarding")}
            className="w-full flex items-center justify-between py-2 px-3 rounded-xl bg-white hover:bg-[#FAF9F7] text-[#141414] text-xs font-semibold transition-colors border border-[#E5E2DC] cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-[#FFF1F2] text-[#9F1239] flex items-center justify-center border border-[#FECDD3]">
                <Store className="w-3.5 h-3.5 stroke-[2]" />
              </div>
              <span>{t("sell_on_olma", "Vendre sur Olmart")}</span>
            </div>
            <ChevronRight className="w-4 h-4 text-[#78716C] rtl:rotate-180" />
          </button>
        )}

        {isArtisan && (
          <button
            type="button"
            onClick={() => onNavigate("/artisans/dashboard")}
            className="w-full flex items-center justify-between py-2 px-3 rounded-xl bg-white hover:bg-[#FAF9F7] text-[#141414] text-xs font-semibold transition-colors border border-[#E5E2DC] cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-[#F7F6F4] text-[#141414] flex items-center justify-center border border-[#E5E2DC]">
                <Wrench className="w-3.5 h-3.5 stroke-[2]" />
              </div>
              <span>{t("mobile_menu.artisan_space", "Mon Espace Artisan")}</span>
            </div>
            <ChevronRight className="w-4 h-4 text-[#78716C] rtl:rotate-180" />
          </button>
        )}

        {isPropertyOwner && (
          <button
            type="button"
            onClick={() => onNavigate("/immo/owner")}
            className="w-full flex items-center justify-between py-2 px-3 rounded-xl bg-white hover:bg-[#FAF9F7] text-[#141414] text-xs font-semibold transition-colors border border-[#E5E2DC] cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-[#F7F6F4] text-[#141414] flex items-center justify-center border border-[#E5E2DC]">
                <Building2 className="w-3.5 h-3.5 stroke-[2]" />
              </div>
              <span>{t("mobile_menu.owner_space", "Mon Espace Bailleur")}</span>
            </div>
            <ChevronRight className="w-4 h-4 text-[#78716C] rtl:rotate-180" />
          </button>
        )}
      </div>
    </div>
  );
};
