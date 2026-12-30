// @vitest-environment jsdom
import React from "react";
import { createRoot } from "react-dom/client";
import { act } from "react";
import { describe, it, expect, beforeEach, vi } from "vitest";
import { isSafeStudioUrl } from "../../security/studioUrlSecurity";
import { sanitizeStudioText } from "../../security/studioCyberSecurity";
import { buildSectionContainerStyle } from "../../components/Store/sections/sectionStyleHelper";
import { StoreSectionRenderer } from "../../components/Store/sections/StoreSectionRenderer";
import { StoreCustomHeaderBar } from "../../components/Store/StoreCustomHeaderBar";
import { resolveCardTokens } from "../../components/Store/sections/productCardStyleTokens";
import { useStudioStore } from "../../pages/Seller/StoreBuilder/store/useStudioStore";
import { buildSafeInstagramHref, buildSafeMailtoHref, buildSafeTelHref, buildSafeWhatsAppHref } from "../../components/Store/sections/contactLinkUtils";
import { parseFirestoreWireLine, getRecentFirestoreWireError, clearFirestoreWireEventsForTesting } from "../../utils/firestoreWireMonitor";
import { syncHeroStylesFromSettingsPatch } from "../../pages/Seller/StoreBuilder/components/inspector/heroStyleSyncHelper";
import { resolveHeroDeviceProfile } from "../../components/Store/sections/hero/heroResponsiveHelper";
import { MemoryRouter } from "react-router-dom";
import type { CustomPageSection, CustomPageTheme, DeliveryInfoSettings, HeroBannerSettings, SellerStoreConfig, VerifiedReviewsSettings } from "../../domains/seller/customPage.types";

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (k: string) => k, i18n: { language: "fr", dir: () => "ltr" } }),
}));

const THEME: CustomPageTheme = {
  sector: "mode",
  fontFamily: "Inter, sans-serif",
  primaryColor: "#111827",
  secondaryColor: "#1F2937",
  accentColor: "#B45309",
  canvasColor: "#FAF9F6",
  surfaceColor: "#FFFFFF",
  borderRadiusPx: 12,
};

function renderInDom(node: React.ReactElement) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  act(() => { root.render(node); });
  return {
    container,
    unmount: () => {
      act(() => { root.unmount(); });
      container.remove();
    },
  };
}

describe("Lot S3 — Sécurité Pré-S3, contacts externes autorisés & parité rendu", () => {
  beforeEach(() => {
    useStudioStore.setState({ previewDir: "ltr", selectedSectionId: null, selectedSubElement: null });
    clearFirestoreWireEventsForTesting();
  });

  it("bloque les contournements SVG base64 (casse/encodage), les redirections /\\ et les balises imbriquées", () => {
    const poisonedSvg = btoa('<svg><script>alert(1)</script></svg>');
    expect(isSafeStudioUrl(`data:image/svg+xml;BASE64,${poisonedSvg}`)).toBe(false);
    expect(isSafeStudioUrl(`data:image/svg%2Bxml%3Bbase64%2C${poisonedSvg}`)).toBe(false);
    expect(isSafeStudioUrl("data:image/svg+xml;base64,")).toBe(false);
    expect(isSafeStudioUrl("/\\evil.example")).toBe(false);
    expect(isSafeStudioUrl("//evil.example")).toBe(false);
    expect(isSafeStudioUrl("/boutique/collection")).toBe(true);
    expect(sanitizeStudioText("<scr<script>ipt>alert(1)</scr</script>ipt>")).not.toMatch(/<script/i);
    expect(sanitizeStudioText('<svg onbegin="x()">')).not.toMatch(/onbegin/i);
  });

  it("filtre le summary wire Firestore sur une allowlist et corrèle strictement par requestId", () => {
    const ev = parseFirestoreWireLine(
      "Firestore (7.11.6) 2026-12-27T00:00:00Z tagA [Firestore.commit]: Received error: Error: 8 RESOURCE_EXHAUSTED: Quota exceeded for user secret@example.com +213555111222",
      1000,
      "req-seller-A"
    );
    expect(ev?.isQuotaError).toBe(true);
    expect(ev?.summary).not.toContain("secret@example.com");
    expect(ev?.summary).not.toContain("213555111222");
    expect(getRecentFirestoreWireError(0, { requestId: "req-seller-B", strictRequestIdMatch: true })).toBeNull();
  });

  it("utilise @3xl/store dans HeroDiptych et respecte overlayEnabled={false} + RTL dans CinematicBanner", () => {
    const diptych: CustomPageSection<"hero_banner"> = {
      id: "hero_dip", type: "hero_banner", title: "Diptyque", isVisible: true, order: 0,
      settings: { heroLayout: "bento-hero", title: "Collection Automne", imageUrl: "https://cdn.example.com/a.jpg", secondaryImageUrl: "https://cdn.example.com/b.jpg" },
    };
    const { container: c1, unmount: u1 } = renderInDom(<StoreSectionRenderer section={diptych} theme={THEME} products={[]} />);
    const dipHtml = c1.innerHTML;
    expect(dipHtml).toContain("@3xl/store:grid-cols-12");
    expect(dipHtml).not.toContain("@2xl:");
    u1();

    useStudioStore.setState({ previewDir: "rtl" });
    const cinema: CustomPageSection<"hero_banner"> = {
      id: "hero_cin", type: "hero_banner", title: "Cinema", isVisible: true, order: 0,
      settings: { heroLayout: "cinema-full", title: "Titre", ctaText: "Voir", overlayEnabled: false, imageUrl: "https://cdn.example.com/c.jpg" },
    };
    const { container: c2, unmount: u2 } = renderInDom(<StoreSectionRenderer section={cinema} theme={THEME} products={[]} isEditable />);
    expect(c2.querySelector('[data-testid="cinematic-directional-veil"]')).toBeNull();
    expect(c2.querySelector('[data-testid="hero-single-cta-btn"] svg')?.getAttribute("class")).toContain("rtl:rotate-180");
    u2();
  });

  it("rend verified_reviews (comment + maxReviews > 6 + subtitle), delivery_info tarifs, return_policy free et contact_footer externe sûr", () => {
    const reviews = Array.from({ length: 8 }, (_, i) => ({
      id: `r${i}`, author: `Client ${i}`, rating: 5, comment: `Avis vérifié ${i}`,
    }));
    const revSec: CustomPageSection<"verified_reviews"> = {
      id: "s_rev", type: "verified_reviews", title: "Avis", isVisible: true, order: 0,
      settings: { title: "Avis", subtitle: "Retours récents", maxReviews: 8, customReviews: reviews } as VerifiedReviewsSettings,
    };
    const delivSec: CustomPageSection<"delivery_info"> = {
      id: "s_deliv", type: "delivery_info", title: "Livraison", isVisible: true, order: 1,
      settings: { stopDeskPrice: 400, homeDeliveryPrice: 650, freeShippingAbove: 10000 } as DeliveryInfoSettings,
    };
    const retSec: CustomPageSection<"return_policy"> = {
      id: "s_ret", type: "return_policy", title: "Retours", isVisible: true, order: 2,
      settings: { delayDays: 14, conditions: "Échange et remboursement sous 14 jours.", returnShippingFeeBy: "free" },
    };
    const contactSec: CustomPageSection<"contact_footer"> = {
      id: "s_cnt", type: "contact_footer", title: "Contact", isVisible: true, order: 3,
      settings: { shopPhone: "+213 550 12 34 56", shopEmail: "contact@boutique.dz", socialInstagram: "@atelier_dz", workingHours: "09h-18h", wilaya: "Alger" },
    };

    const { container, unmount } = renderInDom(
      <div>
        <StoreSectionRenderer section={revSec} theme={THEME} products={[]} />
        <StoreSectionRenderer section={delivSec} theme={THEME} products={[]} />
        <StoreSectionRenderer section={retSec} theme={THEME} products={[]} />
        <StoreSectionRenderer section={contactSec} theme={THEME} products={[]} />
      </div>
    );
    expect(container.textContent).toContain("Retours récents");
    expect(container.textContent).toContain("Avis vérifié 7");
    expect(container.querySelector('[data-testid="delivery-tariffs-summary"]')?.textContent).toContain("400");
    expect(container.querySelector('[data-testid="delivery-tariffs-summary"]')?.textContent).toContain("650");
    expect(container.textContent).toContain("retours gratuits");
    expect(container.querySelector('[data-testid="contact-footer-phone-link"]')?.getAttribute("href")).toBe("tel:+213550123456");
    expect(container.querySelector('[data-testid="contact-footer-email-link"]')?.getAttribute("href")).toBe("mailto:contact@boutique.dz");
    expect(container.querySelector('[data-testid="contact-footer-instagram-link"]')?.getAttribute("href")).toBe("https://instagram.com/atelier_dz");
    unmount();
  });

  it("transforme l'icône WhatsApp du header en lien wa.me sécurisé et valide contactLinkUtils", () => {
    expect(buildSafeTelHref("javascript:alert(1)")).toBeUndefined();
    expect(buildSafeMailtoHref("bad email@x")).toBeUndefined();
    expect(buildSafeInstagramHref("javascript:alert(1)")).toBeUndefined();
    expect(buildSafeWhatsAppHref("+213 550-00-11-22")).toBe("https://wa.me/213550001122");

    const cfg = {
      sellerId: "s1", shopName: "Ma Boutique", shopSlug: "ma-boutique", theme: THEME,
      commerceConfig: { codEnabled: true, whatsappOrderEnabled: true, whatsappNumber: "+213 550 00 11 22" },
    } as SellerStoreConfig;
    const { container, unmount } = renderInDom(
      <MemoryRouter>
        <StoreCustomHeaderBar storeConfig={cfg} theme={THEME} shopName="Ma Boutique" />
      </MemoryRouter>
    );
    const waLink = container.querySelector('[data-testid="header-whatsapp-link"]');
    expect(waLink?.getAttribute("href")).toBe("https://wa.me/213550001122");
    expect(waLink?.getAttribute("rel")).toBe("noopener noreferrer");
    unmount();
  });

  it("passe shadowColor en 3e arg, évite la double opacité Hero, différencie modern vs minimal et préserve bannerFloating/textColor", () => {
    const glowStyle = buildSectionContainerStyle({ shadow: "glow", shadowColor: "#FF00AA" }, "transparent", "#000", THEME);
    expect(String(glowStyle.boxShadow || "")).toContain("rgba(255, 0, 170");

    const heroSec: CustomPageSection<"hero_banner"> = {
      id: "h_op", type: "hero_banner", title: "Opacity", isVisible: true, order: 0,
      settings: { title: "Hello", sectionOpacity: 50 } as HeroBannerSettings,
    };
    const { container, unmount } = renderInDom(<StoreSectionRenderer section={heroSec} theme={THEME} products={[]} />);
    const inner = container.querySelector('[data-testid="section-hero-banner-root"]') as HTMLElement | null;
    expect(inner?.style.opacity).toBe("");
    unmount();

    expect(resolveCardTokens("minimal", false, false, "#000").isGallery).toBe(true);
    expect(resolveCardTokens("modern", false, false, "#000").isGallery).toBe(false);

    const synced = syncHeroStylesFromSettingsPatch({ textColor: "#222222" }, { bannerFloating: true, titleColor: "#111111" });
    expect(synced.floatingCard).toBe(true);
    expect(synced.headingColor).toBe("#111111");
    expect(synced.textColor).toBe("#222222");

    expect(resolveHeroDeviceProfile({ heroLayout: "cinema-full" }, "desktop").borderRadiusPx).toBe(0);
  });
});
