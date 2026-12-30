// @vitest-environment jsdom
import React, { act } from "react";
import { createRoot, Root } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CustomPageTheme, SellerStoreConfig } from "../../domains/seller/customPage.types";
import { apiGet } from "../../lib/api";
import { StoreCustomHeaderBar } from "../../components/Store/StoreCustomHeaderBar";
import { StoreProfileHeader } from "../../components/Store/StoreProfileHeader";
import { OrdersInspectorPanel } from "../../pages/Seller/StoreBuilder/components/context/OrdersInspectorPanel";
import { StoreSettingsInspectorPanel } from "../../pages/Seller/StoreBuilder/components/context/StoreSettingsInspectorPanel";
import { validateMediaFile } from "../../pages/Seller/StoreBuilder/utils/studioMediaValidation";
import { buildMediaUsageIndex } from "../../pages/Seller/StoreBuilder/utils/studioMediaUsage";

vi.mock("../../lib/api", async () => {
  const actual = await vi.importActual<typeof import("../../lib/api")>("../../lib/api");
  return { ...actual, apiGet: vi.fn(), apiPatch: vi.fn() };
});
vi.mock("react-hot-toast", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const BASE_THEME: CustomPageTheme = {
  sector: "mode", primaryColor: "#141414", secondaryColor: "#262626", accentColor: "#C59B5F",
  canvasColor: "#EFEAE1", surfaceColor: "#FFFFFF", textColor: "#141414", fontFamily: "Inter", borderRadiusPx: 8,
};

function makeFtypBytes(majorBrand: string, compatBrands: string[] = []): Uint8Array {
  const totalLen = 16 + compatBrands.length * 4;
  const buf = new Uint8Array(totalLen);
  buf[3] = totalLen;
  "ftyp".split("").forEach((ch, i) => { buf[4 + i] = ch.charCodeAt(0); });
  majorBrand.split("").forEach((ch, i) => { buf[8 + i] = ch.charCodeAt(0); });
  compatBrands.forEach((brand, idx) => { brand.split("").forEach((ch, i) => { buf[16 + idx * 4 + i] = ch.charCodeAt(0); }); });
  return buf;
}

describe("Partie 12 — Header, Pages, Médias, Commandes & Réglages", () => {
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

  it("StoreCustomHeaderBar detects Sand #efeae1, renders center layout, avoids 24hh, hides unpublished pages and fake 8000 DA", () => {
    const storeConfig: SellerStoreConfig = {
      sellerId: "s1", shopName: "Atelier Sablé", shopSlug: "atelier-sable", theme: BASE_THEME, updatedAt: "2026-12-30T10:00:00.000Z",
      headerConfig: {
        layout: "center", sticky: false, showSearch: true, showTrustBar: true,
        navLinks: [
          { id: "n1", label: "Accueil", target: "home" },
          { id: "n2", label: "Brouillon", target: "page", pageSlug: "secret" },
          { id: "n3", label: "À propos", target: "page", pageSlug: "a-propos" },
        ],
      },
      commerceConfig: { codEnabled: true, freeShippingThresholdDZD: 0, minOrderAmountDZD: 0, preparationTimeHours: 24, whatsappOrderEnabled: false },
      customPages: [
        { id: "p1", title: "Brouillon", slug: "secret", isPublished: false, updatedAt: "2026-12-30T10:00:00.000Z" },
        { id: "p2", title: "À propos", slug: "a-propos", isPublished: true, updatedAt: "2026-12-30T10:00:00.000Z" },
      ],
    };

    act(() => {
      root.render(<MemoryRouter><StoreCustomHeaderBar storeConfig={storeConfig} theme={BASE_THEME} shopName="Atelier Sablé" /></MemoryRouter>);
    });
    const text = container.textContent || "";
    expect(text).toContain("24h");
    expect(text).not.toContain("24hh");
    expect(text).not.toContain("8 000 DA");
    expect(text).not.toContain("Brouillon");
    expect(container.querySelector('[data-testid="header-nav-page-a-propos"]')).not.toBeNull();
    expect(container.querySelector('[data-testid="header-nav-page-secret"]')).toBeNull();
  });

  it("StoreProfileHeader omits fake 5.0 rating when rating is missing or 0", () => {
    act(() => {
      root.render(
        <StoreProfileHeader
          storeInfo={{ id: "s1", sellerId: "s1", wilaya: "Alger", shopName: "Nouvelle Boutique", rating: 0 }}
          isOwner={false} uploadingBanner={false} uploadingLogo={false} isFollowing={false} followLoading={false}
          d={(k) => k} onBannerSelect={vi.fn()} onLogoSelect={vi.fn()} onFollowToggle={vi.fn()}
        />
      );
    });
    expect(container.textContent || "").not.toContain("5.0");
  });

  it("studioMediaValidation distinguishes AVIF vs MP4 ftyp brands accurately", async () => {
    const mp4File = new File([makeFtypBytes("isom", ["mp42"])], "clip.mp4", { type: "video/mp4" });
    const spoofedAvif = new File([makeFtypBytes("isom", ["mp42"])], "fake.avif", { type: "image/avif" });
    const validAvif = new File([makeFtypBytes("avif")], "ok.avif", { type: "image/avif" });
    const mif1Avif = new File([makeFtypBytes("mif1", ["avif"])], "ok2.avif", { type: "image/avif" });
    const spoofedMp4 = new File([makeFtypBytes("avif")], "fake.mp4", { type: "video/mp4" });

    await expect(validateMediaFile(mp4File, { allowVideo: true })).resolves.toMatchObject({ kind: "video" });
    await expect(validateMediaFile(validAvif)).resolves.toMatchObject({ kind: "image", mimeType: "image/avif" });
    await expect(validateMediaFile(mif1Avif)).resolves.toMatchObject({ kind: "image", mimeType: "image/avif" });
    await expect(validateMediaFile(spoofedAvif)).rejects.toThrow(/Signature binaire invalide/i);
    await expect(validateMediaFile(spoofedMp4, { allowVideo: true })).rejects.toThrow(/Signature binaire invalide/i);
  });

  it("buildMediaUsageIndex detects URLs inside customPages puckData and products", () => {
    const puckImg = "https://cdn.olmart.dz/puck-hero.webp";
    const prodImg = "https://cdn.olmart.dz/prod-1.webp";
    const config: SellerStoreConfig = {
      sellerId: "s1", shopName: "Test", shopSlug: "test", theme: BASE_THEME, updatedAt: "2026-12-30T10:00:00.000Z",
      customPages: [{ id: "cp1", title: "Lookbook", slug: "lookbook", isPublished: true, updatedAt: "2026-12-30T10:00:00.000Z", puckData: { content: [{ type: "AtomImage", props: { src: puckImg } }] } }],
    };
    const index = buildMediaUsageIndex([], config, [{ id: "p1", title: "Robe Lin", image: prodImg }]);
    expect(index.get(puckImg)).toEqual(["Page : Lookbook"]);
    expect(index.get(prodImg)).toEqual(["Produit : Robe Lin"]);
  });

  it("OrdersInspectorPanel excludes returned/refunded/cancelled from gross sales and uses DA consistently", async () => {
    vi.mocked(apiGet).mockResolvedValue({
      orders: [
        { id: "ord11111", status: "delivered", totalAmount: 5000, customerName: "Ali" },
        { id: "ord22222", status: "returned", totalAmount: 3000, customerName: "Sara" },
        { id: "ord33333", status: "refunded", totalAmount: 2000, customerName: "Karim" },
        { id: "ord44444", status: "cancelled", totalAmount: 1000, customerName: "Lina" },
      ],
    });
    await act(async () => { root.render(<MemoryRouter><OrdersInspectorPanel /></MemoryRouter>); });
    const text = container.textContent || "";
    expect(text.replace(/\s+/g, " ")).toContain("5 000 DA");
    expect(text).toContain("Retournée");
    expect(text).toContain("Remboursée");
    expect(text).toContain("Annulée");
    expect(text).not.toContain("DZD");
  });

  it("StoreSettingsInspectorPanel preserves custom metaDescription, allows 0h prep, and toggles VIP code visibility", async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    const config: SellerStoreConfig = {
      sellerId: "s1", shopName: "Boutique Or", shopSlug: "boutique-or", theme: BASE_THEME, updatedAt: "2026-12-30T10:00:00.000Z", shopDescription: "Description vitrine longue",
      seo: { metaTitle: "Or | Olmart", metaDescription: "Meta SEO personnalisée" },
      storeStatus: { mode: "password", passwordProtectionCode: "VIP2026" },
      commerceConfig: { codEnabled: true, freeShippingThresholdDZD: 8000, minOrderAmountDZD: 0, preparationTimeHours: 0, whatsappOrderEnabled: false },
    };
    act(() => { root.render(<StoreSettingsInspectorPanel storeConfig={config} onSaveConfig={onSave} />); });
    expect(container.querySelector('[role="tablist"]')).not.toBeNull();
    const form = container.querySelector("form") as HTMLFormElement;
    await act(async () => { form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); });
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({
      seo: expect.objectContaining({ metaDescription: "Meta SEO personnalisée" }),
      commerceConfig: expect.objectContaining({ preparationTimeHours: 0 }),
    }));
    act(() => { (container.querySelector("#settings-tab-status_pixels") as HTMLButtonElement).click(); });
    const vipInput = container.querySelector("#settings-vip-code") as HTMLInputElement;
    expect(vipInput.type).toBe("password");
    act(() => { (container.querySelector('button[aria-label*="code d\'accès VIP"]') as HTMLButtonElement).click(); });
    expect(vipInput.type).toBe("text");
  });
});
