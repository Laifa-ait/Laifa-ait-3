import { describe, it, expect } from "vitest";
import { sanitizeStyleAst, MAX_STYLE_AST_BYTES } from "../../security/styleAstValidator";
import {
  PUCK_MAX_NESTING_DEPTH,
  PUCK_MAX_NODES_TOTAL,
  PUCK_MAX_PAYLOAD_BYTES,
  validateAndSanitizePuckLayout,
} from "../../security/puckLayoutValidator";
import { isSafePuckCssColor } from "../../security/puckCssColor";

describe("Style AST Validator & Unified Puck Limits (V1)", () => {
  it("accepts safe Flexbox, Grid, gradients, shadows, backdrop-filter, clip-path, transforms and RTL logical props", () => {
    const clean = sanitizeStyleAst({
      desktop: {
        base: {
          display: "grid",
          gridTemplateColumns: "repeat(3, minmax(220px, 1fr))",
          gap: "16px 24px",
          paddingInlineStart: "clamp(16px, 4vw, 48px)",
          textAlign: "start",
          backgroundImage: "linear-gradient(135deg, #0f172a 0%, #2563eb 100%)",
          backgroundColor: "oklch(0.95 0.02 250)",
          boxShadow: "0px 10px 30px -10px rgba(15, 23, 42, 0.25)",
          backdropFilter: "blur(12px) saturate(120%)",
          clipPath: "polygon(0 0, 100% 0, 100% 85%, 0 100%)",
          transform: "translateY(-4px) scale(1.02)",
          opacity: 0.92,
          zIndex: 5,
        },
        hover: {
          transform: "scale(1.04)",
          opacity: 1,
        },
      },
      mobile: {
        base: {
          gridTemplateColumns: "1fr",
          gap: "12px",
        },
      },
    });

    expect(clean.desktop?.base?.display).toBe("grid");
    expect(clean.desktop?.base?.backgroundImage).toContain("linear-gradient");
    expect(clean.desktop?.base?.backgroundColor).toBe("oklch(0.95 0.02 250)");
    expect(clean.desktop?.hover?.opacity).toBe(1);
    expect(clean.mobile?.base?.gridTemplateColumns).toBe("1fr");
  });

  it("strips CSS injection vectors, url(), expression(), @import, prototype keys and out-of-range values", () => {
    const injected = JSON.parse(`{
      "desktop": {
        "base": {
          "backgroundImage": "url(https://evil.example/x.png)",
          "color": "red; background: url(javascript:alert(1))",
          "padding": "12px; } body { display: none",
          "transform": "expression(alert(1))",
          "clipPath": "polygon(0 0); @import 'x'",
          "backgroundColor": "data:image/svg+xml;base64,PHN2Zz4=",
          "opacity": 4,
          "zIndex": 99999,
          "fontSize": "18px",
          "__proto__": { "polluted": true }
        }
      }
    }`);

    const clean = sanitizeStyleAst(injected);
    expect(clean.desktop?.base?.fontSize).toBe("18px");
    expect(clean.desktop?.base?.backgroundImage).toBeUndefined();
    expect(clean.desktop?.base?.color).toBeUndefined();
    expect(clean.desktop?.base?.padding).toBeUndefined();
    expect(clean.desktop?.base?.transform).toBeUndefined();
    expect(clean.desktop?.base?.clipPath).toBeUndefined();
    expect(clean.desktop?.base?.backgroundColor).toBeUndefined();
    expect(clean.desktop?.base?.opacity).toBeUndefined();
    expect(clean.desktop?.base?.zIndex).toBeUndefined();
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it("rejects oversized styleAst payloads above MAX_STYLE_AST_BYTES", () => {
    const huge = { desktop: { base: { fontFamily: "A".repeat(MAX_STYLE_AST_BYTES + 100) } } };
    expect(() => sanitizeStyleAst(huge)).toThrow(/limite autorisée/i);
  });

  it("supports safe oklch() in puckCssColor while blocking url()", () => {
    expect(isSafePuckCssColor("oklch(0.62 0.21 255 / 0.85)")).toBe(true);
    expect(isSafePuckCssColor("url(https://evil.test/a.png)")).toBe(false);
  });

  it("aligns Puck validator limits and sanitizes styleAst inside Puck nodes", () => {
    expect(PUCK_MAX_PAYLOAD_BYTES).toBe(750_000);
    expect(PUCK_MAX_NODES_TOTAL).toBe(250);
    expect(PUCK_MAX_NESTING_DEPTH).toBe(8);

    const validated = validateAndSanitizePuckLayout({
      root: { props: { title: "Boutique Test", schemaVersion: 3 } },
      content: [
        {
          type: "SectionContainer",
          props: {
            id: "sec_1",
            styleAst: {
              desktop: {
                base: {
                  backgroundImage: "linear-gradient(90deg, #111827, #2563eb)",
                  padding: "24px; color: red",
                },
              },
            },
            children: [],
          },
        },
      ],
    });

    const firstProps = validated.puckData.content[0].props as {
      styleAst?: { desktop?: { base?: Record<string, unknown> } };
    };
    expect(firstProps.styleAst?.desktop?.base?.backgroundImage).toBe("linear-gradient(90deg, #111827, #2563eb)");
    expect(firstProps.styleAst?.desktop?.base?.padding).toBeUndefined();
  });
});
