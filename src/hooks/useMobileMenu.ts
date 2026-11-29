import { useState, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { apiGet } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { useUI } from "../context/UIContext";
import { useNavigate } from "react-router-dom";

function sanitizeAboutText(raw: string): string {
  let cleaned = raw.trim();
  if (/^propos\s+d['’]/i.test(cleaned)) {
    cleaned = `À ${cleaned}`;
  }
  cleaned = cleaned
    .replace(/\b58\s+wilayas\b/gi, "69 wilayas")
    .replace(/\bOlma\s+Marketplace\b/gi, "Olmart");
  return cleaned;
}

export const useMobileMenu = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { currentUser, logout, userProfile } = useAuth();
  const { isMobileMenuOpen, setIsMobileMenuOpen, setIsWishlistOpen } = useUI();

  const [isAboutOpen, setIsAboutOpen] = useState(false);
  const [aboutText, setAboutText] = useState("");
  const [isLoadingAbout, setIsLoadingAbout] = useState(false);

  const closeMenu = useCallback(() => {
    setIsMobileMenuOpen(false);
  }, [setIsMobileMenuOpen]);

  const handleNav = useCallback(
    (path: string) => {
      if (path === "#wishlist") {
        setIsWishlistOpen(true);
        closeMenu();
        return;
      }
      navigate(path);
      closeMenu();
    },
    [navigate, setIsWishlistOpen, closeMenu]
  );

  const handleLanguageToggle = useCallback(() => {
    const langs = ["fr", "ar", "en"];
    let currentLang = i18n.language || "fr";
    if (currentLang && typeof currentLang === "string" && currentLang.includes("-")) {
      currentLang = currentLang.split("-")[0];
    }

    const currentIndex = langs.indexOf(currentLang) >= 0 ? langs.indexOf(currentLang) : 0;
    const nextLang = langs[(currentIndex + 1) % langs.length];
    i18n.changeLanguage(nextLang);
  }, [i18n]);

  const fetchAboutText = useCallback(async () => {
    setIsAboutOpen(true);
    const defaultAbout = t(
      "mobile_menu.about_default_text",
      "Bienvenue sur Olmart Algérie, la plateforme de référence reliant acheteurs et vendeurs certifiés sur les 69 Wilayas."
    );
    setIsLoadingAbout(true);
    try {
      const data = await apiGet<{ aboutText?: string }>("/api/v1/settings/global");
      setAboutText(data && data.aboutText ? sanitizeAboutText(data.aboutText) : defaultAbout);
    } catch {
      setAboutText(defaultAbout);
    } finally {
      setIsLoadingAbout(false);
    }
  }, [t]);

  return {
    currentUser,
    userProfile,
    isMobileMenuOpen,
    isAboutOpen,
    setIsAboutOpen,
    aboutText,
    isLoadingAbout,
    fetchAboutText,
    closeMenu,
    handleNav,
    handleLanguageToggle,
    logout,
  };
};
