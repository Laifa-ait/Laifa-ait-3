import React from "react";
import { ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { HomepageSection } from "../../domains/home/homepage.types";
import { useAuth } from "../../context/AuthContext";

interface SectionHeaderProps {
  section: HomepageSection;
  isDarkBg?: boolean;
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({ section, isDarkBg = false }) => {
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const { userProfile } = useAuth();
  const cleanLang = (i18n.language || "fr").split("-")[0] as "fr" | "ar" | "en";

  const rawTitle =
    section.translations?.[cleanLang]?.title ||
    section.title ||
    section.name ||
    t("home.sections.default");
  const titleText = t(rawTitle, rawTitle);

  const rawSubtitle = section.translations?.[cleanLang]?.subtitle || section.subtitle;
  const subtitleText = rawSubtitle ? t(rawSubtitle, rawSubtitle) : "";
  const seeMoreLabel = t("home.sections.see_more");

  const targetLink = section.category
    ? `/shop?category=${encodeURIComponent(section.category)}`
    : section.tag
    ? `/shop?tag=${encodeURIComponent(section.tag)}`
    : `/collection/${encodeURIComponent(section.id || titleText)}`;

  const styleVariant = section.style || "clean";

  const resolveKickerLabel = (): string | null => {
    if (section.themeName) return t(section.themeName, section.themeName);
    if (styleVariant === "premium") return t("home.sections.badge_prestige");
    if (styleVariant === "immersive") return t("home.sections.badge_flash");
    if (styleVariant === "glass") return t("home.sections.badge_special");
    return null;
  };

  const kickerLabel = resolveKickerLabel();
  const isAdmin = userProfile?.role === "admin" || userProfile?.role === "superadmin";

  const getButtonStyles = () => {
    if (isDarkBg) {
      return "bg-white/15 hover:bg-white/25 text-white border border-white/25";
    }
    return "text-[#D91E49] hover:text-[#B8163B] sm:bg-[#FFF1F3] sm:hover:bg-[#FEE4E8] sm:border sm:border-[#FECDD3] font-semibold";
  };

  return (
    <div
      className={`flex items-center justify-between mb-2.5 sm:mb-3.5 pb-2 border-b gap-2 group/header ${
        isDarkBg ? "border-white/15" : "border-[#E5E9F0]"
      }`}
    >
      <div className="space-y-0.5 min-w-0">
        {kickerLabel && (
          <p
            className={`text-[10px] sm:text-[11px] font-semibold ${
              isDarkBg ? "text-[#FECDD3]" : "text-[#D91E49]"
            }`}
          >
            {kickerLabel}
          </p>
        )}

        <h2
          className={`text-[15px] sm:text-xl font-display font-bold tracking-tight leading-tight text-balance truncate ${
            isDarkBg ? "text-white" : "text-[#1F2937]"
          }`}
        >
          {titleText}
        </h2>

        {subtitleText && (
          <p
            className={`text-[11px] sm:text-xs font-medium leading-snug line-clamp-1 ${
              isDarkBg ? "text-white/75" : "text-[#475569]"
            }`}
          >
            {subtitleText}
          </p>
        )}
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={() => navigate(targetLink)}
          className={`group flex items-center gap-1 px-1.5 py-1 sm:px-3 sm:py-1.5 rounded-lg text-[11px] sm:text-xs transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 ${getButtonStyles()}`}
        >
          <span>{seeMoreLabel}</span>
          <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5 rtl:rotate-180 transition-transform" />
        </button>

        {isAdmin && (
          <button
            type="button"
            onClick={() => navigate("/dashboard/admin/homepage")}
            className={`hidden sm:inline-flex text-xs font-semibold px-2 py-1 transition-colors cursor-pointer bg-transparent border-none ${
              isDarkBg ? "text-white/70 hover:text-white" : "text-[#64748B] hover:text-[#D91E49]"
            }`}
          >
            {t("common.edit")}
          </button>
        )}
      </div>
    </div>
  );
};
