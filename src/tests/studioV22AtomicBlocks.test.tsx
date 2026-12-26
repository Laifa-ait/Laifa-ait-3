// @vitest-environment jsdom
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it } from "vitest";
import type { Product } from "../domains/product/product.types";
import type { CustomPageTheme } from "../domains/seller/customPage.types";
import { DEFAULT_MODERN_THEME } from "../pages/Seller/StoreBuilder/constants/studioThemeDefaults";
import { PuckPublicRenderer } from "../pages/Seller/StoreBuilder/engine/PuckPublicRenderer";
import { olmartPuckConfig } from "../pages/Seller/StoreBuilder/engine/puck.config";
import { OLMART_ATOMIC_COMPONENT_TYPES } from "../pages/Seller/StoreBuilder/engine/catalog/atomicCatalogRegistry";
import {
  resolveSafeSocialEmbedUrl,
  resolveSafeVideoSource,
} from "../pages/Seller/StoreBuilder/engine/adapters/embedUrlAllowlist";
import { resolveDataBindingText } from "../pages/Seller/StoreBuilder/engine/adapters/dataBindingResolver";
import { validateAndSanitizePuckLayout } from "../security/puckLayoutValidator";
import { safePuckDataSchema } from "../domains/seller/validators/storeLayout.schema";

const SAMPLE_PRODUCT: Product = {
  id: "prod_oran_1",
  name: "Djellaba Broderie Or",
  price: 12500,
  promoPrice: 9900,
  category: "Couture",
  description: "Pièce artisanale faite main à Tlemcen.",
  image: "https://example.com/djellaba.jpg",
  stock: 5,
  sellerId: "seller_1",
  status: "active",
} as Product;

function renderInDom(node: React.ReactElement) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  act(() => { root.render(node); });
  return {
    container,
    unmount: () => { act(() => root.unmount()); container.remove(); },
  };
}

describe("Olmart Studio Lot V2.2 — 16 briques atomiques & Data Bindings", () => {
  const theme: CustomPageTheme = { ...DEFAULT_MODERN_THEME };

  it("enregistre exactement les 16 briques atomiques dans olmartPuckConfig", () => {
    expect(OLMART_ATOMIC_COMPONENT_TYPES.length).toBe(16);
    for (const type of OLMART_ATOMIC_COMPONENT_TYPES) {
      expect(olmartPuckConfig.components[type]).toBeDefined();
    }
  });

  it("résout les tokens Data Binding dans AtomCard sans eval", () => {
    expect(
      resolveDataBindingText("{{product.name}} — {{product.promoPrice}}", SAMPLE_PRODUCT, null)
    ).toContain("Djellaba Broderie Or");
    expect(
      resolveDataBindingText("{{product.unknown}}", SAMPLE_PRODUCT, null, false)
    ).toBe("");
    expect(
      resolveDataBindingText("{{product.unknown}}", SAMPLE_PRODUCT, null, true)
    ).toBe("{{product.unknown}}");

    const cardTree = {
      root: { props: { title: "Atelier V2.2", schemaVersion: 3 } },
      content: [
        {
          type: "AtomCard",
          props: {
            id: "card_1",
            boundProductId: "prod_oran_1",
            backgroundColor: "#FFFFFF",
            borderRadiusPx: 16,
            paddingPx: 16,
            bordered: true,
            shadow: "md",
            children: [
              { type: "AtomImage", props: { id: "img_1", imageUrl: "{{product.image}}", alt: "{{product.name}}", aspectRatio: "4/3", objectFit: "cover", focalPosition: "50% 50%", borderRadiusPx: 12 } },
              { type: "AtomBadge", props: { id: "bdg_1", text: "{{product.category}}", variant: "soft" } },
              { type: "AtomHeading", props: { id: "hd_1", text: "{{product.name}}", tag: "h3", fontSizePx: 20, weight: "700", align: "start" } },
              { type: "AtomText", props: { id: "tx_1", text: "{{product.description}}", fontSizePx: 14, maxWidthCh: 60, align: "start" } },
              { type: "AtomButton", props: { id: "bt_1", label: "Voir {{product.promoPrice}}", href: "#product-{{product.id}}", variant: "primary", size: "md", borderRadiusPx: 10, fullWidth: false } },
              { type: "AtomWilayaFinder", props: { id: "wf_1", title: "Livraison 69 wilayas", defaultDeliveryNote: "24h-72h", codLabel: "COD" } },
              { type: "AtomVideo", props: { id: "vd_1", videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", title: "Demo", aspectRatio: "16/9", muted: true, borderRadiusPx: 12 } },
            ],
          },
        },
      ],
    };

    const zodRes = safePuckDataSchema.safeParse(cardTree);
    expect(zodRes.success).toBe(true);

    const validated = validateAndSanitizePuckLayout(cardTree);
    expect(validated.referencedProductIds).toContain("prod_oran_1");

    const { container, unmount } = renderInDom(
      <PuckPublicRenderer puckData={cardTree} fallbackSections={[]} theme={theme} products={[SAMPLE_PRODUCT]} />
    );
    expect(container.textContent).toContain("Djellaba Broderie Or");
    expect(container.textContent).toContain("Couture");
    expect(container.querySelector("img")?.getAttribute("src")).toBe("https://example.com/djellaba.jpg");
    expect(container.querySelector("iframe")?.getAttribute("src")).toBe("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ");
    expect(container.querySelector("a")?.getAttribute("href")).toBe("#product-prod_oran_1");
    expect(container.querySelector('[data-puck-atom="AtomWilayaFinder"]')).not.toBeNull();
    unmount();
  });

  it("bloque les embeds vidéo et liens sociaux non autorisés", () => {
    expect(resolveSafeVideoSource("https://youtu.be/dQw4w9WgXcQ")?.src).toBe(
      "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ"
    );
    expect(resolveSafeVideoSource("https://vimeo.com/123456789")?.src).toBe(
      "https://player.vimeo.com/video/123456789"
    );
    expect(resolveSafeVideoSource("https://evil.example/embed/abc")).toBeNull();
    expect(resolveSafeVideoSource("javascript:alert(1)")).toBeNull();

    expect(resolveSafeSocialEmbedUrl("https://www.instagram.com/olmart/")?.host).toBe("instagram.com");
    expect(resolveSafeSocialEmbedUrl("https://phishing.example/login")).toBeNull();
    expect(resolveSafeSocialEmbedUrl("http://instagram.com/insecure")).toBeNull();
  });
});
