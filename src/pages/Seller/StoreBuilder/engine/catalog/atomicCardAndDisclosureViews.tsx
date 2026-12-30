import React, { useRef, useState } from "react";
import type { ComponentConfig } from "@puckeditor/core";
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { usePuckStoreRuntime } from "../puck.runtimeContext";
import { resolveVisibilityClasses } from "../adapters/theme.adapter";
import { clampAtelierNumber, resolveAtelierStyleAstCss } from "../adapters/atelierStyleAstHelper";
import { SAFE_COLOR_RE } from "../adapters/atelierBoxStyleHelper";
import { PuckDataBindingContext, resolveBoundMediaUrl, useBoundProduct } from "../adapters/dataBindingResolver";
import { isSafeClientPuckUrl } from "../puck.data";
import type { AtomAccordionProps, AtomCardProps, AtomCarouselProps, AtomTabsProps } from "../puckAtomic.types";

const CARD_SHADOWS = {
  none: "none",
  sm: "0 1px 3px rgba(15,23,42,0.08)",
  md: "0 8px 24px -8px rgba(15,23,42,0.14)",
  lg: "0 18px 40px -12px rgba(15,23,42,0.22)",
} as const;

const pickSafeColor = (raw?: string): string | undefined => {
  const trimmed = typeof raw === "string" ? raw.trim() : "";
  return trimmed && SAFE_COLOR_RE.test(trimmed) ? trimmed : undefined;
};

export const AtomCardView: React.FC<Parameters<ComponentConfig<AtomCardProps>["render"]>[0]> = ({
  id, boundProductId, backgroundColor, borderRadiusPx = 16, paddingPx = 16, bordered = true, shadow = "sm", visibility, styleAst, children: ContentSlot, puck,
}) => {
  const { isEditable, previewViewport, products } = usePuckStoreRuntime();
  const vis = resolveVisibilityClasses(visibility, isEditable, previewViewport);
  if (vis.hiddenInPublic && !isEditable) return <></>;
  const boundProduct = boundProductId ? products.find((p) => p.id === boundProductId.trim()) || null : null;
  const safeBg = pickSafeColor(backgroundColor) || "var(--store-surface, #FFFFFF)";
  return (
    <PuckDataBindingContext.Provider value={boundProduct}>
      <article
        ref={puck?.dragRef} id={`studio-atom-${id}`} data-puck-atom="AtomCard" data-bound-product-id={boundProduct?.id || ""}
        className={`relative w-full min-w-0 ${bordered ? "border border-[var(--store-border,#E2E8F0)]" : ""} ${vis.className}`.trim()}
        style={{
          backgroundColor: safeBg,
          borderRadius: `${clampAtelierNumber(borderRadiusPx, 0, 48, 16)}px`,
          padding: `${clampAtelierNumber(paddingPx, 0, 64, 16)}px`,
          boxShadow: CARD_SHADOWS[shadow],
          ...resolveAtelierStyleAstCss(styleAst, previewViewport),
        }}
      >
        <ContentSlot className="flex flex-col gap-3 min-h-[48px]" />
      </article>
    </PuckDataBindingContext.Provider>
  );
};

export const AtomTabsView: React.FC<Parameters<ComponentConfig<AtomTabsProps>["render"]>[0]> = ({
  id, items, accentColor, visibility, styleAst, puck,
}) => {
  const { isEditable, previewViewport, previewDir } = usePuckStoreRuntime();
  const safeItems = Array.isArray(items) && items.length > 0 ? items : [{ label: "Détails", body: "Ajoutez vos onglets." }];
  const [activeIdx, setActiveIdx] = useState(0);
  const vis = resolveVisibilityClasses(visibility, isEditable, previewViewport);
  if (vis.hiddenInPublic && !isEditable) return <></>;
  const clampedIdx = activeIdx < safeItems.length ? activeIdx : 0;
  const activeColor = pickSafeColor(accentColor) || "var(--store-text, #0F172A)";

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const isRtl = previewDir === "rtl";
    const step = (e.key === "ArrowRight") === !isRtl ? 1 : -1;
    setActiveIdx((idx + step + safeItems.length) % safeItems.length);
  };

  return (
    <div ref={puck?.dragRef} id={`studio-atom-${id}`} data-puck-atom="AtomTabs" style={resolveAtelierStyleAstCss(styleAst, previewViewport)} className={`w-full ${vis.className}`.trim()}>
      <div role="tablist" className="flex gap-1 overflow-x-auto border-b border-[var(--store-border,#E2E8F0)] pb-1">
        {safeItems.map((tab, idx) => (
          <button
            key={`${tab.label}-${idx}`} id={`atom-tab-${id}-${idx}`} aria-controls={`atom-tabpanel-${id}`}
            type="button" role="tab" aria-selected={idx === clampedIdx} onClick={() => setActiveIdx(idx)}
            onKeyDown={(e) => handleKeyDown(e, idx)}
            className="px-3.5 py-2 text-[12.5px] font-semibold whitespace-nowrap rounded-t-md cursor-pointer transition-colors"
            style={{
              color: idx === clampedIdx ? activeColor : "var(--store-muted-text, #64748B)",
              borderBottom: idx === clampedIdx ? `2px solid ${activeColor}` : "2px solid transparent",
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div id={`atom-tabpanel-${id}`} role="tabpanel" aria-labelledby={`atom-tab-${id}-${clampedIdx}`} className="pt-3 text-[13.5px] leading-relaxed text-[var(--store-text,#334155)]">
        {safeItems[clampedIdx]?.body}
      </div>
    </div>
  );
};

export const AtomAccordionView: React.FC<Parameters<ComponentConfig<AtomAccordionProps>["render"]>[0]> = ({
  id, items, visibility, styleAst, puck,
}) => {
  const { isEditable, previewViewport } = usePuckStoreRuntime();
  const vis = resolveVisibilityClasses(visibility, isEditable, previewViewport);
  if (vis.hiddenInPublic && !isEditable) return <></>;
  const safeItems = Array.isArray(items) ? items : [];
  return (
    <div ref={puck?.dragRef} id={`studio-atom-${id}`} data-puck-atom="AtomAccordion" style={resolveAtelierStyleAstCss(styleAst, previewViewport)} className={`w-full space-y-2 ${vis.className}`.trim()}>
      {safeItems.map((item, idx) => (
        <details key={`${item.title}-${idx}`} open={idx === 0} className="group rounded-xl border border-[var(--store-border,#E2E8F0)] bg-[var(--store-surface,#FFFFFF)] text-[var(--store-text,#0F172A)] px-4 py-3">
          <summary className="flex items-center justify-between gap-2 text-[13.5px] font-semibold cursor-pointer list-none">
            <span>{item.title}</span>
            <ChevronDown className="w-4 h-4 shrink-0 opacity-60 transition-transform group-open:rotate-180" />
          </summary>
          <p className="mt-2 text-[13px] leading-relaxed text-[var(--store-muted-text,#475569)]">{item.body}</p>
        </details>
      ))}
    </div>
  );
};

export const AtomCarouselView: React.FC<Parameters<ComponentConfig<AtomCarouselProps>["render"]>[0]> = ({
  id, slides, aspectRatio = "16/9", borderRadiusPx = 12, visibility, styleAst, puck,
}) => {
  const { isEditable, previewViewport, storeConfig } = usePuckStoreRuntime();
  const product = useBoundProduct();
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [index, setIndex] = useState(0);
  const vis = resolveVisibilityClasses(visibility, isEditable, previewViewport);
  if (vis.hiddenInPublic && !isEditable) return <></>;
  const safeSlides = Array.isArray(slides) ? slides : [];
  if (safeSlides.length === 0 && !isEditable) return <></>;
  const scrollByDir = (dir: -1 | 1) => {
    setIndex(Math.max(0, Math.min(safeSlides.length - 1, index + dir)));
    const el = trackRef.current;
    if (!el) return;
    const isRtl = typeof getComputedStyle === "function" && getComputedStyle(el).direction === "rtl";
    el.scrollBy({ left: (isRtl ? -dir : dir) * (el.clientWidth || 300), behavior: "smooth" });
  };
  const handleScroll = () => {
    const el = trackRef.current;
    if (!el || !el.clientWidth || safeSlides.length <= 1) return;
    const nextIdx = Math.min(safeSlides.length - 1, Math.max(0, Math.round(Math.abs(el.scrollLeft) / el.clientWidth)));
    if (nextIdx !== index) setIndex(nextIdx);
  };
  return (
    <div ref={puck?.dragRef} id={`studio-atom-${id}`} data-puck-atom="AtomCarousel" style={resolveAtelierStyleAstCss(styleAst, previewViewport)} className={`relative w-full ${vis.className}`.trim()}>
      <div ref={trackRef} onScroll={handleScroll} className="flex overflow-x-auto snap-x snap-mandatory gap-3 no-scrollbar" style={{ borderRadius: `${clampAtelierNumber(borderRadiusPx, 0, 48, 12)}px` }}>
        {safeSlides.length === 0 ? (
          <div className="w-full min-h-[160px] flex items-center justify-center bg-[var(--store-surface,#F1F5F9)] text-[12px] text-[var(--store-muted-text,#64748B)]">Ajoutez des diapositives au carrousel.</div>
        ) : safeSlides.map((slide, idx) => {
          const resolvedUrl = resolveBoundMediaUrl(slide.imageUrl, product, storeConfig);
          const safeSrc = resolvedUrl && isSafeClientPuckUrl(resolvedUrl) ? resolvedUrl : "";
          return (
            <figure key={`${idx}-${slide.caption || ""}`} className="snap-center shrink-0 w-full overflow-hidden bg-[var(--store-surface,#F1F5F9)]" style={{ aspectRatio }}>
              {safeSrc ? <img src={safeSrc} alt={slide.caption || `Slide ${idx + 1}`} loading="lazy" className="w-full h-full object-cover" /> : null}
              {slide.caption && <figcaption className="text-[11.5px] text-[var(--store-muted-text,#475569)] p-2">{slide.caption}</figcaption>}
            </figure>
          );
        })}
      </div>
      {safeSlides.length > 1 && (
        <div className="flex items-center justify-between mt-2 text-[11px] text-[var(--store-muted-text,#475569)]">
          <button type="button" aria-label="Diapositive précédente" onClick={() => scrollByDir(-1)} className="p-1.5 rounded-full border border-[var(--store-border,#E2E8F0)] text-[var(--store-text,#0F172A)] cursor-pointer"><ChevronLeft className="w-4 h-4 rtl:rotate-180" /></button>
          <span className="tabular-nums font-semibold">{index + 1} / {safeSlides.length}</span>
          <button type="button" aria-label="Diapositive suivante" onClick={() => scrollByDir(1)} className="p-1.5 rounded-full border border-[var(--store-border,#E2E8F0)] text-[var(--store-text,#0F172A)] cursor-pointer"><ChevronRight className="w-4 h-4 rtl:rotate-180" /></button>
        </div>
      )}
    </div>
  );
};
