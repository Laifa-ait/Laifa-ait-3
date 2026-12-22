/**
 * @vitest-environment jsdom
 */
import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SectionLookbookHotspots } from "../components/Store/sections/SectionLookbookHotspots";
import { SectionEditorialMosaic } from "../components/Store/sections/SectionEditorialMosaic";
import { LookbookHotspotsEditor } from "../pages/Seller/StoreBuilder/components/inspector/content/LookbookHotspotsEditor";
import { customPageSectionSchema } from "../domains/seller/validators/storeLayout.schema";
import { SERVER_ALLOWED_PUCK_COMPONENT_TYPES } from "../security/puckLayoutValidator";
import { OLMART_SECTION_TO_PUCK_TYPE } from "../pages/Seller/StoreBuilder/engine/adapters/section.adapter";
import type { CustomPageSection, CustomPageTheme } from "../domains/seller/customPage.types";
import type { Product } from "../domains/product/product.types";

const BASE_THEME: CustomPageTheme = {
  sector: "mode",
  primaryColor: "#9F1239",
  secondaryColor: "#111111",
  accentColor: "#9F1239",
  canvasColor: "#FFFFFF",
  surfaceColor: "#FFFFFF",
  borderColor: "#E5E5E5",
  buttonColor: "#111111",
  buttonTextColor: "#FFFFFF",
  fontFamily: "'Plus Jakarta Sans', 'Cairo', sans-serif",
};

const PRODUCTS: Product[] = [
  {
    id: "prod_coat",
    name: "Manteau Laine Structuré",
    price: 18500,
    stock: 6,
    category: "Mode",
    image: "/images/studio/fashion.jpg",
    sellerId: "seller_1",
    description: "Coupe droite en laine vierge",
    wilaya: "Alger",
    status: "active",
    rating: 4.8,
  },
  {
    id: "prod_bag",
    name: "Sac Cabas Minimal",
    price: 7200,
    stock: 4,
    category: "Accessoires",
    image: "/images/studio/interior.jpg",
    sellerId: "seller_1",
    description: "Cuir souple pleine fleur",
    wilaya: "Alger",
    status: "active",
    rating: 4.9,
  },
];

describe("Lot C — Lookbook Interactif & Mosaïque Éditoriale", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => {
      root.unmount();
    });
    container.remove();
  });

  it("affiche les repères lookbook liés aux produits et met à jour la fiche active au clic", async () => {
    const section: CustomPageSection<"lookbook_hotspots"> = {
      id: "sec_lb_1",
      type: "lookbook_hotspots",
      title: "Lookbook Saison",
      isVisible: true,
      order: 0,
      settings: {
        kicker: "Lookbook",
        title: "La silhouette en détail",
        imageUrl: "/images/studio/fashion.jpg",
        layout: "split-side",
        aspectRatio: "16/10",
        imageSide: "start",
        hotspots: [
          { id: "hs1", x: 35, y: 40, productId: "prod_coat" },
          { id: "hs2", x: 65, y: 70, productId: "prod_bag" },
        ],
      },
      styles: {},
    };

    const simulatedEvents: Array<{ id?: string }> = [];
    const listener = (e: Event) => {
      const detail = (e as CustomEvent<{ product?: Product }>).detail;
      simulatedEvents.push({ id: detail?.product?.id });
    };
    window.addEventListener("studio:simulate-cart-add", listener);

    await act(async () => {
      root.render(
        <MemoryRouter>
          <div data-studio-interactive="true">
            <SectionLookbookHotspots section={section} theme={BASE_THEME} products={PRODUCTS} />
          </div>
        </MemoryRouter>
      );
    });

    expect(container.querySelector('[data-testid="lookbook-active-card"]')?.textContent).toContain("Manteau Laine Structuré");
    expect(container.querySelector('[data-testid="lookbook-pin-1"]')).toBeTruthy();

    await act(async () => {
      (container.querySelector('[data-testid="lookbook-pin-1"]') as HTMLButtonElement).click();
    });

    expect(container.querySelector('[data-testid="lookbook-active-card"]')?.textContent).toContain("Sac Cabas Minimal");
    expect(container.querySelector('[data-testid="lookbook-active-card"]')?.textContent).toContain("7");

    await act(async () => {
      (container.querySelector('[data-testid="lookbook-active-cta"]') as HTMLButtonElement).click();
    });

    expect(simulatedEvents).toEqual([{ id: "prod_bag" }]);
    window.removeEventListener("studio:simulate-cart-add", listener);
  });

  it("met à jour les coordonnées du repère actif dans l'éditeur lors d'un clic sur l'image", async () => {
    const onSettingsChange = vi.fn();
    await act(async () => {
      root.render(
        <LookbookHotspotsEditor
          sectionId="sec_lb_edit"
          settings={{
            title: "Lookbook",
            hotspots: [{ id: "hs1", x: 20, y: 30, label: "Pièce A" }],
          }}
          products={PRODUCTS}
          onSettingsChange={onSettingsChange}
          inputClass="input"
          labelClass="label"
        />
      );
    });

    await act(async () => {
      window.dispatchEvent(
        new CustomEvent("studio:lookbook-pin-click", {
          detail: { sectionId: "sec_lb_edit", hotspotIndex: 0, x: 58, y: 42 },
        })
      );
    });

    expect(onSettingsChange).toHaveBeenCalledWith("hotspots", [
      { id: "hs1", x: 58, y: 42, label: "Pièce A" },
    ]);
  });

  it("rend la mosaïque éditoriale en modes hero-left, hero-right et staggered-3 ainsi que textPlacement below", async () => {
    const baseTiles = [
      { id: "t1", kicker: "Capsule", title: "Lignes pures", imageUrl: "/images/studio/fashion.jpg" },
      { id: "t2", title: "Objets", imageUrl: "/images/studio/interior.jpg" },
      { id: "t3", title: "Soins", imageUrl: "/images/studio/beauty.jpg" },
    ];

    for (const layout of ["hero-left", "hero-right", "staggered-3"] as const) {
      const section: CustomPageSection<"editorial_mosaic"> = {
        id: `sec_m_${layout}`,
        type: "editorial_mosaic",
        title: "Mosaïque",
        isVisible: true,
        order: 1,
        settings: { title: "Univers", layout, textPlacement: layout === "staggered-3" ? "below" : "overlay", tiles: baseTiles },
        styles: {},
      };
      await act(async () => {
        root.render(
          <MemoryRouter>
            <SectionEditorialMosaic section={section} theme={BASE_THEME} products={PRODUCTS} />
          </MemoryRouter>
        );
      });
      expect(container.querySelector('[data-testid="mosaic-tile-0"]')?.textContent).toContain("Lignes pures");
      expect(container.querySelector('[data-testid="mosaic-tile-2"]')?.textContent).toContain("Soins");
    }
  });

  it("valide les 2 nouvelles sections via Zod et la liste blanche serveur Puck", () => {
    expect(SERVER_ALLOWED_PUCK_COMPONENT_TYPES.has("LookbookHotspotsBlock")).toBe(true);
    expect(SERVER_ALLOWED_PUCK_COMPONENT_TYPES.has("EditorialMosaicBlock")).toBe(true);
    expect(OLMART_SECTION_TO_PUCK_TYPE.lookbook_hotspots).toBe("LookbookHotspotsBlock");
    expect(OLMART_SECTION_TO_PUCK_TYPE.editorial_mosaic).toBe("EditorialMosaicBlock");

    const parsedLookbook = customPageSectionSchema.safeParse({
      id: "lb_ok",
      type: "lookbook_hotspots",
      settings: {
        title: "Lookbook",
        layout: "overlay-card",
        hotspots: [{ id: "h1", x: 40, y: 50, productId: "prod_coat" }],
      },
    });
    expect(parsedLookbook.success).toBe(true);

    const parsedMosaic = customPageSectionSchema.safeParse({
      id: "m_ok",
      type: "editorial_mosaic",
      settings: {
        title: "Mosaïque",
        layout: "hero-right",
        textPlacement: "below",
        tiles: [{ id: "t1", title: "Cadre 1", link: "#catalog" }],
      },
    });
    expect(parsedMosaic.success).toBe(true);

    const rejectedUrl = customPageSectionSchema.safeParse({
      id: "m_bad",
      type: "editorial_mosaic",
      settings: {
        tiles: [{ id: "t1", title: "XSS", link: "javascript:alert(1)" }],
      },
    });
    expect(rejectedUrl.success).toBe(false);
  });
});
