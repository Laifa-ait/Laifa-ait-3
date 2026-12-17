import React from "react";
import { normalizeLegacyOrRichHtml } from "../../../../../security/puckRichTextSanitizer";

interface SafeRichHtmlRendererProps {
  content: string | React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

const ALLOWED_TAGS = new Set([
  "p", "br", "hr", "strong", "b", "em", "i", "u", "s", "del",
  "h2", "h3", "h4", "ul", "ol", "li", "blockquote", "a", "span",
]);

function extractSafeTextAlign(el: HTMLElement): React.CSSProperties | undefined {
  const align = el.style?.textAlign?.toLowerCase();
  if (align === "left" || align === "center" || align === "right" || align === "justify") {
    return { textAlign: align };
  }
  return undefined;
}

function domNodeToReact(node: ChildNode, key: string): React.ReactNode {
  if (node.nodeType === Node.TEXT_NODE) {
    return node.textContent;
  }
  if (node.nodeType !== Node.ELEMENT_NODE) {
    return null;
  }

  const el = node as HTMLElement;
  const tag = el.tagName.toLowerCase();
  const children = Array.from(el.childNodes).map((child, idx) =>
    domNodeToReact(child, `${key}-${idx}`)
  );

  if (!ALLOWED_TAGS.has(tag)) {
    return React.createElement(React.Fragment, { key }, children);
  }
  if (tag === "br" || tag === "hr") {
    return React.createElement(tag, { key });
  }

  const props: Record<string, unknown> = { key };
  const safeStyle = extractSafeTextAlign(el);
  if (safeStyle) props.style = safeStyle;

  if (tag === "a") {
    const href = el.getAttribute("href") || "";
    if (
      href.startsWith("https://") ||
      href.startsWith("http://") ||
      href.startsWith("/") ||
      href.startsWith("#") ||
      href.startsWith("mailto:") ||
      href.startsWith("tel:")
    ) {
      props.href = href;
      if (href.startsWith("http")) {
        props.target = "_blank";
        props.rel = "noopener noreferrer";
      }
    } else {
      return React.createElement("span", { key }, children);
    }
  }

  return React.createElement(tag, props, children);
}

function parseSanitizedHtmlToReact(rawHtml: string): React.ReactNode {
  const safeHtml = normalizeLegacyOrRichHtml(rawHtml);
  if (!safeHtml) return null;

  if (typeof DOMParser !== "undefined") {
    const doc = new DOMParser().parseFromString(`<div>${safeHtml}</div>`, "text/html");
    const wrapper = doc.body.firstElementChild;
    if (wrapper) {
      return Array.from(wrapper.childNodes).map((node, idx) =>
        domNodeToReact(node, `rt-${idx}`)
      );
    }
  }

  // Fallback SSR / environnement sans DOMParser : texte brut sécurisé sans injection HTML
  const plain = safeHtml.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  return plain ? React.createElement("p", null, plain) : null;
}

/**
 * Rend un contenu RichText Puck v3.1 :
 * - En mode édition (contentEditable TipTap) ou via transformation Puck <Render>,
 *   affiche directement le ReactNode géré par Puck.
 * - Si une chaîne HTML / texte v3 legacy est reçue, la passe par l'assainisseur
 *   strict allowlist et la convertit en nœuds React natifs (zéro dangerouslySetInnerHTML).
 */
export const SafeRichHtmlRenderer: React.FC<SafeRichHtmlRendererProps> = ({
  content,
  className = "",
  style,
}) => {
  if (!content) return null;

  if (typeof content !== "string") {
    return (
      <div className={`olmart-puck-richtext ${className}`.trim()} style={style}>
        {content}
      </div>
    );
  }

  return (
    <div className={`olmart-puck-richtext ${className}`.trim()} style={style}>
      {parseSanitizedHtmlToReact(content)}
    </div>
  );
};
