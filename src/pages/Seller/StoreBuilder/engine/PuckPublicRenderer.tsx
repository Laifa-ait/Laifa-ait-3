import React, { useMemo } from "react";
import { Render } from "@puckeditor/core";
import type {
  CustomPageSection,
  CustomPageTheme,
  SellerStoreConfig,
} from "../../../../domains/seller/customPage.types";
import type { Product } from "../../../../domains/product/product.types";
import { olmartPuckConfig, OlmartPuckConfig } from "./puck.config";
import { PuckStoreRuntimeProvider } from "./puck.runtimeContext";
import { resolveEffectivePuckData } from "./puck.data";
import { puckDataToOlmartSections } from "./puck.migrations";

export interface PuckPublicRendererProps {
  puckData?: Record<string, unknown> | null;
  fallbackSections: CustomPageSection[];
  theme: CustomPageTheme;
  products: Product[];
  storeConfig?: SellerStoreConfig | null;
  previewViewport?: "mobile" | "tablet" | "desktop";
  sectionGapPx?: number;
}

/**
 * Renders a published or interactive preview storefront using Puck's <Render />
 * engine with zero editor runtime overhead and automatic legacy fallback.
 */
export const PuckPublicRenderer: React.FC<PuckPublicRendererProps> = ({
  puckData,
  fallbackSections,
  theme,
  products,
  storeConfig,
  previewViewport,
  sectionGapPx = 0,
}) => {
  const { puckData: effectiveData } = useMemo(
    () =>
      resolveEffectivePuckData(
        fallbackSections,
        puckData,
        storeConfig?.shopName
      ),
    [fallbackSections, puckData, storeConfig?.shopName]
  );

  const orderedSectionIds = useMemo(
    () => puckDataToOlmartSections(effectiveData).map((sec) => sec.id),
    [effectiveData]
  );

  return (
    <PuckStoreRuntimeProvider
      theme={theme}
      products={products}
      storeConfig={storeConfig}
      isEditable={false}
      previewViewport={previewViewport}
      selectedSectionId={null}
      orderedSectionIds={orderedSectionIds}
    >
      <div
        data-testid="puck-public-renderer"
        className="flex flex-col w-full"
        style={sectionGapPx > 0 ? { gap: `${sectionGapPx}px` } : undefined}
      >
        <Render<OlmartPuckConfig> config={olmartPuckConfig} data={effectiveData} />
      </div>
    </PuckStoreRuntimeProvider>
  );
};
