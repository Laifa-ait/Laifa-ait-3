// @vitest-environment jsdom
import React, { act, useState } from "react";
import { createRoot, Root } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { describe, it, expect, vi, afterEach } from "vitest";
import { StudioMediaProvider } from "../pages/Seller/StoreBuilder/context/StudioMediaContext";
import { StoreIdentityEditor } from "../pages/Seller/StoreBuilder/components/identity/StoreIdentityEditor";
import { StoreSettingsInspectorPanel } from "../pages/Seller/StoreBuilder/components/context/StoreSettingsInspectorPanel";
import { StoreCustomHeaderBar } from "../components/Store/StoreCustomHeaderBar";
import { StoreCollectionPageView } from "../components/Store/StoreCollectionPageView";
import { CustomPageTheme, MediaGalleryItem, SellerStoreConfig } from "../domains/seller/customPage.types";

vi.mock("react-hot-toast", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

const BASE_THEME: CustomPageTheme = {
  sector: "artisanat",
  primaryColor: "#0F172A",
  secondaryColor: "#1E293B",
  accentColor: "#059669",
  canvasColor: "#F8FAFC",
  surfaceColor: "#FFFFFF",
  fontFamily: "'DM Sans', sans-serif",
  borderRadiusPx: 10,
};

const BASE_STORE_CONFIG: SellerStoreConfig = {
  sellerId: "seller-brand-1",
  shopName: "Maison Casbah",
  shopSlug: "maison-casbah",
  shopDescription: "Maroquinerie artisanale algérienne livrée dans 69 wilayas.",
  wilaya: "Alger",
  commune: "Hydra",
  logoUrl: "",
  bannerUrl: "",
  theme: BASE_THEME,
  updatedAt: "2026-01-01T10:00:00.000Z",
  seo: {
    metaTitle: "Maison Casbah | Olmart Algérie",
    metaDescription: "Cuir authentique fabriqué à Alger.",
    ogImage: "",
  },
};

const MEDIA_GALLERY: MediaGalleryItem[] = [
  { id: "logo-item-1", url: "https://cdn.olmart.dz/logos/casbah-logo.png", name: "Logo Casbah", type: "image", folder: "logos", uploadedAt: "2026-01-01T10:00:00.000Z" },
  { id: "banner-item-1", url: "https://cdn.olmart.dz/banners/casbah-banner.webp", name: "Bannière Casbah", type: "image", folder: "banners", uploadedAt: "2026-01-01T10:01:00.000Z" },
  { id: "og-item-1", url: "https://cdn.olmart.dz/banners/casbah-og-social.jpg", name: "Carte Sociale Casbah", type: "image", folder: "banners", uploadedAt: "2026-01-01T10:02:00.000Z" },
];

const mountedRoots: Array<{ root: Root; container: HTMLDivElement }> = [];

function mount(node: React.ReactElement): HTMLDivElement {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root: Root = createRoot(container);
  act(() => {
    root.render(node);
  });
  mountedRoots.push({ root, container });
  return container;
}

function byTestId<T extends HTMLElement = HTMLElement>(container: HTMLElement, id: string): T {
  const el = container.querySelector<T>(`[data-testid="${id}"]`);
  if (!el) throw new Error(`Element [data-testid="${id}"] not found`);
  return el;
}

function clickEl(el: HTMLElement) {
  act(() => {
    el.click();
  });
}

function setInputValue(input: HTMLInputElement, value: string) {
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));
  });
}

async function uploadFile(input: HTMLInputElement, file: File) {
  await act(async () => {
    Object.defineProperty(input, "files", { value: [file], configurable: true });
    input.dispatchEvent(new Event("change", { bubbles: true }));
    await Promise.resolve();
    await Promise.resolve();
  });
}

function createValidPngFile(name: string): File {
  const pngHeader = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
  return new File([pngHeader], name, { type: "image/png" });
}

const LiveIdentityHarness: React.FC<{
  initialConfig?: SellerStoreConfig;
  onSave?: (patch: Partial<SellerStoreConfig>) => Promise<void>;
  onUploadMedia?: (file: File, options?: { folder?: "images" | "logos" | "banners" | "collections" | "videos"; allowVideo?: boolean }) => Promise<MediaGalleryItem>;
}> = ({ initialConfig = BASE_STORE_CONFIG, onSave, onUploadMedia }) => {
  const [liveConfig, setLiveConfig] = useState<SellerStoreConfig>(initialConfig);
  return (
    <MemoryRouter>
      <StudioMediaProvider value={{ mediaGallery: MEDIA_GALLERY, onUploadMedia }}>
        <StoreIdentityEditor
          storeConfig={initialConfig}
          onLiveChange={(patch) => setLiveConfig((prev) => ({ ...prev, ...patch }))}
          onSave={onSave}
        />
        <StoreCustomHeaderBar storeConfig={liveConfig} theme={liveConfig.theme || BASE_THEME} isEditable />
        <StoreCollectionPageView
          activeCategory={null}
          allCategories={[]}
          products={[]}
          theme={liveConfig.theme || BASE_THEME}
          pageBannerUrl={liveConfig.bannerUrl}
          onSelectCategory={vi.fn()}
          onBackToHome={vi.fn()}
        />
      </StudioMediaProvider>
    </MemoryRouter>
  );
};

describe("Studio Identité & Charte — Sélecteur Logo, Bannière & OpenGraph", () => {
  afterEach(() => {
    while (mountedRoots.length > 0) {
      const entry = mountedRoots.pop();
      if (entry) {
        act(() => entry.root.unmount());
        entry.container.remove();
      }
    }
    vi.clearAllMocks();
  });

  it("sélectionne Logo & Bannière depuis la Médiathèque et met à jour l'en-tête, la collection et OpenGraph en temps réel", async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    const container = mount(<LiveIdentityHarness onSave={onSave} />);

    expect(byTestId(container, "brand-header-preview-initials")).toBeTruthy();

    clickEl(byTestId(container, "brand-media-library-btn-logo"));
    clickEl(byTestId(container, "brand-media-pick-logo-logo-item-1"));
    expect(byTestId<HTMLImageElement>(container, "brand-header-preview-logo").src).toBe(
      "https://cdn.olmart.dz/logos/casbah-logo.png"
    );

    clickEl(byTestId(container, "brand-media-library-btn-banner"));
    clickEl(byTestId(container, "brand-media-pick-banner-banner-item-1"));
    expect(byTestId<HTMLImageElement>(container, "brand-og-preview-img").src).toBe(
      "https://cdn.olmart.dz/banners/casbah-banner.webp"
    );
    const collectionBannerImg = byTestId(container, "collection-official-banner").querySelector("img");
    expect(collectionBannerImg?.src).toBe("https://cdn.olmart.dz/banners/casbah-banner.webp");
    const liveHeaderLogos = Array.from(container.querySelectorAll<HTMLImageElement>("header img")).filter(
      (img) => img.src === "https://cdn.olmart.dz/logos/casbah-logo.png"
    );
    expect(liveHeaderLogos.length).toBeGreaterThanOrEqual(1);

    await act(async () => {
      byTestId(container, "identity-save-btn").click();
      await Promise.resolve();
    });

    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({
        logoUrl: "https://cdn.olmart.dz/logos/casbah-logo.png",
        bannerUrl: "https://cdn.olmart.dz/banners/casbah-banner.webp",
        seo: expect.objectContaining({ ogImage: "https://cdn.olmart.dz/banners/casbah-banner.webp" }),
      })
    );
  });

  it("importe un PNG valide dans les dossiers logos et banners via StudioMediaContext", async () => {
    const onUploadMedia = vi.fn().mockImplementation(async (_file: File, options?: { folder?: string }) => ({
      id: `up-${options?.folder}`,
      url: `https://cdn.olmart.dz/${options?.folder}/uploaded.png`,
      name: "uploaded.png",
      type: "image" as const,
      folder: (options?.folder || "images") as MediaGalleryItem["folder"],
      uploadedAt: "2026-01-01T12:00:00.000Z",
    }));

    const container = mount(<LiveIdentityHarness onUploadMedia={onUploadMedia} />);

    await uploadFile(byTestId<HTMLInputElement>(container, "brand-media-file-logo"), createValidPngFile("mon-logo.png"));
    expect(onUploadMedia).toHaveBeenCalledWith(expect.any(File), { folder: "logos", allowVideo: false });
    expect(byTestId<HTMLImageElement>(container, "brand-header-preview-logo").src).toBe(
      "https://cdn.olmart.dz/logos/uploaded.png"
    );

    await uploadFile(byTestId<HTMLInputElement>(container, "brand-media-file-banner"), createValidPngFile("ma-banniere.png"));
    expect(onUploadMedia).toHaveBeenCalledWith(expect.any(File), { folder: "banners", allowVideo: false });
    expect(byTestId<HTMLImageElement>(container, "brand-og-preview-img").src).toBe(
      "https://cdn.olmart.dz/banners/uploaded.png"
    );
  });

  it("bloque une URL non sécurisée (javascript:) sans corrompre le logo", () => {
    const container = mount(<LiveIdentityHarness />);

    clickEl(byTestId(container, "brand-media-url-btn-logo"));
    setInputValue(byTestId<HTMLInputElement>(container, "brand-media-url-input-logo"), "javascript:alert(1)");
    clickEl(byTestId(container, "brand-media-url-apply-logo"));

    expect(byTestId(container, "brand-media-error-logo").textContent).toContain("HTTPS");
    expect(container.querySelector('[data-testid="brand-header-preview-logo"]')).toBeNull();
  });

  it("permet une image OpenGraph dédiée et propage le retrait explicite du logo/bannière", async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    const configWithAssets: SellerStoreConfig = {
      ...BASE_STORE_CONFIG,
      logoUrl: "https://cdn.olmart.dz/logos/casbah-logo.png",
      bannerUrl: "https://cdn.olmart.dz/banners/casbah-banner.webp",
      seo: {
        metaTitle: BASE_STORE_CONFIG.seo?.metaTitle ?? "Maison Casbah | Olmart Algérie",
        metaDescription: BASE_STORE_CONFIG.seo?.metaDescription ?? "Cuir authentique fabriqué à Alger.",
        ogImage: "https://cdn.olmart.dz/banners/casbah-banner.webp",
      },
    };

    const container = mount(<LiveIdentityHarness initialConfig={configWithAssets} onSave={onSave} />);

    clickEl(byTestId(container, "brand-og-custom-toggle"));
    clickEl(byTestId(container, "brand-media-library-btn-og"));
    clickEl(byTestId(container, "brand-media-pick-og-og-item-1"));
    expect(byTestId<HTMLImageElement>(container, "brand-og-preview-img").src).toBe(
      "https://cdn.olmart.dz/banners/casbah-og-social.jpg"
    );

    clickEl(byTestId(container, "brand-media-remove-logo"));
    clickEl(byTestId(container, "brand-media-remove-banner"));
    expect(byTestId(container, "brand-header-preview-initials")).toBeTruthy();

    await act(async () => {
      byTestId(container, "identity-save-btn").click();
      await Promise.resolve();
    });

    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({
        logoUrl: "",
        bannerUrl: "",
        seo: expect.objectContaining({ ogImage: "https://cdn.olmart.dz/banners/casbah-og-social.jpg" }),
      })
    );
  });

  it("préserve seo.ogImage lors de l'enregistrement des paramètres boutique", async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    const configWithOg: SellerStoreConfig = {
      ...BASE_STORE_CONFIG,
      seo: {
        metaTitle: "Maison Casbah | Olmart",
        metaDescription: "Cuir authentique d'Alger",
        ogImage: "https://cdn.olmart.dz/banners/casbah-og-social.jpg",
      },
    };

    const container = mount(<StoreSettingsInspectorPanel storeConfig={configWithOg} onSaveConfig={onSave} />);
    await act(async () => {
      byTestId(container, "settings-save-btn").click();
      await Promise.resolve();
    });

    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({
        seo: expect.objectContaining({ ogImage: "https://cdn.olmart.dz/banners/casbah-og-social.jpg" }),
      })
    );
  });
});
