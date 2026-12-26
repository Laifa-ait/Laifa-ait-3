import { createContext, useContext } from "react";
import type { Product } from "../../../../../domains/product/product.types";
import type { SellerStoreConfig } from "../../../../../domains/seller/customPage.types";
import { formatProductPriceDzd } from "./product.adapter";

export const PuckDataBindingContext = createContext<Product | null>(null);

export const useBoundProduct = (): Product | null => useContext(PuckDataBindingContext);

export const ALLOWED_DATA_BINDING_TOKENS = [
  "{{product.name}}",
  "{{product.price}}",
  "{{product.promoPrice}}",
  "{{product.category}}",
  "{{product.description}}",
  "{{product.image}}",
  "{{product.id}}",
  "{{store.shopName}}",
  "{{store.shopDescription}}",
  "{{store.wilaya}}",
  "{{store.logoUrl}}",
  "{{store.bannerUrl}}",
] as const;

const TOKEN_RE = /\{\{\s*(product|store)\.([a-zA-Z0-9_]+)\s*\}\}/g;

function readBindingValue(
  scope: "product" | "store",
  key: string,
  product: Product | null | undefined,
  storeConfig: SellerStoreConfig | null | undefined
): string | null {
  if (scope === "product") {
    if (!product) return null;
    switch (key) {
      case "id":
        return product.id || "";
      case "name":
        return String(product.name || "");
      case "price":
        return formatProductPriceDzd(Number(product.price ?? 0));
      case "promoPrice":
        return typeof product.promoPrice === "number" && product.promoPrice > 0
          ? formatProductPriceDzd(product.promoPrice)
          : formatProductPriceDzd(Number(product.price ?? 0));
      case "category":
        return String(product.category || "");
      case "description":
        return String(product.description || "");
      case "image":
        return String(product.image || product.images?.[0] || "");
      default:
        return null;
    }
  }
  if (!storeConfig) return null;
  switch (key) {
    case "shopName":
      return String(storeConfig.shopName || "");
    case "shopDescription":
      return String(storeConfig.shopDescription || "");
    case "wilaya":
      return String(storeConfig.wilaya || "");
    case "logoUrl":
      return String(storeConfig.logoUrl || "");
    case "bannerUrl":
      return String(storeConfig.bannerUrl || "");
    default:
      return null;
  }
}

/**
 * Safely interpolates allowlisted `{{product.*}}` / `{{store.*}}` tokens with zero eval.
 * Falls back cleanly to a readable placeholder in edit mode or empty/original text.
 */
export function resolveDataBindingText(
  template: string | undefined,
  product: Product | null | undefined,
  storeConfig: SellerStoreConfig | null | undefined,
  isEditable = false
): string {
  if (!template) return "";
  if (!template.includes("{{")) return template;
  return template.replace(TOKEN_RE, (fullMatch, scope: string, key: string) => {
    if (scope !== "product" && scope !== "store") return fullMatch;
    const resolved = readBindingValue(scope, key, product, storeConfig);
    if (resolved !== null) return resolved;
    return isEditable ? fullMatch : "";
  });
}

export function resolveBoundMediaUrl(
  rawUrl: string | undefined,
  product: Product | null | undefined,
  storeConfig: SellerStoreConfig | null | undefined
): string {
  if (!rawUrl) return "";
  const trimmed = rawUrl.trim();
  if (!trimmed.includes("{{")) return trimmed;
  return resolveDataBindingText(trimmed, product, storeConfig, false).trim();
}
