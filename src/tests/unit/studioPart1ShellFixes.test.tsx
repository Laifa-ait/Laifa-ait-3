// @vitest-environment jsdom
import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mockNavigate = vi.fn();
const mockToastError = vi.fn();

vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual<typeof import("react-router-dom")>("react-router-dom");
  return { ...actual, useNavigate: () => mockNavigate };
});
vi.mock("react-hot-toast", () => ({
  toast: { success: vi.fn(), error: (...args: unknown[]) => mockToastError(...args) },
}));
vi.mock("../../services/api/subscription.api", () => ({
  subscriptionApi: { getAvailablePlans: vi.fn().mockResolvedValue([]) },
}));

import { StudioTopBarRightActions } from "../../pages/Seller/StoreBuilder/components/studio/StudioTopBarRightActions";
import { StudioResizeHandle } from "../../pages/Seller/StoreBuilder/components/studio/StudioResizeHandle";
import { StudioDirectPublishModal } from "../../pages/Seller/StoreBuilder/components/topbar/StudioDirectPublishModal";
import { StudioHistoryModal } from "../../pages/Seller/StoreBuilder/components/topbar/StudioHistoryModal";
import { StudioSubscriptionModal } from "../../pages/Seller/StoreBuilder/components/topbar/StudioSubscriptionModal";

const roots: Array<{ root: Root; container: HTMLDivElement }> = [];
const mount = (ui: React.ReactElement): HTMLDivElement => {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  roots.push({ root, container });
  act(() => { root.render(ui); });
  return container;
};

describe("Partie 1 — Coque, Barre haute & Navigation fixes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    document.documentElement.dir = "ltr";
  });

  afterEach(() => {
    while (roots.length > 0) {
      const entry = roots.pop()!;
      act(() => { entry.root.unmount(); });
      entry.container.remove();
    }
    document.documentElement.dir = "ltr";
  });

  it("blocks navigation in handleOpenStorefront when draft save fails or is in conflict", async () => {
    const failingSave = vi.fn().mockResolvedValue(false);
    const c1 = mount(
      <MemoryRouter>
        <StudioTopBarRightActions
          saveStatus="unsaved"
          shopSlug="ma-boutique"
          isPublished={false}
          onSaveDraft={failingSave}
          onOpenPublishModal={vi.fn()}
        />
      </MemoryRouter>
    );
    await act(async () => {
      c1.querySelector<HTMLButtonElement>('[data-testid="topbar-view-store-btn"]')?.click();
    });
    expect(failingSave).toHaveBeenCalledTimes(1);
    expect(mockNavigate).not.toHaveBeenCalled();
    expect(mockToastError).toHaveBeenCalledTimes(1);

    const c2 = mount(
      <MemoryRouter>
        <StudioTopBarRightActions
          saveStatus="conflict"
          shopSlug="ma-boutique"
          isPublished={false}
          onSaveDraft={failingSave}
          onOpenPublishModal={vi.fn()}
        />
      </MemoryRouter>
    );
    await act(async () => {
      c2.querySelector<HTMLButtonElement>('[data-testid="topbar-view-store-btn"]')?.click();
    });
    expect(mockNavigate).not.toHaveBeenCalled();
    expect(mockToastError).toHaveBeenCalledTimes(2);
  });

  it("opens and closes more menu via Escape and outside pointerdown", () => {
    const c = mount(
      <MemoryRouter>
        <StudioTopBarRightActions
          saveStatus="saved"
          isPublished={false}
          onOpenSponsorships={vi.fn()}
          onOpenPublishModal={vi.fn()}
        />
      </MemoryRouter>
    );
    const trigger = c.querySelector<HTMLButtonElement>('[data-testid="topbar-more-btn"]')!;
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    act(() => { trigger.click(); });
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(c.querySelector('[role="menu"]')).not.toBeNull();

    act(() => { window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); });
    expect(trigger.getAttribute("aria-expanded")).toBe("false");

    act(() => { trigger.click(); });
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    act(() => { document.body.dispatchEvent(new Event("pointerdown", { bubbles: true })); });
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
  });

  it("inverts StudioResizeHandle keyboard direction in RTL mode", () => {
    const onResize = vi.fn();
    document.documentElement.dir = "rtl";
    const c = mount(
      <StudioResizeHandle side="left" width={240} minWidth={200} maxWidth={340} onResize={onResize} testId="resize-rtl" />
    );
    const handle = c.querySelector<HTMLElement>('[data-testid="resize-rtl"]')!;
    act(() => { handle.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true })); });
    expect(onResize).toHaveBeenLastCalledWith(228);
    act(() => { handle.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true })); });
    expect(onResize).toHaveBeenLastCalledWith(252);
  });

  it("exposes dialog ARIA semantics and honors Escape unless busy on topbar modals", async () => {
    const onClosePub = vi.fn();
    const cPub = mount(
      <StudioDirectPublishModal isOpen onClose={onClosePub} changeSummary="" setChangeSummary={vi.fn()} onConfirm={vi.fn()} isPublishing />
    );
    const pubDialog = cPub.querySelector('[role="dialog"]')!;
    expect(pubDialog.getAttribute("aria-modal")).toBe("true");
    act(() => { window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); });
    expect(onClosePub).not.toHaveBeenCalled();

    const onCloseHist = vi.fn();
    const cHist = mount(
      <StudioHistoryModal isOpen onClose={onCloseHist} historyList={[]} onRollback={vi.fn()} />
    );
    expect(cHist.querySelector('[role="dialog"]')?.getAttribute("aria-modal")).toBe("true");
    act(() => { window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); });
    expect(onCloseHist).toHaveBeenCalledTimes(1);

    const onCloseSub = vi.fn();
    await act(async () => {
      mount(<StudioSubscriptionModal isOpen onClose={onCloseSub} statusSummary={null} onStatusUpdated={async () => undefined} />);
    });
    expect(document.querySelector('[data-testid="studio-subscription-modal"]')?.getAttribute("role")).toBe("dialog");
    act(() => { window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); });
    expect(onCloseSub).toHaveBeenCalledTimes(1);
  });
});
