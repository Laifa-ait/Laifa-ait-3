import React, { useEffect, useState } from "react";
import { X, Sparkles, Calendar, CheckCircle2, Layers } from "lucide-react";
import { useTranslation } from "react-i18next";
import { apiGet } from "../../lib/api";

interface MonthlyUpdateRecord {
  id: string;
  title?: string;
  month?: string;
  date?: string;
  summary?: string;
  description?: string;
  content?: string;
  highlights?: string[];
  version?: string;
}

interface MonthlyUpdatesResponse {
  updates?: MonthlyUpdateRecord[];
}

interface MonthlyUpdatesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const MonthlyUpdatesModal: React.FC<MonthlyUpdatesModalProps> = ({ isOpen, onClose }) => {
  const { t } = useTranslation();
  const [updates, setUpdates] = useState<MonthlyUpdateRecord[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasFetched, setHasFetched] = useState(false);

  useEffect(() => {
    if (!isOpen || hasFetched) return;
    let cancelled = false;
    setIsLoading(true);

    apiGet<MonthlyUpdatesResponse>("/api/v1/monthly-updates")
      .then((res) => {
        if (!cancelled) {
          setUpdates(Array.isArray(res?.updates) ? res.updates : []);
          setHasFetched(true);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setUpdates([]);
          setHasFetched(true);
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, hasFetched]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[320] flex items-center justify-center p-4 bg-[#141414]/70 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="monthly-updates-title"
    >
      <div
        className="w-full max-w-xl max-h-[82vh] bg-[#F7F6F4] rounded-3xl shadow-2xl border border-[#E5E2DC] overflow-hidden flex flex-col animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[#141414] px-6 py-5 text-white flex items-center justify-between gap-4 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#9F1239] text-white flex items-center justify-center shadow-sm shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 id="monthly-updates-title" className="text-base sm:text-lg font-extrabold tracking-tight">
                {t("updates_modal_title", "Nouveautés & Mises à jour")}
              </h3>
              <p className="text-[11px] font-medium text-[#A8A29E]">
                {t("updates_modal_subtitle", "Évolutions récentes de la plateforme Olmart")}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("close", "Fermer")}
            className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors border-none cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4">
          {isLoading ? (
            <div className="space-y-3 py-4">
              {[1, 2, 3].map((idx) => (
                <div key={idx} className="h-24 rounded-2xl bg-[#E5E2DC]/60 animate-pulse" />
              ))}
            </div>
          ) : updates.length > 0 ? (
            updates.map((item) => {
              const body = item.summary || item.description || item.content || "";
              const dateLabel = item.month || item.date || item.version || "";
              return (
                <article
                  key={item.id}
                  className="bg-white rounded-2xl border border-[#E5E2DC] p-4 sm:p-5 space-y-2.5 shadow-xs"
                >
                  <div className="flex items-start justify-between gap-3">
                    <h4 className="text-sm sm:text-base font-bold text-[#141414] leading-snug">
                      {item.title || t("updates_default_title", "Mise à jour Olmart")}
                    </h4>
                    {dateLabel && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-lg bg-[#FFF1F2] text-[#9F1239] border border-[#FECDD3] shrink-0">
                        <Calendar className="w-3 h-3" />
                        {dateLabel}
                      </span>
                    )}
                  </div>
                  {body && (
                    <p className="text-xs sm:text-sm text-[#57534E] leading-relaxed whitespace-pre-line">
                      {body}
                    </p>
                  )}
                  {Array.isArray(item.highlights) && item.highlights.length > 0 && (
                    <ul className="space-y-1.5 pt-1">
                      {item.highlights.map((hl, i) => (
                        <li key={i} className="flex items-start gap-2 text-xs text-[#141414] font-medium">
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#9F1239] shrink-0 mt-0.5" />
                          <span>{hl}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </article>
              );
            })
          ) : (
            <div className="bg-white rounded-2xl border border-[#E5E2DC] p-6 text-center space-y-2.5">
              <div className="w-11 h-11 rounded-2xl bg-[#FFF1F2] text-[#9F1239] border border-[#FECDD3] flex items-center justify-center mx-auto">
                <Layers className="w-5 h-5" />
              </div>
              <h4 className="text-sm font-bold text-[#141414]">
                {t("updates_empty_title", "Plateforme à jour")}
              </h4>
              <p className="text-xs text-[#57534E] leading-relaxed max-w-sm mx-auto">
                {t(
                  "updates_empty_desc",
                  "Les prochaines notes de version et améliorations d'Olmart (Marketplace, Artisans, Auto & Immo) seront publiées ici."
                )}
              </p>
            </div>
          )}
        </div>

        <div className="px-6 py-4 bg-white border-t border-[#E5E2DC] flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-[#141414] hover:bg-[#262626] text-white text-xs font-bold transition-colors border-none cursor-pointer"
          >
            {t("close", "Fermer")}
          </button>
        </div>
      </div>
    </div>
  );
};
