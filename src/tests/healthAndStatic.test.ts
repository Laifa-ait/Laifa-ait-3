import { describe, it, expect, afterEach } from "vitest";
import * as fs from "node:fs";
import * as path from "node:path";
import { isFrontendReady } from "../services/ViteStaticService";

describe("Health & Static Service Verification", () => {
  const originalEnv = process.env.NODE_ENV;

  afterEach(() => {
    process.env.NODE_ENV = originalEnv;
  });

  describe("Frontend Readiness in Development", () => {
    it("returns true in development mode", () => {
      process.env.NODE_ENV = "development";
      expect(isFrontendReady()).toBe(true);
    });
  });

  describe("Frontend Readiness in Production", () => {
    it("returns false if static build template was not successfully cached", () => {
      process.env.NODE_ENV = "production";
      expect(isFrontendReady()).toBe(false);
    });
  });

  describe("index.html CSP Compliance (PRF-02)", () => {
    it("contains no inline onload handler and loads Google Fonts with a standard stylesheet link", () => {
      const html = fs.readFileSync(path.resolve(process.cwd(), "index.html"), "utf8");
      expect(html).not.toMatch(/\bonload\s*=/i);
      expect(html).toContain('<link rel="preconnect" href="https://fonts.googleapis.com" />');
      expect(html).toContain('<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />');
      expect(html).toMatch(
        /<link\s+rel="stylesheet"\s+href="https:\/\/fonts\.googleapis\.com\/css2\?[^"]*display=swap"\s*\/>/
      );
    });
  });
});
