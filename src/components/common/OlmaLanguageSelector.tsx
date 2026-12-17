import React, { useState, useRef, useEffect, useCallback } from "react";
import { Globe, Check } from "lucide-react";
import { useTranslation } from "react-i18next";

export type SupportedLanguage = "fr" | "ar" | "en";

export interface LanguageOption {
  code: SupportedLanguage;
  label: string;
  nativeLabel: string;
  flag: string;
  dir: "ltr" | "rtl";
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: "fr", label: "Français", nativeLabel: "Français", flag: "🇫🇷", dir: "ltr" },
  { code: "ar", label: "Arabe", nativeLabel: "العربية", flag: "🇩🇿", dir: "rtl" },
  { code: "en", label: "Anglais", nativeLabel: "English", flag: "🇬🇧", dir: "ltr" },
];

interface OlmaLanguageSelectorProps {
  variant?: "pill" | "compact" | "drawer" | "immo-soft";
  className?: string;
}

export const OlmaLanguageSelector: React.FC<OlmaLanguageSelectorProps> = React.memo(({
  variant = "pill",
  className = "",
}) => {
  const { t, i18n } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const rawLang = (i18n.language || "fr").split("-")[0].toLowerCase() as SupportedLanguage;
  const currentLangCode: SupportedLanguage = ["fr", "ar", "en"].includes(rawLang) ? rawLang : "fr";
  const currentOption = SUPPORTED_LANGUAGES.find((l) => l.code === currentLangCode) || SUPPORTED_LANGUAGES[0];

  const handleSelectLanguage = useCallback((code: SupportedLanguage) => {
    i18n.changeLanguage(code);
    if (typeof document !== "undefined") {
      document.documentElement.lang = code;
      document.documentElement.dir = code === "ar" ? "rtl" : "ltr";
    }
    setIsOpen(false);
  }, [i18n]);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleOutsideClick);
      document.addEventListener("keydown", handleEscape);
    }
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen]);

  if (variant === "drawer") {
    return (
      <div className={`p-3 bg-white rounded-2xl border border-stone-200/90 shadow-2xs space-y-2 ${className}`}>
        <div className="flex items-center justify-between text-xs font-bold text-stone-700">
          <span className="flex items-center gap-1.5">
            <Globe className="w-3.5 h-3.5 text-stone-700" />
            <span>Langue / Language / اللغة</span>
          </span>
          <span className="text-[11px] font-semibold text-stone-400 uppercase">
            {currentOption.code}
          </span>
        </div>
        <div className="grid grid-cols-3 gap-1.5 p-1 bg-stone-100 rounded-xl">
          {SUPPORTED_LANGUAGES.map((lang) => {
            const isSelected = lang.code === currentLangCode;
            return (
              <button
                key={lang.code}
                type="button"
                onClick={() => handleSelectLanguage(lang.code)}
                className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  isSelected
                    ? "bg-[#141414] text-white shadow-2xs"
                    : "text-stone-600 hover:text-stone-950 hover:bg-white/70"
                }`}
                title={lang.label}
              >
                <span>{lang.flag}</span>
                <span className="text-[11px]">{lang.nativeLabel}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className={`relative inline-block text-start ${className}`} ref={dropdownRef}>
      <button
        type="button"
        id="olma-language-selector-btn"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-haspopup="true"
        aria-expanded={isOpen}
        title={t("oa.lang.choose", "Choisir la langue")}
        className={`flex items-center gap-1.5 transition-[background-color,color,box-shadow] duration-150 cursor-pointer select-none ${
          variant === "compact"
            ? "h-9 px-2.5 rounded-lg bg-white/10 hover:bg-white/18 text-[#F5F6F7] border border-white/15 justify-center"
            : variant === "immo-soft"
            ? "h-9 px-3 rounded-full bg-[#EDF2FA] hover:bg-[#E2EBF8] text-[#0B1A33] border border-white/95 shadow-[0_3px_10px_rgba(13,43,91,0.06)] justify-center"
            : "px-2.5 sm:px-3 py-1.5 rounded-full text-xs font-semibold bg-stone-100 text-stone-700 hover:text-stone-950 hover:bg-stone-200 border border-stone-200 shadow-2xs"
        }`}
      >
        <Globe
          className={
            variant === "compact"
              ? "w-3.5 h-3.5 text-[#F2A900]"
              : variant === "immo-soft"
              ? "w-[15px] h-[15px] text-[#0B1A33] stroke-[1.8]"
              : "w-3.5 h-3.5 text-stone-500"
          }
        />
        <span
          className={
            variant === "immo-soft"
              ? "text-[13px] font-semibold uppercase tracking-normal text-[#0B1A33]"
              : "text-[11px] sm:text-xs font-bold uppercase tracking-wider"
          }
        >
          {currentOption.code}
        </span>
      </button>

      {isOpen && (
        <div
          role="menu"
          aria-orientation="vertical"
          aria-labelledby="olma-language-selector-btn"
          className="absolute end-0 mt-2 w-44 bg-white rounded-2xl shadow-xl border border-stone-200 py-1.5 z-50 animate-in fade-in slide-in-from-top-2 duration-150"
        >
          <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-stone-400 border-b border-stone-100">
            {t("oa.lang.choose", "Choisir la langue")}
          </div>
          {SUPPORTED_LANGUAGES.map((lang) => {
            const isSelected = lang.code === currentLangCode;
            return (
              <button
                key={lang.code}
                role="menuitem"
                type="button"
                onClick={() => handleSelectLanguage(lang.code)}
                className={`w-full flex items-center justify-between px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer text-start ${
                  isSelected
                    ? "bg-stone-100 text-[#141414] font-bold"
                    : "text-stone-700 hover:bg-stone-50 hover:text-[#141414]"
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="text-sm">{lang.flag}</span>
                  <span>{lang.nativeLabel}</span>
                </div>
                {isSelected && <Check className="w-3.5 h-3.5 text-[#141414]" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
});

OlmaLanguageSelector.displayName = "OlmaLanguageSelector";
