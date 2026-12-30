import { safeNavigationHref } from "./safeNavigationHref";

const EMAIL_SIMPLE_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
const IG_HANDLE_RE = /^[A-Za-z0-9._]{1,30}$/;

/** Normalise un numéro de téléphone en lien `tel:` sûr (chiffres et `+` initial). */
export function buildSafeTelHref(raw?: unknown): string | undefined {
  if (typeof raw !== "string") return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  const hasPlus = trimmed.startsWith("+");
  const digits = trimmed.replace(/\D/g, "");
  if (digits.length < 6 || digits.length > 15) return undefined;
  return `tel:${hasPlus ? "+" : ""}${digits}`;
}

/** Valide une adresse e-mail simple et retourne un lien `mailto:` sûr. */
export function buildSafeMailtoHref(raw?: unknown): string | undefined {
  if (typeof raw !== "string") return undefined;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 160 || !EMAIL_SIMPLE_RE.test(trimmed)) return undefined;
  return `mailto:${trimmed}`;
}

/** Normalise un handle (`@boutique`) ou une URL `https://` Instagram en href sûr. */
export function buildSafeInstagramHref(raw?: unknown): { href: string; label: string } | undefined {
  if (typeof raw !== "string") return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (/^https?:\/\//i.test(trimmed)) {
    const safe = safeNavigationHref(trimmed);
    if (!safe) return undefined;
    try {
      const parsed = new URL(safe);
      const host = parsed.hostname.toLowerCase();
      if (host !== "instagram.com" && host !== "www.instagram.com") return undefined;
      const handle = parsed.pathname.replace(/^\/+|\/+$/g, "");
      return { href: safe, label: handle ? `@${handle}` : "Instagram" };
    } catch {
      return undefined;
    }
  }
  const cleanHandle = trimmed.replace(/^@+/, "");
  if (!IG_HANDLE_RE.test(cleanHandle)) return undefined;
  return { href: `https://instagram.com/${cleanHandle}`, label: `@${cleanHandle}` };
}

/** Normalise un numéro WhatsApp en lien `https://wa.me/<digits>` sûr. */
export function buildSafeWhatsAppHref(raw?: unknown): string | undefined {
  if (typeof raw !== "string") return undefined;
  const digits = raw.replace(/\D/g, "");
  if (digits.length < 8 || digits.length > 15) return undefined;
  return `https://wa.me/${digits}`;
}
