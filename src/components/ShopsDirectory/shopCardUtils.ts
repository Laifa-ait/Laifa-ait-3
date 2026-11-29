export const LIGHT_COVER_THEMES = [
  "from-[#F4EEFF] via-[#EAE2FF] to-[#DDD2FE]",
  "from-[#EAF4FF] via-[#E1EFFF] to-[#D2E6FF]",
  "from-[#FFF4EA] via-[#FDECD8] to-[#F9DFC3]",
  "from-[#ECFDF5] via-[#E0F9EE] to-[#CEF2E2]",
  "from-[#FDF2F8] via-[#FCE7F3] to-[#F9D8EB]",
] as const;

export interface ShopRankBadgeConfig {
  classes: string;
  labelFr: string;
  labelAr: string;
  showCrown: boolean;
}

export function formatCompactMetric(value: number): string {
  if (value >= 1000) {
    return `${(value / 1000).toFixed(1).replace(/\.0$/, "")}K`;
  }
  return String(value);
}

export function getShopRankBadge(rank: number): ShopRankBadgeConfig {
  if (rank === 1) {
    return {
      classes:
        "bg-gradient-to-r from-[#FFE57F] to-[#FFC947] text-[#663F00] shadow-[0_4px_12px_rgba(255,193,7,0.3)]",
      labelFr: "1er",
      labelAr: "الأول",
      showCrown: true,
    };
  }
  if (rank === 2) {
    return {
      classes:
        "bg-gradient-to-r from-[#EEF2F7] to-[#D6DFEB] text-[#334155] shadow-[0_4px_12px_rgba(148,163,184,0.28)]",
      labelFr: "2e",
      labelAr: "الثاني",
      showCrown: false,
    };
  }
  if (rank === 3) {
    return {
      classes:
        "bg-gradient-to-r from-[#FAD8BE] to-[#E8B189] text-[#69320E] shadow-[0_4px_12px_rgba(217,119,6,0.24)]",
      labelFr: "3e",
      labelAr: "الثالث",
      showCrown: false,
    };
  }
  return {
    classes: "bg-white/90 backdrop-blur-sm text-[#5B5675] border border-white/70",
    labelFr: `#${rank}`,
    labelAr: `#${rank}`,
    showCrown: false,
  };
}
