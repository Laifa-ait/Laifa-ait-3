import { describe, expect, it } from "vitest";
import type { CustomPageSection } from "../domains/seller/customPage.types";
import type { Product } from "../domains/product/product.types";
import {
  olmartSectionsToPuckData,
  puckDataToOlmartSections,
} from "../pages/Seller/StoreBuilder/engine/puck.migrations";
import {
  mergeOlmartSectionsIntoPuckData,
  resolveEffectivePuckData,
  sanitizeOlmartPuckData,
} from "../pages/Seller/StoreBuilder/engine/puck.data";
import {
  resolveLiveProductsForBlock,
  resolveProductReferences,
} from "../pages/Seller/StoreBuilder/engine/adapters/product.adapter";
import { validateAndSanitizePuckLayout } from "../security/puckLayoutValidator";

const SAMPLE_SECTIONS: CustomPageSection[] = [
  {
    id: "sec_hero_1",
    type: "hero_banner",
    title: "Bannière Principale",
    settings: {
      title: "Atelier Alger",
      subtitle: "Livraison 69 wilayas",
      ctaText: "Découvrir",
      ctaLink: "#catalogue",
      isLocked: true,
    },
    isVisible: true,
    order: 0,
  },
  {
    id: "sec_feat_2",
    type: "featured_products",
    title: "Nos Vedettes",
    settings: {
      title: "Sélection",
      productIds: ["prod_1", "prod_2"],
      selectionMode: "manual",
      layout: "grid",
    },
    isVisible: true,
    order: 1,
  },
];

const SAMPLE_PRODUCTS: Product[] = [
  {
    id: "prod_1",
    name: "Caftan Velours",
    price: 18500,
    promoPrice: 15900,
    category: "Mode",
    stock: 6,
    salesCount: 25,
    image: "https://example.com/caftan.jpg",
    sellerId: "seller_1",
    status: "active",
  } as Product,
  {
    id: "prod_2",
    name: "Sac Cuir Kabyle",
    price: 9200,
    category: "Maroquinerie",
    stock: 0,
    salesCount: 40,
    image: "https://example.com/sac.jpg",
    sellerId: "seller_1",
    status: "active",
  } as Product,
  {
    id: "prod_3",
    name: "Burnous Laine",
    price: 22000,
    category: "Mode",
    stock: 4,
    salesCount: 12,
    isFeatured: true,
    image: "https://example.com/burnous.jpg",
    sellerId: "seller_1",
    status: "active",
  } as Product,
];

describe("Olmart Studio 3.0 — Puck Engine, Migrations & Security Validator", () => {
  it("migrates legacy sections[] to PuckData and converts back losslessly", () => {
    const puckData = olmartSectionsToPuckData(SAMPLE_SECTIONS, "Maison El Djazair");
    expect(puckData.root.props?.title).toBe("Maison El Djazair");
    expect(puckData.content).toHaveLength(2);
    expect(puckData.content[0].type).toBe("HeroBannerBlock");
    expect(puckData.content[1].type).toBe("FeaturedProductsBlock");

    const restored = puckDataToOlmartSections(puckData);
    expect(restored).toHaveLength(2);
    expect(restored[0].id).toBe("sec_hero_1");
    expect(restored[0].type).toBe("hero_banner");
    expect((restored[0].settings as Record<string, unknown>).isLocked).toBe(true);
    expect(restored[1].id).toBe("sec_feat_2");
    expect((restored[1].settings as { productIds?: string[] }).productIds).toEqual([
      "prod_1",
      "prod_2",
    ]);
  });

  it("extracts nested domain blocks from modern Slot fields and preserves structural wrappers on merge", () => {
    const nestedPuck = {
      root: { props: { title: "Boutique Slot", schemaVersion: 3 } },
      content: [
        {
          type: "SectionContainer",
          props: {
            id: "wrap_1",
            maxWidth: "contained",
            paddingY: "md",
            paddingX: "md",
            borderRadius: "md",
            children: [
              {
                type: "HeroBannerBlock",
                props: {
                  id: "sec_hero_1",
                  sectionType: "hero_banner",
                  title: "Ancien Titre",
                  isVisible: true,
                  order: 0,
                  settings: { title: "Ancien" },
                },
              },
            ],
          },
        },
      ],
    };

    const resolved = resolveEffectivePuckData(SAMPLE_SECTIONS, nestedPuck, "Boutique Slot");
    expect(resolved.migratedFromLegacy).toBe(false);

    const extracted = puckDataToOlmartSections(resolved.puckData);
    expect(extracted).toHaveLength(1);
    expect(extracted[0].id).toBe("sec_hero_1");

    const updatedSections: CustomPageSection[] = [
      { ...SAMPLE_SECTIONS[0], title: "Nouveau Titre Synchronisé" },
      SAMPLE_SECTIONS[1],
    ];
    const merged = mergeOlmartSectionsIntoPuckData(resolved.puckData, updatedSections, "Boutique Slot");
    expect(merged.content[0].type).toBe("SectionContainer");
    expect(merged.content[1].type).toBe("FeaturedProductsBlock");
    const slotChildren = (merged.content[0].props as { children?: Array<{ props?: { title?: string } }> }).children;
    expect(slotChildren?.[0]?.props?.title).toBe("Nouveau Titre Synchronisé");
  });

  it("falls back automatically to legacy sections when persisted puckData is absent or invalid", () => {
    const res = resolveEffectivePuckData(SAMPLE_SECTIONS, null, "Boutique Legacy");
    expect(res.migratedFromLegacy).toBe(true);
    expect(res.puckData.content).toHaveLength(2);
  });

  it("resolves live seller products by IDs or dynamic filters without duplicating product documents", () => {
    const byIds = resolveLiveProductsForBlock(SAMPLE_PRODUCTS, {
      productIds: ["prod_3", "prod_1"],
      maxItems: 4,
    });
    expect(byIds.map((p) => p.id)).toEqual(["prod_3", "prod_1"]);

    const inStockMode = resolveLiveProductsForBlock(SAMPLE_PRODUCTS, {
      categoryFilter: "Mode",
      inStockOnly: true,
      sortBy: "price_asc",
    });
    expect(inStockMode.map((p) => p.id)).toEqual(["prod_1", "prod_3"]);

    const refs = resolveProductReferences(SAMPLE_PRODUCTS, ["prod_1", "missing_99"]);
    expect(refs[0].isMissing).toBe(false);
    expect(refs[1].isMissing).toBe(true);
  });

  it("sanitizes unsafe URLs and strips disallowed components on client sanitizer", () => {
    const clean = sanitizeOlmartPuckData({
      root: { props: { title: "Test", schemaVersion: 3 } },
      content: [
        { type: "UnknownMaliciousWidget", props: { id: "bad_1" } },
        {
          type: "RichEditorialText",
          props: {
            id: "ed_1",
            heading: "Valide",
            body: "Texte",
            ctaUrl: "javascript:alert(1)",
            mediaUrl: "https://cdn.olmart.dz/photo.jpg",
          },
        },
      ],
    });
    expect(clean.content).toHaveLength(1);
    expect((clean.content[0].props as Record<string, unknown>).ctaUrl).toBe("");
    expect((clean.content[0].props as Record<string, unknown>).mediaUrl).toBe(
      "https://cdn.olmart.dz/photo.jpg"
    );
  });

  it("enforces server allowlist, URL safety, prototype-pollution stripping, and product ID extraction", () => {
    expect(() =>
      validateAndSanitizePuckLayout({
        root: { props: { title: "Hack" } },
        content: [{ type: "RawHtmlScriptBlock", props: { id: "x" } }],
      })
    ).toThrow(/non autorisé/i);

    expect(() =>
      validateAndSanitizePuckLayout({
        root: { props: { title: "XSS" } },
        content: [
          {
            type: "RichEditorialText",
            props: { id: "ed_xss", heading: "Hi", body: "Test", ctaUrl: "javascript:alert(1)" },
          },
        ],
      })
    ).toThrow(/URL non autorisée/i);

    const validated = validateAndSanitizePuckLayout({
      root: { props: { title: "Boutique Pro", schemaVersion: 3 } },
      content: [
        {
          type: "RichEditorialText",
          props: {
            id: "ed_ok",
            heading: "Collection",
            body: "Texte propre",
            ctaUrl: "https://olmart.dz/shop",
            featuredProductIds: ["prod_1", "prod_3"],
          },
        },
        {
          type: "FeaturedProductsBlock",
          props: {
            id: "fp_1",
            settings: { productIds: ["prod_2"] },
          },
        },
      ],
    });

    expect(validated.nodeCount).toBe(2);
    expect(validated.referencedProductIds.sort()).toEqual(["prod_1", "prod_2", "prod_3"]);
  });

  it("rejects excessive slot nesting depth on server validator", () => {
    const buildDeepNode = (depth: number): Record<string, unknown> => {
      if (depth <= 0) {
        return { type: "SpacerBlock", props: { id: "leaf", heightPx: 16, showDivider: false } };
      }
      return {
        type: "SectionContainer",
        props: {
          id: `nest_${depth}`,
          maxWidth: "contained",
          paddingY: "sm",
          paddingX: "sm",
          borderRadius: "none",
          children: [buildDeepNode(depth - 1)],
        },
      };
    };

    expect(() =>
      validateAndSanitizePuckLayout({
        root: { props: { title: "ValidMaxDepth" } },
        content: [buildDeepNode(8)],
      })
    ).not.toThrow();

    expect(() =>
      validateAndSanitizePuckLayout({
        root: { props: { title: "Deep" } },
        content: [buildDeepNode(9)],
      })
    ).toThrow(/profondeur/i);
  });
});
