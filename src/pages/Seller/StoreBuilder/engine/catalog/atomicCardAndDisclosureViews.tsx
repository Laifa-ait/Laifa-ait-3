import React, { useRef, useState } from "react";
import type { ComponentConfig } from "@puckeditor/core";
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { usePuckStoreRuntime } from "../puck.runtimeContext";
import { resolveVisibilityClasses } from "../adapters/theme.adapter";
import { clampAtelierNumber, resolveAtelierStyleAstCss } from "../adapters/atelierStyleAstHelper";
import { PuckDataBindingContext } from "../adapters/dataBindingResolver";
import { isSafeClientPuckUrl } from "../puck.data";
import type { AtomAccordionProps, AtomCardProps, AtomCarouselProps, AtomTabsProps } from "../puckAtomic.types";

const CARD_SHADOWS = {
  none: "none",
  sm: "0 1px 3px rgba(15,23,42,0.08)",
  md: "0 8px 24px -8px rgba(15,23,42,0.14)",
  lg: "0 18px 40px -12px rgba(15,23,42,0.22)",
} as const;

export const AtomCardView: React.FC<Parameters<ComponentConfig<AtomCardProps>["render"]>[0]> = ({
  id, boundProductId, backgroundColor, borderRadiusPx = 16, paddingPx = 16, bordered = true, shadow = "sm", visibility, styleAst, children: ContentSlot, puck,
}) => {
  const { isEditable, previewViewport, products } = usePuckStoreRuntime();
  const vis = resolveVisibilityClasses(visibility, isEditable, previewViewport);
  if (vis.hiddenInPublic && !isEditable) return <></>;
  const boundProduct = boundProductId ? products.find((p) => p.id === boundProductId.trim()) || null : null;
  return (
    <PuckDataBindingContext.Provider value={boundProduct}>
      <article
        ref={puck?.dragRef} id={`studio-atom-${id}`} data-puck-atom="AtomCard" data-bound-product-id={boundProduct?.id || ""}
        className={`relative w-full min-w-0 ${bordered ? "border border-black/10" : ""} ${vis.className}`.trim()}
        style={{
          backgroundColor: backgroundColor || "#FFFFFF",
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
  id, items, accentColor, visibility, puck,
}) => {
  const { isEditable, previewViewport, theme } = usePuckStoreRuntime();
  const safeItems = Array.isArray(items) && items.length > 0 ? items : [{ label: "Détails", body: "Ajoutez vos onglets." }];
  const [activeIdx, setActiveIdx] = useState(0);
  const vis = resolveVisibilityClasses(visibility, isEditable, previewViewport);
  if (vis.hiddenInPublic && !isEditable) return <></>;
  const clampedIdx = activeIdx < safeItems.length ? activeIdx : 0;
  const activeColor = accentColor || theme.primaryColor || "#0F172A";
  return (
    <div ref={puck?.dragRef} id={`studio-atom-${id}`} data-puck-atom="AtomTabs" className={`w-full ${vis.className}`.trim()}>
      <div role="tablist" className="flex gap-1 overflow-x-auto border-b border-black/10 pb-1">
        {safeItems.map((tab, idx) => (
          <button
            key={`${tab.label}-${idx}`} type="button" role="tab" aria-selected={idx === clampedIdx} onClick={() => setActiveIdx(idx)}
            className="px-3.5 py-2 text-[12.5px] font-semibold whitespace-nowrap rounded-t-md cursor-pointer transition-colors"
            style={{ color: idx === clampedIdx ? activeColor : "#64748B", borderBottom: idx === clampedIdx ? `2px solid ${activeColor}` : "2px solid transparent" }}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" className="pt-3 text-[13.5px] leading-relaxed text-slate-700">{safeItems[clampedIdx]?.body}</div>
    </div>
  );
};

export const AtomAccordionView: React.FC<Parameters<ComponentConfig<AtomAccordionProps>["render"]>[0]> = ({
  id, items, visibility, puck,
}) => {
  const { isEditable, previewViewport } = usePuckStoreRuntime();
  const vis = resolveVisibilityClasses(visibility, isEditable, previewViewport);
  if (vis.hiddenInPublic && !isEditable) return <></>;
  const safeItems = Array.isArray(items) ? items : [];
  return (
    <div ref={puck?.dragRef} id={`studio-atom-${id}`} data-puck-atom="AtomAccordion" className={`w-full space-y-2 ${vis.className}`.trim()}>
      {safeItems.map((item, idx) => (
        <details key={`${item.title}-${idx}`} open={idx === 0} className="group rounded-xl border border-black/10 bg-white/80 px-4 py-3">
          <summary className="flex items-center justify-between gap-2 text-[13.5px] font-semibold cursor-pointer list-none">
            <span>{item.title}</span>
            <ChevronDown className="w-4 h-4 shrink-0 opacity-60 transition-transform group-open:rotate-180" />
          </summary>
          <p className="mt-2 text-[13px] leading-relaxed text-slate-600">{item.body}</p>
        </details>
      ))}
    </div>
  );
};

export const AtomCarouselView: React.FC<Parameters<ComponentConfig<AtomCarouselProps>["render"]>[0]> = ({
  id, slides, aspectRatio = "16/9", borderRadiusPx = 12, visibility, puck,
}) => {
  const { isEditable, previewViewport } = usePuckStoreRuntime();
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [index, setIndex] = useState(0);
  const vis = resolveVisibilityClasses(visibility, isEditable, previewViewport);
  if (vis.hiddenInPublic && !isEditable) return <></>;
  const safeSlides = Array.isArray(slides) ? slides : [];
  const scrollByDir = (dir: -1 | 1) => {
    setIndex(Math.max(0, Math.min(safeSlides.length - 1, index + dir)));
    const el = trackRef.current;
    if (!el) return;
    const isRtl = typeof getComputedStyle === "function" && getComputedStyle(el).direction === "rtl";
    el.scrollBy({ left: (isRtl ? -dir : dir) * (el.clientWidth || 300), behavior: "smooth" });
  };
  return (
    <div ref={puck?.dragRef} id={`studio-atom-${id}`} data-puck-atom="AtomCarousel" className={`relative w-full ${vis.className}`.trim()}>
      <div ref={trackRef} className="flex overflow-x-auto snap-x snap-mandatory gap-3 no-scrollbar" style={{ borderRadius: `${clampAtelierNumber(borderRadiusPx, 0, 48, 12)}px` }}>
        {safeSlides.length === 0 ? (
          <div className="w-full min-h-[160px] flex items-center justify-center bg-slate-100 text-[12px] text-slate-400">Ajoutez des diapositives au carrousel.</div>
        ) : safeSlides.map((slide, idx) => {
          const safeSrc = slide.imageUrl && isSafeClientPuckUrl(slide.imageUrl) ? slide.imageUrl : "";
          return (
            <figure key={`${idx}-${slide.caption || ""}`} className="snap-center shrink-0 w-full overflow-hidden bg-slate-100" style={{ aspectRatio }}>
              {safeSrc ? <img src={safeSrc} alt={slide.caption || `Slide ${idx + 1}`} loading="lazy" className="w-full h-full object-cover" /> : null}
              {slide.caption && <figcaption className="text-[11.5px] text-slate-600 p-2">{slide.caption}</figcaption>}
            </figure>
          );
        })}
      </div>
      {safeSlides.length > 1 && (
        <div className="flex items-center justify-between mt-2 text-[11px] text-slate-600">
          <button type="button" aria-label="Diapositive précédente" onClick={() => scrollByDir(-1)} className="p-1.5 rounded-full border border-black/10 cursor-pointer"><ChevronLeft className="w-4 h-4 rtl:rotate-180" /></button>
          <span className="tabular-nums font-semibold">{index + 1} / {safeSlides.length}</span>
          <button type="button" aria-label="Diapositive suivante" onClick={() => scrollByDir(1)} className="p-1.5 rounded-full border border-black/10 cursor-pointer"><ChevronRight className="w-4 h-4 rtl:rotate-180" /></button>
        </div>
      )}
    </div>
  );
};
