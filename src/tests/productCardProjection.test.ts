import { describe, it, expect } from "vitest";
import { projectProductForCard } from "../domains/product/productCardProjection";

describe("projectProductForCard", () => {
  it("strips secondary inline base64 data URIs from images and media while preserving primary image", () => {
    const primary = "data:image/jpeg;base64,PRIMARY_THUMB";
    const product = {
      id: "prod-1",
      name: "Pack Soin",
      price: 4500,
      image: primary,
      images: [
        primary,
        "data:image/jpeg;base64,HUGE_SECONDARY_1",
        "data:image/jpeg;base64,HUGE_SECONDARY_2",
      ],
      media: [
        { url: primary, type: "image" },
        { url: "data:image/jpeg;base64,HUGE_MEDIA_2", type: "image" },
      ],
      translations: { ar: { name: "طقم" } },
    };

    const projected = projectProductForCard(product);
    expect(projected.id).toBe("prod-1");
    expect(projected.price).toBe(4500);
    expect(projected.image).toBe(primary);
    expect(projected.images).toEqual([primary]);
    expect(projected.media).toEqual([{ url: primary, type: "image" }]);
    expect(projected.translations).toEqual({ ar: { name: "طقم" } });
  });

  it("returns the same object untouched when images are normal HTTPS URLs", () => {
    const product = {
      id: "prod-2",
      name: "Veste en Cuir",
      price: 12000,
      image: "https://firebasestorage.googleapis.com/v0/b/demo/o/1.jpg",
      images: [
        "https://firebasestorage.googleapis.com/v0/b/demo/o/1.jpg",
        "https://firebasestorage.googleapis.com/v0/b/demo/o/2.jpg",
      ],
    };

    const projected = projectProductForCard(product);
    expect(projected).toBe(product);
    expect(projected.images).toHaveLength(2);
  });
});
