import React from "react";
import { ArrowDown, ArrowUp, Copy, CornerLeftUp, Eye, EyeOff, Lock, Trash2, Unlock } from "lucide-react";
import { useOlmartPuck } from "./puck.config";
import type { ResponsiveVisibilityValue } from "./puck.types";

function getZoneList(
  data: { content?: Array<{ props?: { id?: string } }>; zones?: Record<string, Array<{ props?: { id?: string } }>> },
  zone: string
) {
  return zone === "root:default-zone" ? data.content || [] : data.zones?.[zone] || [];
}

/**
 * Compact manipulation toolbar shown in the right inspector for any selected
 * structural or atomic block: move up/down, select parent, duplicate, hide, lock, delete.
 */
export const PuckBlockActionToolbar: React.FC = () => {
  const selectedItem = useOlmartPuck((s) => s.selectedItem);
  const itemSelector = useOlmartPuck((s) => s.appState.ui.itemSelector);
  const puckData = useOlmartPuck((s) => s.appState.data);
  const getSelectorForId = useOlmartPuck((s) => s.getSelectorForId);
  const dispatch = useOlmartPuck((s) => s.dispatch);

  if (!selectedItem) return null;

  const itemId = typeof selectedItem.props?.id === "string" ? selectedItem.props.id : "";
  const zone = itemSelector?.zone || "root:default-zone";
  const typedData = puckData as {
    content?: Array<{ props?: { id?: string } }>;
    zones?: Record<string, Array<{ props?: { id?: string } }>>;
  };
  const zoneList = getZoneList(typedData, zone);
  const index =
    typeof itemSelector?.index === "number" && zoneList[itemSelector.index]?.props?.id === itemId
      ? itemSelector.index
      : zoneList.findIndex((item) => item?.props?.id === itemId);

  if (index < 0) return null;

  const rawProps = (selectedItem.props || {}) as Record<string, unknown>;
  const isLocked = Boolean(rawProps.isLocked);
  const vis = (rawProps.visibility || {}) as ResponsiveVisibilityValue;
  const isHiddenAll = Boolean(vis.hideOnDesktop && vis.hideOnTablet && vis.hideOnMobile);
  const isNested = zone !== "root:default-zone";
  const parentId = isNested ? zone.split(":")[0] : "";
  const canMoveUp = index > 0 && !isLocked;
  const canMoveDown = index < zoneList.length - 1 && !isLocked;

  const handleMove = (delta: -1 | 1) => {
    const nextIdx = index + delta;
    if (nextIdx < 0 || nextIdx >= zoneList.length) return;
    dispatch({
      type: "move",
      sourceIndex: index,
      sourceZone: zone,
      destinationIndex: nextIdx,
      destinationZone: zone,
    });
    dispatch({ type: "setUi", ui: { itemSelector: { zone, index: nextIdx } } });
  };

  const handleSelectParent = () => {
    if (!parentId) return;
    const parentSelector = getSelectorForId(parentId);
    if (parentSelector) {
      dispatch({ type: "setUi", ui: { itemSelector: parentSelector } });
    }
  };

  const handleDuplicate = () => {
    dispatch({ type: "duplicate", sourceIndex: index, sourceZone: zone });
    dispatch({ type: "setUi", ui: { itemSelector: { zone, index: index + 1 } } });
  };

  const handleToggleHiddenAll = () => {
    const nextVisibility: ResponsiveVisibilityValue = isHiddenAll
      ? { ...vis, hideOnDesktop: false, hideOnTablet: false, hideOnMobile: false }
      : { ...vis, hideOnDesktop: true, hideOnTablet: true, hideOnMobile: true };
    dispatch({
      type: "replace",
      destinationIndex: index,
      destinationZone: zone,
      data: {
        ...selectedItem,
        props: { ...selectedItem.props, visibility: nextVisibility },
      },
    });
  };

  const handleToggleLock = () => {
    dispatch({
      type: "replace",
      destinationIndex: index,
      destinationZone: zone,
      data: {
        ...selectedItem,
        props: { ...selectedItem.props, isLocked: !isLocked },
      },
    });
  };

  const handleDelete = () => {
    if (isLocked) return;
    dispatch({ type: "remove", index, zone });
    dispatch({ type: "setUi", ui: { itemSelector: null } });
  };

  const btnBase =
    "h-7 flex-1 min-w-0 inline-flex items-center justify-center rounded-md border border-[var(--studio-border)] bg-[var(--studio-surface-elevated)] text-[var(--studio-text)] hover:bg-[var(--studio-surface-hover)] hover:text-[var(--studio-black)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer";

  return (
    <div
      data-testid="puck-block-action-toolbar"
      className="px-3 py-2 border-b border-[var(--studio-border)] bg-[var(--studio-surface-subtle)] flex items-center gap-1 shrink-0"
    >
      {isNested && (
        <button
          type="button"
          data-testid="puck-action-select-parent"
          onClick={handleSelectParent}
          title="Sélectionner le bloc parent"
          aria-label="Sélectionner le bloc parent"
          className={btnBase}
        >
          <CornerLeftUp className="w-3.5 h-3.5" />
        </button>
      )}
      <button
        type="button"
        data-testid="puck-action-move-up"
        disabled={!canMoveUp}
        onClick={() => handleMove(-1)}
        title="Monter le bloc"
        aria-label="Monter le bloc"
        className={btnBase}
      >
        <ArrowUp className="w-3.5 h-3.5" />
      </button>
      <button
        type="button"
        data-testid="puck-action-move-down"
        disabled={!canMoveDown}
        onClick={() => handleMove(1)}
        title="Descendre le bloc"
        aria-label="Descendre le bloc"
        className={btnBase}
      >
        <ArrowDown className="w-3.5 h-3.5" />
      </button>
      <button
        type="button"
        data-testid="puck-action-duplicate"
        onClick={handleDuplicate}
        title="Dupliquer le bloc"
        aria-label="Dupliquer le bloc"
        className={btnBase}
      >
        <Copy className="w-3.5 h-3.5" />
      </button>
      <button
        type="button"
        data-testid="puck-action-toggle-visibility"
        onClick={handleToggleHiddenAll}
        title={isHiddenAll ? "Afficher sur tous les écrans" : "Masquer sur tous les écrans"}
        aria-label={isHiddenAll ? "Afficher sur tous les écrans" : "Masquer sur tous les écrans"}
        className={`${btnBase} ${isHiddenAll ? "text-amber-600 border-amber-300 bg-amber-50/70" : ""}`}
      >
        {isHiddenAll ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
      </button>
      <button
        type="button"
        data-testid="puck-action-toggle-lock"
        onClick={handleToggleLock}
        title={isLocked ? "Déverrouiller le bloc" : "Verrouiller le bloc"}
        aria-label={isLocked ? "Déverrouiller le bloc" : "Verrouiller le bloc"}
        className={`${btnBase} ${isLocked ? "text-amber-600 border-amber-300 bg-amber-50/70" : ""}`}
      >
        {isLocked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
      </button>
      <button
        type="button"
        data-testid="puck-action-delete"
        disabled={isLocked}
        onClick={handleDelete}
        title={isLocked ? "Déverrouillez avant de supprimer" : "Supprimer le bloc"}
        aria-label="Supprimer le bloc"
        className="h-7 flex-1 min-w-0 inline-flex items-center justify-center rounded-md border border-[var(--studio-border)] bg-[var(--studio-surface-elevated)] text-rose-600 hover:bg-rose-50 hover:border-rose-300 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};
