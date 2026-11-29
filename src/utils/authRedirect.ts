const POST_AUTH_REDIRECT_KEY = "olmart_post_auth_redirect";

export function sanitizeRedirectPath(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.startsWith("/\\")) {
    return null;
  }
  if (/[\r\n]/.test(trimmed)) return null;
  return trimmed;
}

export function savePostAuthRedirect(path: string | null | undefined): void {
  const safe = sanitizeRedirectPath(path);
  if (!safe || typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(POST_AUTH_REDIRECT_KEY, safe);
  } catch {
    // ignore storage errors in restricted iframes
  }
}

export function consumePostAuthRedirect(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const stored = window.sessionStorage.getItem(POST_AUTH_REDIRECT_KEY);
    if (stored) window.sessionStorage.removeItem(POST_AUTH_REDIRECT_KEY);
    return sanitizeRedirectPath(stored);
  } catch {
    return null;
  }
}

export function buildArtisanAuthUrl(
  redirectPath: string,
  mode: "login" | "signup" = "login"
): string {
  const safe = sanitizeRedirectPath(redirectPath) || "/artisans";
  const params = new URLSearchParams();
  if (mode === "signup") params.set("mode", "signup");
  params.set("redirect", safe);
  return `/auth?${params.toString()}`;
}
