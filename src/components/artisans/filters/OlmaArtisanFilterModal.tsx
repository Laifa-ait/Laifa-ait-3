import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { X, SlidersHorizontal, RotateCcw, Check, Star, MapPin, Wrench, ArrowUpDown } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ALGERIA_WILAYAS } from "../../../constants/wilayas";
import { ArtisanTrade } from "../../../types/artisan";
import { ARTISAN_UI } from "../design/artisanTheme";
import { localizeTradeName } from "../../../utils/artisanI18n";

export interface ArtisanFilterOptions {
  q?: string;
  tradeId?: string;
  wilaya?: string;
  commune?: string;
  availableOnly?: boolean;
  minRating?: number;
  sort?: "rating" | "experience" | "recent";
}

interface OlmaArtisanFilterModalProps {
  isOpen: boolean;
  onClose: () => void;
  trades: ArtisanTrade[];
  filters: ArtisanFilterOptions;
  onApplyFilters: (newFilters: ArtisanFilterOptions) => void;
  onResetFilters: () => void;
}

const SELECT_CLS =
  "w-full h-10 bg-[var(--oa-canvas)] border border-[var(--oa-border-strong)] rounded-lg px-3 text-xs text-[var(--oa-ink)] focus:outline-none focus:border-[var(--oa-accent)]";

export const OlmaArtisanFilterModal: React.FC<OlmaArtisanFilterModalProps> = ({
  isOpen, onClose, trades, filters, onApplyFilters, onResetFilters,
}) => {
  const { t, i18n } = useTranslation();
  const [draft, setDraft] = useState<ArtisanFilterOptions>(filters);

  useEffect(() => {
    if (isOpen) setDraft(filters);
  }, [isOpen, filters]);

  useEffect(() => {
    if (!isOpen || typeof document === "undefined") return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const content = (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/55 backdrop-blur-xs"
    >
      <div className="bg-[var(--oa-surface)] rounded-2xl max-w-xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-[var(--oa-border-strong)] overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--oa-border)]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[var(--oa-surface-subtle)] flex items-center justify-center text-[var(--oa-ink)]">
              <SlidersHorizontal className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-display text-lg font-semibold text-[var(--oa-ink)]">
                {t("oa.filter.modal_title", "Filtres & critères")}
              </h2>
              <p className="text-xs text-[var(--oa-ink-muted)]">
                {t("oa.filter.modal_sub", "Affinez votre sélection d'artisans")}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-[var(--oa-ink-muted)] hover:text-[var(--oa-ink)] rounded-lg hover:bg-[var(--oa-surface-subtle)] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5 text-xs text-[var(--oa-ink-secondary)]">
          <div className="space-y-1.5">
            <label className="font-semibold text-[var(--oa-ink)] flex items-center gap-1.5 text-xs">
              <Wrench className="w-3.5 h-3.5 text-[var(--oa-ink-muted)]" />
              <span>{t("oa.filter.trade", "Corps de métier")}</span>
            </label>
            <select
              value={draft.tradeId || ""}
              onChange={(e) => setDraft((p) => ({ ...p, tradeId: e.target.value || undefined }))}
              className={SELECT_CLS}
            >
              <option value="">{t("oa.filter.all_trades", "Tous les métiers")}</option>
              {trades
                .filter((tr) => !`${tr.id} ${tr.slug} ${tr.name}`.toLowerCase().includes("serrur"))
                .map((tr) => (
                  <option key={tr.id} value={tr.id}>
                    {localizeTradeName(tr.id, tr.name, i18n.language)}
                  </option>
                ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="font-semibold text-[var(--oa-ink)] flex items-center gap-1.5 text-xs">
              <MapPin className="w-3.5 h-3.5 text-[var(--oa-ink-muted)]" />
              <span>{t("oa.filter.wilaya_zone", "Wilaya d'intervention")}</span>
            </label>
            <select
              value={draft.wilaya || ""}
              onChange={(e) =>
                setDraft((p) => ({ ...p, wilaya: e.target.value || undefined, commune: undefined }))
              }
              className={SELECT_CLS}
            >
              <option value="">{t("oa.filter.all_69_wilayas", "Toutes les 69 wilayas")}</option>
              {ALGERIA_WILAYAS.map((w) => (
                <option key={w.code} value={w.name}>
                  {w.code} - {w.name} {w.name_ar ? `(${w.name_ar})` : ""}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-between p-3.5 bg-[var(--oa-canvas)] rounded-xl border border-[var(--oa-border)]">
            <div>
              <p className="font-semibold text-[var(--oa-ink)]">
                {t("oa.filter.available_now", "Disponible immédiatement")}
              </p>
              <p className="text-[11px] text-[var(--oa-ink-muted)]">
                {t("oa.filter.available_desc", "Afficher uniquement les artisans ouverts aux demandes")}
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(draft.availableOnly)}
                onChange={(e) => setDraft((p) => ({ ...p, availableOnly: e.target.checked }))}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-[var(--oa-border-strong)] rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[var(--oa-accent)]" />
            </label>
          </div>

          <div className="space-y-1.5">
            <label className="font-semibold text-[var(--oa-ink)] flex items-center gap-1.5 text-xs">
              <Star className="w-3.5 h-3.5 text-[var(--oa-gold)] fill-[var(--oa-gold)]" />
              <span>{t("oa.filter.min_rating", "Note minimale")}</span>
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: t("oa.filter.rating_all", "Toutes"), val: undefined },
                { label: "4.0+", val: 4.0 },
                { label: "4.5+", val: 4.5 },
              ].map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => setDraft((p) => ({ ...p, minRating: item.val }))}
                  className={`py-2 px-3 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                    draft.minRating === item.val
                      ? "bg-[var(--oa-surface-dark)] text-white border-[var(--oa-surface-dark)]"
                      : "bg-[var(--oa-surface)] text-[var(--oa-ink-secondary)] border-[var(--oa-border-strong)] hover:bg-[var(--oa-canvas)]"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="font-semibold text-[var(--oa-ink)] flex items-center gap-1.5 text-xs">
              <ArrowUpDown className="w-3.5 h-3.5 text-[var(--oa-ink-muted)]" />
              <span>{t("oa.filter.sort_order", "Ordre d'affichage")}</span>
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: "recent", label: t("oa.filter.sort_recent_short", "Récents") },
                { id: "rating", label: t("oa.catalog.sort_rating", "Mieux notés") },
                { id: "experience", label: t("oa.filter.sort_experience_short", "Expérience") },
              ].map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() =>
                    setDraft((p) => ({ ...p, sort: s.id as "rating" | "experience" | "recent" }))
                  }
                  className={`py-2 px-3 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                    (draft.sort || "recent") === s.id
                      ? "bg-[var(--oa-surface-dark)] text-white border-[var(--oa-surface-dark)]"
                      : "bg-[var(--oa-surface)] text-[var(--oa-ink-secondary)] border-[var(--oa-border-strong)] hover:bg-[var(--oa-canvas)]"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="p-4 sm:p-5 border-t border-[var(--oa-border)] flex items-center justify-between bg-[var(--oa-canvas)]">
          <button
            type="button"
            onClick={() => {
              setDraft({});
              onResetFilters();
              onClose();
            }}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[var(--oa-ink-secondary)] hover:bg-[var(--oa-surface-subtle)] rounded-lg cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{t("oa.catalog.reset", "Réinitialiser")}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onApplyFilters(draft);
              onClose();
            }}
            className={`${ARTISAN_UI.primaryBtn} h-10 px-5 text-xs`}
          >
            <Check className="w-4 h-4 stroke-[2.2]" />
            <span>{t("oa.filter.apply", "Appliquer")}</span>
          </button>
        </div>
      </div>
    </div>
  );

  return typeof document !== "undefined" ? createPortal(content, document.body) : content;
};
