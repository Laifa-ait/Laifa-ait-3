import React from "react";
import { Megaphone, Compass } from "lucide-react";
import type {
  StoreAnnouncementBarConfig,
  StoreHeaderNavConfig,
} from "../../../../../domains/seller/customPage.types";

interface HeaderAnnouncementAndLayoutFormProps {
  announcement: StoreAnnouncementBarConfig;
  setAnnouncement: React.Dispatch<React.SetStateAction<StoreAnnouncementBarConfig>>;
  headerCfg: StoreHeaderNavConfig;
  setHeaderCfg: React.Dispatch<React.SetStateAction<StoreHeaderNavConfig>>;
}

const LAYOUT_OPTIONS = [
  { id: "left", label: "Classique" },
  { id: "center", label: "Centré" },
  { id: "minimal", label: "Minimal" },
] as const;

export const HeaderAnnouncementAndLayoutForm: React.FC<HeaderAnnouncementAndLayoutFormProps> = ({
  announcement,
  setAnnouncement,
  headerCfg,
  setHeaderCfg,
}) => (
  <div className="divide-y divide-slate-200">
    <section className="pb-4 space-y-3">
      <div className="flex items-center justify-between">
        <span className="font-semibold text-slate-900 flex items-center gap-1.5 text-[12px]">
          <Megaphone className="w-3.5 h-3.5 text-slate-500" />
          <span>Barre d&apos;annonce</span>
        </span>
        <input
          type="checkbox"
          checked={announcement.enabled}
          onChange={(e) => setAnnouncement((p) => ({ ...p, enabled: e.target.checked }))}
          className="w-4 h-4 accent-slate-900 cursor-pointer"
        />
      </div>

      {announcement.enabled && (
        <div className="space-y-2.5">
          <input
            type="text"
            value={announcement.text}
            onChange={(e) => setAnnouncement((p) => ({ ...p, text: e.target.value }))}
            placeholder="Message promotionnel..."
            className="w-full h-8.5 px-2.5 bg-white border border-slate-200 rounded-lg text-[12px] text-slate-900 focus:border-slate-900 focus:outline-none"
          />
          <div className="grid grid-cols-2 gap-1.5" data-testid="announcement-scheme-picker">
            {([
              { id: "dark", label: "Fond Sombre (Thème)", bg: "#141414", text: "#FAF9F6" },
              { id: "sand", label: "Fond Sable (Thème)", bg: "#EFEAE1", text: "#141414" },
            ] as const).map((opt) => {
              const active = (announcement.bgColor || "").toLowerCase() === opt.bg.toLowerCase();
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setAnnouncement((p) => ({ ...p, bgColor: opt.bg, textColor: opt.text }))}
                  className={`h-8 px-2 rounded-lg border text-[11px] font-medium flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                    active ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <span className="w-3 h-3 rounded-full border border-black/15 shrink-0" style={{ backgroundColor: opt.bg }} />
                  <span className="truncate">{opt.id === "dark" ? "Sombre" : "Sable"}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>

    <section className="py-4 space-y-3">
      <span className="font-semibold text-slate-900 flex items-center gap-1.5 text-[12px]">
        <Compass className="w-3.5 h-3.5 text-slate-500" />
        <span>Disposition de l&apos;en-tête</span>
      </span>

      <div className="grid grid-cols-3 gap-1.5">
        {LAYOUT_OPTIONS.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => setHeaderCfg((p) => ({ ...p, layout: opt.id }))}
            className={`h-8 rounded-lg text-[11.5px] font-medium border transition-colors cursor-pointer whitespace-nowrap ${
              headerCfg.layout === opt.id
                ? "bg-slate-900 text-white border-slate-900 font-semibold"
                : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      <div className="space-y-2 pt-1">
        <label className="flex items-center justify-between cursor-pointer">
          <span className="text-[12px] text-slate-700">En-tête fixe au défilement</span>
          <input
            type="checkbox"
            checked={headerCfg.sticky}
            onChange={(e) => setHeaderCfg((p) => ({ ...p, sticky: e.target.checked }))}
            className="w-4 h-4 accent-slate-900 cursor-pointer"
          />
        </label>
        <label className="flex items-center justify-between cursor-pointer">
          <span className="text-[12px] text-slate-700">Barre de recherche</span>
          <input
            type="checkbox"
            checked={headerCfg.showSearch}
            onChange={(e) => setHeaderCfg((p) => ({ ...p, showSearch: e.target.checked }))}
            className="w-4 h-4 accent-slate-900 cursor-pointer"
          />
        </label>
        <label className="flex items-center justify-between cursor-pointer">
          <span className="text-[12px] text-slate-700">Bandeau confiance (COD & 69W)</span>
          <input
            type="checkbox"
            checked={headerCfg.showTrustBar}
            onChange={(e) => setHeaderCfg((p) => ({ ...p, showTrustBar: e.target.checked }))}
            className="w-4 h-4 accent-slate-900 cursor-pointer"
          />
        </label>
      </div>
    </section>
  </div>
);
