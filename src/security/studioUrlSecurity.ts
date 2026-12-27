const SVG_POISON_PATTERNS = /<\s*script\b|onload\s*=|onerror\s*=|onclick\s*=|onmouseover\s*=|foreignobject|javascript\s*:|vbscript\s*:/i;

function stripAsciiControlsAndWhitespace(raw: string): string {
  let out = "";
  for (let i = 0; i < raw.length; i++) {
    const code = raw.charCodeAt(i);
    if (code > 32 && code !== 127) out += raw[i];
  }
  return out;
}

function decodeBase64Utf8(b64: string): string {
  if (typeof globalThis.atob === "function") {
    const bin = globalThis.atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    if (typeof TextDecoder === "function") {
      return new TextDecoder("utf-8", { fatal: false }).decode(bytes);
    }
    return bin;
  }
  const nodeBuffer = (
    globalThis as {
      Buffer?: { from: (s: string, enc: string) => { toString: (enc: string) => string } };
    }
  ).Buffer;
  if (nodeBuffer) {
    return nodeBuffer.from(b64, "base64").toString("utf8");
  }
  throw new Error("Base64 decoder unavailable");
}

/**
 * Vérifie côté client et serveur qu'une URL de média ou de redirection est sûre :
 * - Refuse javascript:, vbscript:, data:text/html, data:application/*
 * - Inspecte les data:image/svg+xml (UTF-8 et Base64) sans dépendre de Node `crypto`/`Buffer`
 */
export function isSafeStudioUrl(rawUrl: string): boolean {
  if (typeof rawUrl !== "string") return false;
  const trimmed = rawUrl.trim();
  if (!trimmed) return true;

  const decoded = (() => {
    try {
      return decodeURIComponent(trimmed);
    } catch {
      return trimmed;
    }
  })();

  const lower = stripAsciiControlsAndWhitespace(decoded.toLowerCase());
  if (
    lower.includes("javascript:") ||
    lower.includes("vbscript:") ||
    lower.includes("data:text/") ||
    lower.includes("data:application/")
  ) {
    return false;
  }

  if (trimmed.startsWith("#")) {
    return !SVG_POISON_PATTERNS.test(decoded);
  }

  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return !SVG_POISON_PATTERNS.test(decoded);
  }

  if (lower.startsWith("data:image/")) {
    if (lower.startsWith("data:image/svg+xml")) {
      if (lower.includes(";base64,")) {
        try {
          const b64 = trimmed.split(";base64,")[1] || "";
          const svgContent = decodeBase64Utf8(b64);
          if (SVG_POISON_PATTERNS.test(svgContent)) return false;
        } catch {
          return false;
        }
      }
      return !SVG_POISON_PATTERNS.test(decoded);
    }
    return /^data:image\/(png|jpeg|jpg|webp|gif|avif);/i.test(trimmed);
  }

  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}
