import React from "react";
import { Link } from "react-router-dom";
import olmaArtisansLogo from "../../../../logo-olma-artisans-icone.svg";

interface OlmaArtisanBrandMarkProps {
  tone?: "dark" | "light";
}

/**
 * Official Brand Mark for Olma Artisans.
 * Renders the user-provided logo-olma-artisans-icone.svg paired with the Bricolage Grotesque wordmark.
 */
export const OlmaArtisanBrandMark: React.FC<OlmaArtisanBrandMarkProps> = React.memo(
  ({ tone = "dark" }) => {
    const isDark = tone === "dark";

    return (
      <Link
        to="/artisans"
        aria-label="Olma Artisans — Accueil"
        className="inline-flex items-center gap-2.5 group whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2A900] rounded-lg"
      >
        <img
          src={olmaArtisansLogo}
          alt=""
          aria-hidden="true"
          width={32}
          height={32}
          className="w-8 h-8 rounded-lg shrink-0 object-contain transition-transform duration-150 group-hover:scale-[1.04]"
        />

        <span
          className={`font-display text-[19px] sm:text-[20px] font-bold tracking-[-0.03em] leading-none ${
            isDark ? "text-[#F5F6F7]" : "text-[#1E242B]"
          }`}
        >
          Olma <span className="text-[#F2A900]">Artisans</span>
        </span>
      </Link>
    );
  }
);

OlmaArtisanBrandMark.displayName = "OlmaArtisanBrandMark";
