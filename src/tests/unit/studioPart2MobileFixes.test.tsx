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

import { MobileStudioHeader } from "../../pages/Seller/StoreBuilder/components/studio/MobileStudioHeader";
import { MobileStudioNavigation } from "../../pages/Seller/StoreBuilder/components/studio/MobileStudioNavigation";
import { MobileGuidedJourneyBar } from "../../pages/Seller/StoreBuilder/components/studio/MobileGuidedJourneyBar";
import { StudioMobileMenu } from "../../pages/Seller/StoreBuilder/components/studio/StudioMobileMenu";
import { useStudioStore } from "../../pages/Seller/StoreBuilder/store/useStudioStore";

const roots: Array<{ root: Root; container: HTMLDivElement }> = [];
const mount = (ui: React.ReactElement): HTMLDivElement => {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  roots.push({ root, container });
  act(() => { root.render(ui); });
  return container;
};

describe("Partie 2 — Expérience Mobile du Studio fixes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useStudioStore.setState({
      studioTheme: "light",
      studioExperienceMode: "guided",
      activeStudioStep: 1,
      completedStudioSteps: [],
      isInteractiveMode: false,
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    while (roots.length > 0) {
      const entry = roots.pop()!;
      act(() => { entry.root.unmount(); });
      entry.container.remove();
    }
  });

  it("exposes semantic tablist/tab ARIA roles and Inspecteur label in MobileStudioNavigation", () => {
    const setMobileColumn = vi.fn();
    const c = mount(<MobileStudioNavigation mobileColumn="inspector" setMobileColumn={setMobileColumn} sectionCount={4} />);
    const tablist = c.querySelector('[role="tablist"]');
    expect(tablist).not.toBeNull();
    const tabs = Array.from(c.querySelectorAll('[role="tab"]'));
    expect(tabs).toHaveLength(3);
    expect(tabs[0].getAttribute("aria-selected")).toBe("false");
    expect(tabs[1].textContent).toContain("Structure (4)");
    expect(tabs[2].getAttribute("aria-selected")).toBe("true");
    expect(tabs[2].textContent).toContain("Inspecteur");
  });

  it("guards dirty exit on MobileStudioHeader and eliminates dead xs: breakpoint", () => {
    const onExit = vi.fn();
    vi.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValueOnce(true);
    const c = mount(
      <MobileStudioHeader shopName="Boutique Oran" saveStatus="unsaved" onExitStudio={onExit} onPublish={vi.fn()} onSaveDraft={vi.fn()} />
    );
    expect(c.innerHTML).not.toContain("xs:inline");
    const backBtn = c.querySelector<HTMLButtonElement>('button[aria-label="Retour au Tableau de Bord"]')!;
    act(() => { backBtn.click(); });
    expect(onExit).not.toHaveBeenCalled();
    act(() => { backBtn.click(); });
    expect(onExit).toHaveBeenCalledTimes(1);
  });

  it("supports collapsing MobileGuidedJourneyBar to reclaim vertical height on phones", () => {
    const c = mount(
      <MobileGuidedJourneyBar navMode="identity" onSelectNavMode={vi.fn()} onSaveDraft={vi.fn()} />
    );
    const collapseBtn = c.querySelector<HTMLButtonElement>('[data-testid="mobile-guided-collapse-btn"]')!;
    expect(collapseBtn.getAttribute("aria-expanded")).toBe("true");
    expect(c.querySelector('[data-testid="mobile-save-and-advance-btn"]')).not.toBeNull();
    act(() => { collapseBtn.click(); });
    expect(collapseBtn.getAttribute("aria-expanded")).toBe("false");
    expect(c.querySelector('[data-testid="mobile-save-and-advance-btn"]')).toBeNull();
  });

  it("exposes dialog ARIA, Escape, launchpad in guided mode, desktop quick actions, and respects onExitStudio in StudioMobileMenu", async () => {
    const onClose = vi.fn();
    const onExitStudio = vi.fn();
    const onOpenHistory = vi.fn();
    const onOpenAudit = vi.fn();
    const failingSave = vi.fn().mockResolvedValue(false);

    const c = mount(
      <MemoryRouter>
        <StudioMobileMenu
          isOpen
          onClose={onClose}
          navMode="identity"
          onSelectNavMode={vi.fn()}
          saveStatus="unsaved"
          onSaveDraft={failingSave}
          shopSlug="boutique-oran"
          isPublished
          versionNumber={3}
          onOpenHistory={onOpenHistory}
          onOpenAudit={onOpenAudit}
          onExitStudio={onExitStudio}
        />
      </MemoryRouter>
    );

    const dialog = c.querySelector('[role="dialog"]')!;
    expect(dialog.getAttribute("aria-modal")).toBe("true");
    expect(dialog.textContent).toContain("Check-list de lancement");
    expect(dialog.textContent).toContain("Publié v3 · Modifié");

    // Storefront view blocked when draft save fails
    await act(async () => {
      c.querySelector<HTMLButtonElement>('[data-testid="mobile-menu-view-store-btn"]')?.click();
    });
    expect(failingSave).toHaveBeenCalledTimes(1);
    expect(mockNavigate).not.toHaveBeenCalled();
    expect(mockToastError).toHaveBeenCalledTimes(1);

    // Dark theme toggle updates store
    act(() => {
      c.querySelector<HTMLButtonElement>('[data-testid="mobile-menu-theme-toggle"]')?.click();
    });
    expect(useStudioStore.getState().studioTheme).toBe("dark");

    // History & Audit actions close drawer and trigger callbacks
    act(() => {
      c.querySelector<HTMLButtonElement>('[data-testid="mobile-menu-history-btn"]')?.click();
    });
    expect(onOpenHistory).toHaveBeenCalledTimes(1);

    // Escape closes dialog
    act(() => { window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); });
    expect(onClose).toHaveBeenCalled();

    // Respects onExitStudio instead of hardcoded navigate
    vi.spyOn(window, "confirm").mockReturnValueOnce(true);
    act(() => {
      c.querySelector<HTMLButtonElement>('[data-testid="mobile-menu-exit-btn"]')?.click();
    });
    expect(onExitStudio).toHaveBeenCalledTimes(1);
    expect(mockNavigate).not.toHaveBeenCalled();
  });
});
