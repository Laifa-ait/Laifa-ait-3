// @vitest-environment jsdom
import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  OLMART_ATOMIC_COMPONENT_TYPES,
  OLMART_ATOMIC_LABELS,
} from "../../pages/Seller/StoreBuilder/engine/catalog/atomicComponentTypes";
import {
  clearCopiedBlockStyle,
  copyBlockStyle,
  resolvePastedStylePatch,
} from "../../pages/Seller/StoreBuilder/engine/adapters/atelierStyleClipboard";
import {
  planPuckSyncActions,
  ROOT_PUCK_ZONE,
} from "../../pages/Seller/StoreBuilder/engine/puckSyncActions";
import type { OlmartPuckData } from "../../pages/Seller/StoreBuilder/engine/puck.types";

const mockDispatch = vi.fn();
const mockGetSelectorForId = vi.fn();

interface MockPuckState {
  selectedItem: { type: string; props: Record<string, unknown> } | null;
  appState: {
    data: {
      content: Array<{ type: string; props: Record<string, unknown> }>;
      zones: Record<string, Array<{ type: string; props: Record<string, unknown> }>>;
    };
    ui: { itemSelector: { zone: string; index: number } | null };
  };
  dispatch: typeof mockDispatch;
  getSelectorForId: typeof mockGetSelectorForId;
}

let mockPuckState: MockPuckState;

vi.mock("react-hot-toast", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("../../pages/Seller/StoreBuilder/engine/puck.config", () => ({
  useOlmartPuck: <T,>(selector: (s: MockPuckState) => T): T => selector(mockPuckState),
}));

import { PuckBlockActionToolbar } from "../../pages/Seller/StoreBuilder/engine/PuckBlockActionToolbar";

const mountedRoots: Array<{ root: Root; container: HTMLDivElement }> = [];
const mount = (ui: React.ReactElement): HTMLDivElement => {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  mountedRoots.push({ root, container });
  act(() => {
    root.render(ui);
  });
  return container;
};

afterEach(() => {
  while (mountedRoots.length > 0) {
    const entry = mountedRoots.pop()!;
    act(() => {
      entry.root.unmount();
    });
    entry.container.remove();
  }
  clearCopiedBlockStyle();
});

describe("Lot S4 — atomicComponentTypes, style clipboard & puckSyncActions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    clearCopiedBlockStyle();
  });

  it("exports 16 unique atomic component types and labels without React dependencies", () => {
    expect(OLMART_ATOMIC_COMPONENT_TYPES).toHaveLength(16);
    expect(new Set(OLMART_ATOMIC_COMPONENT_TYPES).size).toBe(16);
    for (const type of OLMART_ATOMIC_COMPONENT_TYPES) {
      expect(typeof OLMART_ATOMIC_LABELS[type]).toBe("string");
      expect(OLMART_ATOMIC_LABELS[type].length).toBeGreaterThan(0);
    }
  });

  it("copies only allowlisted visual properties and filters unsafe values or forbidden keys", () => {
    const styleAst = { desktop: { base: { padding: "24px" } } };
    const snap = copyBlockStyle("Frame", {
      id: "frame_src",
      label: "Bloc Hero",
      children: [{ type: "AtomHeading", props: { id: "h1" } }],
      visibility: { hideOnMobile: true },
      isLocked: true,
      backgroundColor: "var(--store-surface, #FFFFFF)",
      borderWidthPx: 2,
      borderColor: "url(javascript:alert(1))",
      shadow: "md",
      paddingX: 20,
      maxWidth: "contained",
      overflow: "auto",
      styleAst,
    });

    expect(snap).not.toBeNull();
    expect(snap?.styles.id).toBeUndefined();
    expect(snap?.styles.label).toBeUndefined();
    expect(snap?.styles.children).toBeUndefined();
    expect(snap?.styles.visibility).toBeUndefined();
    expect(snap?.styles.isLocked).toBeUndefined();
    expect(snap?.styles.borderColor).toBeUndefined();
    expect(snap?.styles.backgroundColor).toBe("var(--store-surface, #FFFFFF)");
    expect(snap?.styles.borderWidthPx).toBe(2);
    expect(snap?.styles.shadow).toBe("md");

    // Mutating original styleAst must not affect clipboard snapshot
    styleAst.desktop.base.padding = "999px";
    expect((snap?.styles.styleAst as { desktop: { base: { padding: string } } }).desktop.base.padding).toBe("24px");

    // Cross-container paste: Frame -> SectionContainer keeps only type-compatible props
    const sectionPatch = resolvePastedStylePatch("SectionContainer", snap);
    expect(sectionPatch).toEqual({
      backgroundColor: "var(--store-surface, #FFFFFF)",
      maxWidth: "contained",
    });

    // Cross-container paste: Frame -> ArtboardOverlay drops incompatible overflow:"auto"
    const overlayPatch = resolvePastedStylePatch("ArtboardOverlay", snap);
    expect(overlayPatch).not.toBeNull();
    expect(overlayPatch?.overflow).toBeUndefined();
    expect(overlayPatch?.borderWidthPx).toBe(2);

    // Rejects unsupported domain block types
    expect(copyBlockStyle("HeroBannerBlock", { backgroundColor: "#FFFFFF" })).toBeNull();
  });

  it("wires Copy & Paste style buttons in PuckBlockActionToolbar using atomic replace", () => {
    const frameA = {
      type: "Frame",
      props: {
        id: "frame_a",
        label: "Source",
        backgroundColor: "#F8FAFC",
        borderRadiusPx: 16,
        shadow: "lg",
        children: [],
      },
    };
    const frameB = {
      type: "Frame",
      props: {
        id: "frame_b",
        label: "Target",
        backgroundColor: "#FFFFFF",
        borderRadiusPx: 0,
        isLocked: false,
        visibility: { hideOnTablet: true },
        children: [{ type: "AtomText", props: { id: "t1", text: "Garder ce texte" } }],
      },
    };

    mockPuckState = {
      selectedItem: frameA,
      appState: {
        data: { content: [frameA, frameB], zones: {} },
        ui: { itemSelector: { zone: ROOT_PUCK_ZONE, index: 0 } },
      },
      dispatch: mockDispatch,
      getSelectorForId: mockGetSelectorForId,
    };

    const containerA = mount(<PuckBlockActionToolbar />);
    const pasteBtnBefore = containerA.querySelector<HTMLButtonElement>('[data-testid="puck-action-paste-style"]');
    expect(pasteBtnBefore?.disabled).toBe(true);

    act(() => {
      containerA.querySelector<HTMLButtonElement>('[data-testid="puck-action-copy-style"]')?.click();
    });

    // Select locked target first -> Paste must stay disabled
    const lockedFrameB = { ...frameB, props: { ...frameB.props, isLocked: true } };
    mockPuckState = {
      selectedItem: lockedFrameB,
      appState: {
        data: { content: [frameA, lockedFrameB], zones: {} },
        ui: { itemSelector: { zone: ROOT_PUCK_ZONE, index: 1 } },
      },
      dispatch: mockDispatch,
      getSelectorForId: mockGetSelectorForId,
    };
    const containerLocked = mount(<PuckBlockActionToolbar />);
    expect(containerLocked.querySelector<HTMLButtonElement>('[data-testid="puck-action-paste-style"]')?.disabled).toBe(true);

    // Unlock target -> Paste dispatches atomic replace preserving id, label, visibility, children
    mockPuckState = {
      selectedItem: frameB,
      appState: {
        data: { content: [frameA, frameB], zones: {} },
        ui: { itemSelector: { zone: ROOT_PUCK_ZONE, index: 1 } },
      },
      dispatch: mockDispatch,
      getSelectorForId: mockGetSelectorForId,
    };
    const containerB = mount(<PuckBlockActionToolbar />);
    const pasteBtn = containerB.querySelector<HTMLButtonElement>('[data-testid="puck-action-paste-style"]');
    expect(pasteBtn?.disabled).toBe(false);

    act(() => {
      pasteBtn?.click();
    });

    expect(mockDispatch).toHaveBeenCalledTimes(1);
    const dispatched = mockDispatch.mock.calls[0][0] as {
      type: string;
      destinationIndex: number;
      data: { props: Record<string, unknown> };
    };
    expect(dispatched.type).toBe("replace");
    expect(dispatched.destinationIndex).toBe(1);
    expect(dispatched.data.props.id).toBe("frame_b");
    expect(dispatched.data.props.label).toBe("Target");
    expect(dispatched.data.props.visibility).toEqual({ hideOnTablet: true });
    expect(dispatched.data.props.children).toEqual(frameB.props.children);
    expect(dispatched.data.props.backgroundColor).toBe("#F8FAFC");
    expect(dispatched.data.props.borderRadiusPx).toBe(16);
    expect(dispatched.data.props.shadow).toBe("lg");
  });

  it("rolls back partial nested child replaces when a sibling changes identity", () => {
    const child1Old = { type: "AtomHeading", props: { id: "c1", text: "V1" } };
    const child1New = { type: "AtomHeading", props: { id: "c1", text: "V2" } };
    const child2Old = { type: "AtomText", props: { id: "c2", text: "Old" } };
    const child2New = { type: "AtomBadge", props: { id: "c2_badge", text: "New" } };

    const curr: OlmartPuckData = {
      root: { props: { title: "Shop", schemaVersion: 3 } },
      content: [
        { type: "Frame", props: { id: "f1", children: [child1Old, child2Old] } } as unknown as OlmartPuckData["content"][number],
      ],
    };
    const next: OlmartPuckData = {
      root: { props: { title: "Shop", schemaVersion: 3 } },
      content: [
        { type: "Frame", props: { id: "f1", children: [child1New, child2New] } } as unknown as OlmartPuckData["content"][number],
      ],
    };

    const actions = planPuckSyncActions(curr, next, (id) =>
      id === "c1" ? { zone: "f1:children", index: 0 } : null
    );
    expect(actions).toHaveLength(1);
    expect(actions[0]).toEqual({
      type: "replace",
      destinationZone: ROOT_PUCK_ZONE,
      destinationIndex: 0,
      data: next.content[0],
    });
  });
});
