import React from "react";
import { Puck } from "@puckeditor/core";
import type {
  CustomPageSection,
  CustomPageTheme,
  SellerStoreConfig,
} from "../../../../domains/seller/customPage.types";
import type { Product } from "../../../../domains/product/product.types";
import { useIsInsidePuckEditor } from "./PuckEditorAdapter";
import { PuckPublicRenderer } from "./PuckPublicRenderer";

export interface StudioPuckCanvasAreaProps {
  isInteractiveMode: boolean;
  sections: CustomPageSection[];
  puckData?: Record<string, unknown> | null;
  theme: CustomPageTheme;
  products: Product[];
  storeConfig?: SellerStoreConfig | null;
  previewViewport: "mobile" | "tablet" | "desktop";
  previewDir?: "ltr" | "rtl";
  isDarkMode?: boolean;
  sectionGapPx: number;
  fallbackCanvas: React.ReactNode;
}

export const StudioPuckCanvasArea: React.FC<StudioPuckCanvasAreaProps> = ({
  isInteractiveMode,
  sections,
  puckData,
  theme,
  products,
  storeConfig,
  previewViewport,
  previewDir,
  isDarkMode = false,
  sectionGapPx,
  fallbackCanvas,
}) => {
  const isInsidePuckEditor = useIsInsidePuckEditor();

  if (isInteractiveMode) {
    return (
      <PuckPublicRenderer
        puckData={puckData}
        fallbackSections={sections}
        theme={theme}
        products={products}
        storeConfig={storeConfig}
        previewViewport={previewViewport}
        previewDir={previewDir}
        isDarkMode={isDarkMode}
        sectionGapPx={sectionGapPx}
      />
    );
  }

  if (isInsidePuckEditor) {
    return (
      <div
        className="olmart-puck-canvas-host w-full"
        data-testid="puck-visual-canvas-host"
      >
        <Puck.Preview />
      </div>
    );
  }

  return <>{fallbackCanvas}</>;
};
