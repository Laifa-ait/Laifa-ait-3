// @vitest-environment jsdom
import React, { act } from "react";
import { createRoot, Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CustomPageSection } from "../../domains/seller/customPage.types";
import { apiPost, ApiError } from "../../lib/api";
import { useStudioUndoRedo } from "../../pages/Seller/StoreBuilder/hooks/useStudioUndoRedo";
import { useStudioPublishModalController } from "../../pages/Seller/StoreBuilder/hooks/useStudioPublishModalController";

const makeSection = (id: string, title: string): CustomPageSection => ({
  id, type: "brand_story", order: 0, isVisible: true, title,
  settings: { heading: title, bodyText: "Contenu" },
});

describe("Partie 13 — API, Undo/Redo, Sauvegarde & Publication", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => { root.unmount(); });
    container.remove();
    vi.restoreAllMocks();
  });

  it("api.ts preserves code & serverRevision on ApiError and does not retry non-proxy business 403", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({ error: "Accès refusé", code: "CONFLICT_NEWER_VERSION", serverRevision: 9 }),
        { status: 403, headers: { "content-type": "application/json" } }
      )
    );
    vi.stubGlobal("fetch", fetchMock);

    let caught: ApiError | null = null;
    try {
      await apiPost("/api/v1/seller/studio/layout/draft", { sections: [] });
    } catch (err: unknown) {
      caught = err as ApiError;
    }

    expect(caught).not.toBeNull();
    expect(caught?.status).toBe(403);
    expect(caught?.code).toBe("CONFLICT_NEWER_VERSION");
    expect(caught?.serverRevision).toBe(9);
    const draftCalls = fetchMock.mock.calls.filter(([url]) => String(url).includes("/studio/layout/draft"));
    expect(draftCalls).toHaveLength(1);
  });

  it("useStudioUndoRedo pushes previous state on rollback, handles rapid double undo, and guards SELECT/dialog", () => {
    const onChange = vi.fn();
    const apiRef: { current: ReturnType<typeof useStudioUndoRedo> | null } = { current: null };

    const Harness: React.FC = () => {
      apiRef.current = useStudioUndoRedo([makeSection("s1", "V1")], onChange);
      return null;
    };

    act(() => { root.render(<Harness />); });
    act(() => { apiRef.current?.pushState([makeSection("s1", "V2")], undefined, undefined, { forceNewStep: true }); });
    act(() => { apiRef.current?.setSectionsDirectly([makeSection("s1", "Rollback")], undefined, true, undefined, true); });
    expect(apiRef.current?.sections[0]?.title).toBe("Rollback");
    expect(apiRef.current?.canUndo).toBe(true);

    act(() => { apiRef.current?.undo(); apiRef.current?.undo(); });
    expect(apiRef.current?.sections[0]?.title).toBe("V1");

    const sel = document.createElement("select");
    document.body.appendChild(sel);
    sel.focus();
    act(() => {
      sel.dispatchEvent(new KeyboardEvent("keydown", { key: "y", code: "KeyY", ctrlKey: true, bubbles: true }));
    });
    expect(apiRef.current?.sections[0]?.title).toBe("V1");
    sel.remove();

    const dlg = document.createElement("div");
    dlg.setAttribute("role", "dialog");
    document.body.appendChild(dlg);
    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "y", code: "KeyY", ctrlKey: true, bubbles: true }));
    });
    expect(apiRef.current?.sections[0]?.title).toBe("V1");
    dlg.remove();
  });

  it("useStudioPublishModalController flags dirty statuses and blocks publish on conflict/offline", async () => {
    const onPublish = vi.fn().mockResolvedValue(true);
    const ctrlRef: { current: ReturnType<typeof useStudioPublishModalController> | null } = { current: null };

    const Harness: React.FC<{ saveStatus: "conflict" | "offline" }> = ({ saveStatus }) => {
      ctrlRef.current = useStudioPublishModalController({
        hasActiveSubscription: true, isPublishing: false, saveStatus,
        sections: [makeSection("s1", "Hero")], versionNumber: 2, onPublish,
      });
      return null;
    };

    act(() => { root.render(<Harness saveStatus="conflict" />); });
    act(() => { ctrlRef.current?.openPublishModal(); });
    expect(ctrlRef.current?.readinessReport).toBeDefined();
    await act(async () => { await ctrlRef.current?.handleConfirmPublish(); });
    expect(onPublish).not.toHaveBeenCalled();
    expect(ctrlRef.current?.modalPublishError).toBeTruthy();

    act(() => { root.render(<Harness saveStatus="offline" />); });
    await act(async () => { await ctrlRef.current?.handleConfirmPublish(); });
    expect(onPublish).not.toHaveBeenCalled();
    expect(ctrlRef.current?.modalPublishError).toMatch(/hors ligne/i);
  });
});
