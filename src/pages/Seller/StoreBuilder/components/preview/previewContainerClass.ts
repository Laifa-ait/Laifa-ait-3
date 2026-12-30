import type { PreviewDevice, PreviewOrientation } from "./PreviewControlToolbar";

export function getPreviewContainerWidthClass(
  device: PreviewDevice,
  orientation: PreviewOrientation,
  isFullWidth: boolean
): string {
  if (isFullWidth && device === "desktop") {
    return "w-full max-w-none rounded-lg border border-[var(--studio-border-strong)] studio-storefront-frame";
  }
  if (device === "mobile") {
    return orientation === "portrait"
      ? "w-full sm:w-[390px] max-w-full min-h-[320px] sm:min-h-[844px] rounded-xl sm:rounded-[30px] border border-slate-300 sm:border-[5px] sm:border-slate-900/90 studio-storefront-frame"
      : "w-full sm:w-[844px] max-w-full min-h-[320px] sm:min-h-[390px] rounded-xl sm:rounded-[26px] border border-slate-300 sm:border-[5px] sm:border-slate-900/90 studio-storefront-frame";
  }
  if (device === "tablet") {
    return orientation === "portrait"
      ? "w-full sm:w-[768px] max-w-full min-h-[420px] sm:min-h-[820px] rounded-xl sm:rounded-[22px] border border-slate-300 sm:border-[4px] sm:border-slate-800/85 studio-storefront-frame"
      : "w-full sm:w-[960px] max-w-full min-h-[420px] sm:min-h-[600px] rounded-xl sm:rounded-[22px] border border-slate-300 sm:border-[4px] sm:border-slate-800/85 studio-storefront-frame";
  }
  return "w-full max-w-[1280px] rounded-xl border border-[var(--studio-border-strong)] studio-storefront-frame";
}
