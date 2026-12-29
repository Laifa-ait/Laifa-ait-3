import React from "react";
import { Plus } from "lucide-react";
import { toast } from "react-hot-toast";
import type { Overrides } from "@puckeditor/core";
import { useOlmartPuck, type OlmartPuckConfig } from "./puck.config";
import { PUCK_BLOCK_MINIATURES } from "./puckBlockMiniatures";
import { matchesBlockSearch, usePuckBlockFilter } from "./puckBlockFilterContext";
import { useStudioStore } from "../store/useStudioStore";

/**
 * Custom Puck drawer card supporting both drag-and-drop onto any zone and
 * 1-click insertion via an accessible `+` button (ideal for mobile & keyboard).
 */
export const OlmartDrawerItem: NonNullable<Overrides<OlmartPuckConfig>["drawerItem"]> = ({
  name,
  children,
}) => {
  const { query } = usePuckBlockFilter();
  const dispatch = useOlmartPuck((s) => s.dispatch);
  const contentLength = useOlmartPuck((s) =>
    Array.isArray(s.appState.data.content) ? s.appState.data.content.length : 0
  );
  const itemSelector = useOlmartPuck((s) => s.appState.ui.itemSelector);

  const meta = PUCK_BLOCK_MINIATURES[name];
  if (!meta) return <>{children}</>;
  if (query && !matchesBlockSearch([name, meta.title, meta.subtitle], query)) return <></>;

  const handleQuickAdd = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const insertAt =
      itemSelector?.zone === "root:default-zone" && typeof itemSelector.index === "number"
        ? Math.min(contentLength, itemSelector.index + 1)
        : contentLength;
    dispatch({
      type: "insert",
      componentType: name,
      destinationZone: "root:default-zone",
      destinationIndex: insertAt,
    });
    dispatch({
      type: "setUi",
      ui: {
        itemSelector: {
          zone: "root:default-zone",
          index: insertAt,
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
        className="w-7 h-7 rounded-md border border-[var(--studio-border)] bg-[var(--studio-surface-subtle)] text-[var(--studio-text)] hover:bg-[var(--studio-primary)] hover:border-[var(--studio-primary)] hover:text-[var(--studio-white)] inline-flex items-center justify-center transition-colors shrink-0 cursor-pointer"
      >
        <Plus className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};
