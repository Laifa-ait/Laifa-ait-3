// @vitest-environment jsdom
import React, { act } from "react";
import { createRoot, Root } from "react-dom/client";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CustomPageTheme, StoreConfig } from "../../domains/seller/customPage.types";
import type { Product } from "../../domains/product/product.types";
import {
  hashStorePrelaunchPassword,
  isHashedStorePassword,
  redactStorePasswordHashForSeller,
  resolveMergedStoreStatus,
  verifyStorePrelaunchPassword,
} from "../../security/studioCyberSecurity";
import { MediaInspectorPanel } from "../../pages/Seller/StoreBuilder/components/context/MediaInspectorPanel";

const mockUseStoreProfile = vi.hoisted(() => vi.fn());
vi.mock("../../pages/Public/hooks/useStoreProfile", () => ({ useStoreProfile: mockUseStoreProfile }));
vi.mock("../../components/Store/StoreBoutiqueNavbar", () => ({ StoreBoutiqueNavbar: () => <nav data-testid="mock-navbar" /> }));
vi.mock("../../components/Store/StoreCustomHeaderBar", () => ({ StoreCustomHeaderBar: () => <header data-testid="mock-header" /> }));
vi.mock("../../components/Shop/SellerCouponBanner", () => ({ SellerCouponBanner: () => null }));
vi.mock("../../pages/Seller/StoreBuilder/engine/PuckPublicRenderer", () => ({
  PuckPublicRenderer: ({ puckData }: { puckData?: { content?: Array<{ props?: { text?: string } }> } }) => (
    <div data-testid="mock-puck-page">{puckData?.content?.[0]?.props?.text || "puck"}</div>
  ),
}));
vi.mock("../../lib/api", async () => {
  const actual = await vi.importActual<typeof import("../../lib/api")>("../../lib/api");
  return { ...actual, apiPost: vi.fn().mockResolvedValue({ success: true }) };
});

import { StoreProfile } from "../../pages/Public/StoreProfile";

const BASE_THEME: CustomPageTheme = {
  sector: "mode", primaryColor: "#141414", secondaryColor: "#262626", accentColor: "#C59B5F",
  canvasColor: "#FAF9F6", surfaceColor: "#FFFFFF", textColor: "#141414", fontFamily: "Inter", borderRadiusPx: 8,
};

function makeBaseConfig(storeStatus: StoreConfig["storeStatus"]): StoreConfig {
  return { sellerId: "s1", shopName: "Maison Test", shopSlug: "maison-test", theme: BASE_THEME, storeStatus, updatedAt: "2026-12-30T10:00:00.000Z" };
}

describe("Hachage mot de passe VIP, route /p/:pageSlug & products dans MediaInspectorPanel", () => {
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
    vi.clearAllMocks();
  });

  it("hache les mots de passe VIP avec scrypt+sel, conserve l'empreinte si omise, supprime sur clearPassword et masque côté vendeur", () => {
    const h1 = hashStorePrelaunchPassword("VIP2026");
    const h2 = hashStorePrelaunchPassword("VIP2026");
    expect(isHashedStorePassword(h1)).toBe(true);
    expect(h1).not.toBe(h2);
    expect(hashStorePrelaunchPassword(h1)).toBe(h1);

    const hashedCfg = makeBaseConfig({ mode: "password", passwordProtectionCode: h1 });
    expect(verifyStorePrelaunchPassword(hashedCfg, "VIP2026")).toBe(true);
    expect(verifyStorePrelaunchPassword(hashedCfg, "WRONG")).toBe(false);

    // Legacy plaintext still verifiable & transparently migrated on merge
    const legacyCfg = makeBaseConfig({ mode: "password", passwordProtectionCode: "OLD-PLAIN" });
    expect(verifyStorePrelaunchPassword(legacyCfg, "OLD-PLAIN")).toBe(true);
    const migrated = resolveMergedStoreStatus(legacyCfg.storeStatus, { mode: "password" });
    expect(isHashedStorePassword(migrated?.passwordProtectionCode)).toBe(true);
    expect(verifyStorePrelaunchPassword(makeBaseConfig(migrated), "OLD-PLAIN")).toBe(true);

    // Seller redaction removes hash while keeping isPasswordProtected=true
    const redacted = redactStorePasswordHashForSeller(hashedCfg);
    expect(redacted.storeStatus?.passwordProtectionCode).toBeUndefined();
    expect(redacted.storeStatus?.isPasswordProtected).toBe(true);

    // Explicit clearPassword removes stored secret
    const cleared = resolveMergedStoreStatus(hashedCfg.storeStatus, { mode: "password", clearPassword: true });
    expect(cleared?.passwordProtectionCode).toBeUndefined();
  });

  it("StoreProfile affiche la page personnalisée sur /store/:sellerId/p/:pageSlug et 404 propre sur slug inconnu", () => {
    const baseHook = {
      storeInfo: {
        id: "s1", sellerId: "s1", wilaya: "Alger", shopName: "Atelier Sablé", shopSlug: "atelier-sable",
        hasPaidStudioSubscription: true, theme: BASE_THEME,
        customPages: [
          {
            id: "cp1", title: "Lookbook", slug: "lookbook", isPublished: true, updatedAt: "2026-12-30T10:00:00.000Z",
            puckData: { content: [{ type: "AtomText", props: { text: "Collection Été 2026" } }], root: { props: {} } },
          },
        ],
      },
      publishedLayout: { status: "published", sections: [{ id: "sec1", type: "brand_story", order: 0, isVisible: true, title: "Histoire", settings: { heading: "Bonjour", bodyText: "Texte" } }] },
      products: [], loading: false, isVipLocked: false, activeTab: "home", setActiveTab: vi.fn(),
      d: (k: string) => k, t: (k: string) => k, navigate: vi.fn(), reloadStore: vi.fn(),
      isOwner: false, isRTL: false, errorType: null, productsError: null, totalCount: 0,
    };
    mockUseStoreProfile.mockReturnValue(baseHook);

    act(() => {
      root.render(
        <HelmetProvider>
          <MemoryRouter key="found" initialEntries={["/store/atelier-sable/p/lookbook"]}>
            <Routes><Route path="/store/:sellerId/p/:pageSlug" element={<StoreProfile />} /></Routes>
          </MemoryRouter>
        </HelmetProvider>
      );
    });
    expect(container.querySelector('[data-testid="mock-puck-page"]')?.textContent).toContain("Collection Été 2026");

    act(() => {
      root.render(
        <HelmetProvider>
          <MemoryRouter key="not-found" initialEntries={["/store/atelier-sable/p/page-inexistante"]}>
            <Routes><Route path="/store/:sellerId/p/:pageSlug" element={<StoreProfile />} /></Routes>
          </MemoryRouter>
        </HelmetProvider>
      );
    });
    expect(container.querySelector('[data-testid="custom-page-not-found"]')).not.toBeNull();
  });

  it("MediaInspectorPanel détecte l'usage d'une image dans les produits transmis via la prop products", () => {
    const imgUrl = "https://cdn.olmart.dz/robe-lin.webp";
    const mockProducts = [{ id: "p1", title: "Robe Lin", image: imgUrl }] as unknown as Product[];
    act(() => {
      root.render(
        <MediaInspectorPanel
          mediaGallery={[{ id: "m1", url: imgUrl, type: "image", name: "Robe Lin", uploadedAt: "2026-12-30T10:00:00.000Z" }]}
          sections={[]}
          products={mockProducts}
        />
      );
    });
    const card = container.querySelector('[role="button"]') as HTMLElement | null;
    expect(card).not.toBeNull();
    act(() => { card?.click(); });
    expect(container.textContent || "").toContain("Utilisé (1)");
  });
});
