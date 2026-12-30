import React, { useEffect, useRef, useState } from "react";
import { Smartphone } from "lucide-react";
import type { CustomPageSection, CustomPageTheme, SellerStoreConfig } from "../../../../../domains/seller/customPage.types";
import type { Product } from "../../../../../domains/product/product.types";
import { StoreSectionRenderer } from "../../../../../components/Store/sections/StoreSectionRenderer";
import { StoreCustomHeaderBar } from "../../../../../components/Store/StoreCustomHeaderBar";
import { ArtisticAtmosphereLayer } from "../../../../../components/Store/ArtisticAtmosphereLayer";
import { PuckPublicRenderer } from "../../engine/PuckPublicRenderer";

const MIRROR_SCALE = 0.68;

interface SideBySideMobileMirrorProps {
  sections: CustomPageSection[];
  puckData?: Record<string, unknown> | null;
  theme: CustomPageTheme;
  products: Product[];
  storeConfig?: SellerStoreConfig | null;
  shopName?: string;
  previewDir: "ltr" | "rtl";
  isDarkMode: boolean;
  transparentOverHero?: boolean;
  hasMarqueeBelow?: boolean;
  canvasStyle: React.CSSProperties;
  themeDataAttrs: Record<string, string>;
  sectionGapPx: number;
}

/**
 * Synchronized 390px mobile preview card rendered beside the Desktop artboard.
 * Uses a fixed LTR outer wrapper and a ResizeObserver-sized spacer so RTL never
 * clips the frame and scrolling never shows dead white space beneath the scaled page.
 */
export const SideBySideMobileMirror: React.FC<SideBySideMobileMirrorProps> = ({
  sections,
  puckData,
  theme,
  products,
  storeConfig,
  shopName,
  previewDir,
  isDarkMode,
  transparentOverHero = false,
  hasMarqueeBelow = false,
  canvasStyle,
  themeDataAttrs,
  sectionGapPx,
}) => {
  const innerRef = useRef<HTMLDivElement | null>(null);
  const [scaledHeightPx, setScaledHeightPx] = useState<number>(Math.ceil(844 * MIRROR_SCALE));

  useEffect(() => {
    const el = innerRef.current;
    if (!el) return;
    const measure = () => {
      const h = el.offsetHeight;
      if (h > 0) setScaledHeightPx(Math.ceil(h * MIRROR_SCALE));
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [sections, puckData]);

  const hasPuckContent = Boolean(
    puckData && Array.isArray((puckData as { content?: unknown[] }).content) && (puckData as { content: unknown[] }).content.length > 0
  );

  return (
    <aside
      data-testid="canvas-side-by-side-mobile-mirror"
      aria-label="Aperçu mobile 390px synchronisé"
      className="hidden xl:flex flex-col shrink-0 w-[268px] gap-2 select-none"
    >
      <div className="flex items-center justify-between px-2 text-[11px] font-medium text-[var(--studio-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <Smartphone className="w-3.5 h-3.5" />
          Mobile · 390×844
        </span>
        <span className="font-mono text-[10px] tabular-nums">{previewDir.toUpperCase()}</span>
      </div>
      <div
        dir="ltr"
        data-testid="mobile-mirror-viewport-frame"
        className="relative h-[560px] rounded-[24px] overflow-y-auto overflow-x-hidden border border-[var(--studio-border-strong)] studio-storefront-frame bg-white"
      >
        <div style={{ height: `${scaledHeightPx}px`, position: "relative", width: "100%" }}>
          <div
            ref={innerRef}
            dir={previewDir}
            data-studio-preview-dir={previewDir}
            data-studio-preview-viewport="mobile"
            style={{
              ...canvasStyle,
              width: "390px",
              transform: `scale(${MIRROR_SCALE})`,
              transformOrigin: "top left",
            }}
            {...themeDataAttrs}
            className="olmart-store-canvas-scope @container/store @container absolute top-0 left-0 bg-white min-h-[844px] pointer-events-none"
          >
            <ArtisticAtmosphereLayer theme={theme} isDarkMode={isDarkMode} />
            <div className="relative z-10 flex flex-col" style={hasPuckContent ? undefined : { gap: `${sectionGapPx}px` }}>
              <StoreCustomHeaderBar
                storeConfig={storeConfig}
                theme={theme}
                shopName={shopName}
                isEditable={false}
                transparentOverHero={transparentOverHero}
                hasMarqueeBelow={hasMarqueeBelow}
              />
              {hasPuckContent ? (
                <PuckPublicRenderer
                  puckData={puckData}
                  fallbackSections={sections}
                  theme={theme}
                  products={products}
                  storeConfig={storeConfig}
                  previewViewport="mobile"
                  previewDir={previewDir}
                  isDarkMode={isDarkMode}
                  sectionGapPx={sectionGapPx}
                />
              ) : (
                sections.filter((s) => s.isVisible !== false).map((section, idx) => (
                  <StoreSectionRenderer
                    key={`mirror-${section.id}`}
                    section={section}
                    theme={theme}
                    products={products}
                    isEditable={false}
                    isSelected={false}
                    sectionIndex={idx}
                    totalSections={sections.length}
                    previewViewport="mobile"
                  />
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
};
