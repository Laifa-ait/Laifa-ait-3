import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "react-hot-toast";
import {
  STUDIO_V4_HOME_PAGE_ID,
  type OlmartCanonicalPuckDoc,
  type OlmartPageMeta,
} from "../../../../domains/seller/studioPageV4.types";
import { migratePuckV3ToV4 } from "../engine/puckSchemaV4";
import type { OlmartPuckData } from "../engine/puck.types";
import { studioV4Api } from "../services/studioV4Api";
import { useStudioPageDocument } from "./useStudioPageDocument";
import { useStudioHistory } from "./useStudioHistory";

export interface UseStudioV4WorkspaceControllerOptions {
  sellerId?: string;
  onSubscriptionRequired?: () => void;
}

/**
 * Coordinates Studio V4 canonical multi-page editing via `/api/v1/seller/studio/pages/*`.
 * Degrades cleanly to legacy V3 mode when `STUDIO_V4_CANONICAL_PAGES` is disabled
 * or unavailable so zero existing seller sessions or tests regress.
 */
export function useStudioV4WorkspaceController({
  sellerId,
  onSubscriptionRequired,
}: UseStudioV4WorkspaceControllerOptions) {
  const [canonicalEnabled, setCanonicalEnabled] = useState(false);
  const [bootstrapped, setBootstrapped] = useState(false);
  const [pages, setPages] = useState<OlmartPageMeta[]>([]);
  const [activePageId, setActivePageId] = useState<string>(STUDIO_V4_HOME_PAGE_ID);
  const [activePuckDoc, setActivePuckDoc] = useState<OlmartCanonicalPuckDoc | null>(null);
  const scheduleSaveRef = useRef<(doc: OlmartCanonicalPuckDoc) => void>(() => {});

  useEffect(() => {
    if (!sellerId) {
      setCanonicalEnabled(false);
      setBootstrapped(false);
      return;
    }
    let cancelled = false;
    studioV4Api
      .bootstrap()
      .then((res) => {
        if (cancelled || !res) return;
        setBootstrapped(true);
        if (!res.canonicalPagesEnabled) {
          setCanonicalEnabled(false);
          return;
        }
        setCanonicalEnabled(true);
        setPages(res.pages || []);
        const hasHome = (res.pages || []).some((p) => p.id === STUDIO_V4_HOME_PAGE_ID);
        setActivePageId(hasHome ? STUDIO_V4_HOME_PAGE_ID : res.pages?.[0]?.id || STUDIO_V4_HOME_PAGE_ID);
      })
      .catch(() => {
        if (!cancelled) {
          setCanonicalEnabled(false);
          setBootstrapped(true);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [sellerId]);

  const upsertPageMeta = useCallback((nextMeta: OlmartPageMeta) => {
    setPages((prev) => {
      const idx = prev.findIndex((p) => p.id === nextMeta.id);
      if (idx === -1) return [nextMeta, ...prev];
      const next = [...prev];
      next[idx] = nextMeta;
      return next;
    });
  }, []);

  const history = useStudioHistory(activePuckDoc, {
    enabled: canonicalEnabled,
    onRestore: (restoredDoc) => {
      setActivePuckDoc(restoredDoc);
      scheduleSaveRef.current(restoredDoc);
    },
  });

  const pageDoc = useStudioPageDocument({
    sellerId,
    pageId: activePageId,
    enabled: canonicalEnabled,
    onMetaUpdated: upsertPageMeta,
    onDocumentLoaded: (doc) => {
      setActivePuckDoc(doc);
      history.reset(doc, "Chargement de la page");
    },
    onSubscriptionRequired,
  });
  scheduleSaveRef.current = pageDoc.scheduleDraftSave;

  const { saveCheckpoint, flushDraft, saveStatus } = pageDoc;

  const handleCanvasPuckChange = useCallback(
    (nextData: OlmartPuckData) => {
      const canonical = migratePuckV3ToV4(nextData);
      setActivePuckDoc(canonical);
      history.push(canonical, "Édition visuelle");
      scheduleSaveRef.current(canonical);
    },
    [history]
  );

  const selectPage = useCallback(
    async (pageId: string) => {
      if (pageId === activePageId) return;
      if (canonicalEnabled && saveStatus === "unsaved") {
        await flushDraft(false);
      }
      setActivePageId(pageId);
    },
    [activePageId, canonicalEnabled, flushDraft, saveStatus]
  );

  const createPage = useCallback(
    async (title: string, slug: string): Promise<OlmartPageMeta | null> => {
      if (!canonicalEnabled) return null;
      try {
        const bundle = await studioV4Api.createPage({ title, slug });
        upsertPageMeta(bundle.meta);
        setActivePageId(bundle.meta.id);
        const initialDoc = bundle.draft?.puckData ?? null;
        setActivePuckDoc(initialDoc);
        history.reset(initialDoc, "Création de page");
        toast.success(`Page « ${bundle.meta.title} » créée`);
        return bundle.meta;
      } catch (err: unknown) {
        toast.error(err instanceof Error ? err.message : "Impossible de créer la page.");
        return null;
      }
    },
    [canonicalEnabled, history, upsertPageMeta]
  );

  useEffect(() => {
    if (!canonicalEnabled) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey) return;
      if (e.key.toLowerCase() !== "s") return;
      if (typeof document !== "undefined" && document.querySelector('[role="dialog"], [role="alertdialog"]')) {
        return;
      }
      e.preventDefault();
      void saveCheckpoint();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [canonicalEnabled, saveCheckpoint]);

  const activePageMeta = pages.find((p) => p.id === activePageId) ?? pageDoc.meta;

  return {
    bootstrapped,
    canonicalEnabled,
    pages,
    activePageId,
    activePageMeta,
    activePuckDoc,
    selectPage,
    createPage,
    handleCanvasPuckChange,
    pageDoc,
    history,
  };
}
