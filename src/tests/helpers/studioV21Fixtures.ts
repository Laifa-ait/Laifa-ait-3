export function buildV21SamplePuckData(): Record<string, unknown> {
  return {
    root: { props: { title: "Vitrine V2.1", schemaVersion: 3 } },
    content: [
      {
        type: "Frame",
        props: {
          id: "fr_1", label: "Header Flex", direction: "row", wrap: "wrap",
          gapPx: 24, justify: "space-between", align: "center", paddingX: 20,
          paddingY: 16, minHeightPx: 120, maxWidth: "wide", overflow: "visible",
          sticky: false, borderRadiusPx: 16,
          children: [
            {
              type: "Grid",
              props: {
                id: "gr_1", colsDesktop: 4, colsTablet: 2, colsMobile: 1,
                gapX: 16, gapY: 20, alignItems: "stretch", justifyItems: "stretch",
                subgrid: true, paddingX: 8, paddingY: 8, borderRadiusPx: 8,
                children: [
                  {
                    type: "ArtboardOverlay",
                    props: {
                      id: "ao_1", heightPx: 300, borderRadiusPx: 12, overflow: "clip",
                      children: [
                        {
                          type: "OverlayItem",
                          props: {
                            id: "oi_1", insetInlineStartPct: 10, topPct: 20,
                            widthPct: 50, zIndex: 4, rotateDeg: -5, opacity: 0.85,
                            children: [],
                          },
                        },
                      ],
                    },
                  },
                ],
              },
            },
          ],
        },
      },
    ],
  };
}

export function buildV21NestedChain(depth: number): Record<string, unknown> {
  const leaf: Record<string, unknown> = {
    type: "OverlayItem",
    props: {
      id: `leaf_${depth}`, label: "Badge Promo", insetInlineStartPct: 12,
      topPct: 16, widthPct: 35, zIndex: 5, rotateDeg: -4, opacity: 0.9, children: [],
    },
  };
  let current = leaf;
  const types = ["Frame", "Grid", "ArtboardOverlay", "SectionContainer"];
  for (let i = depth - 1; i >= 0; i -= 1) {
    const t = types[i % types.length];
    const specificProps =
      t === "Frame"
        ? {
            direction: "row", wrap: "wrap", gapPx: 12, justify: "space-between",
            align: "center", paddingX: 16, paddingY: 16, minHeightPx: 0,
            maxWidth: "contained", overflow: "visible", sticky: false, borderRadiusPx: 12,
          }
        : t === "Grid"
          ? {
              colsDesktop: 4, colsTablet: 2, colsMobile: 1, gapX: 16, gapY: 16,
              alignItems: "stretch", justifyItems: "stretch", subgrid: true,
              paddingX: 0, paddingY: 0, borderRadiusPx: 0,
            }
          : t === "ArtboardOverlay"
            ? { heightPx: 360, borderRadiusPx: 16, overflow: "clip" }
            : { maxWidth: "contained", paddingY: "md", paddingX: "md", borderRadius: "md" };
    current = {
      type: t,
      props: {
        id: `node_${i}`, label: `Niveau ${i}`, ...specificProps,
        styleAst: {
          desktop: {
            base: {
              backgroundImage: "linear-gradient(120deg, #0f172a, #2563eb)",
              padding: "12px; background-image: url(javascript:alert(1))",
            },
          },
        },
        children: [current],
      },
    };
  }
  return current;
}
