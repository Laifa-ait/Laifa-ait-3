import React from "react";
import { Search, ArrowRight } from "lucide-react";

interface ShopsHeroBannerProps {
  isArabic: boolean;
  onExploreClick: () => void;
}

export const ShopsHeroBanner: React.FC<ShopsHeroBannerProps> = ({
  isArabic,
  onExploreClick,
}) => {
  return (
    <section className="relative overflow-hidden rounded-[26px] bg-gradient-to-br from-[#F7F4FF] via-[#F2ECFF] to-[#E6DCFF] border border-[#E5DCFF] shadow-[0_10px_34px_rgba(108,59,245,0.08)] px-6 py-7 sm:px-10 sm:py-9">
      {/* Formes pastel douces en arrière-plan */}
      <div className="pointer-events-none absolute -right-12 -top-12 w-64 h-64 rounded-full bg-[#D9C8FF]/45 blur-2xl" />
      <div className="pointer-events-none absolute right-24 -bottom-16 w-52 h-52 rounded-full bg-[#B99BFF]/30 blur-2xl" />

      <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6 sm:gap-10">
        {/* Colonne texte & CTA */}
        <div className="max-w-lg text-center md:text-start space-y-3.5">
          <h1 className="text-[clamp(1.65rem,3.6vw,2.6rem)] font-extrabold tracking-[-0.03em] leading-[1.12] text-[#18152C] [text-wrap:balance]">
            {isArabic ? (
              <>
                المتاجر التي تثق في{" "}
                <span className="text-[#6C3BF5]">Olmart</span>
              </>
            ) : (
              <>
                Les boutiques
                <br />
                qui font confiance à{" "}
                <span className="relative inline-block text-[#6C3BF5]">
                  Olmart
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 28 24"
                    className="hidden sm:inline-block w-6 h-5 -mt-6 ml-1 text-[#7B4BFF]"
                    fill="none"
                  >
                    <path
                      d="M4 10L8 3M13 13L21 8M15 20L24 19"
                      stroke="currentColor"
                      strokeWidth="2.6"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
              </>
            )}
          </h1>

          <p className="text-[14px] sm:text-[15.5px] text-[#565070] leading-relaxed max-w-md mx-auto md:mx-0">
            {isArabic
              ? "اكتشف البائعين الأكثر مبيعاً والأكثر بحثاً، وتصفح عوالم ومنتجات عالية الجودة."
              : "Découvrez les vendeurs les plus recherchés, les meilleures ventes et des univers de qualité."}
          </p>

          <div className="pt-1">
            <button
              type="button"
              onClick={onExploreClick}
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#7D4CFF] to-[#5E2DF4] hover:brightness-105 active:scale-[0.98] text-white px-5 py-2.5 text-[13.5px] font-semibold shadow-[0_10px_24px_rgba(108,59,245,0.3)] transition-all cursor-pointer"
            >
              <Search className="w-4 h-4" />
              <span>
                {isArabic ? "استكشف المتاجر" : "Explorer les boutiques"}
              </span>
              <ArrowRight className="w-4 h-4 rtl:rotate-180" />
            </button>
          </div>
        </div>

        {/* Illustration 3D douce du sac shopping Olmart */}
        <div className="relative shrink-0 w-52 h-40 sm:w-64 sm:h-48 flex items-center justify-center select-none">
          <svg
            viewBox="0 0 280 210"
            className="w-full h-full drop-shadow-[0_18px_28px_rgba(108,59,245,0.2)]"
            fill="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="bagBody" x1="60" y1="50" x2="210" y2="190" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="100%" stopColor="#F1EEFF" />
              </linearGradient>
              <linearGradient id="bagSide" x1="185" y1="60" x2="225" y2="180" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#E6E0FA" />
                <stop offset="100%" stopColor="#D3C7F7" />
              </linearGradient>
              <linearGradient id="bagHandle" x1="115" y1="18" x2="175" y2="75" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#9A72FF" />
                <stop offset="100%" stopColor="#5D2BF2" />
              </linearGradient>
              <linearGradient id="blobPurple" x1="190" y1="125" x2="265" y2="205" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#926BFF" />
                <stop offset="100%" stopColor="#6C3BF5" />
              </linearGradient>
            </defs>

            {/* Formes 3D pastel d'ambiance */}
            <ellipse cx="142" cy="186" rx="88" ry="14" fill="#C9B8FA" fillOpacity="0.45" />
            <ellipse cx="66" cy="126" rx="34" ry="52" transform="rotate(-14 66 126)" fill="#E4D9FF" />
            <circle cx="232" cy="158" r="34" fill="url(#blobPurple)" fillOpacity="0.88" />

            {/* Petits traits joyeux corail & lavande */}
            <path d="M236 96L245 84M246 105L258 98M244 116L255 117" stroke="#FB923C" strokeWidth="3.5" strokeLinecap="round" />

            {/* Anse arrière */}
            <path
              d="M126 68C126 30 174 28 174 72"
              stroke="#B59DFF"
              strokeWidth="8"
              strokeLinecap="round"
            />

            {/* Corps principal du sac légèrement incliné */}
            <g transform="rotate(8 140 120)">
              <path
                d="M84 62L194 62L204 176C204.6 182.6 199.4 188 192.8 188H85.2C78.6 188 73.4 182.6 74 176L84 62Z"
                fill="url(#bagBody)"
                stroke="#FFFFFF"
                strokeWidth="2"
              />
              {/* Tranche 3D */}
              <path
                d="M194 62L210 72L218 172L200 185L194 62Z"
                fill="url(#bagSide)"
              />

              {/* Icône sac violet Olmart */}
              <rect x="122" y="102" width="34" height="32" rx="8" fill="#6C3BF5" />
              <path
                d="M131 104V97C131 92.6 134.6 89 139 89C143.4 89 147 92.6 147 97V104"
                stroke="#6C3BF5"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
              <circle cx="133" cy="113" r="2.2" fill="#FFFFFF" />
              <circle cx="145" cy="113" r="2.2" fill="#FFFFFF" />

              {/* Signature Olmart */}
              <text
                x="139"
                y="160"
                textAnchor="middle"
                fill="#5B2CF5"
                fontSize="22"
                fontWeight="800"
                fontFamily="system-ui, -apple-system, sans-serif"
                letterSpacing="-0.5"
              >
                Olmart
              </text>
            </g>

            {/* Anse avant brillante */}
            <path
              d="M116 74C118 28 168 28 166 78"
              stroke="url(#bagHandle)"
              strokeWidth="8.5"
              strokeLinecap="round"
            />
          </svg>
        </div>
      </div>
    </section>
  );
};
