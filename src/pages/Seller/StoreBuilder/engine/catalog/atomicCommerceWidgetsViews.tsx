import React, { useMemo, useState } from "react";
import type { ComponentConfig } from "@puckeditor/core";
import { ExternalLink, MapPin, Send, ShieldCheck } from "lucide-react";
import { ALGERIA_WILAYAS } from "../../../../../constants/wilayas";
import { LiveCountdownBanner } from "../../../../../components/Store/sections/LiveCountdownBanner";
import { usePuckStoreRuntime } from "../puck.runtimeContext";
import { resolveVisibilityClasses } from "../adapters/theme.adapter";
import { resolveSafeSocialEmbedUrl } from "../adapters/embedUrlAllowlist";
import type { AtomCountdownProps, AtomLeadFormProps, AtomSocialEmbedProps, AtomWilayaFinderProps } from "../puckAtomic.types";

export const AtomCountdownView: React.FC<Parameters<ComponentConfig<AtomCountdownProps>["render"]>[0]> = ({
  id, label, subtitle, endDate, countdownStyle = "dark-pro", accentColor, visibility, puck,
}) => {
  const { isEditable, previewViewport, theme } = usePuckStoreRuntime();
  const vis = resolveVisibilityClasses(visibility, isEditable, previewViewport);
  if (vis.hiddenInPublic && !isEditable) return <></>;
  return (
    <div ref={puck?.dragRef} id={`studio-atom-${id}`} data-puck-atom="AtomCountdown" className={`w-full ${vis.className}`.trim()}>
      <LiveCountdownBanner label={label} subtitle={subtitle} endDate={endDate || undefined} countdownStyle={countdownStyle} accentColor={accentColor || undefined} themePrimaryColor={theme.primaryColor} />
    </div>
  );
};

export const AtomLeadFormView: React.FC<Parameters<ComponentConfig<AtomLeadFormProps>["render"]>[0]> = ({
  id, title, subtitle, inputPlaceholder, ctaLabel, visibility, puck,
}) => {
  const { isEditable, previewViewport } = usePuckStoreRuntime();
  const [contact, setContact] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const vis = resolveVisibilityClasses(visibility, isEditable, previewViewport);
  if (vis.hiddenInPublic && !isEditable) return <></>;
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (contact.trim().length < 5) {
      setNotice("Saisissez une adresse e-mail ou un numéro valide.");
      return;
    }
    setNotice("Mode aperçu : la collecte directe vers un canal vendeur sera activée dans le lot V3.");
    setContact("");
  };
  return (
    <form ref={puck?.dragRef} id={`studio-atom-${id}`} data-puck-atom="AtomLeadForm" onSubmit={handleSubmit} className={`w-full rounded-2xl border border-black/10 bg-white/90 p-5 space-y-3 ${vis.className}`.trim()}>
      <div>
        <h3 className="text-[15px] font-bold text-slate-900">{title}</h3>
        <p className="text-[12.5px] text-slate-600 mt-0.5">{subtitle}</p>
      </div>
      <div className="flex flex-col @3xl/store:flex-row gap-2">
        <input type="text" value={contact} onChange={(e) => setContact(e.target.value)} placeholder={inputPlaceholder} aria-label={inputPlaceholder} className="flex-1 min-h-[42px] px-3 rounded-lg border border-slate-300 text-[13px] bg-white text-slate-900" />
        <button type="submit" className="min-h-[42px] px-4 rounded-lg bg-slate-900 text-white text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer">
          <Send className="w-3.5 h-3.5" />
          <span>{ctaLabel}</span>
        </button>
      </div>
      {notice && <p role="status" className="text-[11.5px] text-slate-600">{notice}</p>}
    </form>
  );
};

export const AtomWilayaFinderView: React.FC<Parameters<ComponentConfig<AtomWilayaFinderProps>["render"]>[0]> = ({
  id, title, defaultDeliveryNote, codLabel, visibility, puck,
}) => {
  const { isEditable, previewViewport } = usePuckStoreRuntime();
  const [query, setQuery] = useState("");
  const [selectedCode, setSelectedCode] = useState("16");
  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q ? ALGERIA_WILAYAS.filter((w) => w.name.toLowerCase().includes(q) || w.code.includes(q) || (w.name_ar || "").includes(q)) : ALGERIA_WILAYAS.slice(0, 6);
    return list.slice(0, 6);
  }, [query]);
  const vis = resolveVisibilityClasses(visibility, isEditable, previewViewport);
  if (vis.hiddenInPublic && !isEditable) return <></>;
  const selected = ALGERIA_WILAYAS.find((w) => w.code === selectedCode) || ALGERIA_WILAYAS[0];
  return (
    <div ref={puck?.dragRef} id={`studio-atom-${id}`} data-puck-atom="AtomWilayaFinder" className={`w-full rounded-2xl border border-black/10 bg-white/90 p-5 space-y-3 ${vis.className}`.trim()}>
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-[14.5px] font-bold text-slate-900 flex items-center gap-1.5"><MapPin className="w-4 h-4 shrink-0" /><span>{title}</span></h3>
        <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700">{codLabel}</span>
      </div>
      <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Rechercher une wilaya (ex: Oran, 16, وهران)..." aria-label="Rechercher une wilaya" className="w-full min-h-[40px] px-3 rounded-lg border border-slate-300 text-[13px] bg-white text-slate-900" />
      <div className="flex flex-wrap gap-1.5">
        {matches.map((w) => (
          <button key={w.code} type="button" onClick={() => setSelectedCode(w.code)} className={`px-2.5 py-1 rounded-full text-[11.5px] font-medium border cursor-pointer tabular-nums ${selectedCode === w.code ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-700 border-slate-200"}`}>
            {w.code} · {w.name}
          </button>
        ))}
      </div>
      {selected && <p className="text-[12px] text-slate-600 flex items-center gap-1.5"><ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" /><span>{selected.code} — {selected.name} : {defaultDeliveryNote}</span></p>}
    </div>
  );
};

export const AtomSocialEmbedView: React.FC<Parameters<ComponentConfig<AtomSocialEmbedProps>["render"]>[0]> = ({
  id, url, title, description, ctaLabel, visibility, puck,
}) => {
  const { isEditable, previewViewport } = usePuckStoreRuntime();
  const vis = resolveVisibilityClasses(visibility, isEditable, previewViewport);
  if (vis.hiddenInPublic && !isEditable) return <></>;
  const safeSocial = resolveSafeSocialEmbedUrl(url);
  return (
    <div ref={puck?.dragRef} id={`studio-atom-${id}`} data-puck-atom="AtomSocialEmbed" className={`w-full rounded-2xl border border-black/10 bg-white/90 p-4 flex items-center justify-between gap-3 ${vis.className}`.trim()}>
      <div className="min-w-0">
        <span className="block text-[10.5px] font-semibold uppercase tracking-wide text-slate-400">{safeSocial ? safeSocial.host : "Domaine non autorisé"}</span>
        <p className="text-[14px] font-bold text-slate-900 truncate">{title}</p>
        <p className="text-[12px] text-slate-600 truncate">{description}</p>
      </div>
      {safeSocial && (
        <a href={safeSocial.url} target="_blank" rel="noopener noreferrer" onClick={isEditable ? (e) => e.preventDefault() : undefined} className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 text-white text-[12px] font-semibold">
          <span>{ctaLabel}</span><ExternalLink className="w-3.5 h-3.5" />
        </a>
      )}
    </div>
  );
};
