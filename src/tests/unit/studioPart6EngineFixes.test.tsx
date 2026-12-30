// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

import { sanitizeOlmartPuckData } from "../../pages/Seller/StoreBuilder/engine/puck.data";
import { resolveZoneListForToolbar } from "../../pages/Seller/StoreBuilder/engine/PuckBlockActionToolbar";
import { clearCopiedBlockStyle, copyBlockStyle, resolvePastedStylePatch } from "../../pages/Seller/StoreBuilder/engine/adapters/atelierStyleClipboard";
import { resolveAtelierBoxStyle } from "../../pages/Seller/StoreBuilder/engine/adapters/atelierBoxStyleHelper";

describe("Partie 6 — Moteur Puck, Synchronisation & Conteneurs Atelier", () => {
  it("sanitizes unsafe URLs and rich text inside non-slot arrays in sanitizeOlmartPuckData", () => {
    const raw = {
      root: { props: { title: "Test", schemaVersion: 1 } },
      content: [
        {
          type: "PromoCarouselBlock",
          props: {
            id: "pc_1",
            sectionType: "promo_carousel",
            settings: {
              slides: [
                {
                  id: "s1",
                  imageUrl: "javascript:alert(1)",
                  link: "https://olmart.dz/promo",
                  body: '<p>OK</p><script>alert(1)</script>',
                },
              ],
            },
          },
        },
      ],
    };
    const clean = sanitizeOlmartPuckData(raw);
    const settings = (clean.content[0]?.props as unknown as { settings: { slides: Array<Record<string, unknown>> } }).settings;
    expect(settings.slides[0].imageUrl).toBe("");
    expect(settings.slides[0].link).toBe("https://olmart.dz/promo");
    expect(String(settings.slides[0].body)).not.toContain("<script");
  });

  it("validates backgroundColor strictly in resolveAtelierBoxStyle", () => {
    expect(resolveAtelierBoxStyle({ backgroundColor: "url(javascript:alert(1))" }).backgroundColor).toBeUndefined();
    expect(resolveAtelierBoxStyle({ backgroundColor: "expression(alert(1))" }).backgroundColor).toBeUndefined();
    expect(resolveAtelierBoxStyle({ backgroundColor: "#0F172A" }).backgroundColor).toBe("#0F172A");
    expect(resolveAtelierBoxStyle({ backgroundColor: "var(--store-surface, #FFFFFF)" }).backgroundColor).toBe("var(--store-surface, #FFFFFF)");
  });

  it("sanitizes styleAst when copying and pasting styles via atelierStyleClipboard", () => {
    clearCopiedBlockStyle();
    const snap = copyBlockStyle("Frame", {
      backgroundColor: "#FFFFFF",
      styleAst: {
        desktop: {
          base: {
            backgroundColor: "#F8FAFC",
            backgroundImage: "url(javascript:alert(1))",
          },
        },
      },
    });
    expect(snap).not.toBeNull();
    const patch = resolvePastedStylePatch("Grid", snap);
    const desktopBase = ((patch?.styleAst as { desktop?: { base?: Record<string, unknown> } })?.desktop?.base) || {};
    expect(desktopBase.backgroundColor).toBe("#F8FAFC");
    expect(desktopBase.backgroundImage).toBeUndefined();
    clearCopiedBlockStyle();
  });

  it("resolves nested Puck 0.24 slots stored inside props for PuckBlockActionToolbar", () => {
    const nested = resolveZoneListForToolbar(
      {
        content: [
          {
            props: {
              id: "frame_1",
              children: [{ props: { id: "btn_1" } }, { props: { id: "btn_2", isLocked: true } }],
            },
          },
        ],
      },
      "frame_1:children"
    );
    expect(nested).toHaveLength(2);
    expect(nested[0]?.props?.id).toBe("btn_1");
    expect(nested[1]?.props?.isLocked).toBe(true);
  });

  it("uses --studio-* dark tokens in PuckBlockActionToolbar and validates container backgrounds", () => {
    const toolbarSrc = fs.readFileSync(path.resolve("src/pages/Seller/StoreBuilder/engine/PuckBlockActionToolbar.tsx"), "utf8");
    expect(toolbarSrc).toContain("var(--studio-amber)");
    expect(toolbarSrc).toContain("var(--studio-red)");
    expect(toolbarSrc).not.toContain("bg-amber-50/70");
    expect(toolbarSrc).not.toMatch(/hover:bg-rose-50(?![0-9])/);

    for (const file of ["atelierFrameContainer.tsx", "atelierGridContainer.tsx", "atelierOverlayContainers.tsx"]) {
      const src = fs.readFileSync(path.resolve("src/pages/Seller/StoreBuilder/engine/catalog", file), "utf8");
      expect(src).toContain("resolveAtelierBoxStyle({ backgroundColor,");
      expect(src).not.toContain("backgroundColor: backgroundColor || undefined");
    }
  });
});
