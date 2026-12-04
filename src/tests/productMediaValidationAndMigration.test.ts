import { describe, expect, it, vi } from "vitest";
import {
  parseBase64ImageDataUri,
  validateProductMediaPayload,
} from "../domains/product/productMediaValidator";
import {
  auditAndMigrateProductBase64Images,
  type StorageBucketAdapter,
} from "../domains/product/productBase64Migration.service";

// Minimal valid JPEG SOI + EOI bytes
const VALID_JPEG_BASE64 = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0xff, 0xd9]).toString("base64");
const VALID_JPEG_URI = `data:image/jpeg;base64,${VALID_JPEG_BASE64}`;

// Minimal valid PNG signature bytes
const VALID_PNG_BASE64 = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).toString("base64");
const VALID_PNG_URI = `data:image/png;base64,${VALID_PNG_BASE64}`;

const FAKE_JPEG_URI = `data:image/jpeg;base64,${Buffer.from("not-a-real-jpeg").toString("base64")}`;

describe("productMediaValidator", () => {
  it("accepts clean HTTPS and relative media URLs", () => {
    const res = validateProductMediaPayload({
      image: "https://firebasestorage.googleapis.com/v0/b/test/o/products%2Fa.jpg?alt=media",
      images: [
        "https://firebasestorage.googleapis.com/v0/b/test/o/products%2Fa.jpg?alt=media",
        "/images/placeholders/product.svg",
      ],
      media: [{ url: "https://cdn.example.com/item.webp", type: "image" }],
      variants: [{ id: "v1", name: "Noir", image: "https://cdn.example.com/v1.jpg" }],
    });
    expect(res.isValid).toBe(true);
  });

  it("blocks new inline Base64 images on product creation (POST)", () => {
    const res = validateProductMediaPayload({
      image: VALID_JPEG_URI,
      images: [VALID_JPEG_URI],
    });
    expect(res.isValid).toBe(false);
    expect(res.field).toBe("image");
    expect(res.error).toContain("Base64");
  });

  it("blocks inline Base64 inside secondary images[], media[], and variants[].image", () => {
    expect(
      validateProductMediaPayload({
        image: "https://cdn.example.com/a.jpg",
        images: ["https://cdn.example.com/a.jpg", VALID_PNG_URI],
      }).isValid
    ).toBe(false);

    expect(
      validateProductMediaPayload({
        media: [{ url: VALID_JPEG_URI, type: "image" }],
      }).isValid
    ).toBe(false);

    expect(
      validateProductMediaPayload({
        variants: [{ id: "v1", image: VALID_JPEG_URI }],
      }).isValid
    ).toBe(false);
  });

  it("unconditionally rejects dangerous URI schemes even if present in existingProduct", () => {
    const svgUri = `data:image/svg+xml;base64,${Buffer.from("<svg onload=alert(1)/>").toString("base64")}`;
    expect(
      validateProductMediaPayload(
        { image: svgUri },
        { existingProduct: { image: svgUri } }
      ).isValid
    ).toBe(false);

    expect(
      validateProductMediaPayload({ image: "javascript:alert(1)" }).isValid
    ).toBe(false);
  });

  it("allows editing non-image fields on pre-migration legacy products while still blocking any NEW Base64", () => {
    const existing = {
      image: VALID_JPEG_URI,
      images: [VALID_JPEG_URI],
    };

    // Unchanged legacy image preserved during stock/price edit
    expect(
      validateProductMediaPayload(
        { price: 4200, image: VALID_JPEG_URI, images: [VALID_JPEG_URI] },
        { existingProduct: existing }
      ).isValid
    ).toBe(true);

    // Newly added Base64 image on PUT must still be rejected
    expect(
      validateProductMediaPayload(
        { images: [VALID_JPEG_URI, VALID_PNG_URI] },
        { existingProduct: existing }
      ).isValid
    ).toBe(false);
  });

  it("validates magic bytes in parseBase64ImageDataUri and rejects spoofed or SVG payloads", () => {
    const okJpeg = parseBase64ImageDataUri(VALID_JPEG_URI);
    expect(okJpeg.ok).toBe(true);
    if (okJpeg.ok) {
      expect(okJpeg.data.mimeType).toBe("image/jpeg");
      expect(okJpeg.data.extension).toBe("jpg");
    }

    const fakeJpeg = parseBase64ImageDataUri(FAKE_JPEG_URI);
    expect(fakeJpeg.ok).toBe(false);

    const svgRes = parseBase64ImageDataUri("data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=");
    expect(svgRes.ok).toBe(false);
  });
});

describe("auditAndMigrateProductBase64Images", () => {
  function createMockFirestore(docs: Array<{ id: string; data: Record<string, unknown> }>) {
    const updates = new Map<string, Record<string, unknown>>();
    const audits: Array<Record<string, unknown>> = [];

    const docSnapshots = docs.map((d) => ({
      id: d.id,
      exists: true,
      data: () => d.data,
      ref: {
        update: vi.fn(async (patch: Record<string, unknown>) => {
          updates.set(d.id, patch);
        }),
      },
    }));

    const firestore = {
      collection: vi.fn((name: string) => {
        if (name === "audit_logs") {
          return {
            add: vi.fn(async (entry: Record<string, unknown>) => {
              audits.push(entry);
              return { id: "audit_1" };
            }),
          };
        }
        return {
          limit: vi.fn(() => ({
            get: vi.fn(async () => ({
              empty: docSnapshots.length === 0,
              docs: docSnapshots,
            })),
          })),
          doc: vi.fn((id: string) => ({
            get: vi.fn(async () => {
              const found = docSnapshots.find((s) => s.id === id);
              return found || { id, exists: false, data: () => undefined, ref: { update: vi.fn() } };
            }),
          })),
        };
      }),
    };

    return { firestore, updates, audits };
  }

  it("reports affected products in dry-run mode without writing to Storage or Firestore", async () => {
    const { firestore, updates, audits } = createMockFirestore([
      {
        id: "prod_1",
        data: { sellerId: "seller_abc", image: VALID_JPEG_URI, images: [VALID_JPEG_URI, VALID_PNG_URI] },
      },
      {
        id: "prod_clean",
        data: { sellerId: "seller_abc", image: "https://cdn.example.com/clean.jpg", images: ["https://cdn.example.com/clean.jpg"] },
      },
    ]);

    const uploadSpy = vi.fn();
    const storage: StorageBucketAdapter = {
      name: "test-bucket.firebasestorage.app",
      uploadPublicProductImage: uploadSpy,
      deleteObjectBestEffort: vi.fn(),
    };

    const report = await auditAndMigrateProductBase64Images(
      { dryRun: true },
      { firestore: firestore as never, storage }
    );

    expect(report.dryRun).toBe(true);
    expect(report.scannedProducts).toBe(2);
    expect(report.affectedProducts).toBe(1);
    expect(report.migratedProducts).toBe(0);
    expect(report.details[0]?.uniqueUploads).toBe(2);
    expect(uploadSpy).not.toHaveBeenCalled();
    expect(updates.size).toBe(0);
    expect(audits.length).toBe(0);
  });

  it("deduplicates identical Base64 blobs, updates Firestore atomically, and logs audit", async () => {
    const { firestore, updates, audits } = createMockFirestore([
      {
        id: "prod_1",
        data: {
          sellerId: "seller_abc",
          image: VALID_JPEG_URI,
          images: [VALID_JPEG_URI, VALID_PNG_URI],
          variants: [{ id: "v1", image: VALID_PNG_URI }],
        },
      },
    ]);

    let counter = 0;
    const storage: StorageBucketAdapter = {
      name: "test-bucket.firebasestorage.app",
      uploadPublicProductImage: vi.fn(async ({ storagePath }) => {
        counter++;
        return `https://firebasestorage.googleapis.com/v0/b/test-bucket/o/${encodeURIComponent(storagePath)}?alt=media&token=tok${counter}`;
      }),
      deleteObjectBestEffort: vi.fn(),
    };

    const report = await auditAndMigrateProductBase64Images(
      { dryRun: false, adminId: "admin_uid_1" },
      { firestore: firestore as never, storage }
    );

    expect(report.migratedProducts).toBe(1);
    expect(report.migratedImages).toBe(2); // Deduplicated across image + images[0] and images[1] + variants[0]
    expect(report.failedProducts).toBe(0);

    const patch = updates.get("prod_1");
    expect(patch).toBeDefined();
    expect(String(patch?.image)).toContain("https://firebasestorage.googleapis.com/");
    expect((patch?.images as string[])[0]).toBe(patch?.image);
    expect((patch?.variants as Array<{ image: string }>)[0].image).toBe((patch?.images as string[])[1]);
    expect(audits.length).toBe(1);
  });

  it("rolls back uploaded blobs and leaves Firestore untouched if any image fails validation", async () => {
    const { firestore, updates } = createMockFirestore([
      {
        id: "prod_corrupt",
        data: {
          sellerId: "seller_abc",
          image: VALID_JPEG_URI,
          images: [VALID_JPEG_URI, FAKE_JPEG_URI],
        },
      },
    ]);

    const deleteSpy = vi.fn(async () => undefined);
    const storage: StorageBucketAdapter = {
      name: "test-bucket.firebasestorage.app",
      uploadPublicProductImage: vi.fn(async ({ storagePath }) => `https://storage.test/${storagePath}`),
      deleteObjectBestEffort: deleteSpy,
    };

    const report = await auditAndMigrateProductBase64Images(
      { dryRun: false },
      { firestore: firestore as never, storage }
    );

    expect(report.migratedProducts).toBe(0);
    expect(report.failedProducts).toBe(1);
    expect(updates.size).toBe(0);
    expect(deleteSpy).toHaveBeenCalledTimes(1);
  });
});
