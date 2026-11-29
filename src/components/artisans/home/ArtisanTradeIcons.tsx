import React from "react";

interface TradeIconProps {
  tradeId: string;
  active?: boolean;
  className?: string;
}

/**
 * Architectural Duotone Icon System for Olma Artisans (24x24 geometric grid).
 * Uses refined 1.65px rounded strokes in currentColor paired with a subtle semantic tint wash,
 * eliminating rainbow clutter and guaranteeing harmony across light surfaces and active states.
 */
export const ArtisanTradeIcon: React.FC<TradeIconProps> = React.memo(
  ({ tradeId, active = false, className = "w-5 h-5" }) => {
    const wash = active ? "rgba(255,255,255,0.22)" : "rgba(26,86,219,0.12)";
    const common = {
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: 1.65,
      strokeLinecap: "round" as const,
      strokeLinejoin: "round" as const,
      className,
      "aria-hidden": true,
    };

    switch (tradeId) {
      case "plomberie-chauffage":
        return (
          <svg {...common}>
            <path d="M12 3.2C12 3.2 6.5 9.6 6.5 14a5.5 5.5 0 0 0 11 0c0-4.4-5.5-10.8-5.5-10.8Z" fill={wash} />
            <path d="M9.6 14.5a2.4 2.4 0 0 0 2.4 2.3" />
          </svg>
        );

      case "electricite-batiment":
        return (
          <svg {...common}>
            <path d="M13.5 2.8 5.8 13h5.4l-1 8.2L18.2 11h-5.4l.7-8.2Z" fill={wash} />
          </svg>
        );

      case "climatisation-froid":
        return (
          <svg {...common}>
            <circle cx="12" cy="12" r="3" fill={wash} />
            <path d="M12 3v6M12 15v6M3 12h6M15 12h6" />
            <path d="m6.2 6.2 3.6 3.6M14.2 14.2l3.6 3.6M17.8 6.2l-3.6 3.6M9.8 14.2l-3.6 3.6" />
          </svg>
        );

      case "peinture-decoration":
        return (
          <svg {...common}>
            <rect x="4" y="4" width="13" height="5.5" rx="1.8" fill={wash} />
            <path d="M17 6.8h2a1.5 1.5 0 0 1 1.5 1.5v2.4a1.5 1.5 0 0 1-1.5 1.5h-7v2.3" />
            <rect x="10.2" y="14.5" width="3.6" height="5.8" rx="1.4" fill={wash} />
          </svg>
        );

      case "menuiserie-bois-alu-pvc":
        return (
          <svg {...common}>
            <rect x="5" y="3.5" width="14" height="17" rx="2" fill={wash} />
            <path d="M5 12h14M12 3.5v17" />
            <circle cx="15.5" cy="12" r="0.8" fill="currentColor" stroke="none" />
          </svg>
        );

      case "maconnerie-gros-oeuvre":
        return (
          <svg {...common}>
            <rect x="3.5" y="5" width="17" height="14" rx="2" fill={wash} />
            <path d="M3.5 9.7h17M3.5 14.3h17M9.2 5v4.7M14.8 9.7v4.6M9.2 14.3V19" />
          </svg>
        );

      case "carrelage-faience":
        return (
          <svg {...common}>
            <rect x="4" y="4" width="7" height="7" rx="1.5" fill={wash} />
            <rect x="13" y="4" width="7" height="7" rx="1.5" />
            <rect x="4" y="13" width="7" height="7" rx="1.5" />
            <rect x="13" y="13" width="7" height="7" rx="1.5" fill={wash} />
          </svg>
        );

      case "platerie-faux-plafonds":
        return (
          <svg {...common}>
            <path d="m12 4 8.5 4.5L12 13 3.5 8.5 12 4Z" fill={wash} />
            <path d="m3.5 12.5 8.5 4.5 8.5-4.5" />
            <path d="m3.5 16.5 8.5 4.5 8.5-4.5" />
          </svg>
        );

      case "reparation-electromenager":
        return (
          <svg {...common}>
            <rect x="4.5" y="3.5" width="15" height="17" rx="2.2" fill={wash} />
            <path d="M4.5 8h15" />
            <circle cx="12" cy="14" r="3.4" />
            <circle cx="8" cy="5.8" r="0.7" fill="currentColor" stroke="none" />
            <path d="M13 5.8h3.5" />
          </svg>
        );

      case "etancheite-isolation":
        return (
          <svg {...common}>
            <path d="M12 3.2 19.2 6.2v5.4c0 4.6-3.1 8-7.2 9.4-4.1-1.4-7.2-4.8-7.2-9.4V6.2L12 3.2Z" fill={wash} />
            <path d="m9.2 12.2 1.9 1.9 3.9-4.1" />
          </svg>
        );

      case "jardinage-espaces-verts":
        return (
          <svg {...common}>
            <path d="M19.5 4.5C11.5 4.5 5.5 9.4 5.5 17.5c0 .9.2 1.6.4 2 8.1 0 13.6-4.9 13.6-15Z" fill={wash} />
            <path d="M6 19.5 14 11.5" />
          </svg>
        );

      default:
        return (
          <svg {...common}>
            <circle cx="6.5" cy="12" r="1.4" fill="currentColor" stroke="none" />
            <circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none" />
            <circle cx="17.5" cy="12" r="1.4" fill="currentColor" stroke="none" />
          </svg>
        );
    }
  }
);

ArtisanTradeIcon.displayName = "ArtisanTradeIcon";
