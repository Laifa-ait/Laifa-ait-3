import React from "react";
import { ArrowRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { SearchStoreResult } from "../../types/search";

interface SearchStoreCardProps {
  store: SearchStoreResult;
  onSelect: (storeId: string) => void;
}

export const SearchStoreCard: React.FC<SearchStoreCardProps> = ({ store, onSelect }) => {
  const { t } = useTranslation();
  const storeId = store.id || store.uid || "";
  const name = store.shopName || store.displayName || "Boutique";

  return (
    <button
      type="button"
      onClick={() => onSelect(storeId)}
      className="w-full text-start p-2.5 bg-[#F7F6F4] hover:bg-[#FFF1F2]/60 border border-[#E5E2DC] hover:border-[#FECDD3] flex items-center gap-3 group transition-colors duration-150 rounded-xl outline-none cursor-pointer"
    >
      <div className="w-10 h-10 rounded-lg bg-white overflow-hidden shrink-0 border border-[#E5E2DC] flex items-center justify-center">
        {store.logoUrl ? (
          <img
            loading="lazy"
            src={store.logoUrl}
            alt={name}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        ) : (
          <span className="text-[#9F1239] font-bold text-base uppercase">
            {name.charAt(0)}
          </span>
        )}
      </div>
      <div className="flex flex-col flex-1 overflow-hidden min-w-0">
        <span className="font-bold text-[13px] text-[#141414] truncate group-hover:text-[#9F1239] transition-colors">
          {name}
        </span>
        <span className="text-[10px] font-medium text-[#78716C] uppercase tracking-wider mt-0.5 truncate">
          {t("Wilaya", "Wilaya")} {store.wilaya ? store.wilaya : "Algérie"}
        </span>
      </div>
      <ArrowRight className="w-4 h-4 text-[#78716C] group-hover:text-[#9F1239] group-hover:translate-x-0.5 rtl:rotate-180 transition-all shrink-0" />
    </button>
  );
};
