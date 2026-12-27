import { describe, it, expect, vi } from "vitest";

vi.mock("../../config/firebase-admin", () => ({
  admin: { apps: [], storage: () => ({ bucket: vi.fn() }) },
}));

vi.mock("../../utils/logger", () => ({
  safeLogger: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
}));

import { offloadInlineBase64FromSections } from "../../domains/seller/services/storeLayout.mediaOffload";

function buildLargeValidJpegDataUri(): string {
  // Real JPEG SOI + APP0 header padded with valid comment bytes so magic-byte check passes cleanly
  const header = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01]);
  const body = Buffer.alloc(4_000, 0x41);
  return `data:image/jpeg;base64,${Buffer.concat([header, body]).toString("base64")}`;
}

describe("offloadInlineBase64FromSections", () => {
  it("deduplicates identical inline hero base64 images and replaces all 3 slots with one upload", async () => {
    const uri = buildLargeValidJpegDataUri();
    const uploadOrReuseImage = vi.fn(
      async ({ storagePath, buffer, contentType }: { storagePath: string; buffer: Buffer; contentType: string }) => {
        expect(storagePath).toMatch(/^shops\/seller_abc\/studio_migrated_[a-f0-9]+\.jpg$/);
        expect(contentType).toBe("image/jpeg");
        expect(Buffer.isBuffer(buffer)).toBe(true);
        expect(buffer.length).toBeGreaterThan(3_000);
        return {
          url: `https://firebasestorage.googleapis.com/v0/b/test/o/${encodeURIComponent(storagePath)}?alt=media&token=tok1`,
          reused: false,
        };
      }
    );

    const sections = [
      {
        id: "sec_hero_1",
        type: "hero_banner",
        settings: {
          imageUrl: uri,
          backgroundImage: uri,
          cinematicConfig: { image: { src: uri } },
        },
      },
    ];

    const res = await offloadInlineBase64FromSections("seller_abc", sections, { uploadOrReuseImage });

    expect(uploadOrReuseImage).toHaveBeenCalledTimes(1);
    expect(res.summary?.replacedSlots).toBe(3);
    expect(res.summary?.uniqueUploaded).toBe(1);
    expect(res.summary?.bytesFreed).toBeGreaterThan(10_000);
    const updated = res.sections[0].settings;
    expect(updated.imageUrl).toMatch(/^https:\/\/firebasestorage\.googleapis\.com\//);
    expect(updated.backgroundImage).toBe(updated.imageUrl);
    expect(updated.cinematicConfig.image.src).toBe(updated.imageUrl);
  });

  it("fails open when Storage upload throws, preserving original data URI", async () => {
    const uri = buildLargeValidJpegDataUri();
    const uploadOrReuseImage = vi.fn(async () => {
      throw new Error("Permission denied");
    });

    const sections = [{ id: "sec_hero_1", type: "hero_banner", settings: { imageUrl: uri } }];
    const res = await offloadInlineBase64FromSections("seller_abc", sections, { uploadOrReuseImage });

    expect(res.sections[0].settings.imageUrl).toBe(uri);
    expect(res.summary?.replacedSlots).toBe(0);
    expect(res.summary?.failedUploads).toBe(1);
  });

  it("skips small icons and HTTPS URLs with zero Storage calls", async () => {
    const uploadOrReuseImage = vi.fn();
    const sections = [
      {
        id: "sec_hero_1",
        type: "hero_banner",
        settings: {
          imageUrl: "https://example.com/banner.jpg",
          backgroundImage: "data:image/png;base64,iVBORw0KGgo=",
        },
      },
    ];

    const res = await offloadInlineBase64FromSections("seller_abc", sections, { uploadOrReuseImage });
    expect(uploadOrReuseImage).not.toHaveBeenCalled();
    expect(res.summary).toBeNull();
  });
});
