const YOUTUBE_ID_RE = /^[a-zA-Z0-9_-]{11}$/;
const VIMEO_ID_RE = /^\d{6,12}$/;

const ALLOWED_SOCIAL_HOSTS = new Set([
  "instagram.com",
  "www.instagram.com",
  "tiktok.com",
  "www.tiktok.com",
  "facebook.com",
  "www.facebook.com",
  "youtube.com",
  "www.youtube.com",
  "youtu.be",
  "maps.google.com",
  "www.google.com",
]);

export interface SafeVideoSource {
  kind: "embed" | "native";
  src: string;
}

/**
 * Strictly converts YouTube/Shorts/Vimeo links into privacy-enhanced embed URLs
 * (`youtube-nocookie.com`, `player.vimeo.com`) or allows direct HTTPS MP4/WebM videos.
 */
export function resolveSafeVideoSource(rawUrl?: string): SafeVideoSource | null {
  if (!rawUrl || typeof rawUrl !== "string") return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }
  if (parsed.protocol !== "https:") return null;

  const host = parsed.hostname.toLowerCase();
  if (host === "youtu.be") {
    const id = parsed.pathname.slice(1).split("/")[0];
    return YOUTUBE_ID_RE.test(id)
      ? { kind: "embed", src: `https://www.youtube-nocookie.com/embed/${id}` }
      : null;
  }
  if (host === "youtube.com" || host === "www.youtube.com" || host === "www.youtube-nocookie.com") {
    const paramId = parsed.searchParams.get("v") || "";
    const pathParts = parsed.pathname.split("/").filter(Boolean);
    const embedId =
      pathParts[0] === "embed" || pathParts[0] === "shorts"
        ? pathParts[1] || ""
        : paramId;
    return YOUTUBE_ID_RE.test(embedId)
      ? { kind: "embed", src: `https://www.youtube-nocookie.com/embed/${embedId}` }
      : null;
  }
  if (host === "vimeo.com" || host === "www.vimeo.com" || host === "player.vimeo.com") {
    const parts = parsed.pathname.split("/").filter(Boolean);
    const vimeoId = parts[parts.length - 1] || "";
    return VIMEO_ID_RE.test(vimeoId)
      ? { kind: "embed", src: `https://player.vimeo.com/video/${vimeoId}` }
      : null;
  }
  if (/\.(?:mp4|webm|ogg)$/i.test(parsed.pathname)) {
    return { kind: "native", src: parsed.toString() };
  }
  return null;
}

export function resolveSafeSocialEmbedUrl(rawUrl?: string): { url: string; host: string } | null {
  if (!rawUrl || typeof rawUrl !== "string") return null;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== "https:") return null;
    const host = parsed.hostname.toLowerCase();
    if (!ALLOWED_SOCIAL_HOSTS.has(host)) return null;
    if (host === "www.google.com" && !parsed.pathname.startsWith("/maps")) return null;
    return { url: parsed.toString(), host: host.replace(/^www\./, "") };
  } catch {
    return null;
  }
}
