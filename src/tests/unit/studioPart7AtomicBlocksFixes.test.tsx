// @vitest-environment jsdom
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import type { ComponentConfig } from "@puckeditor/core";
import type { Product } from "../../domains/product/product.types";
import { DEFAULT_MODERN_THEME } from "../../pages/Seller/StoreBuilder/constants/studioThemeDefaults";
import { PuckStoreRuntimeProvider } from "../../pages/Seller/StoreBuilder/engine/puck.runtimeContext";
import { PuckDataBindingContext } from "../../pages/Seller/StoreBuilder/engine/adapters/dataBindingResolver";
import {
  resolveSafeSocialEmbedUrl,
  resolveSafeVideoSource,
} from "../../pages/Seller/StoreBuilder/engine/adapters/embedUrlAllowlist";
import { LiveCountdownBanner } from "../../components/Store/sections/LiveCountdownBanner";
import {
  AtomHeadingView,
  AtomImageView,
  AtomTextView,
  AtomVideoView,
} from "../../pages/Seller/StoreBuilder/engine/catalog/atomicTypographyMediaViews";
import { AtomShapeView } from "../../pages/Seller/StoreBuilder/engine/catalog/atomicActionsAndShapesViews";
import {
  AtomCardView,
  AtomCarouselView,
  AtomTabsView,
} from "../../pages/Seller/StoreBuilder/engine/catalog/atomicCardAndDisclosureViews";
import {
  AtomLeadFormView,
  AtomSocialEmbedView,
  AtomWilayaFinderView,
} from "../../pages/Seller/StoreBuilder/engine/catalog/atomicCommerceWidgetsViews";

const SAMPLE_PRODUCT: Product = {
  id: "prod_setif_1",
  name: "Vase Kabyle",
  price: 4500,
  category: "Artisanat",
  description: "Poterie artisanale.",
  image: "https://example.com/vase.jpg",
  stock: 3,
  sellerId: "seller_1",
  status: "active",
} as Product;

const MOCK_PUCK = {
  isEditing: false,
  dragRef: () => {},
  renderDropZone: () => <></>,
  metadata: {},
} as unknown as Parameters<ComponentConfig<Record<string, unknown>>["render"]>[0]["puck"];

function renderWithRuntime(
  node: React.ReactElement,
  opts: { isEditable?: boolean; previewDir?: "ltr" | "rtl"; product?: Product | null } = {}
) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  const lightTheme = { ...DEFAULT_MODERN_THEME, textColor: "#111827", backgroundColor: "#FFFFFF" };
  act(() => {
    root.render(
      <PuckStoreRuntimeProvider
        theme={lightTheme}
        products={opts.product ? [opts.product] : [SAMPLE_PRODUCT]}
        storeConfig={null}
        isEditable={opts.isEditable ?? false}
        previewDir={opts.previewDir ?? "ltr"}
        selectedSectionId={null}
      >
        <PuckDataBindingContext.Provider value={opts.product ?? null}>
          {node}
        </PuckDataBindingContext.Provider>
      </PuckStoreRuntimeProvider>
    );
  });
  return { container, unmount: () => { act(() => root.unmount()); container.remove(); } };
}

describe("Partie 7 — Briques Atomiques & Data Bindings", () => {
  it("autorise youtube.com/shorts et restreint www.google.com à /maps", () => {
    expect(resolveSafeVideoSource("https://www.youtube.com/shorts/dQw4w9WgXcQ")?.src).toBe(
      "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ"
    );
    expect(resolveSafeSocialEmbedUrl("https://www.google.com/search?q=olmart")).toBeNull();
    expect(resolveSafeSocialEmbedUrl("https://www.google.com/maps/place/Alger")?.host).toBe("google.com");
  });

  it("durcit LiveCountdownBanner (public sans faux timer, AR/RTL, tokens --store-*, sans transition-all)", () => {
    const missing = renderWithRuntime(<LiveCountdownBanner isEditable={false} />);
    expect(missing.container.innerHTML).toBe("");
    missing.unmount();

    const expired = renderWithRuntime(<LiveCountdownBanner isEditable={false} endDate="2020-01-01T00:00:00Z" />);
    expect(expired.container.innerHTML).toBe("");
    expired.unmount();

    const rtl = renderWithRuntime(
      <LiveCountdownBanner isEditable={true} dir="rtl" countdownStyle="minimal-pill" endDate="2030-01-01T00:00:00Z" />
    );
    expect(rtl.container.textContent).toContain("عرض محدود");
    expect(rtl.container.textContent).toContain("أيام");
    expect(rtl.container.innerHTML).toContain("var(--store-surface");
    rtl.unmount();

    const src = readFileSync(
      resolve(process.cwd(), "src/components/Store/sections/LiveCountdownBanner.tsx"),
      "utf8"
    );
    expect(src).not.toContain("transition-all");
    expect(src).not.toContain("${accentColor}66");
  });

  it("priorise les variables CSS --store-* et bloque les couleurs dangereuses sur AtomCard", () => {
    const view = renderWithRuntime(
      <>
        <AtomHeadingView id="h1" text="Titre" tag="h2" fontSizePx={24} weight="700" align="start" puck={MOCK_PUCK} />
        <AtomTextView id="t1" text="Corps" fontSizePx={14} maxWidthCh={60} align="start" puck={MOCK_PUCK} />
        <AtomShapeView id="s1" shape="wave" heightPx={48} flipY={false} puck={MOCK_PUCK} />
        <AtomCardView
          id="c1"
          backgroundColor="url(javascript:alert(1))"
          borderRadiusPx={12}
          paddingPx={12}
          bordered={true}
          shadow="sm"
          puck={MOCK_PUCK}
        >
          {() => <span>Contenu</span>}
        </AtomCardView>
      </>
    );
    expect(view.container.querySelector("h2")?.style.color).toContain("var(--store-text");
    expect(view.container.querySelector("p")?.style.color).toContain("var(--store-muted-text");
    expect(view.container.querySelector("path")?.getAttribute("fill")).toContain("var(--store-surface");
    const cardBg = view.container.querySelector("article")?.style.backgroundColor || "";
    expect(cardBg).toContain("var(--store-surface");
    expect(cardBg).not.toContain("javascript:");
    view.unmount();
  });

  it("masque les placeholders en mode public et nettoie AtomLeadForm", () => {
    const pub = renderWithRuntime(
      <>
        <AtomImageView id="i1" imageUrl="" alt="" aspectRatio="4/3" objectFit="cover" focalPosition="50% 50%" borderRadiusPx={8} puck={MOCK_PUCK} />
        <AtomVideoView id="v1" videoUrl="" title="" aspectRatio="16/9" muted={true} borderRadiusPx={8} puck={MOCK_PUCK} />
        <AtomCarouselView id="ca1" slides={[]} aspectRatio="16/9" borderRadiusPx={8} puck={MOCK_PUCK} />
        <AtomSocialEmbedView id="se1" url="https://evil.example/x" title="X" description="Y" ctaLabel="Go" puck={MOCK_PUCK} />
      </>,
      { isEditable: false }
    );
    expect(pub.container.innerHTML).toBe("");
    pub.unmount();

    const form = renderWithRuntime(
      <AtomLeadFormView id="lf1" title="Contact" subtitle="Sous-titre" inputPlaceholder="Email ou téléphone" ctaLabel="Envoyer" puck={MOCK_PUCK} />,
      { isEditable: false }
    );
    const input = form.container.querySelector("input") as HTMLInputElement;
    const submitBtn = form.container.querySelector("button[type='submit']") as HTMLButtonElement;
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value")?.set;

    act(() => { setter?.call(input, "aaaaa"); input.dispatchEvent(new Event("input", { bubbles: true })); });
    act(() => { submitBtn.click(); });
    expect(form.container.textContent).toContain("valide");
    expect(form.container.textContent).not.toContain("lot V3");

    act(() => { setter?.call(input, "client@example.com"); input.dispatchEvent(new Event("input", { bubbles: true })); });
    act(() => { submitBtn.click(); });
    expect(form.container.textContent).toContain("prise en compte");
    expect(form.container.textContent).not.toContain("lot V3");
    form.unmount();
  });

  it("gère la recherche sans accents et l'arabe RTL sur AtomWilayaFinder", () => {
    const view = renderWithRuntime(
      <AtomWilayaFinderView id="wf1" title="Livraison" defaultDeliveryNote="24h" codLabel="COD" puck={MOCK_PUCK} />,
      { previewDir: "rtl" }
    );
    const input = view.container.querySelector("input[type='search']") as HTMLInputElement;
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value")?.set;
    act(() => { setter?.call(input, "setif"); input.dispatchEvent(new Event("input", { bubbles: true })); });
    expect(view.container.textContent).toContain("19");
    expect(view.container.textContent).toContain("سطيف");
    view.unmount();
  });

  it("assure aria-controls/aria-labelledby et le clavier RTL/LTR sur AtomTabs", () => {
    const tabs = [
      { label: "Un", body: "Contenu 1" },
      { label: "Deux", body: "Contenu 2" },
    ];
    const ltr = renderWithRuntime(<AtomTabsView id="tb1" items={tabs} puck={MOCK_PUCK} />, { previewDir: "ltr" });
    const buttonsLtr = ltr.container.querySelectorAll("[role='tab']");
    expect(buttonsLtr[0].getAttribute("aria-controls")).toBe("atom-tabpanel-tb1");
    expect(ltr.container.querySelector("[role='tabpanel']")?.getAttribute("aria-labelledby")).toBe("atom-tab-tb1-0");
    act(() => { buttonsLtr[0].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true })); });
    expect(ltr.container.textContent).toContain("Contenu 2");
    ltr.unmount();

    const rtl = renderWithRuntime(<AtomTabsView id="tb2" items={tabs} puck={MOCK_PUCK} />, { previewDir: "rtl" });
    const buttonsRtl = rtl.container.querySelectorAll("[role='tab']");
    act(() => { buttonsRtl[0].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true })); });
    expect(rtl.container.textContent).toContain("Contenu 2");
    rtl.unmount();
  });

  it("résout {{product.image}} dans AtomVideo (posterUrl) et AtomCarousel (slides)", () => {
    const view = renderWithRuntime(
      <>
        <AtomVideoView
          id="v2"
          videoUrl="https://cdn.example.com/demo.mp4"
          posterUrl="{{product.image}}"
          title="Démo"
          aspectRatio="16/9"
          muted={true}
          borderRadiusPx={12}
          puck={MOCK_PUCK}
        />
        <AtomCarouselView
          id="ca2"
          slides={[{ imageUrl: "{{product.image}}", caption: "Slide 1" }]}
          aspectRatio="16/9"
          borderRadiusPx={12}
          puck={MOCK_PUCK}
        />
      </>,
      { product: SAMPLE_PRODUCT }
    );
    expect(view.container.querySelector("video")?.getAttribute("poster")).toBe("https://example.com/vase.jpg");
    expect(view.container.querySelector("img")?.getAttribute("src")).toBe("https://example.com/vase.jpg");
    view.unmount();
  });
});
