import React, { useEffect, useRef } from "react";
import {
  Copy, Trash2, Eye, EyeOff, Lock, Unlock, ArrowUp, ArrowDown,
  Paintbrush, ClipboardPaste, SlidersHorizontal,
} from "lucide-react";
import type { CustomPageSection } from "../../../../../domains/seller/customPage.types";

interface CanvasContextMenuProps {
  section: CustomPageSection | null;
  position: { x: number; y: number } | null;
  hasCopiedStyles: boolean;
  onClose: () => void;
  onEdit: (id: string) => void;
  onDuplicate?: (id: string) => void;
  onCopyStyle: (sec: CustomPageSection) => void;
  onPasteStyle: (id: string) => void;
  onMoveUp: (id: string) => void;
  onMoveDown: (id: string) => void;
  onToggleVisibility: (id: string) => void;
  onToggleLock: (id: string) => void;
  onDelete: (id: string) => void;
  canMoveUp: boolean;
  canMoveDown: boolean;
}

const MENU_WIDTH = 224;
const MENU_HEIGHT = 328;

export const CanvasContextMenu: React.FC<CanvasContextMenuProps> = ({
  section, position, hasCopiedStyles, onClose, onEdit, onDuplicate,
  onCopyStyle, onPasteStyle, onMoveUp, onMoveDown, onToggleVisibility,
  onToggleLock, onDelete, canMoveUp, canMoveDown,
}) => {
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!position || !section) return;
    menuRef.current?.querySelector<HTMLButtonElement>("button:not(:disabled)")?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
      const items = Array.from(menuRef.current?.querySelectorAll<HTMLButtonElement>("button:not(:disabled)") || []);
      if (items.length === 0) return;
      e.preventDefault();
      const idx = items.indexOf(document.activeElement as HTMLButtonElement);
      const nextIdx = e.key === "ArrowDown" ? (idx + 1) % items.length : (idx - 1 + items.length) % items.length;
      items[nextIdx]?.focus();
    };
    const handlePointerDown = (e: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("pointerdown", handlePointerDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [onClose, position, section]);

  if (!position || !section) return null;

  const isLocked = Boolean((section.settings as unknown as Record<string, unknown> | undefined)?.isLocked);
  const vw = typeof window !== "undefined" ? window.innerWidth : 1280;
  const vh = typeof window !== "undefined" ? window.innerHeight : 800;
  const left = Math.max(8, Math.min(position.x, vw - MENU_WIDTH - 8));
  const top = Math.max(8, Math.min(position.y, vh - MENU_HEIGHT - 8));

  const itemCls =
    "w-full px-2.5 py-1.5 rounded-md text-start text-[12px] font-medium text-[var(--studio-text)] hover:bg-[var(--studio-surface-hover)] hover:text-[var(--studio-black)] focus:bg-[var(--studio-highlight-soft)] focus:outline-none flex items-center justify-between gap-3 cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed";

  const runAndClose = (fn: () => void) => {
    fn();
    onClose();
  };

  return (
    <div
      ref={menuRef}
      role="menu"
      aria-label={`Actions pour ${section.title || section.type}`}
      data-testid="studio-context-menu"
      style={{ position: "fixed", left: `${left}px`, top: `${top}px`, width: `${MENU_WIDTH}px` }}
      className="z-50 studio-chrome-popover rounded-xl p-1.5 select-none space-y-0.5"
      onContextMenu={(e) => e.preventDefault()}
    >
      <div className="px-2.5 py-1 text-[10.5px] font-semibold text-[var(--studio-muted)] truncate border-b border-[var(--studio-border)] mb-1">
        {section.title || section.type}
      </div>

      <button type="button" role="menuitem" className={itemCls} onClick={() => runAndClose(() => onEdit(section.id))}>
        <span className="flex items-center gap-2"><SlidersHorizontal className="w-3.5 h-3.5" />Modifier</span>
      </button>

      {onDuplicate && (
        <button type="button" role="menuitem" className={itemCls} onClick={() => runAndClose(() => onDuplicate(section.id))}>
          <span className="flex items-center gap-2"><Copy className="w-3.5 h-3.5" />Dupliquer</span>
          <kbd className="text-[10px] font-mono text-[var(--studio-muted)]">Ctrl+D</kbd>
        </button>
      )}

      <div className="my-1 border-t border-[var(--studio-border)]" role="separator" />

      <button type="button" role="menuitem" className={itemCls} onClick={() => runAndClose(() => onCopyStyle(section))}>
        <span className="flex items-center gap-2"><Paintbrush className="w-3.5 h-3.5" />Copier le style</span>
        <kbd className="text-[10px] font-mono text-[var(--studio-muted)]">Ctrl+Alt+C</kbd>
      </button>
      <button type="button" role="menuitem" disabled={!hasCopiedStyles || isLocked} className={itemCls} onClick={() => runAndClose(() => onPasteStyle(section.id))}>
        <span className="flex items-center gap-2"><ClipboardPaste className="w-3.5 h-3.5" />Coller le style</span>
        <kbd className="text-[10px] font-mono text-[var(--studio-muted)]">Ctrl+Alt+V</kbd>
      </button>

      <div className="my-1 border-t border-[var(--studio-border)]" role="separator" />

      <button type="button" role="menuitem" disabled={!canMoveUp || isLocked} className={itemCls} onClick={() => runAndClose(() => onMoveUp(section.id))}>
        <span className="flex items-center gap-2"><ArrowUp className="w-3.5 h-3.5" />Monter</span>
      </button>
      <button type="button" role="menuitem" disabled={!canMoveDown || isLocked} className={itemCls} onClick={() => runAndClose(() => onMoveDown(section.id))}>
        <span className="flex items-center gap-2"><ArrowDown className="w-3.5 h-3.5" />Descendre</span>
      </button>
      <button type="button" role="menuitem" className={itemCls} onClick={() => runAndClose(() => onToggleVisibility(section.id))}>
        <span className="flex items-center gap-2">
          {section.isVisible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
          {section.isVisible ? "Masquer" : "Afficher"}
        </span>
      </button>
      <button type="button" role="menuitem" className={itemCls} onClick={() => runAndClose(() => onToggleLock(section.id))}>
        <span className="flex items-center gap-2">
          {isLocked ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
          {isLocked ? "Déverrouiller" : "Verrouiller"}
        </span>
      </button>

      <div className="my-1 border-t border-[var(--studio-border)]" role="separator" />

      <button
        type="button"
        role="menuitem"
        disabled={isLocked}
        className="w-full px-2.5 py-1.5 rounded-md text-start text-[12px] font-medium text-[var(--studio-red)] hover:bg-rose-500/10 focus:bg-rose-500/10 focus:outline-none flex items-center justify-between gap-3 cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
        onClick={() => runAndClose(() => onDelete(section.id))}
      >
        <span className="flex items-center gap-2"><Trash2 className="w-3.5 h-3.5" />Supprimer</span>
        <kbd className="text-[10px] font-mono opacity-75">Suppr</kbd>
      </button>
    </div>
  );
};
