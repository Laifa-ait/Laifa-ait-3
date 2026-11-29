import React, { useState } from "react";
import { Zap, Hammer } from "lucide-react";
import { useTranslation } from "react-i18next";
import electricHeroImg from "../../../assets/images/artisan_hero_hvac_electric_1795653527776.jpg";
import architectureHeroImg from "../../../assets/images/artisan_hero_architecture_1795574413427.jpg";

export const OlmaArtisanHeroVisual: React.FC = React.memo(() => {
  const { t } = useTranslation();
  const [failed, setFailed] = useState<Record<string, boolean>>({});
  const markFailed = (key: string) => setFailed((prev) => ({ ...prev, [key]: true }));

  return (
    <div className="lg:col-span-5 grid grid-cols-2 gap-3 self-center">
      <div className="relative rounded-xl overflow-hidden aspect-[16/10] bg-[#272F38] border border-white/15 shadow-[var(--oa-shadow-card)]">
        {!failed.electric ? (
          <>
            <img
              src={electricHeroImg}
              alt={t("oa.hero.visual_electric_alt", "Électricien et frigoriste contrôlant un tableau électrique et une climatisation")}
              fetchPriority="high"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => markFailed("electric")}
              className="w-full h-full object-cover object-top"
            />
            <div
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#1E242B]/85 via-[#1E242B]/35 to-transparent"
            />
            <p className="absolute inset-x-3 bottom-2.5 text-[11.5px] font-semibold text-[#F5F6F7] truncate">
              {t("oa.hero.visual_electric", "Électricité & Clim")}
            </p>
          </>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 text-[#F5F6F7]/70 p-3">
            <Zap className="w-5 h-5 stroke-[1.5] text-[#F2A900]" />
            <p className="text-[11px] font-semibold text-[#F5F6F7]">
              {t("oa.hero.visual_electric", "Électricité & Clim")}
            </p>
          </div>
        )}
      </div>

      <div className="relative rounded-xl overflow-hidden aspect-[16/10] bg-[#272F38] border border-white/15 shadow-[var(--oa-shadow-card)]">
        {!failed.architecture ? (
          <>
            <img
              src={architectureHeroImg}
              alt={t("oa.hero.visual_carpentry_alt", "Artisan inspectant des aménagements en chêne sur mesure")}
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => markFailed("architecture")}
              className="w-full h-full object-cover object-center"
            />
            <div
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#1E242B]/85 via-[#1E242B]/35 to-transparent"
            />
            <p className="absolute inset-x-3 bottom-2.5 text-[11.5px] font-semibold text-[#F5F6F7] truncate">
              {t("oa.hero.visual_carpentry", "Menuiserie & Rénovation")}
            </p>
          </>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 text-[#F5F6F7]/70 p-3">
            <Hammer className="w-5 h-5 stroke-[1.5] text-[#F2A900]" />
            <p className="text-[11px] font-semibold text-[#F5F6F7]">
              {t("oa.hero.visual_carpentry_short", "Menuiserie")}
            </p>
          </div>
        )}
      </div>
    </div>
  );
});

OlmaArtisanHeroVisual.displayName = "OlmaArtisanHeroVisual";
