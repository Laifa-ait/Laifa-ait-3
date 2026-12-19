import React, { useState, useMemo } from "react";
import { X, Search, Check } from "lucide-react";
import { CAR_BRANDS } from "../../domains/auto/auto.brands";
import { BrandImageLogo } from "../../domains/auto/data/brandLogosMap";

export interface AutoBrandPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedBrand?: string;
  onSelectBrand: (brand?: string) => void;
}

export const AutoBrandPickerModal: React.FC<AutoBrandPickerModalProps> = ({
  isOpen,
  onClose,
  selectedBrand,
  onSelectBrand,
}) => {
  const [search, setSearch] = useState("");

  const filteredBrands = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return CAR_BRANDS;
    return CAR_BRANDS.filter(
      (b) =>
        b.brandName.toLowerCase().includes(q) ||
        b.models.some((m) => m.toLowerCase().includes(q))
    );
  }, [search]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-[#111317]/65 backdrop-blur-xs" onClick={onClose} />

      <div className="relative z-10 w-full max-w-2xl bg-white rounded-2xl border border-[#E2E5EB] shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
        <div className="px-5 py-4 bg-[#111317] text-white flex items-center justify-between">
          <div>
            <h2 className="text-base font-black tracking-tight">Toutes les marques automobiles</h2>
            <p className="text-xs text-neutral-400">
              {CAR_BRANDS.length} constructeurs disponibles sur le marché algérien
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl flex items-center justify-center text-neutral-300 hover:bg-white/10 hover:text-white cursor-pointer bg-transparent border-none"
            aria-label="Fermer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 border-b border-[#E2E5EB] bg-[#F6F7F9]">
          <div className="relative">
            <Search className="w-4 h-4 text-[#5B6270] absolute start-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filtrer une marque ou un modèle (ex: Audi, Kia, Clio)..."
              className="w-full h-11 ps-10 pe-4 rounded-xl bg-white border border-[#E2E5EB] text-sm font-semibold text-[#111317] focus:outline-none focus:border-[#111317]"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={() => onSelectBrand(undefined)}
            className={`p-3 rounded-xl border text-start flex items-center justify-between transition-colors cursor-pointer ${
              !selectedBrand
                ? "bg-[#111317] text-white border-[#111317]"
                : "bg-white text-[#111317] border-[#E2E5EB] hover:border-[#111317]"
            }`}
          >
            <span className="text-xs font-extrabold">Toutes les marques</span>
            {!selectedBrand && <Check className="w-4 h-4 text-[#F87171]" />}
          </button>

          {filteredBrands.map((brand) => {
            const active = selectedBrand?.toLowerCase() === brand.brandName.toLowerCase();
            return (
              <button
                key={brand.brandId}
                type="button"
                onClick={() => onSelectBrand(brand.brandName)}
                className={`p-3 rounded-xl border text-start flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                  active
                    ? "bg-[#111317] text-white border-[#111317]"
                    : "bg-white text-[#111317] border-[#E2E5EB] hover:border-[#111317]"
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                      active ? "bg-white" : "bg-[#F6F7F9]"
                    }`}
                  >
                    <BrandImageLogo brandName={brand.brandName} className="w-5 h-5 object-contain" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xs font-extrabold truncate">{brand.brandName}</span>
                    <span className={`block text-[10px] ${active ? "text-neutral-300" : "text-[#5B6270]"}`}>
                      {brand.models.length} modèles
                    </span>
                  </span>
                </span>
                {active && <Check className="w-4 h-4 text-[#F87171] shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
