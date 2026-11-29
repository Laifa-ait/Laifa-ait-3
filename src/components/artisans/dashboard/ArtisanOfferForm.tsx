import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { AlertCircle, Save } from "lucide-react";
import { ArtisanProfile, ArtisanTrade } from "../../../types/artisan";
import { ArtisanOffer, ArtisanOfferPricingType } from "../../../types/artisanOffers";
import { createArtisanOffer, updateArtisanOffer } from "../../../services/artisanOffers.api";
import { uploadFile } from "../../../services/storage.service";
import { WilayaCommuneSelector } from "../WilayaCommuneSelector";
import { ArtisanOfferMediaAndPricing } from "./ArtisanOfferMediaAndPricing";
import { ARTISAN_UI } from "../design/artisanTheme";
import { getArtisanCurrency, localizeArtisanError, localizeTradeName } from "../../../utils/artisanI18n";

interface ArtisanOfferFormProps {
  profile: ArtisanProfile;
  trades: ArtisanTrade[];
  editingOffer: ArtisanOffer | null;
  onSaved: () => Promise<void>;
  onCancel: () => void;
}

const INPUT_CLS =
  "w-full h-10 px-3.5 rounded-lg bg-[var(--oa-canvas)] border border-[var(--oa-border-strong)] focus:border-[var(--oa-accent)] focus:bg-[var(--oa-surface)] text-xs text-[var(--oa-ink)] outline-none transition-colors";

export const ArtisanOfferForm: React.FC<ArtisanOfferFormProps> = ({
  profile, trades, editingOffer, onSaved, onCancel,
}) => {
  const { t, i18n } = useTranslation();
  const currency = getArtisanCurrency(i18n.language);

  const [title, setTitle] = useState(editingOffer?.title || "");
  const [tradeId, setTradeId] = useState(editingOffer?.tradeId || profile.tradeId || "");
  const [description, setDescription] = useState(editingOffer?.description || "");
  const [pricingType, setPricingType] = useState<ArtisanOfferPricingType>(editingOffer?.pricingType || "a_partir_de");
  const [priceDzd, setPriceDzd] = useState<string>(editingOffer?.priceDzd ? String(editingOffer.priceDzd) : "");
  const [wilaya, setWilaya] = useState(editingOffer?.wilaya || profile.wilaya || "Alger");
  const [wilayaCode, setWilayaCode] = useState(editingOffer?.wilayaCode || profile.wilayaCode || "16");
  const [commune, setCommune] = useState(editingOffer?.communes?.[0] || profile.commune || "");
  const [extraCommunes, setExtraCommunes] = useState(editingOffer?.communes?.slice(1).join(", ") || "");
  const [interventionDelay, setInterventionDelay] = useState(editingOffer?.interventionDelay || "Sous 24 à 48h");
  const [includedItems, setIncludedItems] = useState<string[]>(
    editingOffer?.includedItems?.length
      ? editingOffer.includedItems
      : [t("oa.dash.form_default_inc_1"), t("oa.dash.form_default_inc_2")]
  );
  const [images, setImages] = useState<string[]>(editingOffer?.images || []);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const selectedTrade = trades.find((tr) => tr.id === tradeId);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploading(true);
    setErrorMsg(null);
    try {
      const uploadedUrls: string[] = [];
      const maxRemaining = Math.max(0, 6 - images.length);
      for (const file of Array.from(files).slice(0, maxRemaining)) {
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
        const url = await uploadFile(`artisan_offers/${profile.userId}/${Date.now()}_${safeName}`, file);
        uploadedUrls.push(url);
      }
      setImages((prev) => [...prev, ...uploadedUrls].slice(0, 6));
    } catch {
      setErrorMsg(t("oa.dash.form_err_upload"));
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleSubmit = async (targetStatus: "active" | "draft") => {
    setErrorMsg(null);
    if (!title.trim() || !tradeId || !description.trim() || !wilaya) {
      setErrorMsg(t("oa.dash.form_err_required"));
      return;
    }
    if (pricingType !== "sur_devis" && (!priceDzd || Number(priceDzd) <= 0)) {
      setErrorMsg(t("oa.dash.form_err_price", { currency }));
      return;
    }

    const communesList = [
      commune,
      ...extraCommunes.split(",").map((c) => c.trim()).filter(Boolean),
    ].filter(Boolean);

    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        tradeId,
        tradeName: selectedTrade?.name || profile.tradeName || "Artisan",
        description: description.trim(),
        includedItems,
        images,
        coverImageUrl: images[0] || "",
        pricingType,
        priceDzd: pricingType === "sur_devis" ? undefined : Number(priceDzd),
        wilaya,
        wilayaCode,
        communes: Array.from(new Set(communesList)),
        interventionDelay,
        isAvailable: profile.isAvailable,
        status: targetStatus,
      };
      const res = editingOffer
        ? await updateArtisanOffer(editingOffer.id, payload)
        : await createArtisanOffer(payload);
      if (!res.success) {
        setErrorMsg(localizeArtisanError(res.error, i18n.language) || t("oa.dash.form_err_save"));
        return;
      }
      await onSaved();
    } catch {
      setErrorMsg(t("oa.dash.form_err_network"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-[var(--oa-surface)] rounded-xl border border-[var(--oa-border)] p-5 sm:p-6 space-y-6">
      <div className="flex items-center justify-between border-b border-[var(--oa-border)] pb-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-[var(--oa-ink)]">
            {editingOffer ? t("oa.dash.form_edit_title") : t("oa.dash.form_new_title")}
          </h2>
          <p className="text-xs text-[var(--oa-ink-muted)] mt-0.5">{t("oa.dash.form_subtitle")}</p>
        </div>
        <button type="button" onClick={onCancel} className={`${ARTISAN_UI.secondaryBtn} h-8 px-3 text-xs`}>
          {t("oa.quotes.cancel_request")}
        </button>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="md:col-span-2 space-y-1">
          <label className="text-xs font-semibold text-[var(--oa-ink)]">{t("oa.dash.form_title_label")}</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t("oa.dash.form_title_ph")}
            className={INPUT_CLS}
          />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-semibold text-[var(--oa-ink)]">{t("oa.dash.form_trade_label")}</label>
          <select value={tradeId} onChange={(e) => setTradeId(e.target.value)} className={INPUT_CLS}>
            <option value="">{t("oa.dash.form_trade_ph")}</option>
            {trades.map((tr) => (
              <option key={tr.id} value={tr.id}>
                {localizeTradeName(tr.id, tr.name, i18n.language)}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <label className="text-xs font-semibold text-[var(--oa-ink)]">{t("oa.dash.form_delay_label")}</label>
          <select value={interventionDelay} onChange={(e) => setInterventionDelay(e.target.value)} className={INPUT_CLS}>
            <option value="Sous 24h (Urgence)">{t("oa.dash.delay_24h")}</option>
            <option value="Sous 24 à 48h">{t("oa.dash.delay_48h")}</option>
            <option value="Sous 3 à 5 jours">{t("oa.dash.delay_3_5d")}</option>
            <option value="Sur rendez-vous">{t("oa.dash.delay_appt")}</option>
          </select>
        </div>
        <div className="md:col-span-2 space-y-1">
          <label className="text-xs font-semibold text-[var(--oa-ink)]">{t("oa.dash.offer_desc")}</label>
          <textarea
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={t("oa.dash.form_desc_ph")}
            className="w-full p-3.5 rounded-lg bg-[var(--oa-canvas)] border border-[var(--oa-border-strong)] focus:border-[var(--oa-accent)] focus:bg-[var(--oa-surface)] text-xs text-[var(--oa-ink)] outline-none"
          />
        </div>
      </div>

      <ArtisanOfferMediaAndPricing
        images={images}
        uploading={uploading}
        onUploadFiles={handlePhotoUpload}
        onRemoveImage={(idx) => setImages((prev) => prev.filter((_, i) => i !== idx))}
        pricingType={pricingType}
        onPricingTypeChange={setPricingType}
        priceDzd={priceDzd}
        onPriceDzdChange={setPriceDzd}
        includedItems={includedItems}
        onAddIncludedItem={(item) => setIncludedItems((prev) => [...prev, item].slice(0, 12))}
        onRemoveIncludedItem={(idx) => setIncludedItems((prev) => prev.filter((_, i) => i !== idx))}
      />

      <div className="space-y-3 border-t border-[var(--oa-border)] pt-5">
        <label className="text-xs font-semibold text-[var(--oa-ink)]">{t("oa.dash.form_zone_label")}</label>
        <WilayaCommuneSelector
          selectedWilaya={wilaya}
          selectedCommune={commune}
          onWilayaChange={(w, code) => {
            setWilaya(w);
            setWilayaCode(code);
          }}
          onCommuneChange={setCommune}
        />
        <input
          type="text"
          value={extraCommunes}
          onChange={(e) => setExtraCommunes(e.target.value)}
          placeholder={t("oa.dash.form_extra_communes_ph")}
          className={INPUT_CLS}
        />
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2.5 pt-4 border-t border-[var(--oa-border)]">
        <button
          type="button"
          disabled={saving || uploading}
          onClick={() => handleSubmit("draft")}
          className={`${ARTISAN_UI.secondaryBtn} h-10 px-4 text-xs`}
        >
          {t("oa.dash.form_save_draft")}
        </button>
        <button
          type="button"
          disabled={saving || uploading}
          onClick={() => handleSubmit("active")}
          className={`${ARTISAN_UI.primaryBtn} h-10 px-5 text-xs`}
        >
          <Save className="w-3.5 h-3.5" />
          <span>
            {saving
              ? t("oa.dash.form_saving")
              : editingOffer
              ? t("oa.dash.form_save_btn")
              : t("oa.dash.form_publish_btn")}
          </span>
        </button>
      </div>
    </div>
  );
};
