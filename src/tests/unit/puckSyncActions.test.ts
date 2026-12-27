import { describe, it, expect } from "vitest";
import { planPuckSyncActions, ROOT_PUCK_ZONE } from "../../pages/Seller/StoreBuilder/engine/puckSyncActions";
import type { OlmartPuckData } from "../../pages/Seller/StoreBuilder/engine/puck.types";

function makeDoc(
  content: OlmartPuckData["content"],
  title = "Boutique Test"
): OlmartPuckData {
  return {
    root: {
      props: {
        title,
        schemaVersion: 3,
      },
    },
    content,
  };
}

const noopLookup = () => null;

describe("planPuckSyncActions", () => {
  it("emits atomic replace only for changed top-level items (no setData)", () => {
    const hero = {
      type: "HeroBannerBlock",
      props: { id: "hero_1", settings: { title: "Ancien titre" } },
    };
    const grid = {
      type: "ProductGridBlock",
      props: { id: "grid_1", settings: { title: "Catalogue" } },
    };
    const updatedHero = {
      type: "HeroBannerBlock",
      props: { id: "hero_1", settings: { title: "Nouveau titre" } },
    };

    const actions = planPuckSyncActions(
      makeDoc([hero, grid] as OlmartPuckData["content"]),
      makeDoc([updatedHero, grid] as OlmartPuckData["content"]),
      noopLookup
    );

    expect(actions).toEqual([
      {
        type: "replace",
        data: updatedHero,
        destinationZone: ROOT_PUCK_ZONE,
        destinationIndex: 0,
      },
    ]);
  });

  it("emits replaceRoot when only root props changed", () => {
    const hero = {
      type: "HeroBannerBlock",
      props: { id: "hero_1", settings: { title: "Titre" } },
    };
    const actions = planPuckSyncActions(
      makeDoc([hero] as OlmartPuckData["content"], "Ancien nom"),
      makeDoc([hero] as OlmartPuckData["content"], "Nouveau nom"),
      noopLookup
    );

    expect(actions).toEqual([
      {
        type: "replaceRoot",
        root: { props: { title: "Nouveau nom", schemaVersion: 3 } },
      },
    ]);
  });

  it("targets nested slot child directly when selector is available", () => {
    const nestedOld = {
      type: "HeroBannerBlock",
      props: { id: "nested_hero", settings: { title: "V1" } },
    };
    const nestedNew = {
      type: "HeroBannerBlock",
      props: { id: "nested_hero", settings: { title: "V2" } },
    };
    const containerOld = {
      type: "SectionContainer",
      props: { id: "container_1", children: [nestedOld] },
    };
    const containerNew = {
      type: "SectionContainer",
      props: { id: "container_1", children: [nestedNew] },
    };

    const actions = planPuckSyncActions(
      makeDoc([containerOld] as OlmartPuckData["content"]),
      makeDoc([containerNew] as OlmartPuckData["content"]),
      (id) => (id === "nested_hero" ? { zone: "container_1:children", index: 0 } : null)
    );

    expect(actions).toEqual([
      {
        type: "replace",
        data: nestedNew,
        destinationZone: "container_1:children",
        destinationIndex: 0,
      },
    ]);
  });

  it("emits insert + replace for a single added block", () => {
    const hero = {
      type: "HeroBannerBlock",
      props: { id: "hero_1", settings: { title: "Hero" } },
    };
    const faq = {
      type: "FaqAccordionBlock",
      props: { id: "faq_1", settings: { title: "FAQ" } },
    };

    const actions = planPuckSyncActions(
      makeDoc([hero] as OlmartPuckData["content"]),
      makeDoc([hero, faq] as OlmartPuckData["content"]),
      noopLookup
    );

    expect(actions).toEqual([
      {
        type: "insert",
        componentType: "FaqAccordionBlock",
        destinationZone: ROOT_PUCK_ZONE,
        destinationIndex: 1,
        id: "faq_1",
      },
      {
        type: "replace",
        data: faq,
        destinationZone: ROOT_PUCK_ZONE,
        destinationIndex: 1,
      },
    ]);
  });

  it("emits remove for a single deleted block", () => {
    const hero = {
      type: "HeroBannerBlock",
      props: { id: "hero_1", settings: { title: "Hero" } },
    };
    const faq = {
      type: "FaqAccordionBlock",
      props: { id: "faq_1", settings: { title: "FAQ" } },
    };

    const actions = planPuckSyncActions(
      makeDoc([hero, faq] as OlmartPuckData["content"]),
      makeDoc([hero] as OlmartPuckData["content"]),
      noopLookup
    );

    expect(actions).toEqual([{ type: "remove", zone: ROOT_PUCK_ZONE, index: 1 }]);
  });

  it("falls back to setData when blocks are reordered or replaced wholesale", () => {
    const a = { type: "HeroBannerBlock", props: { id: "a" } };
    const b = { type: "FaqAccordionBlock", props: { id: "b" } };
    const next = makeDoc([b, a] as OlmartPuckData["content"]);

    const actions = planPuckSyncActions(
      makeDoc([a, b] as OlmartPuckData["content"]),
      next,
      noopLookup
    );

    expect(actions).toEqual([{ type: "setData", data: next }]);
  });
});
