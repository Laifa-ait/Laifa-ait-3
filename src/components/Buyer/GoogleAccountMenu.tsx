import React from "react";
import {
  X,
  LayoutDashboard,
  Package,
  ShieldCheck,
  MapPin,
  HelpCircle,
  LogOut,
  ChevronRight,
  Camera,
  Store,
  Wrench,
  Building2,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { UserAvatar } from "../ui/UserAvatar";

interface GoogleAccountMenuProps {
  isOpen: boolean;
  onClose: () => void;
}

export const GoogleAccountMenu: React.FC<GoogleAccountMenuProps> = ({ isOpen, onClose }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { currentUser, userProfile, logout } = useAuth();

  if (!isOpen) return null;

  const handleNav = (path: string) => {
    navigate(path);
    onClose();
  };

  const handleLogout = async () => {
    await logout();
    onClose();
    navigate("/");
  };

  const displayName =
    userProfile?.displayName ||
    currentUser?.displayName ||
    currentUser?.email?.split("@")[0] ||
    "Utilisateur";

  const role = userProfile?.role || "buyer";
  const capabilities = Array.isArray(userProfile?.capabilities)
    ? (userProfile.capabilities as string[])
    : [];
  const isAdmin = role === "admin" || role === "superadmin";
  const isSeller = role === "seller" || capabilities.includes("seller");
  const isArtisan = role === "artisan" || capabilities.includes("artisan");
  const isOwner = role === "property_owner" || capabilities.includes("property_owner");

  const accountRoleLabel = isAdmin
    ? t("Compte Administrateur")
    : isSeller
    ? t("Compte Vendeur Pro")
    : isArtisan
    ? t("Compte Artisan Pro")
    : isOwner
    ? t("Compte Bailleur Immo")
    : t("Compte Client");

  const quickLinks = [
    {
      label: t("Mon Espace Client"),
      sub: t("Vue d'ensemble, commandes et préférences"),
      icon: LayoutDashboard,
      path: "/dashboard/buyer",
    },
    ...(isAdmin
      ? [
          {
            label: t("Console Administration"),
            sub: t("Modération et configuration plateforme"),
            icon: ShieldCheck,
            path: "/dashboard/admin",
          },
        ]
      : []),
    ...(isSeller
      ? [
          {
            label: t("Espace Vendeur Pro"),
            sub: t("Boutique, stock et commandes"),
            icon: Store,
            path: "/dashboard/seller",
          },
        ]
      : []),
    ...(isArtisan
      ? [
          {
            label: t("Espace Artisan"),
            sub: t("Devis et interventions"),
            icon: Wrench,
            path: "/artisans/dashboard",
          },
        ]
      : []),
    ...(isOwner
      ? [
          {
            label: t("Espace Bailleur Immo"),
            sub: t("Annonces et réservations"),
            icon: Building2,
            path: "/immo/owner",
          },
        ]
      : []),
    {
      label: t("Commandes et suivi"),
      sub: t("Suivi des colis et factures"),
      icon: Package,
      path: "/dashboard/buyer?tab=orders",
    },
    {
      label: t("Adresses (69 Wilayas)"),
      sub: t("Domicile et points relais"),
      icon: MapPin,
      path: "/dashboard/buyer?tab=addresses",
    },
    {
      label: t("Sécurité et connexion"),
      sub: t("Mot de passe et protection"),
      icon: ShieldCheck,
      path: "/dashboard/buyer?tab=security",
    },
    {
      label: t("Assistance & Support"),
      sub: t("Tickets d'aide et médiation"),
      icon: HelpCircle,
      path: "/dashboard/buyer?tab=support",
    },
  ];

  return (
    <div className="fixed inset-0 z-[260] flex items-end sm:items-start sm:justify-end sm:p-4 animate-in fade-in duration-200">
      <div className="fixed inset-0 bg-[#141414]/50 backdrop-blur-[2px]" onClick={onClose} />

      <div className="relative w-full sm:w-[390px] max-w-full bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl border border-[#E5E2DC] z-10 overflow-hidden flex flex-col max-h-[90vh]">
        <div className="w-12 h-1 bg-[#E5E2DC] rounded-full mx-auto mt-2.5 sm:hidden shrink-0" />

        <div className="flex items-center justify-between px-5 pt-3.5 pb-2 shrink-0">
          <div className="flex items-center gap-1.5">
            <span className="text-[#141414] font-display font-bold text-base tracking-tight">
              OLMART
            </span>
            <span className="text-xs text-[#9F1239] font-semibold">· {t("Mon Compte")}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("Fermer")}
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#57534E] hover:text-[#141414] hover:bg-[#F7F6F4] transition-colors border-none bg-transparent cursor-pointer"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        <div className="px-5 pt-1 pb-4 flex flex-col items-center text-center shrink-0">
          <div className="relative mb-2">
            <UserAvatar
              photoURL={userProfile?.photoURL || currentUser?.photoURL}
              displayName={displayName}
              email={currentUser?.email}
              providerData={currentUser?.providerData}
              size="xl"
              alt={displayName}
            />
            <button
              type="button"
              onClick={() => handleNav("/dashboard/buyer?tab=profile")}
              title={t("Modifier la photo")}
              className="absolute -bottom-1 -end-1 w-7 h-7 rounded-full bg-white border border-[#E5E2DC] shadow-xs flex items-center justify-center text-[#141414] hover:text-[#9F1239] hover:border-[#9F1239] transition-colors cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5" />
            </button>
          </div>

          <h3 className="font-bold text-base text-[#141414] truncate max-w-[280px]">
            {displayName}
          </h3>
          <p className="text-xs text-[#78716C] truncate max-w-[280px]">{currentUser?.email}</p>

          <p className="mt-1.5 text-[11px] font-semibold text-[#9F1239]">{accountRoleLabel}</p>

          <button
            type="button"
            onClick={() => handleNav("/dashboard/buyer")}
            className="mt-3 px-5 py-2 rounded-xl bg-[#141414] hover:bg-[#9F1239] text-white font-bold text-xs shadow-xs transition-colors cursor-pointer border-none"
          >
            {t("Accéder à mon espace client")}
          </button>
        </div>

        <div className="px-4 pb-20 sm:pb-4 overflow-y-auto space-y-2">
          <div className="bg-[#F7F6F4] rounded-2xl border border-[#E5E2DC] p-1.5 space-y-0.5">
            {quickLinks.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => handleNav(item.path)}
                  className="w-full flex items-center justify-between p-2.5 rounded-xl hover:bg-white transition-colors group cursor-pointer border-none bg-transparent"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-white border border-[#E5E2DC] text-[#141414] group-hover:text-white group-hover:bg-[#9F1239] group-hover:border-[#9F1239] flex items-center justify-center shrink-0 transition-colors">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="text-start">
                      <p className="text-xs font-bold text-[#141414] group-hover:text-[#9F1239] transition-colors">
                        {item.label}
                      </p>
                      <p className="text-[10px] text-[#78716C]">{item.sub}</p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#78716C] group-hover:text-[#9F1239] rtl:rotate-180 transition-colors" />
                </button>
              );
            })}
          </div>

          <div className="pt-2">
            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-[#FECDD3] bg-[#FFF1F2] hover:bg-[#FFE4E6] text-[#9F1239] font-bold text-xs transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{t("Déconnexion")}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
