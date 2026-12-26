import { describe, expect, it } from "vitest";
import type { OlmartPuckData } from "../../pages/Seller/StoreBuilder/engine/puck.types";
import { buildAtomicPuckSyncAction } from "../../pages/Seller/StoreBuilder/engine/puckAtomicSync";

function baseDoc(): OlmartPuckData {
  return {
    root: { props: { title: "Ma Boutique", schemaVersion: 3 } },
    content: [
      { type: "HeroBannerBlock", props: { id: "hero_1", title: "Initial", settings: { title: "Initial" } } },
      { type: "SpacerBlock", props: { id: "sp_1", heightPx: 32, showDivider: false } },
    ],
  } as unknown as OlmartPuckData;
}

describe("buildAtomicPuckSyncAction", () => {
  it("dispatches atomic replace when only a single top-level block changes", () => {
    const prev = baseDoc();
    const next = baseDoc();
    (next.content[0].props as Record<string, unknown>).title = "Modifié";

    const action = buildAtomicPuckSyncAction(prev, next);
    expect(action).toEqual({
      type: "replace",
      destinationZone: "root:default-zone",
      destinationIndex: 0,
      data: next.content[0],
    });
  });

  it("dispatches atomic replaceRoot when only root props change", () => {
    const prev = baseDoc();
    const next = baseDoc();
    next.root = { props: { title: "Nouveau Nom", schemaVersion: 3 } };

    expect(buildAtomicPuckSyncAction(prev, next)).toEqual({
      type: "replaceRoot",
      root: next.root,
    });
  });

  it("falls back to setData when content length or multiple blocks change", () => {
    const prev = baseDoc();
    const next = baseDoc();
    next.content = [next.content[0]];

    expect(buildAtomicPuckSyncAction(prev, next)?.type).toBe("setData");
  });

  it("returns null when documents are identical", () => {
    const doc = baseDoc();
    expect(buildAtomicPuckSyncAction(doc, baseDoc())).toBeNull();
  });
});
