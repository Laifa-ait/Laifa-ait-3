const SVG_POISON_PATTERNS =
  /<\s*script\b|on(?:load|error|click|mouseover|focus|begin|end|repeat|toggle)\s*=|foreignobject|<\s*animate\b|<\s*set\b|<\s*use\b|javascript\s*:|vbscript\s*:|&#x|&#\d/i;

const SVG_BASE64_SPLIT_RE = /;\s*base64\s*,/i;

function safeMultiDecode(raw: string, maxPasses = 2): string {
  let current = raw;
  for (let i = 0; i < maxPasses; i++) {
    try {
      const next = decodeURIComponent(current);
      if (next === current) break;
      current = next;
    } catch {
      break;
    }
  }
  return current;
}

function stripAsciiControlsAndWhitespace(raw: string): string {
  let out = "";
  for (let i = 0; i < raw.length; i++) {
    const code = raw.charCodeAt(i);
    if (code > 32 && code !== 127) out += raw[i];
  }
  return out;
}

function decodeBase64Utf8(b64: string): string {
  const cleaned = b64.replace(/\s+/g, "");
  if (!cleaned || cleaned.length % 4 === 1 || !/^[A-Za-z0-9+/=]+$/.test(cleaned)) {
    throw new Error("Invalid base64 payload");
  }
  if (typeof globalThis.atob === "function") {
    const bin = globalThis.atob(cleaned);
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
    return nodeBuffer.from(cleaned, "base64").toString("utf8");
  }
  throw new Error("Base64 decoder unavailable");
}

/**
 * Vérifie côté client et serveur qu'une URL de média ou de redirection est sûre :
 * - Refuse javascript:, vbscript:, data:text/html, data:application/* et redirections // ou /\
 * - Inspecte les data:image/svg+xml (UTF-8 et Base64, insensible à la casse/encodage) sans dépendre de Node `crypto`/`Buffer`
 */
export function isSafeStudioUrl(rawUrl: string): boolean {
  if (typeof rawUrl !== "string") return false;
  const trimmed = rawUrl.trim();
  if (!trimmed) return true;

  const decoded = safeMultiDecode(trimmed, 2);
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

  if (trimmed.startsWith("/")) {
    if (
      trimmed.startsWith("//") ||
      trimmed.startsWith("/\\") ||
      /^[/\\]{2}/.test(decoded)
    ) {
      return false;
    }
    return !SVG_POISON_PATTERNS.test(decoded);
  }

  if (lower.startsWith("data:image/")) {
    if (lower.startsWith("data:image/svg+xml")) {
      const splitMatch = SVG_BASE64_SPLIT_RE.exec(decoded);
      if (splitMatch) {
        const b64Part = decoded.slice(splitMatch.index + splitMatch[0].length);
        if (!b64Part.trim()) return false;
        try {
          const svgContent = safeMultiDecode(decodeBase64Utf8(b64Part), 1);
          if (SVG_POISON_PATTERNS.test(svgContent)) return false;
        } catch {
          return false;
        }
      } else if (lower.includes(";base64,")) {
        return false;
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
