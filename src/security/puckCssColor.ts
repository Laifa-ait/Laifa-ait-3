const HEX_COLOR_RE = /^#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
const FUNC_COLOR_RE = /^(?:rgba?|hsla?|oklch)\(\s*[0-9.%\s,/+-]+\s*\)$/i;
const SIMPLE_KEYWORD_RE = /^(?:transparent|currentcolor|inherit)$/i;
const STORE_VAR_NAME_RE = /^--store-[a-z0-9-]+$/i;

export const PUCK_COLOR_PROP_KEYS: ReadonlySet<string> = new Set([
  "backgroundColor",
  "textColor",
  "color",
  "borderColor",
  "dividerColor",
  "accentColor",
]);

function splitTopLevelComma(input: string): [string, string] | null {
  let depth = 0;
  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];
    if (ch === "(") depth += 1;
    else if (ch === ")") depth -= 1;
    else if (ch === "," && depth === 0) {
      return [input.slice(0, i).trim(), input.slice(i + 1).trim()];
    }
  }
  return null;
}

/**
 * Validates that a CSS color string is safe for inline style={{ backgroundColor }}
 * rendering: hex colors, basic rgb/hsl functions, safe keywords, or nested var(--store-*).
 */
export function isSafePuckCssColor(raw: string, depth = 0): boolean {
  if (depth > 4) return false;
  const trimmed = raw.trim();
  if (!trimmed) return true;
  if (trimmed.length > 160 || /[;{}<>\\]/.test(trimmed) || /url\s*\(/i.test(trimmed)) {
    return false;
  }
  if (HEX_COLOR_RE.test(trimmed) || SIMPLE_KEYWORD_RE.test(trimmed) || FUNC_COLOR_RE.test(trimmed)) {
    return true;
  }
  if (trimmed.toLowerCase().startsWith("var(") && trimmed.endsWith(")")) {
    const inner = trimmed.slice(4, -1).trim();
    const parts = splitTopLevelComma(inner);
    if (!parts) return STORE_VAR_NAME_RE.test(inner);
    const [varName, fallback] = parts;
    return STORE_VAR_NAME_RE.test(varName) && isSafePuckCssColor(fallback, depth + 1);
  }
  return false;
}

export function sanitizePuckCssColor(raw: string): string {
  const trimmed = raw.trim();
  return isSafePuckCssColor(trimmed) ? trimmed : "";
}
