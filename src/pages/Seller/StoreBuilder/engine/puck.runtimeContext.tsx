import React, { createContext, useContext, useMemo } from "react";
import type {
  CustomPageTheme,
  SellerStoreConfig,
} from "../../../../domains/seller/customPage.types";
import type { Product } from "../../../../domains/product/product.types";
import { DEFAULT_MODERN_THEME } from "../constants/studioThemeDefaults";
import type { PuckStoreRuntimeContextValue } from "./puck.types";

const EMPTY_INDEX_MAP: ReadonlyMap<string, number> = new Map<string, number>();

const DEFAULT_RUNTIME_VALUE: PuckStoreRuntimeContextValue = {
  theme: DEFAULT_MODERN_THEME,
  products: [],
  storeConfig: null,
  isEditable: false,
  previewViewport: "desktop",
  selectedSectionId: null,
  totalTopLevelSections: 0,
  sectionOrderIndexMap: EMPTY_INDEX_MAP,
};

const PuckStoreRuntimeContext =
  createContext<PuckStoreRuntimeContextValue>(DEFAULT_RUNTIME_VALUE);

export interface PuckStoreRuntimeProviderProps {
  theme: CustomPageTheme;
  products: Product[];
  storeConfig?: SellerStoreConfig | null;
  isEditable: boolean;
  previewViewport?: "mobile" | "tablet" | "desktop";
  selectedSectionId: string | null;
  onSelectSection?: (sectionId: string) => void;
  orderedSectionIds?: string[];
  children: React.ReactNode;
}

export const PuckStoreRuntimeProvider: React.FC<
  PuckStoreRuntimeProviderProps
> = ({
  theme,
  products,
  storeConfig,
  isEditable,
  previewViewport,
  selectedSectionId,
  onSelectSection,
  orderedSectionIds = [],
  children,
}) => {
  const sectionOrderIndexMap = useMemo<ReadonlyMap<string, number>>(() => {
    const map = new Map<string, number>();
    orderedSectionIds.forEach((id, idx) => map.set(id, idx));
    return map;
  }, [orderedSectionIds]);

  const value = useMemo<PuckStoreRuntimeContextValue>(
    () => ({
      theme,
      products,
      storeConfig,
      isEditable,
      previewViewport,
      selectedSectionId,
      onSelectSection,
      totalTopLevelSections: orderedSectionIds.length,
      sectionOrderIndexMap,
    }),
    [
      theme,
      products,
      storeConfig,
      isEditable,
      previewViewport,
      selectedSectionId,
      onSelectSection,
      orderedSectionIds.length,
      sectionOrderIndexMap,
    ]
  );

  return (
    <PuckStoreRuntimeContext.Provider value={value}>
      {children}
    </PuckStoreRuntimeContext.Provider>
  );
};

export function usePuckStoreRuntime(): PuckStoreRuntimeContextValue {
  return useContext(PuckStoreRuntimeContext);
}
