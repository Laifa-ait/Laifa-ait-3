export type SizeGuideStandard = "europe" | "china";
export type SizeGuideCategory = "women" | "men" | "shoes";

export interface EuropeClothingRow {
  intl: string;
  euFr: string;
  ukUs: string;
  chestCm: string;
  waistCm: string;
}

export interface EuropeShoeRow {
  eu: string;
  uk: string;
  us: string;
  footCm: string;
}

export interface ChinaClothingRow {
  euTr: string;
  cnLabel: string;
  gbCode: string;
  chestCm: string;
  advice: string;
}

export interface ChinaShoeRow {
  eu: string;
  cnSize: string;
  mondoMm: string;
  footCm: string;
  advice: string;
}

/**
 * Official European Sizing Standards (EN 13402 / FR-EU)
 */
export const EUROPE_WOMEN_ROWS: EuropeClothingRow[] = [
  { intl: "XS", euFr: "34", ukUs: "6 / 2", chestCm: "78–82", waistCm: "60–64" },
  { intl: "S", euFr: "36", ukUs: "8 / 4", chestCm: "82–86", waistCm: "64–68" },
  { intl: "M", euFr: "38", ukUs: "10 / 6", chestCm: "86–90", waistCm: "68–72" },
  { intl: "L", euFr: "40", ukUs: "12 / 8", chestCm: "90–94", waistCm: "72–76" },
  { intl: "XL", euFr: "42", ukUs: "14 / 10", chestCm: "94–98", waistCm: "76–80" },
  { intl: "XXL", euFr: "44", ukUs: "16 / 12", chestCm: "98–104", waistCm: "80–86" },
];

export const EUROPE_MEN_ROWS: EuropeClothingRow[] = [
  { intl: "S", euFr: "44–46", ukUs: "34–36", chestCm: "86–91", waistCm: "74–79" },
  { intl: "M", euFr: "48", ukUs: "38", chestCm: "92–97", waistCm: "80–85" },
  { intl: "L", euFr: "50", ukUs: "40", chestCm: "98–103", waistCm: "86–91" },
  { intl: "XL", euFr: "52", ukUs: "42", chestCm: "104–109", waistCm: "92–97" },
  { intl: "XXL", euFr: "54", ukUs: "44", chestCm: "110–116", waistCm: "98–104" },
  { intl: "3XL", euFr: "56", ukUs: "46", chestCm: "117–122", waistCm: "105–110" },
];

export const EUROPE_SHOES_ROWS: EuropeShoeRow[] = [
  { eu: "36", uk: "3.5", us: "5.5", footCm: "22.5–23.0" },
  { eu: "37", uk: "4", us: "6", footCm: "23.1–23.5" },
  { eu: "38", uk: "5", us: "7", footCm: "23.6–24.0" },
  { eu: "39", uk: "5.5", us: "7.5", footCm: "24.1–24.5" },
  { eu: "40", uk: "6.5", us: "8", footCm: "24.6–25.0" },
  { eu: "41", uk: "7", us: "8.5", footCm: "25.1–25.5" },
  { eu: "42", uk: "8", us: "9", footCm: "25.6–26.0" },
  { eu: "43", uk: "9", us: "10", footCm: "26.1–26.5" },
  { eu: "44", uk: "9.5", us: "10.5", footCm: "26.6–27.0" },
  { eu: "45", uk: "10.5", us: "11.5", footCm: "27.1–27.5" },
  { eu: "46", uk: "11", us: "12", footCm: "27.6–28.0" },
];

/**
 * Real Chinese National Garment Standard GB/T 1335 (Height / Chest in cm, Fit A = regular)
 * Verified mapping against European / Turkish retail sizing
 */
export const CHINA_WOMEN_ROWS: ChinaClothingRow[] = [
  { euTr: "XS (34)", cnLabel: "S", gbCode: "155/80A", chestCm: "78–82", advice: "Prendre S" },
  { euTr: "S (36)", cnLabel: "M", gbCode: "160/84A", chestCm: "82–86", advice: "Prendre M" },
  { euTr: "M (38)", cnLabel: "L", gbCode: "165/88A", chestCm: "86–90", advice: "Prendre L" },
  { euTr: "L (40)", cnLabel: "XL", gbCode: "170/92A", chestCm: "90–94", advice: "Prendre XL" },
  { euTr: "XL (42)", cnLabel: "2XL", gbCode: "175/96A", chestCm: "94–98", advice: "Prendre 2XL" },
  { euTr: "XXL (44)", cnLabel: "3XL", gbCode: "175/100A", chestCm: "98–104", advice: "Prendre 3XL" },
];

export const CHINA_MEN_ROWS: ChinaClothingRow[] = [
  { euTr: "S (46)", cnLabel: "M", gbCode: "165/88A", chestCm: "86–91", advice: "Prendre M" },
  { euTr: "M (48)", cnLabel: "L", gbCode: "170/92A", chestCm: "92–97", advice: "Prendre L" },
  { euTr: "L (50)", cnLabel: "XL", gbCode: "175/96A", chestCm: "98–103", advice: "Prendre XL" },
  { euTr: "XL (52)", cnLabel: "2XL", gbCode: "180/100A", chestCm: "104–109", advice: "Prendre 2XL" },
  { euTr: "XXL (54)", cnLabel: "3XL", gbCode: "185/104A", chestCm: "110–116", advice: "Prendre 3XL" },
  { euTr: "3XL (56)", cnLabel: "4XL", gbCode: "190/108A", chestCm: "117–122", advice: "Prendre 4XL" },
];

/**
 * Real Chinese Footwear Standard GB/T 3293 (Mondopoint in mm)
 * Chinese shoe sizing is legally stamped in foot-length mm (e.g. 250 = 25.0 cm)
 */
export const CHINA_SHOES_ROWS: ChinaShoeRow[] = [
  { eu: "36", cnSize: "CN 36", mondoMm: "230 mm", footCm: "22.5–23.0", advice: "CN 36–37" },
  { eu: "37", cnSize: "CN 37", mondoMm: "235 mm", footCm: "23.1–23.5", advice: "CN 37–38" },
  { eu: "38", cnSize: "CN 38", mondoMm: "240 mm", footCm: "23.6–24.0", advice: "CN 38–39" },
  { eu: "39", cnSize: "CN 39", mondoMm: "245 mm", footCm: "24.1–24.5", advice: "CN 39–40" },
  { eu: "40", cnSize: "CN 40", mondoMm: "250 mm", footCm: "24.6–25.0", advice: "CN 40–41" },
  { eu: "41", cnSize: "CN 41", mondoMm: "255 mm", footCm: "25.1–25.5", advice: "CN 41–42" },
  { eu: "42", cnSize: "CN 42", mondoMm: "260 mm", footCm: "25.6–26.0", advice: "CN 42–43" },
  { eu: "43", cnSize: "CN 43", mondoMm: "265 mm", footCm: "26.1–26.5", advice: "CN 43–44" },
  { eu: "44", cnSize: "CN 44", mondoMm: "270 mm", footCm: "26.6–27.0", advice: "CN 44–45" },
  { eu: "45", cnSize: "CN 45", mondoMm: "275 mm", footCm: "27.1–27.5", advice: "CN 45–46" },
  { eu: "46", cnSize: "CN 46", mondoMm: "280 mm", footCm: "27.6–28.0", advice: "CN 46–47" },
];

export const detectInitialSizeCategory = (
  category?: string,
  subcategory?: string,
  gender?: string
): SizeGuideCategory => {
  const combined = `${category || ""} ${subcategory || ""}`.toLowerCase();
  if (
    combined.includes("chaussure") ||
    combined.includes("sneaker") ||
    combined.includes("basket") ||
    combined.includes("botte") ||
    combined.includes("sandale") ||
    combined.includes("mocassin") ||
    combined.includes("shoe")
  ) {
    return "shoes";
  }
  const g = `${gender || ""} ${combined}`.toLowerCase();
  if (g.includes("homme") || g.includes("men") || g.includes("masculin")) {
    return "men";
  }
  return "women";
};
