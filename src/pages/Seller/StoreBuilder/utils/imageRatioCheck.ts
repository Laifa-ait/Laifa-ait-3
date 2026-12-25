export type FocalPositionKey =
  | "top-left"
  | "top"
  | "top-right"
  | "left"
  | "center"
  | "right"
  | "bottom-left"
  | "bottom"
  | "bottom-right";

export interface FocalPositionOption {
  id: FocalPositionKey;
  label: string;
  cssValue: string;
}

export const FOCAL_POSITION_OPTIONS: readonly FocalPositionOption[] = [
  { id: "top-left", label: "Haut gauche", cssValue: "left top" },
  { id: "top", label: "Haut", cssValue: "center top" },
  { id: "top-right", label: "Haut droite", cssValue: "right top" },
  { id: "left", label: "Gauche", cssValue: "left center" },
  { id: "center", label: "Centre", cssValue: "center center" },
  { id: "right", label: "Droite", cssValue: "right center" },
  { id: "bottom-left", label: "Bas gauche", cssValue: "left bottom" },
  { id: "bottom", label: "Bas", cssValue: "center bottom" },
  { id: "bottom-right", label: "Bas droite", cssValue: "right bottom" },
];

const FOCAL_CSS_MAP: Record<string, string> = FOCAL_POSITION_OPTIONS.reduce(
  (acc, opt) => {
    acc[opt.id] = opt.cssValue;
    return acc;
  },
  {} as Record<string, string>
);

export function resolveObjectPositionCss(rawPosition?: string | null): string {
  if (!rawPosition) return "center center";
  const key = rawPosition.trim().toLowerCase();
  if (key in FOCAL_CSS_MAP) return FOCAL_CSS_MAP[key];
  if (/^(left|center|right|\d+%)\s+(top|center|bottom|\d+%)$/i.test(key)) return key;
  return "center center";
}

export interface ImageRatioAdvisory {
  hasMismatch: boolean;
  naturalRatio: number;
  expectedRatio: number;
  message: string | null;
}

/**
 * Evaluates whether a loaded image's natural aspect ratio strongly mismatches
 * the target container (e.g. tall portrait inside a 16:9 hero banner).
 */
export function evaluateImageRatioMismatch(
  naturalWidth: number,
  naturalHeight: number,
  expectedAspectRatio: number
): ImageRatioAdvisory {
  if (
    !Number.isFinite(naturalWidth) ||
    !Number.isFinite(naturalHeight) ||
    !Number.isFinite(expectedAspectRatio) ||
    naturalWidth <= 0 ||
    naturalHeight <= 0 ||
    expectedAspectRatio <= 0
  ) {
    return { hasMismatch: false, naturalRatio: 0, expectedRatio: expectedAspectRatio, message: null };
  }
  const naturalRatio = naturalWidth / naturalHeight;
  const divergence = Math.max(naturalRatio / expectedAspectRatio, expectedAspectRatio / naturalRatio);
  if (divergence < 1.65) {
    return { hasMismatch: false, naturalRatio, expectedRatio: expectedAspectRatio, message: null };
  }
  const imgIsPortrait = naturalRatio < 0.9;
  const slotIsLandscape = expectedAspectRatio > 1.2;
  const imgIsLandscape = naturalRatio > 1.2;
  const slotIsPortrait = expectedAspectRatio < 0.9;
  const message =
    imgIsPortrait && slotIsLandscape
      ? "Photo portrait dans un cadre paysage : utilisez le point focal pour éviter un cadrage coupé."
      : imgIsLandscape && slotIsPortrait
        ? "Photo paysage dans un cadre portrait : les bords risquent d'être rognés."
        : "Ratio d'image très différent du cadre : vérifiez le point focal ou changez le cadrage.";
  return { hasMismatch: true, naturalRatio, expectedRatio: expectedAspectRatio, message };
}
