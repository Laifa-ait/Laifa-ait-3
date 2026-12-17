import type { Product } from "../../../../../domains/product/product.types";

export interface ProductBlockSelectionCriteria {
  productIds?: string[];
  categoryFilter?: string;
  sortBy?: "featured" | "newest" | "price_asc" | "price_desc" | "bestsellers";
  maxItems?: number;
  inStockOnly?: boolean;
}

export interface ResolvedProductReference {
  id: string;
  product: Product | null;
  isMissing: boolean;
}

function getEffectivePrice(product: Product): number {
  if (typeof product.flashPrice === "number" && product.flashSaleActive) {
    return product.flashPrice;
  }
  if (typeof product.promoPrice === "number" && product.promoPrice > 0) {
    return product.promoPrice;
  }
  return typeof product.price === "number" ? product.price : 0;
}

/**
 * Resolves live seller products from persisted references (IDs + dynamic criteria).
 * Never stores or duplicates full product documents in Puck layout JSON.
 */
export function resolveLiveProductsForBlock(
  catalog: readonly Product[],
  criteria: ProductBlockSelectionCriteria
): Product[] {
  const safeCatalog = Array.isArray(catalog) ? catalog : [];
  const limit = Math.max(1, Math.min(48, criteria.maxItems ?? 8));

  const stockFiltered = criteria.inStockOnly
    ? safeCatalog.filter((p) => (typeof p.stock === "number" ? p.stock > 0 : true))
    : safeCatalog;

  if (Array.isArray(criteria.productIds) && criteria.productIds.length > 0) {
    const byId = new Map<string, Product>();
    for (const item of stockFiltered) {
      byId.set(item.id, item);
    }
    const resolved: Product[] = [];
    for (const rawId of criteria.productIds) {
      const id = typeof rawId === "string" ? rawId.trim() : "";
      const found = id ? byId.get(id) : undefined;
      if (found) {
        resolved.push(found);
      }
      if (resolved.length >= limit) break;
    }
    return resolved;
  }

  let working = [...stockFiltered];

  if (criteria.categoryFilter && criteria.categoryFilter.trim()) {
    const target = criteria.categoryFilter.trim().toLowerCase();
    working = working.filter(
      (p) =>
        (p.category || "").trim().toLowerCase() === target ||
        (p.subcategory || p.subCategory || "").trim().toLowerCase() === target
    );
  }

  if (criteria.sortBy === "price_asc") {
    working.sort((a, b) => getEffectivePrice(a) - getEffectivePrice(b));
  } else if (criteria.sortBy === "price_desc") {
    working.sort((a, b) => getEffectivePrice(b) - getEffectivePrice(a));
  } else if (criteria.sortBy === "bestsellers") {
    working.sort((a, b) => (b.salesCount ?? 0) - (a.salesCount ?? 0));
  } else if (criteria.sortBy === "featured") {
    working.sort((a, b) => Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured)));
  }

  return working.slice(0, limit);
}

export function resolveProductReferences(
  catalog: readonly Product[],
  productIds: readonly string[]
): ResolvedProductReference[] {
  const byId = new Map<string, Product>(catalog.map((p) => [p.id, p]));
  return productIds
    .filter((id): id is string => typeof id === "string" && id.trim().length > 0)
    .map((id) => {
      const product = byId.get(id) ?? null;
      return { id, product, isMissing: product === null };
    });
}

export function extractCatalogCategories(catalog: readonly Product[]): string[] {
  const set = new Set<string>();
  for (const item of catalog) {
    if (typeof item.category === "string" && item.category.trim()) {
      set.add(item.category.trim());
    }
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b, "fr"));
}

export function formatProductPriceDzd(price: number): string {
  const safePrice = Number.isFinite(price) ? Math.max(0, Math.round(price)) : 0;
  return `${safePrice.toLocaleString("fr-DZ")} DA`;
}
