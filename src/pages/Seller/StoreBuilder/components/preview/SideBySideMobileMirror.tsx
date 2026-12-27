import React from "react";
import { Smartphone } from "lucide-react";
import type { CustomPageSection, CustomPageTheme, SellerStoreConfig } from "../../../../../domains/seller/customPage.types";
import type { Product } from "../../../../../domains/product/product.types";
import { StoreSectionRenderer } from "../../../../../components/Store/sections/StoreSectionRenderer";
import { StoreCustomHeaderBar } from "../../../../../components/Store/StoreCustomHeaderBar";
import { ArtisticAtmosphereLayer } from "../../../../../components/Store/ArtisticAtmosphereLayer";
import { PuckPublicRenderer } from "../../engine/PuckPublicRenderer";

interface SideBySideMobileMirrorProps {
  sections: CustomPageSection[];
  puckData?: Record<string, unknown> | null;
  theme: CustomPageTheme;
  products: Product[];
  storeConfig?: SellerStoreConfig | null;
  shopName?: string;
  previewDir: "ltr" | "rtl";
  isDarkMode: boolean;
  canvasStyle: React.CSSProperties;
  themeDataAttrs: Record<string, string>;
  sectionGapPx: number;
}

/**
 * Synchronized 390px mobile preview card rendered beside the Desktop artboard
 * when the seller toggles "Double vue". Uses a fixed LTR outer scaling wrapper so
 * RTL direction never clips the right half of the scaled 390px frame.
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
  canvasStyle,
  themeDataAttrs,
  sectionGapPx,
}) => {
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
        <div
          dir={previewDir}
          data-studio-preview-dir={previewDir}
          data-studio-preview-viewport="mobile"
          style={{
            ...canvasStyle,
            width: "390px",
            transform: "scale(0.68)",
            transformOrigin: "top left",
          }}
          {...themeDataAttrs}
          className="olmart-store-canvas-scope @container/store @container absolute top-0 left-0 bg-white min-h-[844px] pointer-events-none"
        >
          <ArtisticAtmosphereLayer theme={theme} isDarkMode={isDarkMode} />
          <div className="relative z-10 flex flex-col" style={{ gap: `${sectionGapPx}px` }}>
            <StoreCustomHeaderBar storeConfig={storeConfig} theme={theme} shopName={shopName} isEditable={false} />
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
    </aside>
  );
};
