import React from "react";
import { ActionBar, type Overrides } from "@puckeditor/core";
import { ArrowDown, ArrowUp, Eye, EyeOff, Lock, Paintbrush, SlidersHorizontal, Unlock } from "lucide-react";
import { isDomainPuckComponentType } from "./adapters/section.adapter";
import { useOlmartPuck, type OlmartPuckConfig } from "./puck.config";
import { PUCK_BLOCK_MINIATURES } from "./puckBlockMiniatures";
import { useStudioStore, type StudioInspectorTab } from "../store/useStudioStore";

interface ZoneListLookup { zone: string; index: number; length: number; }

function findZonePosition(
  data: { content?: Array<{ props?: { id?: string } }>; zones?: Record<string, Array<{ props?: { id?: string } }>> },
  selector: { zone?: string; index?: number } | null | undefined,
  itemId: string
): ZoneListLookup | null {
  if (selector?.zone && typeof selector.index === "number") {
    const zoneList = selector.zone === "root:default-zone" ? data.content || [] : data.zones?.[selector.zone] || [];
    if (zoneList.length > 0) return { zone: selector.zone, index: selector.index, length: zoneList.length };
  }
  const rootList = data.content || [];
  const rootIdx = rootList.findIndex((item) => item?.props?.id === itemId);
  return rootIdx >= 0 ? { zone: "root:default-zone", index: rootIdx, length: rootList.length } : null;
}

const OlmartUnifiedActionBar: NonNullable<Overrides<OlmartPuckConfig>["actionBar"]> = ({
  label, children, parentAction, dragHandle,
}) => {
  const selectedItem = useOlmartPuck((s) => s.selectedItem);
  const itemSelector = useOlmartPuck((s) => s.appState.ui.itemSelector);
  const puckData = useOlmartPuck((s) => s.appState.data);
  const dispatch = useOlmartPuck((s) => s.dispatch);

  const itemId = typeof selectedItem?.props?.id === "string" ? selectedItem.props.id : "";
  const itemType = selectedItem?.type || "";
  const isDomain = Boolean(itemType && isDomainPuckComponentType(itemType));
  const rawProps = (selectedItem?.props || {}) as Record<string, unknown>;
  const isLocked = Boolean(rawProps.isLocked);
  const isVisible = rawProps.isVisible !== false;

  const zonePos = itemId
    ? findZonePosition(
        puckData as { content?: Array<{ props?: { id?: string } }>; zones?: Record<string, Array<{ props?: { id?: string } }>> },
        itemSelector, itemId
      )
    : null;

  const canMoveUp = Boolean(zonePos && zonePos.index > 0 && !isLocked);
  const canMoveDown = Boolean(zonePos && zonePos.index < zonePos.length - 1 && !isLocked);

  const openInspectorTab = (tab: StudioInspectorTab, e: React.SyntheticEvent) => {
    e.stopPropagation();
    if (!itemId) return;
    useStudioStore.getState().requestOpenInspector({ sectionId: itemId, tab });
  };

  const handleMove = (delta: -1 | 1, e: React.SyntheticEvent) => {
    e.stopPropagation();
    if (!zonePos) return;
    const nextIdx = zonePos.index + delta;
    if (nextIdx < 0 || nextIdx >= zonePos.length) return;
    dispatch({ type: "move", sourceIndex: zonePos.index, sourceZone: zonePos.zone, destinationIndex: nextIdx, destinationZone: zonePos.zone });
  };

  const handleToggleLock = (e: React.SyntheticEvent) => {
    e.stopPropagation();
    if (!itemId) return;
    if (isDomain) {
      useStudioStore.getState().triggerSectionAction(itemId, "toggle-lock");
      return;
    }
    if (selectedItem && zonePos) {
      dispatch({
        type: "replace",
        destinationIndex: zonePos.index,
        destinationZone: zonePos.zone,
        data: {
          ...selectedItem,
          props: { ...selectedItem.props, isLocked: !isLocked },
        },
      });
    }
  };

  const handleToggleVisibility = (e: React.SyntheticEvent) => {
    e.stopPropagation();
    if (!itemId || !isDomain) return;
    useStudioStore.getState().triggerSectionAction(itemId, "toggle-visibility");
  };

  return (
    <div
      data-testid="canvas-section-floating-dock"
      data-puck-overlay-portal="true"
      className="olmart-unified-actionbar inline-flex items-center max-w-[calc(100vw-20px)] overflow-x-auto no-scrollbar rounded-xl border border-slate-200/90 bg-white/98 text-slate-900 shadow-[0_10px_28px_-6px_rgba(15,23,42,0.22)] px-1 py-0.5"
    >
      <ActionBar>
        {(parentAction || dragHandle) && (
          <ActionBar.Group>
            {parentAction}
            {dragHandle}
          </ActionBar.Group>
        )}

        <ActionBar.Group>
          {label && (
            <span className="hidden sm:inline-flex items-center">
              <ActionBar.Label label={label} />
            </span>
          )}
          <button
            type="button"
            data-testid="dock-open-content"
            onClick={(e) => openInspectorTab("content", e)}
            title="Éditer le contenu"
            className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-lg bg-[#0F172A] text-white text-[11px] font-semibold hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Contenu</span>
          </button>

          <button
            type="button"
            data-testid="dock-open-design"
            onClick={(e) => openInspectorTab("style", e)}
            title="Personnaliser le design"
            className="inline-flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-lg text-slate-700 hover:bg-slate-100 hover:text-slate-950 transition-colors shrink-0"
          >
            <Paintbrush className="w-3.5 h-3.5" />
          </button>
        </ActionBar.Group>

        <ActionBar.Group>
          <ActionBar.Action
            label="Monter le bloc"
            disabled={!canMoveUp}
            onClick={(e) => handleMove(-1, e)}
          >
            <ArrowUp className="w-3.5 h-3.5" />
          </ActionBar.Action>
          <ActionBar.Action
            label="Descendre le bloc"
            disabled={!canMoveDown}
            onClick={(e) => handleMove(1, e)}
          >
            <ArrowDown className="w-3.5 h-3.5" />
          </ActionBar.Action>

          {isDomain && (
            <>
              <button
                type="button"
                data-testid="dock-toggle-visibility"
                onClick={handleToggleVisibility}
                title={isVisible ? "Masquer sur la vitrine" : "Afficher sur la vitrine"}
                className="inline-flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-lg text-slate-700 hover:bg-slate-100 hover:text-slate-950 transition-colors shrink-0"
              >
                {isVisible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5 text-amber-600" />}
              </button>
              <button
                type="button"
                data-testid="dock-toggle-lock"
                onClick={handleToggleLock}
                title={isLocked ? "Déverrouiller le bloc" : "Verrouiller le bloc"}
                className={`inline-flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-lg transition-colors shrink-0 ${
                  isLocked
                    ? "bg-amber-50 text-amber-700 hover:bg-amber-100"
                    : "text-slate-700 hover:bg-slate-100 hover:text-slate-950"
                }`}
              >
                {isLocked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
              </button>
            </>
          )}
        </ActionBar.Group>

        <ActionBar.Group>{children}</ActionBar.Group>
      </ActionBar>
    </div>
  );
};

const OlmartDrawerItem: NonNullable<Overrides<OlmartPuckConfig>["drawerItem"]> = ({
  name,
  children,
}) => {
  const meta = PUCK_BLOCK_MINIATURES[name];
  if (!meta) return <>{children}</>;

  return (
    <div
      data-testid={`puck-drawer-item-${name}`}
      className="flex items-center gap-2.5 p-2 rounded-lg border border-slate-200 bg-white hover:border-[#005BD3] hover:bg-blue-50/30 transition-colors cursor-grab active:cursor-grabbing"
    >
      <div className="rounded border border-slate-100 bg-slate-50/70 p-0.5 shrink-0">
        {meta.renderSvg()}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[12px] font-semibold text-slate-900 truncate leading-tight">
          {meta.title}
        </p>
        <p className="text-[10.5px] text-slate-500 truncate mt-0.5">{meta.subtitle}</p>
      </div>
    </div>
  );
};

const OlmartOutlineOverride: NonNullable<Overrides<OlmartPuckConfig>["outline"]> = ({
  children,
}) => (
  <div data-testid="olmart-puck-outline" className="olmart-puck-outline space-y-1 text-xs">
    {children}
  </div>
);

const OlmartComponentOverlay: NonNullable<Overrides<OlmartPuckConfig>["componentOverlay"]> = ({
  componentId,
  children,
}) => (
  <div data-olmart-overlay-for={componentId} className="w-full h-full">
    {children}
  </div>
);

export const olmartPuckOverrides: Partial<Overrides<OlmartPuckConfig>> = {
  actionBar: OlmartUnifiedActionBar,
  componentOverlay: OlmartComponentOverlay,
  drawerItem: OlmartDrawerItem,
  outline: OlmartOutlineOverride,
};
