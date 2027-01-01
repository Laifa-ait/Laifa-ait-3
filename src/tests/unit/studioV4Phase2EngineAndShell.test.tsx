// @vitest-environment jsdom
import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";

const { apiGetMock, apiPostMock, apiPutMock, apiDeleteMock } = vi.hoisted(() => ({
  apiGetMock: vi.fn(),
  apiPostMock: vi.fn(),
  apiPutMock: vi.fn(),
  apiDeleteMock: vi.fn(),
}));

vi.mock("../../lib/api", () => ({
  apiGet: (...args: unknown[]) => apiGetMock(...args),
  apiPost: (...args: unknown[]) => apiPostMock(...args),
  apiPut: (...args: unknown[]) => apiPutMock(...args),
  apiDelete: (...args: unknown[]) => apiDeleteMock(...args),
}));

vi.mock("react-hot-toast", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

import { findNodeSlotLocation, resolveSlotNodeList } from "../../pages/Seller/StoreBuilder/engine/puckSlotTree";
import { isValidOlmartPuckDataStructure } from "../../pages/Seller/StoreBuilder/engine/puckStructureGuard";
import { studioV4Api } from "../../pages/Seller/StoreBuilder/services/studioV4Api";
import { useStudioHistory } from "../../pages/Seller/StoreBuilder/hooks/useStudioHistory";
import { useStudioPageDocument } from "../../pages/Seller/StoreBuilder/hooks/useStudioPageDocument";
import { readV4LocalBackup } from "../../pages/Seller/StoreBuilder/hooks/studioV4Backup";
import { StudioV4PageSwitcher } from "../../pages/Seller/StoreBuilder/components/studio/StudioV4PageSwitcher";
import type { OlmartCanonicalPuckDoc, OlmartPageMeta } from "../../domains/seller/studioPageV4.types";

const makeDoc = (text: string): OlmartCanonicalPuckDoc => ({
  root: { props: { title: "Boutique Test", schemaVersion: 4 } },
  content: [{ type: "AtomHeading", props: { id: "h1", text } }],
});

const HOME_META: OlmartPageMeta = {
  id: "home", sellerId: "s1", slug: "home", title: "Accueil", kind: "home", status: "published",
  draftRevision: 2, publishedVersion: 1, hasContent: true, nodeCount: 1,
  createdAt: "2027-01-01T00:00:00.000Z", updatedAt: "2027-01-01T00:00:00.000Z",
};

const flushPromises = () => new Promise((resolve) => setTimeout(resolve, 10));

function setInputValue(input: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
  setter?.call(input, value);
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.dispatchEvent(new Event("change", { bubbles: true }));
}

describe("Studio Olmart V4 — Phase 2 (Slot Tree, API V4, Historique, Sauvegarde Unifiée & Lazy Public)", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  function mountHook<T>(useHookFn: () => T): { current: T } {
    const holder = { current: undefined as unknown as T };
    const Probe: React.FC = () => {
      holder.current = useHookFn();
      return null;
    };
    act(() => root.render(<Probe />));
    return holder;
  }

  it("localise un bloc imbriqué à n'importe quelle profondeur (Slots V4 + zones V3)", () => {
    const tree = {
      content: [
        {
          type: "ColumnsGrid",
          props: {
            id: "grid_1",
            columnTwo: [
              {
                type: "Frame",
                props: {
                  id: "frame_1",
                  children: [
                    { type: "AtomHeading", props: { id: "h_deep_1", text: "A" } },
                    { type: "AtomHeading", props: { id: "h_deep_2", text: "B" } },
                  ],
                },
              },
            ],
          },
        },
      ],
      zones: {
        "legacy_box:children": [{ type: "AtomButton", props: { id: "btn_legacy", label: "Go" } }],
      },
    };
    const loc = findNodeSlotLocation(tree, "h_deep_2");
    expect(loc?.zone).toBe("frame_1:children");
    expect(loc?.parentId).toBe("frame_1");
    expect(loc?.index).toBe(1);
    expect(loc?.list).toHaveLength(2);
    expect(resolveSlotNodeList(tree, "frame_1:children")).toHaveLength(2);
    expect(findNodeSlotLocation(tree, "btn_legacy")?.zone).toBe("legacy_box:children");
    expect(isValidOlmartPuckDataStructure({ root: { props: {} }, content: [] })).toBe(true);
    expect(isValidOlmartPuckDataStructure({ content: [] })).toBe(false);
  });

  it("gère undo/redo canonique V4 sans double snapshot sections[]", () => {
    const onRestore = vi.fn();
    const ref = mountHook(() => useStudioHistory(makeDoc("v1"), { enabled: true, onRestore }));
    expect(ref.current.canUndo).toBe(false);

    act(() => ref.current.push(makeDoc("v2"), "Edition titre"));
    expect(ref.current.canUndo).toBe(true);
    expect(ref.current.currentDoc?.content[0].props.text).toBe("v2");

    act(() => { ref.current.undo(); });
    expect(ref.current.currentDoc?.content[0].props.text).toBe("v1");
    expect(onRestore).toHaveBeenCalledTimes(1);
    expect(ref.current.canRedo).toBe(true);

    act(() => { ref.current.redo(); });
    expect(ref.current.currentDoc?.content[0].props.text).toBe("v2");
  });

  it("cible les endpoints /api/v1/seller/studio/* avec expectedRevision strict", async () => {
    apiGetMock.mockResolvedValueOnce({ success: true, data: { items: [], nextCursor: null } });
    await studioV4Api.listMedia({ folder: "banners", q: "ete", limit: 20 });
    expect(apiGetMock).toHaveBeenCalledWith("/api/v1/seller/studio/media?folder=banners&q=ete&limit=20");

    apiPutMock.mockResolvedValueOnce({ success: true, data: { meta: HOME_META, draft: { pageId: "home", draftRevision: 3 } } });
    await studioV4Api.saveDraft("home", { puckData: makeDoc("v3"), expectedRevision: 2 });
    expect(apiPutMock).toHaveBeenCalledWith("/api/v1/seller/studio/pages/home/draft", {
      puckData: makeDoc("v3"),
      expectedRevision: 2,
    });
  });

  it("unifie chargement, backup local, conflit 409 et checkpoint sur useStudioPageDocument", async () => {
    apiGetMock.mockResolvedValueOnce({
      success: true,
      data: {
        meta: HOME_META,
        draft: { pageId: "home", sellerId: "s1", schemaVersion: 4, draftRevision: 2, puckData: makeDoc("init"), updatedAt: HOME_META.updatedAt, updatedBy: "s1" },
        published: null,
        history: [],
      },
    });
    const ref = mountHook(() => useStudioPageDocument({ sellerId: "s1", pageId: "home", enabled: true, debounceMs: 50 }));
    await act(async () => { await flushPromises(); });
    expect(ref.current.meta?.draftRevision).toBe(2);

    act(() => ref.current.scheduleDraftSave(makeDoc("local-edit")));
    expect(readV4LocalBackup("s1", "home")?.puckData.content[0].props.text).toBe("local-edit");

    apiPutMock.mockRejectedValueOnce(
      Object.assign(new Error("CONFLICT_NEWER_VERSION rév. serveur #5 vs soumise #2"), {
        status: 409, code: "CONFLICT_NEWER_VERSION", serverRevision: 5,
      })
    );
    await act(async () => { await ref.current.flushDraft(false); });
    expect(ref.current.saveStatus).toBe("conflict");
    expect(ref.current.conflictServerRev).toBe(5);

    apiPutMock.mockResolvedValueOnce({
      success: true,
      data: {
        meta: { ...HOME_META, draftRevision: 6 },
        draft: { pageId: "home", sellerId: "s1", schemaVersion: 4, draftRevision: 6, puckData: makeDoc("local-edit"), updatedAt: HOME_META.updatedAt, updatedBy: "s1" },
      },
    });
    apiPostMock.mockResolvedValueOnce({
      success: true,
      data: { historyId: "chk_1", pageId: "home", sellerId: "s1", kind: "checkpoint", schemaVersion: 4, versionNumber: 1, label: "Ctrl+S", createdAt: HOME_META.updatedAt, createdBy: "s1" },
    });
    await act(async () => {
      const savedRev = await ref.current.flushDraft(true);
      expect(savedRev).toBe(6);
      await ref.current.saveCheckpoint("Avant refonte");
    });
    expect(apiPutMock).toHaveBeenLastCalledWith("/api/v1/seller/studio/pages/home/draft", expect.objectContaining({ forceOverwrite: true }));
    expect(apiPostMock).toHaveBeenCalledWith("/api/v1/seller/studio/pages/home/checkpoint", { expectedRevision: 6, label: "Avant refonte" });
  });

  it("affiche StudioV4PageSwitcher (dialog, Escape, création et navigation)", async () => {
    const onSelectPage = vi.fn();
    const onCreatePage = vi.fn(async () => ({ ...HOME_META, id: "page_promo", slug: "promo", title: "Promo", kind: "custom" as const }));
    act(() => {
      root.render(<StudioV4PageSwitcher canonicalEnabled pages={[HOME_META]} activePageId="home" onSelectPage={onSelectPage} onCreatePage={onCreatePage} />);
    });
    act(() => { (container.querySelector('[data-testid="studio-v4-page-switcher"]') as HTMLButtonElement).click(); });
    expect(container.querySelector('[data-testid="studio-v4-page-menu"]')?.getAttribute("role")).toBe("dialog");
    act(() => { (container.querySelector('[data-testid="studio-v4-create-page-btn"]') as HTMLButtonElement).click(); });
    const input = container.querySelector('input[placeholder="Titre de la page"]') as HTMLInputElement;
    act(() => setInputValue(input, "Soldes Été"));
    const submitBtn = Array.from(container.querySelectorAll("button")).find((b) => b.textContent === "Créer") as HTMLButtonElement;
    await act(async () => {
      submitBtn.closest("form")?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
      await flushPromises();
    });
    expect(onCreatePage).toHaveBeenCalledWith("Soldes Été", "soldes-ete");

    act(() => { (container.querySelector('[data-testid="studio-v4-page-switcher"]') as HTMLButtonElement).click(); });
    act(() => { window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); });
    expect(container.querySelector('[data-testid="studio-v4-page-menu"]')).toBeNull();
  });

  it("charge PuckPublicRenderer dynamiquement dans StoreProfile sans import statique @puckeditor/core", () => {
    const source = fs.readFileSync(path.resolve("src/pages/Public/StoreProfile.tsx"), "utf8");
    expect(source).toContain("lazyWithRetry");
    expect(source).toContain("React.Suspense");
    expect(source).not.toMatch(/import\s+\{\s*PuckPublicRenderer\s*\}/);
    expect(source).not.toContain("@puckeditor/core");
    expect(source).not.toContain("puck.migrations");
    const portalSource = fs.readFileSync(path.resolve("src/components/Store/sections/usePuckOverlayPortal.ts"), "utf8");
    expect(portalSource).not.toMatch(/from\s+["']@puckeditor\/core["']/);
  });
});
