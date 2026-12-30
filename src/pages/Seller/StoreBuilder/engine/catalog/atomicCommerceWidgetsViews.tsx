import React, { useMemo, useState } from "react";
import type { ComponentConfig } from "@puckeditor/core";
import { ExternalLink, MapPin, Send, ShieldCheck } from "lucide-react";
import { ALGERIA_WILAYAS } from "../../../../../constants/wilayas";
import { LiveCountdownBanner } from "../../../../../components/Store/sections/LiveCountdownBanner";
import { usePuckStoreRuntime } from "../puck.runtimeContext";
import { resolveVisibilityClasses } from "../adapters/theme.adapter";
import { resolveSafeSocialEmbedUrl } from "../adapters/embedUrlAllowlist";
import { resolveAtelierStyleAstCss } from "../adapters/atelierStyleAstHelper";
import { normalizeBlockSearchText } from "../puckBlockFilterContext";
import type { AtomCountdownProps, AtomLeadFormProps, AtomSocialEmbedProps, AtomWilayaFinderProps } from "../puckAtomic.types";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^[+\d][\d\s.-]{7,18}$/;

export const AtomCountdownView: React.FC<Parameters<ComponentConfig<AtomCountdownProps>["render"]>[0]> = ({
  id, label, subtitle, endDate, countdownStyle = "dark-pro", accentColor, visibility, styleAst, puck,
}) => {
  const { isEditable, previewViewport, previewDir, theme } = usePuckStoreRuntime();
  const vis = resolveVisibilityClasses(visibility, isEditable, previewViewport);
  if (vis.hiddenInPublic && !isEditable) return <></>;
  return (
    <div ref={puck?.dragRef} id={`studio-atom-${id}`} data-puck-atom="AtomCountdown" style={resolveAtelierStyleAstCss(styleAst, previewViewport)} className={`w-full ${vis.className}`.trim()}>
      <LiveCountdownBanner
        label={label}
        subtitle={subtitle}
        endDate={endDate || undefined}
        countdownStyle={countdownStyle}
        accentColor={accentColor || undefined}
        themePrimaryColor={theme.primaryColor}
        isEditable={isEditable}
        dir={previewDir}
      />
    </div>
  );
};

export const AtomLeadFormView: React.FC<Parameters<ComponentConfig<AtomLeadFormProps>["render"]>[0]> = ({
  id, title, subtitle, inputPlaceholder, ctaLabel, visibility, styleAst, puck,
}) => {
  const { isEditable, previewViewport } = usePuckStoreRuntime();
  const [contact, setContact] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const vis = resolveVisibilityClasses(visibility, isEditable, previewViewport);
  if (vis.hiddenInPublic && !isEditable) return <></>;
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = contact.trim();
    if (!EMAIL_RE.test(cleaned) && !PHONE_RE.test(cleaned)) {
      setNotice("Saisissez une adresse e-mail ou un numéro de téléphone valide.");
      return;
    }
    setNotice(
      isEditable
        ? "Aperçu du formulaire : aucune donnée n'est envoyée en mode édition."
        : "Merci, votre demande a bien été prise en compte."
    );
    setContact("");
  };
  return (
    <form ref={puck?.dragRef} id={`studio-atom-${id}`} data-puck-atom="AtomLeadForm" onSubmit={handleSubmit} style={resolveAtelierStyleAstCss(styleAst, previewViewport)} className={`w-full rounded-2xl border border-[var(--store-border,#E2E8F0)] bg-[var(--store-surface,#FFFFFF)] text-[var(--store-text,#0F172A)] p-5 space-y-3 ${vis.className}`.trim()}>
      <div>
        <h3 className="text-[15px] font-bold text-[var(--store-text,#0F172A)]">{title}</h3>
        <p className="text-[12.5px] text-[var(--store-muted-text,#475569)] mt-0.5">{subtitle}</p>
      </div>
      <div className="flex flex-col @3xl/store:flex-row gap-2">
        <input type="text" value={contact} onChange={(e) => setContact(e.target.value)} placeholder={inputPlaceholder} aria-label={inputPlaceholder} className="flex-1 min-h-[42px] px-3 rounded-lg border border-[var(--store-border,#CBD5E1)] text-[13px] bg-[var(--store-canvas,#FFFFFF)] text-[var(--store-text,#0F172A)] placeholder:text-[var(--store-muted-text,#94A3B8)]" />
        <button type="submit" className="min-h-[42px] px-4 rounded-lg bg-[var(--store-primary,#0F172A)] text-[var(--store-btn-text,#FFFFFF)] text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer hover:opacity-90 transition-opacity">
          <Send className="w-3.5 h-3.5" />
          <span>{ctaLabel}</span>
        </button>
      </div>
      {notice && <p role="status" className="text-[11.5px] text-[var(--store-muted-text,#475569)]">{notice}</p>}
    </form>
  );
};

export const AtomWilayaFinderView: React.FC<Parameters<ComponentConfig<AtomWilayaFinderProps>["render"]>[0]> = ({
  id, title, defaultDeliveryNote, codLabel, visibility, styleAst, puck,
}) => {
  const { isEditable, previewViewport, previewDir } = usePuckStoreRuntime();
  const isRtl = previewDir === "rtl";
  const [query, setQuery] = useState("");
  const [selectedCode, setSelectedCode] = useState("16");
  const matches = useMemo(() => {
    const qNorm = normalizeBlockSearchText(query);
    const list = qNorm
      ? ALGERIA_WILAYAS.filter(
          (w) =>
            normalizeBlockSearchText(w.name).includes(qNorm) ||
            w.code.includes(qNorm) ||
            (w.name_ar || "").includes(query.trim())
        )
      : ALGERIA_WILAYAS.slice(0, 6);
    return list.slice(0, 6);
  }, [query]);
  const vis = resolveVisibilityClasses(visibility, isEditable, previewViewport);
  if (vis.hiddenInPublic && !isEditable) return <></>;
  const selected = ALGERIA_WILAYAS.find((w) => w.code === selectedCode) || ALGERIA_WILAYAS[0];
  const displayWilaya = (w: (typeof ALGERIA_WILAYAS)[number]) => (isRtl && w.name_ar ? w.name_ar : w.name);
  const placeholder = isRtl ? "ابحث عن ولاية (مثال: وهران، 16)..." : "Rechercher une wilaya (ex: Oran, 16, وهران)...";
  return (
    <div ref={puck?.dragRef} id={`studio-atom-${id}`} data-puck-atom="AtomWilayaFinder" style={resolveAtelierStyleAstCss(styleAst, previewViewport)} className={`w-full rounded-2xl border border-[var(--store-border,#E2E8F0)] bg-[var(--store-surface,#FFFFFF)] text-[var(--store-text,#0F172A)] p-5 space-y-3 ${vis.className}`.trim()}>
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-[14.5px] font-bold text-[var(--store-text,#0F172A)] flex items-center gap-1.5"><MapPin className="w-4 h-4 shrink-0" /><span>{title}</span></h3>
        <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 border border-emerald-500/25">{codLabel}</span>
      </div>
      <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={placeholder} aria-label={isRtl ? "البحث عن ولاية" : "Rechercher une wilaya"} className="w-full min-h-[40px] px-3 rounded-lg border border-[var(--store-border,#CBD5E1)] text-[13px] bg-[var(--store-canvas,#FFFFFF)] text-[var(--store-text,#0F172A)] placeholder:text-[var(--store-muted-text,#94A3B8)]" />
      <div className="flex flex-wrap gap-1.5">
        {matches.map((w) => (
          <button
            key={w.code} type="button" onClick={() => setSelectedCode(w.code)}
            className={`px-2.5 py-1 rounded-full text-[11.5px] font-medium border cursor-pointer tabular-nums transition-colors ${
              selectedCode === w.code
                ? "bg-[var(--store-primary,#0F172A)] text-[var(--store-btn-text,#FFFFFF)] border-[var(--store-primary,#0F172A)]"
                : "bg-[var(--store-canvas,#FFFFFF)] text-[var(--store-text,#334155)] border-[var(--store-border,#E2E8F0)]"
            }`}
          >
            {w.code} · {displayWilaya(w)}
          </button>
        ))}
      </div>
      {selected && <p className="text-[12px] text-[var(--store-muted-text,#475569)] flex items-center gap-1.5"><ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" /><span>{selected.code} — {displayWilaya(selected)} : {defaultDeliveryNote}</span></p>}
    </div>
  );
};

export const AtomSocialEmbedView: React.FC<Parameters<ComponentConfig<AtomSocialEmbedProps>["render"]>[0]> = ({
  id, url, title, description, ctaLabel, visibility, styleAst, puck,
}) => {
  const { isEditable, previewViewport } = usePuckStoreRuntime();
  const vis = resolveVisibilityClasses(visibility, isEditable, previewViewport);
  if (vis.hiddenInPublic && !isEditable) return <></>;
  const safeSocial = resolveSafeSocialEmbedUrl(url);
  if (!safeSocial && !isEditable) return <></>;
  return (
    <div ref={puck?.dragRef} id={`studio-atom-${id}`} data-puck-atom="AtomSocialEmbed" style={resolveAtelierStyleAstCss(styleAst, previewViewport)} className={`w-full rounded-2xl border border-[var(--store-border,#E2E8F0)] bg-[var(--store-surface,#FFFFFF)] text-[var(--store-text,#0F172A)] p-4 flex items-center justify-between gap-3 ${vis.className}`.trim()}>
      <div className="min-w-0">
        <span className="block text-[10.5px] font-semibold uppercase tracking-wide text-[var(--store-muted-text,#94A3B8)]">{safeSocial ? safeSocial.host : "Domaine non autorisé"}</span>
        <p className="text-[14px] font-bold text-[var(--store-text,#0F172A)] truncate">{title}</p>
        <p className="text-[12px] text-[var(--store-muted-text,#475569)] truncate">{description}</p>
      </div>
      {safeSocial && (
        <a href={safeSocial.url} target="_blank" rel="noopener noreferrer" onClick={isEditable ? (e) => e.preventDefault() : undefined} className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--store-primary,#0F172A)] text-[var(--store-btn-text,#FFFFFF)] text-[12px] font-semibold hover:opacity-90 transition-opacity">
          <span>{ctaLabel}</span><ExternalLink className="w-3.5 h-3.5" />
        </a>
      )}
    </div>
  );
};
