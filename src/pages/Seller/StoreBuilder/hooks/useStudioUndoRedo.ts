import { useState, useCallback, useEffect, useRef } from "react";
import { CustomPageSection, CustomPageTheme } from "../../../../domains/seller/customPage.types";
import { areStudioValuesEqual, fastDeepClone, saveStudioSessionHistory, StudioSessionSnapshot } from "./studioBackupStorage";
import { cloneChangedSections, isStructuralBoundary, resolveInitialStudioHistory } from "./studioUndoHelpers";

const MAX_HISTORY_STEPS = 20;
const COALESCE_WINDOW_MS = 500;
const SESSION_SAVE_DEBOUNCE_MS = 650;

export type StudioHistorySnapshot = StudioSessionSnapshot;

export interface StudioUndoRedoOptions {
  storageKey?: string;
  initialTheme?: CustomPageTheme;
  initialPuckData?: Record<string, unknown> | null;
  onThemeChange?: (newTheme: CustomPageTheme) => void;
  onPuckDataRestore?: (puckData: Record<string, unknown> | null) => void;
}

export function useStudioUndoRedo(
  initialSections: CustomPageSection[],
  onSectionsChange: (newSections: CustomPageSection[]) => void,
  options?: StudioUndoRedoOptions
) {
  const storageKey = options?.storageKey;
  const onThemeChange = options?.onThemeChange;
  const onPuckDataRestore = options?.onPuckDataRestore;

  const initialHistoryRef = useRef<ReturnType<typeof resolveInitialStudioHistory> | null>(null);
  if (initialHistoryRef.current === null) {
    initialHistoryRef.current = resolveInitialStudioHistory(
      storageKey,
      MAX_HISTORY_STEPS,
      initialSections,
      options?.initialTheme,
      options?.initialPuckData
    );
  }

  const [past, setPast] = useState<StudioHistorySnapshot[]>(() => initialHistoryRef.current!.past);
  const [present, setPresent] = useState<StudioHistorySnapshot>(() => initialHistoryRef.current!.present);
  const [future, setFuture] = useState<StudioHistorySnapshot[]>(() => initialHistoryRef.current!.future);

  const presentRef = useRef<StudioHistorySnapshot>(present);
  const latestHistoryRef = useRef({ storageKey, past, present, future, dirty: false });
  const sessionSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isFirstRenderRef = useRef(true);

  useEffect(() => { presentRef.current = present; }, [present]);
  useEffect(() => {
    latestHistoryRef.current = { storageKey, past, present, future, dirty: latestHistoryRef.current.dirty };
  }, [storageKey, past, present, future]);

  const flushSessionHistory = useCallback(() => {
    if (sessionSaveTimerRef.current) {
      clearTimeout(sessionSaveTimerRef.current);
      sessionSaveTimerRef.current = null;
    }
    if (!latestHistoryRef.current.dirty) return;
    const { storageKey: key, past: p, present: cur, future: f } = latestHistoryRef.current;
    latestHistoryRef.current.dirty = false;
    saveStudioSessionHistory(key, p, cur, f);
  }, []);

  useEffect(() => {
    if (!storageKey) return;
    if (isFirstRenderRef.current) { isFirstRenderRef.current = false; return; }
    latestHistoryRef.current = { storageKey, past, present, future, dirty: true };
    if (sessionSaveTimerRef.current) clearTimeout(sessionSaveTimerRef.current);
    sessionSaveTimerRef.current = setTimeout(() => {
      sessionSaveTimerRef.current = null;
      flushSessionHistory();
    }, SESSION_SAVE_DEBOUNCE_MS);
  }, [storageKey, past, present, future, flushSessionHistory]);

  useEffect(() => {
    const onUnload = () => flushSessionHistory();
    window.addEventListener("pagehide", onUnload);
    window.addEventListener("beforeunload", onUnload);
    return () => {
      window.removeEventListener("pagehide", onUnload);
      window.removeEventListener("beforeunload", onUnload);
      flushSessionHistory();
    };
  }, [flushSessionHistory]);

  const lastPushTimeRef = useRef<number>(0);
  const lastActionLabelRef = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (initialSections.length > 0 && present.sections.length === 0 && past.length === 0) {
      const nextSnap: StudioHistorySnapshot = {
        sections: fastDeepClone(initialSections),
        theme: options?.initialTheme ? fastDeepClone(options.initialTheme) : presentRef.current.theme,
        puckData: options?.initialPuckData ? fastDeepClone(options.initialPuckData) : presentRef.current.puckData,
        actionLabel: "Chargement de la vitrine",
        timestamp: Date.now(),
      };
      presentRef.current = nextSnap;
      setPresent(nextSnap);
    }
  }, [initialSections, options?.initialTheme, options?.initialPuckData, present.sections.length, past.length]);

  const canUndo = past.length > 0;
  const canRedo = future.length > 0;

  const pushState = useCallback(
    (
      newSections: CustomPageSection[],
      nextTheme?: CustomPageTheme,
      actionLabel = "Modification",
      nextPuckData?: Record<string, unknown> | null
    ) => {
      const currentPresent = presentRef.current;
      const resolvedTheme = nextTheme !== undefined ? nextTheme : currentPresent.theme;
      const resolvedPuckData = nextPuckData !== undefined ? nextPuckData : currentPresent.puckData;

      const sectionsChanged = !areStudioValuesEqual(currentPresent.sections, newSections);
      const themeChanged = !areStudioValuesEqual(currentPresent.theme, resolvedTheme);
      const puckChanged = nextPuckData !== undefined && !areStudioValuesEqual(currentPresent.puckData, resolvedPuckData);
      if (!sectionsChanged && !themeChanged && !puckChanged) return;

      const now = Date.now();
      const nextSnap: StudioHistorySnapshot = {
        sections: sectionsChanged ? cloneChangedSections(currentPresent.sections, newSections) : currentPresent.sections,
        theme: themeChanged ? (resolvedTheme ? fastDeepClone(resolvedTheme) : undefined) : currentPresent.theme,
        puckData: puckChanged ? (resolvedPuckData ? fastDeepClone(resolvedPuckData) : null) : currentPresent.puckData,
        actionLabel,
        timestamp: now,
      };

      const structural = isStructuralBoundary(actionLabel, currentPresent.sections, nextSnap.sections);
      const isRapidCoalesce =
        !structural && now - lastPushTimeRef.current < COALESCE_WINDOW_MS && lastActionLabelRef.current === actionLabel;

      lastPushTimeRef.current = now;
      lastActionLabelRef.current = actionLabel;
      presentRef.current = nextSnap;
      setPresent(nextSnap);

      if (!isRapidCoalesce) {
        const nextPast = [...latestHistoryRef.current.past, currentPresent].slice(-MAX_HISTORY_STEPS);
        latestHistoryRef.current.past = nextPast;
        setPast(nextPast);
      }
      latestHistoryRef.current.future = [];
      setFuture([]);
      if (sectionsChanged || puckChanged) onSectionsChange(nextSnap.sections);
    },
    [onSectionsChange]
  );

  const pushThemeState = useCallback(
    (newTheme: CustomPageTheme, actionLabel = "Thème & Couleurs") => {
      pushState(presentRef.current.sections, newTheme, actionLabel);
    },
    [pushState]
  );

  const undo = useCallback(() => {
    const currentPast = latestHistoryRef.current.past;
    if (currentPast.length === 0) return;
    const previous = currentPast[currentPast.length - 1];
    const currentPresent = presentRef.current;
    const sectionsDiff = !areStudioValuesEqual(currentPresent.sections, previous.sections);
    const themeDiff = !areStudioValuesEqual(currentPresent.theme, previous.theme);
    const puckDiff = !areStudioValuesEqual(currentPresent.puckData, previous.puckData);

    const nextPast = currentPast.slice(0, currentPast.length - 1);
    const nextFuture = [currentPresent, ...latestHistoryRef.current.future].slice(0, MAX_HISTORY_STEPS);
    presentRef.current = previous;
    latestHistoryRef.current.past = nextPast;
    latestHistoryRef.current.present = previous;
    latestHistoryRef.current.future = nextFuture;
    setPast(nextPast);
    setFuture(nextFuture);
    setPresent(previous);

    if (puckDiff && onPuckDataRestore) onPuckDataRestore(previous.puckData ? fastDeepClone(previous.puckData) : null);
    if (sectionsDiff || puckDiff) onSectionsChange(previous.sections);
    if (themeDiff && previous.theme && onThemeChange) onThemeChange(fastDeepClone(previous.theme));
  }, [onSectionsChange, onThemeChange, onPuckDataRestore]);

  const redo = useCallback(() => {
    const currentFuture = latestHistoryRef.current.future;
    if (currentFuture.length === 0) return;
    const next = currentFuture[0];
    const currentPresent = presentRef.current;
    const sectionsDiff = !areStudioValuesEqual(currentPresent.sections, next.sections);
    const themeDiff = !areStudioValuesEqual(currentPresent.theme, next.theme);
    const puckDiff = !areStudioValuesEqual(currentPresent.puckData, next.puckData);

    const nextPast = [...latestHistoryRef.current.past, currentPresent].slice(-MAX_HISTORY_STEPS);
    const nextFuture = currentFuture.slice(1);
    presentRef.current = next;
    latestHistoryRef.current.past = nextPast;
    latestHistoryRef.current.present = next;
    latestHistoryRef.current.future = nextFuture;
    setPast(nextPast);
    setPresent(next);
    setFuture(nextFuture);

    if (puckDiff && onPuckDataRestore) onPuckDataRestore(next.puckData ? fastDeepClone(next.puckData) : null);
    if (sectionsDiff || puckDiff) onSectionsChange(next.sections);
    if (themeDiff && next.theme && onThemeChange) onThemeChange(fastDeepClone(next.theme));
  }, [onSectionsChange, onThemeChange, onPuckDataRestore]);

  const resetHistory = useCallback((s: CustomPageSection[], theme?: CustomPageTheme, label = "Restauration", puck?: Record<string, unknown> | null) => {
    if (sessionSaveTimerRef.current) { clearTimeout(sessionSaveTimerRef.current); sessionSaveTimerRef.current = null; }
    latestHistoryRef.current.dirty = false;
    const nextSnap: StudioHistorySnapshot = {
      sections: fastDeepClone(s),
      theme: theme ? fastDeepClone(theme) : presentRef.current.theme,
      puckData: puck !== undefined ? (puck ? fastDeepClone(puck) : null) : presentRef.current.puckData,
      actionLabel: label, timestamp: Date.now(),
    };
    presentRef.current = nextSnap;
    latestHistoryRef.current.past = [];
    latestHistoryRef.current.present = nextSnap;
    latestHistoryRef.current.future = [];
    lastPushTimeRef.current = 0; lastActionLabelRef.current = undefined;
    setPast([]); setFuture([]); setPresent(nextSnap);
    saveStudioSessionHistory(storageKey, [], nextSnap, []);
  }, [storageKey]);

  const setSectionsDirectly = useCallback((s: CustomPageSection[], theme?: CustomPageTheme, preserveHistory = false, puck?: Record<string, unknown> | null, pushPreviousToPast = false) => {
    const previousPresent = presentRef.current;
    const nextSnap: StudioHistorySnapshot = {
      sections: fastDeepClone(s),
      theme: theme ? fastDeepClone(theme) : previousPresent.theme,
      puckData: puck !== undefined ? (puck ? fastDeepClone(puck) : null) : previousPresent.puckData,
      actionLabel: pushPreviousToPast ? "Restauration de version" : "Synchronisation", timestamp: Date.now(),
    };
    presentRef.current = nextSnap;
    latestHistoryRef.current.present = nextSnap;
    lastPushTimeRef.current = 0; lastActionLabelRef.current = undefined;
    if (!preserveHistory) {
      if (sessionSaveTimerRef.current) { clearTimeout(sessionSaveTimerRef.current); sessionSaveTimerRef.current = null; }
      latestHistoryRef.current.dirty = false;
      latestHistoryRef.current.past = [];
      latestHistoryRef.current.future = [];
      setPast([]); setFuture([]);
      saveStudioSessionHistory(storageKey, [], nextSnap, []);
    } else if (pushPreviousToPast) {
      const nextPast = [...latestHistoryRef.current.past, previousPresent].slice(-MAX_HISTORY_STEPS);
      latestHistoryRef.current.past = nextPast;
      latestHistoryRef.current.future = [];
      latestHistoryRef.current.dirty = true;
      setPast(nextPast);
      setFuture([]);
    }
    setPresent(nextSnap);
  }, [storageKey]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable)) return;
      if (typeof document !== "undefined" && document.querySelector('[role="dialog"], [role="alertdialog"]')) return;
      const isZ = e.code === "KeyZ" || e.key.toLowerCase() === "z";
      const isY = e.code === "KeyY" || e.key.toLowerCase() === "y";
      if (isZ && !e.shiftKey) { e.preventDefault(); undo(); }
      else if (isY || (isZ && e.shiftKey)) { e.preventDefault(); redo(); }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [undo, redo]);

  return {
    sections: present.sections, theme: present.theme, puckData: present.puckData, currentActionLabel: present.actionLabel,
    setSectionsDirectly, resetHistory, pushState, pushThemeState, undo, redo, canUndo, canRedo,
    historyDepth: past.length, futureDepth: future.length,
  };
}
