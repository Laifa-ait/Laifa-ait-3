import React from "react";
import { Plus } from "lucide-react";
import { toast } from "react-hot-toast";
import { useGetPuck, type Overrides } from "@puckeditor/core";
import { useOlmartPuck, type OlmartPuckConfig } from "./puck.config";
import { PUCK_BLOCK_MINIATURES } from "./puckBlockMiniatures";
import { matchesBlockSearch, usePuckBlockFilter } from "./puckBlockFilterContext";
import { resolveSmartQuickInsertTarget, type MinimalPuckData } from "./puckDrawerInsertHelper";
import { useStudioStore } from "../store/useStudioStore";

/**
 * Custom Puck drawer card supporting both drag-and-drop onto any zone and
 * 1-click insertion via an accessible 36px `+` button without subscribing to
 * the full Puck document on every render.
 */
export const OlmartDrawerItem: NonNullable<Overrides<OlmartPuckConfig>["drawerItem"]> = ({
  name,
  children,
}) => {
  const { query } = usePuckBlockFilter();
  const dispatch = useOlmartPuck((s) => s.dispatch);
  const getPuck = useGetPuck();

  const meta = PUCK_BLOCK_MINIATURES[name];
  if (!meta) return <>{children}</>;
  if (query && !matchesBlockSearch([name, meta.title, meta.subtitle], query)) return <></>;

  const handleQuickAdd = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const state = getPuck();
    const resolution = resolveSmartQuickInsertTarget({
      componentType: name,
      data: state.appState.data as MinimalPuckData,
      selectedItem: state.selectedItem as { type?: string; props?: Record<string, unknown> } | null,
      itemSelector: state.appState.ui.itemSelector,
    });
    if (resolution.blockedReason !== undefined) {
      toast.error(resolution.blockedReason);
      return;
    }
    dispatch({
      type: "insert",
      componentType: name,
      destinationZone: resolution.zone,
      destinationIndex: resolution.index,
    });
    dispatch({
      type: "setUi",
      ui: {
        itemSelector: {
          zone: resolution.zone,
          index: resolution.index,
        },
      },
    });
    useStudioStore.getState().requestOpenInspector({ navMode: "sections", tab: "content" });
    toast.success(`Bloc « ${meta.title} » ajouté`);
  };

  return (
    <div
      data-testid={`puck-drawer-item-${name}`}
      className="flex items-center gap-2 p-2 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-surface-elevated)] hover:border-[var(--studio-focus)] hover:bg-[var(--studio-surface-hover)] transition-colors cursor-grab active:cursor-grabbing"
    >
      <div className="rounded border border-[var(--studio-border)] bg-[var(--studio-surface-subtle)] p-0.5 shrink-0">
        {meta.renderSvg()}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[11.5px] font-semibold text-[var(--studio-black)] truncate leading-tight">
          {meta.title}
        </p>
        <p className="text-[10px] text-[var(--studio-muted)] truncate mt-0.5">{meta.subtitle}</p>
      </div>
      <button
        type="button"
        data-testid={`puck-quick-insert-${name}`}
        onPointerDown={(e) => e.stopPropagation()}
        onMouseDown={(e) => e.stopPropagation()}
        onClick={handleQuickAdd}
        title={`Ajouter ${meta.title}`}
        aria-label={`Ajouter ${meta.title}`}
        className="w-9 h-9 rounded-md border border-[var(--studio-border)] bg-[var(--studio-surface-subtle)] text-[var(--studio-text)] hover:bg-[var(--studio-primary)] hover:border-[var(--studio-primary)] hover:text-[var(--studio-white)] inline-flex items-center justify-center transition-colors shrink-0 cursor-pointer"
      >
        <Plus className="w-4 h-4" />
      </button>
    </div>
  );
};
