/**
 * Olmart Studio 3.1.0.0 — Isomorphic Strict Allowlist RichText Sanitizer
 * Safely cleans TipTap / Puck richtext HTML on both browser and Node.js server
 * with zero external dependencies and strict XSS/attribute allowlisting.
 */

const ALLOWED_TAGS = new Set([
  "p", "br", "hr", "strong", "b", "em", "i", "u", "s", "del",
  "h2", "h3", "h4", "ul", "ol", "li", "blockquote", "a", "span",
]);

const ALIGNABLE_TAGS = new Set(["p", "h2", "h3", "h4", "blockquote", "li"]);
const VOID_TAGS = new Set(["br", "hr"]);
const SAFE_ALIGN_VALUES = new Set(["left", "center", "right", "justify"]);
const UNSAFE_SCHEME_RE = /^(?:javascript|vbscript|data|file):/i;

function escapeHtmlAttr(val: string): string {
  return val
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function escapeHtmlText(val: string): string {
  return val
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export function isSafeRichTextHref(rawHref: string): boolean {
  const trimmed = rawHref.trim();
  if (!trimmed) return false;
  if (UNSAFE_SCHEME_RE.test(trimmed)) return false;
  if (trimmed.startsWith("#")) return true;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return true;
  if (/^(?:mailto:|tel:)/i.test(trimmed)) return trimmed.length <= 200;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

function extractSafeTextAlign(rawAttrs: string): string | null {
  const styleMatch = rawAttrs.match(/\bstyle\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
  const styleContent = styleMatch?.[1] ?? styleMatch?.[2] ?? "";
  if (!styleContent) return null;
  const alignMatch = styleContent.match(/\btext-align\s*:\s*([a-z]+)/i);
  const candidate = alignMatch?.[1]?.toLowerCase();
  return candidate && SAFE_ALIGN_VALUES.has(candidate) ? candidate : null;
}

function stripControlChars(input: string): string {
  let out = "";
  for (let i = 0; i < input.length; i += 1) {
    const code = input.charCodeAt(i);
    if (code >= 32 && code !== 127) out += input[i];
  }
  return out;
}

function extractSafeHref(rawAttrs: string): string | null {
  const hrefMatch = rawAttrs.match(/\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/i);
  const rawHref = (hrefMatch?.[1] ?? hrefMatch?.[2] ?? hrefMatch?.[3] ?? "").trim();
  if (!rawHref) return null;
  const decoded = stripControlChars(
    rawHref
      .replace(/&amp;/gi, "&")
      .replace(/&#x([0-9a-f]+);?/gi, (_, hex: string) => String.fromCharCode(parseInt(hex, 16)))
      .replace(/&#([0-9]+);?/g, (_, dec: string) => String.fromCharCode(parseInt(dec, 10)))
  ).trim();
  return isSafeRichTextHref(decoded) ? decoded : null;
}

/**
 * Strips dangerous blocks (script/style/iframe/svg/object/comments) and rebuilds
 * only allowlisted semantic HTML tags with safe attributes.
 */
export function sanitizePuckRichTextHtml(rawInput: unknown, maxLength = 20_000): string {
  if (typeof rawInput !== "string") return "";
  let html = rawInput.slice(0, maxLength * 2);

  // 1. Remove dangerous paired containers completely (including their inner payload)
  html = html.replace(
    /<\s*(script|style|iframe|object|embed|svg|math|noscript|template|form)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi,
    ""
  );
  // 2. Remove HTML comments and standalone dangerous tags
  html = html.replace(/<!--[\s\S]*?-->/g, "");
  html = html.replace(/<\s*\/?\s*(?:script|style|iframe|object|embed|svg|math|meta|link|base|form|input|button|textarea|select)[^>]*>/gi, "");

  // 3. Filter remaining HTML tags against strict allowlist
  const cleaned = html.replace(/<\s*(\/?)\s*([a-z0-9]+)([^>]*)>/gi, (_match, slash: string, rawTag: string, rawAttrs: string) => {
    const tag = rawTag.toLowerCase();
    if (!ALLOWED_TAGS.has(tag)) return "";
    if (slash === "/") {
      return VOID_TAGS.has(tag) ? "" : `</${tag}>`;
    }
    if (VOID_TAGS.has(tag)) {
      return `<${tag} />`;
    }
    if (tag === "a") {
      const safeHref = extractSafeHref(rawAttrs);
      if (!safeHref) return "<span>";
      const isExternal = /^https?:\/\//i.test(safeHref);
      return isExternal
        ? `<a href="${escapeHtmlAttr(safeHref)}" target="_blank" rel="noopener noreferrer">`
        : `<a href="${escapeHtmlAttr(safeHref)}">`;
    }
    if (ALIGNABLE_TAGS.has(tag)) {
      const safeAlign = extractSafeTextAlign(rawAttrs);
      return safeAlign ? `<${tag} style="text-align: ${safeAlign}">` : `<${tag}>`;
    }
    return `<${tag}>`;
  });

  return cleaned.trim().slice(0, maxLength);
}

/**
 * Transparent v3 -> 3.1 helper: wraps legacy plain text into clean paragraphs
 * while passing already-formatted HTML through the strict allowlist sanitizer.
 */
export function normalizeLegacyOrRichHtml(rawValue: unknown): string {
  if (typeof rawValue !== "string") return "";
  const trimmed = rawValue.trim();
  if (!trimmed) return "";
  const looksLikeRichHtml = /<\s*(?:p|h[2-4]|ul|ol|blockquote|strong|em|a|br)\b/i.test(trimmed);
  if (looksLikeRichHtml) {
    return sanitizePuckRichTextHtml(trimmed);
  }
  const paragraphs = trimmed
    .split(/\n{2,}/)
    .map((para) => `<p>${escapeHtmlText(para.trim()).replace(/\n/g, "<br />")}</p>`)
    .join("");
  return sanitizePuckRichTextHtml(paragraphs);
}

export function extractPlainTextFromRichHtml(html: string): string {
  if (!html) return "";
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
