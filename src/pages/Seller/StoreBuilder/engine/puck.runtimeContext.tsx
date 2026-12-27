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
  previewDir: "ltr",
  isDarkMode: false,
  selectedSectionId: null,
  totalTopLevelSections: 0,
  sectionOrderIndexMap: EMPTY_INDEX_MAP,
  sectionGapPx: DEFAULT_MODERN_THEME.spacingYPx,
};

const PuckStoreRuntimeContext =
  createContext<PuckStoreRuntimeContextValue>(DEFAULT_RUNTIME_VALUE);

export interface PuckStoreRuntimeProviderProps {
  theme: CustomPageTheme;
  products: Product[];
  storeConfig?: SellerStoreConfig | null;
  isEditable: boolean;
  previewViewport?: "mobile" | "tablet" | "desktop";
  previewDir?: "ltr" | "rtl";
  isDarkMode?: boolean;
  selectedSectionId: string | null;
  onSelectSection?: (sectionId: string) => void;
  orderedSectionIds?: string[];
  sectionGapPx?: number;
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
  previewDir,
  isDarkMode = false,
  selectedSectionId,
  onSelectSection,
  orderedSectionIds = [],
  sectionGapPx,
  children,
}) => {
  const sectionOrderIndexMap = useMemo<ReadonlyMap<string, number>>(() => {
    const map = new Map<string, number>();
    orderedSectionIds.forEach((id, idx) => map.set(id, idx));
    return map;
  }, [orderedSectionIds]);

  const resolvedSectionGapPx =
    typeof sectionGapPx === "number"
      ? sectionGapPx
      : typeof theme.spacingYPx === "number"
        ? theme.spacingYPx
        : DEFAULT_MODERN_THEME.spacingYPx;

  const resolvedPreviewDir: "ltr" | "rtl" =
    previewDir ||
    (typeof document !== "undefined" && document.documentElement.dir === "rtl" ? "rtl" : "ltr");

  const value = useMemo<PuckStoreRuntimeContextValue>(
    () => ({
      theme,
      products,
      storeConfig,
      isEditable,
      previewViewport,
      previewDir: resolvedPreviewDir,
      isDarkMode,
      selectedSectionId,
      onSelectSection,
      totalTopLevelSections: orderedSectionIds.length,
      sectionOrderIndexMap,
      sectionGapPx: resolvedSectionGapPx,
    }),
    [
      theme,
      products,
      storeConfig,
      isEditable,
      previewViewport,
      resolvedPreviewDir,
      isDarkMode,
      selectedSectionId,
      onSelectSection,
      orderedSectionIds.length,
      sectionOrderIndexMap,
      resolvedSectionGapPx,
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

export interface PuckEditorPresenceContextValue {
  isInsidePuckEditor: boolean;
}

export const PuckEditorPresenceContext = createContext<PuckEditorPresenceContextValue>({
  isInsidePuckEditor: false,
});

export function useIsInsidePuckEditor(): boolean {
  return useContext(PuckEditorPresenceContext).isInsidePuckEditor;
}
