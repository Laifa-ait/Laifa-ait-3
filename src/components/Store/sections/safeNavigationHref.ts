import React from "react";
import type { CategoryItem } from "../../../domains/seller/customPage.types";

const BUILTIN_SECTION_ANCHORS: Record<string, string> = {
  "#new-arrivals": "new_arrivals",
  "#livraison": "delivery_info",
  "#faq": "faq_accordion",
  "#contact": "contact_footer",
};

const UNSAFE_HREF_PATTERN = /[<>]|javascript:|vbscript:|data:/i;

function hasAsciiControlChars(value: string): boolean {
  for (let i = 0; i < value.length; i++) {
    if (value.charCodeAt(i) <= 31) return true;
  }
  return false;
}

export function safeNavigationHref(target?: string): string | undefined {
  const value = target?.trim();
  if (!value || hasAsciiControlChars(value) || UNSAFE_HREF_PATTERN.test(value)) return undefined;
  if (value.startsWith("#") || (value.startsWith("/") && !value.startsWith("//"))) return value;
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? value : undefined;
  } catch {
    return undefined;
  }
}

export function parseSmartLinkProductIds(value?: string): string[] {
  const trimmed = (value || "").trim();
  if (!trimmed) return [];
  if (trimmed.startsWith("#products:")) {
    return trimmed
      .replace("#products:", "")
      .split(",")
      .map((id) => id.trim())
      .filter(Boolean);
  }
  if (trimmed.startsWith("#product:")) {
    const single = trimmed.replace("#product:", "").trim();
    return single ? [single] : [];
  }
  if (trimmed.startsWith("/product/")) {
    const single = trimmed.replace("/product/", "").split("?")[0].trim();
    return single ? [single] : [];
  }
  return [];
}

export function handleSmartLinkClick(
  href: string | undefined,
  e: React.MouseEvent,
  collectionTitle?: string
): boolean {
  const clean = (href || "").trim();
  if (!clean) return false;

  if (clean.startsWith("#products:") || clean.startsWith("#product:")) {
    const ids = parseSmartLinkProductIds(clean);
    if (ids.length > 0) {
      e.preventDefault();
      const customCategory: CategoryItem = {
        id: "selection-produits",
        name: collectionTitle || "Sélection de Produits",
        slug: "selection-produits",
        productIds: ids,
        description: `${ids.length} article${ids.length > 1 ? "s" : ""} sélectionné${
          ids.length > 1 ? "s" : ""
        }`,
      };
      window.dispatchEvent(
        new CustomEvent("studio:navigate-page", {
          detail: {
            viewMode: "category",
            categorySlug: "selection-produits",
            categoryItem: customCategory,
          },
        })
      );
      return true;
    }
  }

  if (clean.startsWith("#rayon:") || clean.startsWith("#category=")) {
    const rawSlug = clean.startsWith("#rayon:")
      ? clean.replace("#rayon:", "")
      : clean.replace("#category=", "");
    let slug = rawSlug.trim();
    try {
      slug = decodeURIComponent(slug);
    } catch {
      // ignore malformed URI component
    }
    if (slug) {
      e.preventDefault();
      window.dispatchEvent(
        new CustomEvent("studio:navigate-page", {
          detail: {
            viewMode: "category",
            categorySlug: slug,
          },
        })
      );
      return true;
    }
  }

  if (clean === "#catalog") {
    e.preventDefault();
    window.dispatchEvent(
      new CustomEvent("studio:navigate-page", {
        detail: { viewMode: "collection" },
      })
    );
    return true;
  }

  if (clean.startsWith("#")) {
    const rawAnchor = clean.slice(1);
    const escapedAnchor =
      typeof CSS !== "undefined" && typeof CSS.escape === "function"
        ? CSS.escape(rawAnchor)
        : rawAnchor.replace(/["\\]/g, "\\$&");
    const mappedType = BUILTIN_SECTION_ANCHORS[clean];
    const targetEl =
      document.getElementById(rawAnchor) ||
      document.querySelector(`[data-anchor-id="${escapedAnchor}"]`) ||
      (mappedType ? document.querySelector(`[data-section-type="${mappedType}"]`) : null);
    if (targetEl) {
      e.preventDefault();
      const prefersReduced =
        typeof window !== "undefined" &&
        window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      targetEl.scrollIntoView({ behavior: prefersReduced ? "auto" : "smooth", block: "start" });
      return true;
    }
  }

  return false;
}
