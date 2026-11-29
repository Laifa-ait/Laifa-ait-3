import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { Upload, X, Plus, CheckCircle2 } from "lucide-react";
import { ArtisanOfferPricingType } from "../../../types/artisanOffers";
import { getArtisanCurrency } from "../../../utils/artisanI18n";

interface ArtisanOfferMediaAndPricingProps {
  images: string[];
  uploading: boolean;
  onUploadFiles: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onRemoveImage: (index: number) => void;
  pricingType: ArtisanOfferPricingType;
  onPricingTypeChange: (value: ArtisanOfferPricingType) => void;
  priceDzd: string;
  onPriceDzdChange: (value: string) => void;
  includedItems: string[];
  onAddIncludedItem: (item: string) => void;
  onRemoveIncludedItem: (index: number) => void;
}

export const ArtisanOfferMediaAndPricing: React.FC<ArtisanOfferMediaAndPricingProps> = ({
  images,
  uploading,
  onUploadFiles,
  onRemoveImage,
  pricingType,
  onPricingTypeChange,
  priceDzd,
  onPriceDzdChange,
  includedItems,
  onAddIncludedItem,
  onRemoveIncludedItem,
}) => {
  const { t, i18n } = useTranslation();
  const currency = getArtisanCurrency(i18n.language);
  const [newIncluded, setNewIncluded] = useState("");

  const handleAdd = () => {
    if (!newIncluded.trim()) return;
    onAddIncludedItem(newIncluded.trim());
    setNewIncluded("");
  };

  return (
    <>
      <div className="space-y-2.5 border-t border-[var(--oa-border)] pt-5">
        <div className="flex items-center justify-between">
          <label className="text-xs font-semibold text-[var(--oa-ink)]">
            {t("oa.dash.media_photos_label", { count: images.length })}
          </label>
          <label className="h-9 px-3.5 rounded-lg bg-[var(--oa-surface-subtle)] hover:bg-[var(--oa-border)] text-[var(--oa-ink)] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer">
            <Upload className="w-3.5 h-3.5 text-[var(--oa-accent)]" />
            <span>{uploading ? t("oa.dash.media_uploading") : t("oa.dash.media_add_photos")}</span>
            <input
              type="file"
              accept="image/*"
              multiple
              disabled={uploading || images.length >= 6}
              onChange={onUploadFiles}
              className="hidden"
            />
          </label>
        </div>

        {images.length > 0 && (
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
            {images.map((url, idx) => (
              <div
                key={`${url}-${idx}`}
                className="relative aspect-square rounded-lg overflow-hidden border border-[var(--oa-border)] bg-[var(--oa-surface-subtle)]"
              >
                <img
                  src={url}
                  alt={`${idx + 1}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                {idx === 0 && (
                  <span className="absolute bottom-1 start-1 px-1.5 py-0.5 rounded bg-[var(--oa-surface-dark)]/85 text-white text-[9px] font-semibold">
                    {t("oa.dash.media_cover")}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => onRemoveImage(idx)}
                  aria-label={t("oa.dash.media_remove_aria")}
                  className="absolute top-1 end-1 w-5 h-5 rounded-md bg-black/65 hover:bg-black/85 text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-[var(--oa-border)] pt-5">
        <div className="space-y-1">
          <label className="text-xs font-semibold text-[var(--oa-ink-secondary)]">
            {t("oa.dash.pricing_mode_req")}
          </label>
          <select
            value={pricingType}
            onChange={(e) => onPricingTypeChange(e.target.value as ArtisanOfferPricingType)}
            className="w-full h-10 px-3 rounded-lg bg-[var(--oa-canvas)] border border-[var(--oa-border-strong)] text-xs font-medium text-[var(--oa-ink)] focus:outline-none focus:border-[var(--oa-accent)]"
          >
            <option value="a_partir_de">{t("oa.dash.pricing_from", { currency })}</option>
            <option value="forfait">{t("oa.dash.pricing_fixed", { currency })}</option>
            <option value="au_m2">{t("oa.dash.pricing_m2", { currency })}</option>
            <option value="sur_devis">{t("oa.dash.pricing_quote")}</option>
          </select>
        </div>

        {pricingType !== "sur_devis" && (
          <div className="space-y-1">
            <label className="text-xs font-semibold text-[var(--oa-ink-secondary)]">
              {t("oa.dash.pricing_amount_req", { currency })}
            </label>
            <input
              type="number"
              min={100}
              value={priceDzd}
              onChange={(e) => onPriceDzdChange(e.target.value)}
              placeholder="4500"
              className="w-full h-10 px-3.5 rounded-lg bg-[var(--oa-canvas)] border border-[var(--oa-border-strong)] text-xs font-semibold text-[var(--oa-ink)] tabular-nums focus:outline-none focus:border-[var(--oa-accent)]"
            />
          </div>
        )}

        <div className="md:col-span-2 space-y-2">
          <label className="text-xs font-semibold text-[var(--oa-ink-secondary)]">
            {t("oa.dash.included_label")}
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={newIncluded}
              onChange={(e) => setNewIncluded(e.target.value)}
              placeholder={t("oa.dash.included_ph")}
              className="flex-1 h-9 px-3 rounded-lg bg-[var(--oa-canvas)] border border-[var(--oa-border-strong)] text-xs text-[var(--oa-ink)] focus:outline-none focus:border-[var(--oa-accent)]"
            />
            <button
              type="button"
              onClick={handleAdd}
              className="h-9 px-3.5 rounded-lg bg-[var(--oa-surface-subtle)] hover:bg-[var(--oa-border)] text-[var(--oa-ink)] text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t("oa.dash.add_btn")}</span>
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {includedItems.map((item, idx) => (
              <span
                key={`${item}-${idx}`}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--oa-canvas)] border border-[var(--oa-border)] text-[var(--oa-ink-secondary)] text-xs"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-[var(--oa-accent)] shrink-0" />
                <span>{item}</span>
                <button
                  type="button"
                  onClick={() => onRemoveIncludedItem(idx)}
                  aria-label={t("oa.dash.media_remove_aria")}
                  className="text-[var(--oa-ink-muted)] hover:text-rose-600 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        </div>
      </div>
    </>
  );
};
