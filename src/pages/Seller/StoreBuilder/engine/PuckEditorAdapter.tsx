import React, { useCallback, useEffect, useMemo, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Puck, registerOverlayPortal } from "@puckeditor/core";
import { PuckOverlayPortalProvider } from "../../../../components/Store/sections/usePuckOverlayPortal";
import "@puckeditor/core/no-external.css";
import "./puck-olmart-theme.css";
import "./puck-drawer.css";
import type {
  CustomPageSection,
  CustomPageTheme,
  SellerStoreConfig,
} from "../../../../domains/seller/customPage.types";
import type { Product } from "../../../../domains/product/product.types";
import {
  OLMART_PUCK_VIEWPORTS,
  olmartPuckConfig,
  OlmartPuckConfig,
  resolveOlmartPuckDictionary,
  useOlmartPuck,
} from "./puck.config";
import { PuckStoreRuntimeProvider } from "./puck.runtimeContext";
import {
  mergeOlmartSectionsIntoPuckData,
  resolveEffectivePuckData,
} from "./puck.data";
import { puckDataToOlmartSections } from "./puck.migrations";
import { planPuckSyncActions } from "./puckSyncActions";
import { olmartPuckOverrides } from "./puckOverrides";
import { usePuckOverlayScaleFix } from "./usePuckOverlayScaleFix";
import { areStudioValuesEqual } from "../hooks/studioBackupStorage";
import { useStudioStore } from "../store/useStudioStore";
import type { OlmartPuckData } from "./puck.types";

import {
  PuckEditorPresenceContext,
  useIsInsidePuckEditor,
  type PuckEditorPresenceContextValue,
} from "./puck.runtimeContext";

export { useIsInsidePuckEditor };

function stripEmptyZones(data: OlmartPuckData): Record<string, unknown> {
  const record = data as unknown as Record<string, unknown>;
  const zones = record.zones as Record<string, unknown> | undefined;
  if (!zones || Object.keys(zones).length > 0) return record;
  const { zones: _emptyZones, ...rest } = record;
  return rest;
}

interface PuckSyncBridgeProps {
  externalData: OlmartPuckData;
  selectedSectionId: string | null;
  onSelectSection: (id: string | null) => void;
  lastEmittedSignatureRef: React.MutableRefObject<string>;
  lastEmittedDataRef: React.MutableRefObject<OlmartPuckData>;
}

const PuckSyncBridge: React.FC<PuckSyncBridgeProps> = ({
  externalData,
  selectedSectionId,
  onSelectSection,
  lastEmittedSignatureRef,
  lastEmittedDataRef,
}) => {
  const dispatch = useOlmartPuck((s) => s.dispatch);
  const getSelectorForId = useOlmartPuck((s) => s.getSelectorForId);
  const selectedItem = useOlmartPuck((s) => s.selectedItem);
  const itemSelector = useOlmartPuck((s) => s.appState.ui.itemSelector);
  const lastAppliedExternalSigRef = useRef<string>("");
  const prevExternalSelectedIdRef = useRef<string | null>(null);
  const currentPuckId =
    typeof selectedItem?.props?.id === "string" ? selectedItem.props.id : null;
  const prevPuckSelectedIdRef = useRef<string | null>(currentPuckId);

  const externalSig = useMemo(() => JSON.stringify(externalData), [externalData]);

  // Sync external mutations (Olmart Inspector, Undo/Redo, Templates, Archetypes) into Puck state
  useEffect(() => {
    if (externalSig === lastEmittedSignatureRef.current) {
      lastAppliedExternalSigRef.current = externalSig;
      return;
    }
    if (externalSig === lastAppliedExternalSigRef.current) return;
    const prevData = lastEmittedDataRef.current;
    lastAppliedExternalSigRef.current = externalSig;
    lastEmittedSignatureRef.current = externalSig;
    lastEmittedDataRef.current = externalData;
    const actions = planPuckSyncActions(prevData, externalData, getSelectorForId);
    for (const action of actions) dispatch(action);
  }, [dispatch, externalData, externalSig, getSelectorForId, lastEmittedDataRef, lastEmittedSignatureRef]);

  // One-way directional sync: Olmart selection -> Puck canvas (only when selectedSectionId changed externally)
  useEffect(() => {
    if (selectedSectionId === prevExternalSelectedIdRef.current) return;
    prevExternalSelectedIdRef.current = selectedSectionId;
    if (!selectedSectionId) {
      dispatch({ type: "setUi", ui: { itemSelector: null } });
      return;
    }
    if (currentPuckId === selectedSectionId) return;
    const selector = getSelectorForId(selectedSectionId);
    if (selector) {
      dispatch({
        type: "setUi",
        ui: { itemSelector: selector },
      });
    }
  }, [currentPuckId, dispatch, getSelectorForId, selectedSectionId]);

  // One-way directional sync: Puck canvas selection -> Olmart Studio (only when Puck selected item changed)
  useEffect(() => {
    if (currentPuckId === prevPuckSelectedIdRef.current) return;
    prevPuckSelectedIdRef.current = currentPuckId;
    if (currentPuckId !== prevExternalSelectedIdRef.current) {
      prevExternalSelectedIdRef.current = currentPuckId;
      onSelectSection(currentPuckId);
    }
  }, [currentPuckId, itemSelector, onSelectSection]);

  return null;
};

export interface PuckEditorAdapterProps {
  sections: CustomPageSection[];
  puckData?: OlmartPuckData | Record<string, unknown> | null;
  theme: CustomPageTheme;
  products: Product[];
  storeConfig?: SellerStoreConfig | null;
  viewport: "mobile" | "tablet" | "desktop";
  isInteractiveMode: boolean;
  selectedSectionId: string | null;
  onSelectSection: (id: string | null) => void;
  onPuckDataChange?: (nextData: OlmartPuckData, derivedSections: CustomPageSection[]) => void;
  sectionGapPx?: number;
  children: React.ReactNode;
}

export const PuckEditorAdapter: React.FC<PuckEditorAdapterProps> = ({
  sections,
  puckData,
  theme,
  products,
  storeConfig,
  viewport,
  isInteractiveMode,
  selectedSectionId,
  onSelectSection,
  onPuckDataChange,
  sectionGapPx,
  children,
}) => {
  const resolvedInitialData = useMemo<OlmartPuckData>(() => {
    const base = resolveEffectivePuckData(
      sections,
      puckData as Record<string, unknown> | null | undefined,
      storeConfig?.shopName
    ).puckData;
    return mergeOlmartSectionsIntoPuckData(base, sections, storeConfig?.shopName);
  }, [puckData, sections, storeConfig?.shopName]);

  const lastEmittedSignatureRef = useRef<string>(JSON.stringify(resolvedInitialData));
  const lastEmittedDataRef = useRef<OlmartPuckData>(resolvedInitialData);
  const initialMountDataRef = useRef<OlmartPuckData>(resolvedInitialData);

  const handlePuckChange = useCallback(
    (nextData: OlmartPuckData) => {
      if (areStudioValuesEqual(stripEmptyZones(nextData), stripEmptyZones(lastEmittedDataRef.current))) return;
      const nextSig = JSON.stringify(nextData);
      if (nextSig === lastEmittedSignatureRef.current) return;
      lastEmittedSignatureRef.current = nextSig;
      lastEmittedDataRef.current = nextData;
      const derivedSections = puckDataToOlmartSections(nextData);
      onPuckDataChange?.(nextData, derivedSections);
    },
    [onPuckDataChange]
  );

  const orderedSectionIds = useMemo(
    () => sections.map((sec) => sec.id),
    [sections]
  );

  const presenceValue = useMemo<PuckEditorPresenceContextValue>(
    () => ({ isInsidePuckEditor: true }),
    []
  );

  const previewDir = useStudioStore((s) => s.previewDir);
  const previewIsDarkMode = useStudioStore((s) => s.previewIsDarkMode);
  const canvasWidthPx = useStudioStore((s) => s.canvasWidthPx);
  const canvasZoom = useStudioStore((s) => s.zoom);
  const effectiveViewport =
    canvasWidthPx !== null ? (canvasWidthPx < 768 ? "mobile" : canvasWidthPx < 1024 ? "tablet" : "desktop") : viewport;
  usePuckOverlayScaleFix(canvasZoom, isInteractiveMode);
  const { i18n } = useTranslation();
  const editorLang =
    previewDir === "rtl"
      ? "ar"
      : i18n?.language || (typeof document !== "undefined" ? document.documentElement.lang : "fr") || "fr";
  const resolvedDictionary = useMemo(
    () => resolveOlmartPuckDictionary(editorLang),
    [editorLang]
  );

  return (
    <PuckEditorPresenceContext.Provider value={presenceValue}>
      <PuckOverlayPortalProvider registrar={registerOverlayPortal}>
      <PuckStoreRuntimeProvider
        theme={theme}
        products={products}
        storeConfig={storeConfig}
        isEditable={!isInteractiveMode}
        previewViewport={effectiveViewport}
        previewDir={previewDir}
        isDarkMode={previewIsDarkMode}
        selectedSectionId={selectedSectionId}
        onSelectSection={(id) => onSelectSection(id)}
        orderedSectionIds={orderedSectionIds}
        sectionGapPx={sectionGapPx}
      >
        <div className="olmart-puck-studio-root flex flex-col flex-1 h-full min-w-0 min-h-0 overflow-hidden">
          <Puck<OlmartPuckConfig>
            config={olmartPuckConfig}
            data={initialMountDataRef.current}
            onChange={handlePuckChange}
            height="100%"
            iframe={{ enabled: false }}
            dnd={{ enableDragHandle: true, behavior: "auto" }}
            viewports={OLMART_PUCK_VIEWPORTS}
            dictionary={resolvedDictionary}
            overrides={olmartPuckOverrides}
          >
            <PuckSyncBridge
              externalData={resolvedInitialData}
              selectedSectionId={selectedSectionId}
              onSelectSection={onSelectSection}
              lastEmittedSignatureRef={lastEmittedSignatureRef}
              lastEmittedDataRef={lastEmittedDataRef}
            />
            {children}
          </Puck>
        </div>
      </PuckStoreRuntimeProvider>
      </PuckOverlayPortalProvider>
    </PuckEditorPresenceContext.Provider>
  );
};
