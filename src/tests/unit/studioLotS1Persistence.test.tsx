// @vitest-environment jsdom
import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { sanitizeStudioText, sanitizeStudioPayloadDeep } from "../../security/studioCyberSecurity";
import { validateAndSanitizePuckLayout } from "../../security/puckLayoutValidator";
import { customPageSectionSchema, safePuckDataSchema, storeConfigSchema } from "../../domains/seller/validators/storeLayout.schema";
import { readLocalStudioBackup, writeLocalStudioBackup } from "../../pages/Seller/StoreBuilder/hooks/studioBackupStorage";
import { useStudioCustomPageAutoSave } from "../../pages/Seller/StoreBuilder/hooks/useStudioCustomPageAutoSave";
import { PageEditorDrawer } from "../../pages/Seller/StoreBuilder/components/context/PageEditorDrawer";
import { StoreSettingsInspectorPanel } from "../../pages/Seller/StoreBuilder/components/context/StoreSettingsInspectorPanel";
import { HeaderNavigationInspectorPanel } from "../../pages/Seller/StoreBuilder/components/context/HeaderNavigationInspectorPanel";
import type { CustomPageSection, SellerStoreConfig, StoreCustomPageItem } from "../../domains/seller/customPage.types";

const BASE_SECTION: CustomPageSection = {
  id: "hero_1", type: "hero_banner", isVisible: true, order: 0, settings: { title: "Atelier Alger" }, styles: {},
};
const BASE_CONFIG: SellerStoreConfig = {
  sellerId: "seller_1", shopName: "Atelier Alger", shopSlug: "atelier-alger",
  shopDescription: "Artisanat algérien", wilaya: "Alger", commune: "Hydra", updatedAt: "2026-12-26T10:00:00.000Z",
  theme: { primaryColor: "#0f172a", secondaryColor: "#475569", accentColor: "#2563eb", sector: "artisanat", fontFamily: "'DM Sans', sans-serif" },
};

function setInputValue(input: HTMLInputElement, value: string): void {
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value")?.set;
  setter?.call(input, value);
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

function AutoSaveHarness({ pages, persist }: { pages: StoreCustomPageItem[]; persist: (next: StoreCustomPageItem[]) => Promise<void> }) {
  useStudioCustomPageAutoSave({ pendingCustomPages: pages, hasPendingConfigChanges: true, debounceMs: 500, persistCustomPages: persist });
  return <div>harness</div>;
}

describe("Lot S1 — Zéro perte de données", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    window.localStorage.clear();
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
    vi.useRealTimers();
  });

  afterEach(() => {
    act(() => { root.unmount(); });
    container.remove();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("preserves benign query params while stripping DOM XSS event handlers", () => {
    const cleanUrlText = "Promo ?coupon=SUMMER&section=hero&reason=sale&action=go&option=1&button=ok&edition=2&version=3";
    expect(sanitizeStudioText(cleanUrlText)).toBe(cleanUrlText);
    expect(sanitizeStudioText("Hello onclick=alert(1) onerror=x <script>evil()</script>")).not.toMatch(/onclick=|onerror=|<script/i);
  });

  it("keeps up to 500 mediaGallery items while still capping generic arrays", () => {
    const mediaGallery = Array.from({ length: 220 }, (_, i) => ({
      id: `m_${i}`, url: `https://example.com/${i}.webp`, type: "image" as const, uploadedAt: "2026-12-26T00:00:00.000Z",
    }));
    const genericItems = Array.from({ length: 200 }, (_, i) => `item_${i}`);
    const out = sanitizeStudioPayloadDeep({ mediaGallery, genericItems });
    expect(out.mediaGallery).toHaveLength(220);
    expect(out.genericItems).toHaveLength(150);
  });

  it("preserves all 69 wilaya customTariffs, keeps valid SVG data URIs >4KB, and blocks unsafe href", () => {
    const customTariffs = Array.from({ length: 69 }, (_, i) => ({ wilayaCode: String(i + 1).padStart(2, "0"), homeFee: 500 }));
    const validSvg = `data:image/svg+xml;base64,${"A".repeat(5200)}`;
    const { puckData } = validateAndSanitizePuckLayout({
      root: { props: { title: "Test", schemaVersion: 3 } },
      content: [
        { type: "DeliveryInfoBlock", props: { id: "d1", customTariffs } },
        { type: "HeroBannerBlock", props: { id: "h1", imageUrl: validSvg } },
      ],
    });
    expect((puckData.content[0]?.props.customTariffs as unknown[]).length).toBe(69);
    expect(String(puckData.content[1]?.props.imageUrl)).toHaveLength(validSvg.length);
    expect(() => validateAndSanitizePuckLayout({
      root: { props: { title: "Bad", schemaVersion: 3 } },
      content: [{ type: "HeroBannerBlock", props: { id: "h_bad", href: "javascript:alert(1)" } }],
    })).toThrow(/URL non autorisée/);
  });

  it("accepts heroLayout='minimal' and cardAspectRatio='16/9' in Zod schemas", () => {
    expect(customPageSectionSchema.safeParse({ id: "h_min", type: "hero_banner", settings: { heroLayout: "minimal", title: "Minimal" }, styles: {}, isVisible: true, order: 0 }).success).toBe(true);
    expect(customPageSectionSchema.safeParse({ id: "g_169", type: "product_grid", settings: { cardAspectRatio: "16/9", title: "Grille" }, styles: {}, isVisible: true, order: 1 }).success).toBe(true);
    expect(storeConfigSchema.safeParse({ shopName: "Atelier Alger", collectionPageConfig: { cardAspectRatio: "16/9" } }).success).toBe(true);
    const sanitizedCfg = storeConfigSchema.safeParse({ shopName: "Atelier Alger", shopDescription: "OK onload=evil()" });
    expect(sanitizedCfg.success && !String(sanitizedCfg.data.shopDescription).includes("onload=")).toBe(true);
    expect(safePuckDataSchema.safeParse({ root: { props: { title: "OK onload=evil()" } }, content: [] }).success).toBe(false);
    expect(storeConfigSchema.safeParse({ shopName: "Atelier Alger", shopDescription: "Promo ?coupon=SUMMER&option=1" }).success).toBe(true);
    expect(safePuckDataSchema.safeParse({ root: { props: { title: "Promo ?coupon=SUMMER&option=1" } }, content: [] }).success).toBe(true);
  });

  it("round-trips puckData in local backup and falls back safely on storage quota error", () => {
    const puckData = { root: { props: { title: "V3", schemaVersion: 3 } }, content: [] };
    writeLocalStudioBackup("k_ok", [BASE_SECTION], 4, undefined, puckData);
    expect(readLocalStudioBackup("k_ok")?.puckData).toEqual(puckData);

    const origSetItem = Storage.prototype.setItem;
    let calls = 0;
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (this: Storage, k: string, v: string) {
      calls += 1;
      if (calls === 1) throw new Error("QuotaExceededError");
      return origSetItem.call(this, k, v);
    });
    writeLocalStudioBackup("k_quota", [BASE_SECTION], 5, undefined, puckData);
    const recovered = readLocalStudioBackup("k_quota");
    expect(recovered?.sections).toEqual([BASE_SECTION]);
    expect(recovered?.puckData).toBeUndefined();
  });

  it("preserves puckData, subtitle, bannerUrl, productIds, and isHome in PageEditorDrawer", async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    const initialPage: StoreCustomPageItem = {
      id: "pg_1", title: "Ramadan", slug: "ramadan", subtitle: "Sélection limitée",
      bannerUrl: "https://example.com/banner.webp", productIds: ["prod_a", "prod_b"], isHome: true, isPublished: true,
      puckData: { root: { props: { title: "Ramadan", schemaVersion: 3 } }, content: [{ type: "TextBlock", props: { id: "t1" } }] },
      puckSchemaVersion: 3, updatedAt: "2026-12-26T08:00:00.000Z",
    };

    act(() => {
      root.render(<PageEditorDrawer initialPage={initialPage} shopSlug="atelier-alger" sections={[BASE_SECTION]} isSaving={false} onSave={onSave} onCancel={vi.fn()} />);
    });
    const titleInput = Array.from(container.querySelectorAll("input")).find((el) => el.value === "Ramadan");
    expect(titleInput).toBeTruthy();
    act(() => { setInputValue(titleInput!, "Ramadan 2027"); });
    const submitBtn = Array.from(container.querySelectorAll("button")).find((b) => /Enregistrer/i.test(b.textContent || ""));
    expect(submitBtn).toBeTruthy();
    await act(async () => { submitBtn!.click(); });

    expect(onSave).toHaveBeenCalledTimes(1);
    const saved = onSave.mock.calls[0]?.[0] as StoreCustomPageItem;
    expect(saved).toMatchObject({ title: "Ramadan 2027", subtitle: "Sélection limitée", bannerUrl: "https://example.com/banner.webp", productIds: ["prod_a", "prod_b"], isHome: true, puckSchemaVersion: 3 });
    expect(saved.puckData).toEqual(initialPage.puckData);
  });

  it("coalesces rapid custom-page edits and flushes pending save on unmount", () => {
    vi.useFakeTimers();
    const persist = vi.fn().mockResolvedValue(undefined);
    const p1: StoreCustomPageItem[] = [{ id: "p1", title: "V1", slug: "p1", updatedAt: "2026-12-26T00:00:00.000Z" }];
    const p2: StoreCustomPageItem[] = [{ id: "p1", title: "V2", slug: "p1", updatedAt: "2026-12-26T00:00:01.000Z" }];

    act(() => { root.render(<AutoSaveHarness pages={p1} persist={persist} />); });
    act(() => { root.render(<AutoSaveHarness pages={p2} persist={persist} />); });
    expect(persist).not.toHaveBeenCalled();

    act(() => { root.unmount(); });
    root = createRoot(container);
    expect(persist).toHaveBeenCalledTimes(1);
    expect(persist).toHaveBeenCalledWith(p2);
  });

  it("does not reset unsaved settings or header edits when updatedAt changes via media upload", () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    act(() => { root.render(<StoreSettingsInspectorPanel storeConfig={BASE_CONFIG} onSaveConfig={onSave} />); });
    const shopInput = Array.from(container.querySelectorAll("input")).find((el) => el.value === "Atelier Alger");
    expect(shopInput).toBeTruthy();
    act(() => { setInputValue(shopInput!, "Nouveau Nom Local"); });
    act(() => { root.render(<StoreSettingsInspectorPanel storeConfig={{ ...BASE_CONFIG, updatedAt: "2026-12-26T12:00:00.000Z" }} onSaveConfig={onSave} />); });
    expect(shopInput!.value).toBe("Nouveau Nom Local");

    const navLinks = Array.from({ length: 10 }, (_, i) => ({ id: `n_${i}`, label: `Lien ${i + 1}`, target: "collection" as const }));
    const headerCfg: SellerStoreConfig = { ...BASE_CONFIG, headerConfig: { layout: "left", sticky: true, showSearch: true, showTrustBar: true, navLinks } };
    act(() => { root.render(<HeaderNavigationInspectorPanel storeConfig={headerCfg} onSaveConfig={onSave} />); });
    expect(container.textContent).toContain("10/10 liens");
    expect((container.querySelector('[data-testid="header-nav-add-link-btn"]') as HTMLButtonElement | null)?.disabled).toBe(true);
    act(() => { root.render(<HeaderNavigationInspectorPanel storeConfig={{ ...headerCfg, updatedAt: "2026-12-26T13:00:00.000Z" }} onSaveConfig={onSave} />); });
    expect(container.textContent).toContain("10/10 liens");
  });
});
