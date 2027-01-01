import { useCallback, useEffect, useRef, useState } from "react";
import type { OlmartCanonicalPuckDoc } from "../../../../domains/seller/studioPageV4.types";
import { areStudioValuesEqual, fastDeepClone } from "./studioBackupStorage";

const MAX_HISTORY_STEPS = 25;
const COALESCE_WINDOW_MS = 500;

export interface StudioHistoryEntry {
  doc: OlmartCanonicalPuckDoc;
  label: string;
  timestamp: number;
}

export interface UseStudioHistoryOptions {
  enabled?: boolean;
  onRestore?: (doc: OlmartCanonicalPuckDoc) => void;
}

/**
 * Single canonical Undo/Redo stack backed purely by OlmartCanonicalPuckDoc V4
 * (eliminating dual sections[] + puckData snapshot drift).
 */
export function useStudioHistory(
  initialDoc: OlmartCanonicalPuckDoc | null,
  options?: UseStudioHistoryOptions
) {
  const enabled = options?.enabled ?? true;
  const onRestoreRef = useRef(options?.onRestore);
  onRestoreRef.current = options?.onRestore;

  const [past, setPast] = useState<StudioHistoryEntry[]>([]);
  const [present, setPresent] = useState<StudioHistoryEntry | null>(() =>
    initialDoc ? { doc: fastDeepClone(initialDoc), label: "Initialisation", timestamp: Date.now() } : null
  );
  const [future, setFuture] = useState<StudioHistoryEntry[]>([]);

  const pastRef = useRef(past);
  const presentRef = useRef(present);
  const futureRef = useRef(future);
  const lastPushRef = useRef<{ time: number; label: string }>({ time: 0, label: "" });

  pastRef.current = past;
  presentRef.current = present;
  futureRef.current = future;

  const reset = useCallback((doc: OlmartCanonicalPuckDoc | null, label = "Chargement") => {
    const entry = doc ? { doc: fastDeepClone(doc), label, timestamp: Date.now() } : null;
    pastRef.current = [];
    presentRef.current = entry;
    futureRef.current = [];
    lastPushRef.current = { time: 0, label: "" };
    setPast([]);
    setPresent(entry);
    setFuture([]);
  }, []);

  const push = useCallback((nextDoc: OlmartCanonicalPuckDoc, label = "Modification") => {
    const current = presentRef.current;
    if (current && areStudioValuesEqual(current.doc, nextDoc)) return;
    const now = Date.now();
    const shouldCoalesce =
      Boolean(current) &&
      now - lastPushRef.current.time < COALESCE_WINDOW_MS &&
      lastPushRef.current.label === label;
    lastPushRef.current = { time: now, label };

    const nextEntry: StudioHistoryEntry = {
      doc: fastDeepClone(nextDoc),
      label,
      timestamp: now,
    };
    if (current && !shouldCoalesce) {
      const nextPast = [...pastRef.current, current].slice(-MAX_HISTORY_STEPS);
      pastRef.current = nextPast;
      setPast(nextPast);
    }
    presentRef.current = nextEntry;
    futureRef.current = [];
    setPresent(nextEntry);
    setFuture([]);
  }, []);

  const undo = useCallback(() => {
    if (pastRef.current.length === 0) return null;
    const previous = pastRef.current[pastRef.current.length - 1];
    const current = presentRef.current;
    const nextPast = pastRef.current.slice(0, -1);
    const nextFuture = current ? [current, ...futureRef.current].slice(0, MAX_HISTORY_STEPS) : futureRef.current;
    pastRef.current = nextPast;
    presentRef.current = previous;
    futureRef.current = nextFuture;
    setPast(nextPast);
    setPresent(previous);
    setFuture(nextFuture);
    const cloned = fastDeepClone(previous.doc);
    onRestoreRef.current?.(cloned);
    return cloned;
  }, []);

  const redo = useCallback(() => {
    if (futureRef.current.length === 0) return null;
    const next = futureRef.current[0];
    const current = presentRef.current;
    const nextPast = current ? [...pastRef.current, current].slice(-MAX_HISTORY_STEPS) : pastRef.current;
    const nextFuture = futureRef.current.slice(1);
    pastRef.current = nextPast;
    presentRef.current = next;
    futureRef.current = nextFuture;
    setPast(nextPast);
    setPresent(next);
    setFuture(nextFuture);
    const cloned = fastDeepClone(next.doc);
    onRestoreRef.current?.(cloned);
    return cloned;
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (typeof document !== "undefined" && document.querySelector('[role="dialog"], [role="alertdialog"]')) {
        return;
      }
      const key = e.key.toLowerCase();
      if (key === "z" && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if (key === "y" || (key === "z" && e.shiftKey)) {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [enabled, undo, redo]);

  return {
    currentDoc: present?.doc ?? null,
    currentLabel: present?.label ?? "",
    canUndo: past.length > 0,
    canRedo: future.length > 0,
    historyDepth: past.length,
    futureDepth: future.length,
    push,
    undo,
    redo,
    reset,
  };
}
