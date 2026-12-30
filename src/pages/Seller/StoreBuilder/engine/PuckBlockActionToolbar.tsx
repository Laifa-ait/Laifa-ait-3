import React from "react";
import { ArrowDown, ArrowUp, ClipboardPaste, Copy, CornerLeftUp, Eye, EyeOff, Lock, Paintbrush, Trash2, Unlock } from "lucide-react";
import { toast } from "react-hot-toast";
import { useOlmartPuck } from "./puck.config";
import type { ResponsiveVisibilityValue } from "./puck.types";
import {
  copyBlockStyle,
  isStyleCopyableBlockType,
  resolvePastedStylePatch,
  useCopiedBlockStyle,
} from "./adapters/atelierStyleClipboard";

interface MinimalZoneNode {
  props?: Record<string, unknown>;
}

interface MinimalZoneData {
  content?: MinimalZoneNode[];
  zones?: Record<string, MinimalZoneNode[]>;
}

function getNodeId(node: MinimalZoneNode | undefined): string {
  return typeof node?.props?.id === "string" ? node.props.id : "";
}

function findSlotInNodes(nodes: unknown, parentId: string, slotKey: string): MinimalZoneNode[] | null {
  if (!Array.isArray(nodes)) return null;
  for (const raw of nodes) {
    if (!raw || typeof raw !== "object") continue;
    const node = raw as MinimalZoneNode;
    if (getNodeId(node) === parentId && node.props && Array.isArray(node.props[slotKey])) {
      return node.props[slotKey] as MinimalZoneNode[];
    }
    if (node.props) {
      for (const val of Object.values(node.props)) {
        if (Array.isArray(val)) {
          const hit = findSlotInNodes(val, parentId, slotKey);
          if (hit) return hit;
        }
      }
    }
  }
  return null;
}

export function resolveZoneListForToolbar(data: MinimalZoneData, zone: string): MinimalZoneNode[] {
  if (zone === "root:default-zone") return data.content || [];
  if (data.zones && Array.isArray(data.zones[zone])) return data.zones[zone];
  const sep = zone.indexOf(":");
  if (sep > 0) {
    const parentId = zone.slice(0, sep);
    const slotKey = zone.slice(sep + 1);
    const nested = findSlotInNodes(data.content, parentId, slotKey);
    if (nested) return nested;
  }
  return [];
}

/**
 * Compact manipulation toolbar shown in the right inspector for any selected
 * structural or atomic block: move up/down, select parent, duplicate, copy/paste style, hide, lock, delete.
 */
export const PuckBlockActionToolbar: React.FC = () => {
  const selectedItem = useOlmartPuck((s) => s.selectedItem);
  const itemSelector = useOlmartPuck((s) => s.appState.ui.itemSelector);
  const puckData = useOlmartPuck((s) => s.appState.data);
  const getSelectorForId = useOlmartPuck((s) => s.getSelectorForId);
  const dispatch = useOlmartPuck((s) => s.dispatch);
  const copiedStyle = useCopiedBlockStyle();

  if (!selectedItem) return null;

  const itemId = typeof selectedItem.props?.id === "string" ? selectedItem.props.id : "";
  const zone = itemSelector?.zone || "root:default-zone";
  const zoneList = resolveZoneListForToolbar(puckData as MinimalZoneData, zone);
  const index =
    typeof itemSelector?.index === "number" && getNodeId(zoneList[itemSelector.index]) === itemId
      ? itemSelector.index
      : zoneList.findIndex((item) => getNodeId(item) === itemId);

  if (index < 0) return null;

  const rawProps = (selectedItem.props || {}) as Record<string, unknown>;
  const isLocked = Boolean(rawProps.isLocked);
  const vis = (rawProps.visibility || {}) as ResponsiveVisibilityValue;
  const isHiddenAll = Boolean(vis.hideOnDesktop && vis.hideOnTablet && vis.hideOnMobile);
  const isNested = zone !== "root:default-zone";
  const parentId = isNested ? zone.split(":")[0] : "";
  const prevLocked = index > 0 && Boolean(zoneList[index - 1]?.props?.isLocked);
  const nextLocked = index < zoneList.length - 1 && Boolean(zoneList[index + 1]?.props?.isLocked);
  const canMoveUp = index > 0 && !isLocked && !prevLocked;
  const canMoveDown = index < zoneList.length - 1 && !isLocked && !nextLocked;
  const canCopyStyle = isStyleCopyableBlockType(selectedItem.type);
  const pastePatch = canCopyStyle ? resolvePastedStylePatch(selectedItem.type, copiedStyle) : null;
  const canPasteStyle = Boolean(pastePatch && !isLocked);

  const handleMove = (delta: -1 | 1) => {
    const nextIdx = index + delta;
    if (isLocked || nextIdx < 0 || nextIdx >= zoneList.length) return;
    if (zoneList[nextIdx]?.props?.isLocked) return;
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

  const handleCopyStyle = () => {
    const snap = copyBlockStyle(selectedItem.type, rawProps);
    if (snap) toast.success(`Style copié (${Object.keys(snap.styles).length} propriétés)`);
  };

  const handlePasteStyle = () => {
    if (!pastePatch || isLocked) return;
    dispatch({
      type: "replace",
      destinationIndex: index,
      destinationZone: zone,
      data: {
        ...selectedItem,
        props: { ...selectedItem.props, ...pastePatch },
      },
    });
    toast.success("Style appliqué au bloc");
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
  const warnActive = "bg-amber-500/15 text-[var(--studio-amber)] border-amber-500/40";

  return (
    <div
      data-testid="puck-block-action-toolbar"
      className="px-3 py-2 border-b border-[var(--studio-border)] bg-[var(--studio-surface-subtle)] flex items-center gap-1 shrink-0"
    >
      {isNested && (
        <button type="button" data-testid="puck-action-select-parent" onClick={handleSelectParent} title="Sélectionner le bloc parent" aria-label="Sélectionner le bloc parent" className={btnBase}>
          <CornerLeftUp className="w-3.5 h-3.5" />
        </button>
      )}
      <button type="button" data-testid="puck-action-move-up" disabled={!canMoveUp} onClick={() => handleMove(-1)} title="Monter le bloc" aria-label="Monter le bloc" className={btnBase}>
        <ArrowUp className="w-3.5 h-3.5" />
      </button>
      <button type="button" data-testid="puck-action-move-down" disabled={!canMoveDown} onClick={() => handleMove(1)} title="Descendre le bloc" aria-label="Descendre le bloc" className={btnBase}>
        <ArrowDown className="w-3.5 h-3.5" />
      </button>
      <button type="button" data-testid="puck-action-duplicate" onClick={handleDuplicate} title="Dupliquer le bloc" aria-label="Dupliquer le bloc" className={btnBase}>
        <Copy className="w-3.5 h-3.5" />
      </button>
      {canCopyStyle && (
        <>
          <button type="button" data-testid="puck-action-copy-style" onClick={handleCopyStyle} title="Copier le style" aria-label="Copier le style" className={btnBase}>
            <Paintbrush className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            data-testid="puck-action-paste-style"
            disabled={!canPasteStyle}
            onClick={handlePasteStyle}
            title={isLocked ? "Déverrouillez pour coller le style" : canPasteStyle ? "Coller le style" : "Aucun style compatible copié"}
            aria-label="Coller le style"
            className={`${btnBase} ${canPasteStyle ? "text-[var(--studio-focus)] border-[var(--studio-focus)]" : ""}`}
          >
            <ClipboardPaste className="w-3.5 h-3.5" />
          </button>
        </>
      )}
      <button type="button" data-testid="puck-action-toggle-visibility" onClick={handleToggleHiddenAll} title={isHiddenAll ? "Afficher sur tous les écrans" : "Masquer sur tous les écrans"} aria-label={isHiddenAll ? "Afficher sur tous les écrans" : "Masquer sur tous les écrans"} className={`${btnBase} ${isHiddenAll ? warnActive : ""}`}>
        {isHiddenAll ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
      </button>
      <button type="button" data-testid="puck-action-toggle-lock" onClick={handleToggleLock} title={isLocked ? "Déverrouiller le bloc" : "Verrouiller le bloc"} aria-label={isLocked ? "Déverrouiller le bloc" : "Verrouiller le bloc"} className={`${btnBase} ${isLocked ? warnActive : ""}`}>
        {isLocked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
      </button>
      <button type="button" data-testid="puck-action-delete" disabled={isLocked} onClick={handleDelete} title={isLocked ? "Déverrouillez avant de supprimer" : "Supprimer le bloc"} aria-label="Supprimer le bloc" className="h-7 flex-1 min-w-0 inline-flex items-center justify-center rounded-md border border-[var(--studio-border)] bg-[var(--studio-surface-elevated)] text-[var(--studio-red)] hover:bg-rose-500/15 hover:border-rose-500/40 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer">
        <Trash2 className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};
