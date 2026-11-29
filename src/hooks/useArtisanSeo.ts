import { useEffect } from "react";

export interface ArtisanSeoConfig {
  title: string;
  description: string;
  canonicalPath?: string;
  image?: string;
  noIndex?: boolean;
  jsonLd?: Record<string, unknown> | Array<Record<string, unknown>>;
}

function upsertMeta(attr: "name" | "property", key: string, content: string): void {
  let el = document.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function upsertCanonical(href: string): void {
  let link = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement("link");
    link.setAttribute("rel", "canonical");
    document.head.appendChild(link);
  }
  link.setAttribute("href", href);
}

const JSON_LD_ID = "oa-artisan-jsonld";

export function useArtisanSeo(config: ArtisanSeoConfig): void {
  const { title, description, canonicalPath, image, noIndex, jsonLd } = config;
  const serializedJsonLd = jsonLd ? JSON.stringify(jsonLd) : "";

  useEffect(() => {
    const prevTitle = document.title;
    document.title = title;

    upsertMeta("name", "description", description);
    upsertMeta("property", "og:title", title);
    upsertMeta("property", "og:description", description);
    upsertMeta("property", "og:type", "website");
    upsertMeta("name", "twitter:card", "summary_large_image");
    upsertMeta("name", "twitter:title", title);
    upsertMeta("name", "twitter:description", description);

    if (image) {
      upsertMeta("property", "og:image", image);
      upsertMeta("name", "twitter:image", image);
    }

    upsertMeta("name", "robots", noIndex ? "noindex, nofollow" : "index, follow");

    if (canonicalPath) {
      const origin = window.location.origin;
      const cleanPath = canonicalPath.startsWith("/") ? canonicalPath : `/${canonicalPath}`;
      const fullUrl = `${origin}${cleanPath}`;
      upsertCanonical(fullUrl);
      upsertMeta("property", "og:url", fullUrl);
    }

    const existingScript = document.getElementById(JSON_LD_ID);
    if (existingScript) existingScript.remove();

    if (serializedJsonLd) {
      const script = document.createElement("script");
      script.id = JSON_LD_ID;
      script.type = "application/ld+json";
      script.textContent = serializedJsonLd;
      document.head.appendChild(script);
    }

    return () => {
      document.title = prevTitle;
      const currentScript = document.getElementById(JSON_LD_ID);
      if (currentScript) currentScript.remove();
    };
  }, [title, description, canonicalPath, image, noIndex, serializedJsonLd]);
}
