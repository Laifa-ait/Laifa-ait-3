import { describe, it, expect } from "vitest";
import {
  safePuckDataSchema,
  saveDraftLayoutSchema,
  storeConfigSchema,
} from "../domains/seller/validators/storeLayout.schema";

describe("storeLayout.schema — safePuckDataSchema (P0-bis NEW-07)", () => {
  it("accepts valid puckData with HTTPS URLs and non-URL config keys", () => {
    const validPuckData = {
      content: [
        {
          type: "HeroBanner",
          props: {
            id: "hero-1",
            title: "Bienvenue sur Olmart",
            ctaUrl: "https://olmart.dz/boutique",
            imageUrl: "https://firebasestorage.googleapis.com/v0/b/olmart/o/hero.webp",
            imageFit: "cover",
            imageAlt: "Bannière principale Olmart",
            logoText: "Olmart Boutique",
            bannerTitle: "Nouvelle Collection",
            videoCaption: "Présentation atelier",
            bannerStyle: "cinema-full",
            logoPosition: "left",
            imagePositionDesktop: "50% 50%",
            imagePositionMobile: "50% 20%",
            imageAspectRatio: "4/5",
            imageSide: "right",
            imageShadow: "md",
            bannerShadow: "lg",
            bannerHeightDesktop: "lg",
            bannerHeightMobile: "md",
            imageFilter: "warm",
            source: "studio",
          },
        },
      ],
      root: {
        props: {
          title: "Accueil",
        },
      },
    };

    expect(safePuckDataSchema.safeParse(validPuckData).success).toBe(true);
    expect(
      saveDraftLayoutSchema.safeParse({
        sections: [],
        puckData: validPuckData,
      }).success
    ).toBe(true);
    expect(
      storeConfigSchema.safeParse({
        customPages: [
          {
            id: "page-1",
            title: "Accueil",
            slug: "accueil",
            puckData: validPuckData,
            updatedAt: "2026-12-19T00:00:00.000Z",
          },
        ],
      }).success
    ).toBe(true);
  });

  it("rejects javascript:, vbscript:, data:text/html, data:image/svg+xml, <script and inline handlers", () => {
    const dangerousCases: Array<Record<string, unknown>> = [
      { content: [{ props: { ctaUrl: "javascript:alert(1)" } }] },
      { content: [{ props: { ctaUrl: "vbscript:msgbox(1)" } }] },
      { content: [{ props: { banner: "data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=" } }] },
      { content: [{ props: { description: "data:text/html,<script>alert(1)</script>" } }] },
      { content: [{ props: { html: "<script>alert(1)</script>" } }] },
      { content: [{ props: { caption: '<img src="x" onerror=alert(1)>' } }] },
      { content: [{ props: { logo: "ftp://evil.example.com/logo.png" } }] },
      { content: [{ props: { videoSource: "ftp://evil.example.com/video.mp4" } }] },
      { content: [{ props: { posterLink: "ftp://evil.example.com/poster.png" } }] },
    ];

    for (const payload of dangerousCases) {
      const res = safePuckDataSchema.safeParse(payload);
      expect(res.success).toBe(false);
    }
  });

  it("rejects prototype pollution keys (__proto__, constructor, prototype)", () => {
    const protoPayload = JSON.parse('{"__proto__":{"polluted":true}}') as Record<string, unknown>;
    expect(safePuckDataSchema.safeParse(protoPayload).success).toBe(false);
    expect(safePuckDataSchema.safeParse({ nested: { constructor: {} } }).success).toBe(false);
    expect(safePuckDataSchema.safeParse({ nested: { prototype: {} } }).success).toBe(false);
  });

  it("rejects nesting depth > 12 and serialized JSON > 750_000 bytes", () => {
    let deep: Record<string, unknown> = { leaf: "ok" };
    for (let i = 0; i < 14; i++) {
      deep = { nested: deep };
    }
    expect(safePuckDataSchema.safeParse(deep).success).toBe(false);

    const oversized = { blob: "a".repeat(750_010) };
    expect(safePuckDataSchema.safeParse(oversized).success).toBe(false);
  });
});
