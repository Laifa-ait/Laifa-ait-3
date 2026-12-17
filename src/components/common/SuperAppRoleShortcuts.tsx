import React from "react";
import { useTranslation } from "react-i18next";
import { Briefcase, Building2, Wrench, ShieldCheck, ChevronRight, Key } from "lucide-react";
import { QuickRoleAccess } from "../../types/superApp";

interface SuperAppRoleShortcutsProps {
  shortcuts: QuickRoleAccess[];
  hasUser: boolean;
  onSelect: (route: string) => void;
}

export const SuperAppRoleShortcuts: React.FC<SuperAppRoleShortcutsProps> = ({
  shortcuts,
  hasUser,
  onSelect,
}) => {
  const { t } = useTranslation();

  if (shortcuts.length === 0 && hasUser) {
    return (
      <div className="p-4 rounded-2xl bg-[#F7F6F4] border border-[#E5E2DC] flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#141414] text-white flex items-center justify-center shrink-0">
            <Key className="w-4.5 h-4.5 text-[#FDA4AF]" />
          </div>
          <div>
            <div className="text-xs font-bold text-[#141414]">
              {t("superapp.partner_title", "Devenez Partenaire Pro")}
            </div>
            <div className="text-[11px] text-[#57534E] font-medium">
              {t("superapp.partner_desc", "Vendez vos produits ou proposez vos services sur Olmart")}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onSelect("/seller-onboarding")}
          className="px-4 py-2 rounded-xl bg-[#9F1239] hover:bg-[#881337] text-white font-bold text-xs transition-colors shrink-0 cursor-pointer border-none"
        >
          {t("superapp.activate", "Activer")}
        </button>
      </div>
    );
  }

  if (shortcuts.length === 0) return null;

  return (
    <div className="pt-1">
      <div className="mb-2.5">
        <span className="text-[11px] font-bold uppercase tracking-wider text-[#78716C]">
          {t("superapp.pro_heading", "Vos Espaces Pro & Privilégiés")}
        </span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {shortcuts.map((sc) => (
          <button
            key={sc.id}
            type="button"
            onClick={() => onSelect(sc.route)}
            className="p-3.5 rounded-xl bg-white hover:bg-[#FAF9F7] border border-[#E5E2DC] hover:border-[#CFCAC0] text-start flex items-center justify-between transition-colors group cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#F7F6F4] border border-[#E5E2DC] text-[#141414] group-hover:bg-[#9F1239] group-hover:text-white group-hover:border-[#9F1239] flex items-center justify-center transition-colors shrink-0">
                {sc.iconName === "Briefcase" && <Briefcase className="w-4 h-4" />}
                {sc.iconName === "Building2" && <Building2 className="w-4 h-4" />}
                {sc.iconName === "Wrench" && <Wrench className="w-4 h-4" />}
                {sc.iconName === "ShieldCheck" && <ShieldCheck className="w-4 h-4" />}
              </div>
              <div>
                <div className="text-xs font-bold text-[#141414] group-hover:text-[#9F1239] transition-colors">
                  {sc.title}
                </div>
                <div className="text-[11px] text-[#78716C] font-medium">{sc.subtitle}</div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[#78716C] group-hover:text-[#9F1239] group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5 rtl:rotate-180 transition-transform shrink-0" />
          </button>
        ))}
      </div>
    </div>
  );
};
