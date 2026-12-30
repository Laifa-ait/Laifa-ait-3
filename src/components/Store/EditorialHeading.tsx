import React, { useState, useEffect, useRef } from "react";
import type {
  CustomPageSectionStyles,
  CustomPageTheme,
} from "../../domains/seller/customPage.types";
import {
  CanvasInlineText,
  InlineEditConfig,
  emitSectionSettingPatch,
} from "./sections/CanvasInlineText";
import { DEFAULT_MODERN_THEME } from "../../pages/Seller/StoreBuilder/constants/studioThemeDefaults";

interface ParsedHeadingToken {
  text: string;
  isItalicAccent: boolean;
  isUnderlined: boolean;
}

const ARABIC_CHAR_REGEX = /[\u0600-\u06FF]/;

export function parseEditorialHeadingTokens(rawText: string): ParsedHeadingToken[] {
  if (typeof rawText !== "string" || !rawText) return [];
  const pattern = /(\*\{[^{}*]+\}\*|\{\*[^{}*]+\*\}|\*[^*]+\*|\{[^{}]+\})/g;
  return rawText
    .split(pattern)
    .filter((part) => part.length > 0)
    .map((part) => {
      if ((part.startsWith("*{") && part.endsWith("}*")) || (part.startsWith("{*") && part.endsWith("*}"))) {
        return { text: part.slice(2, -2), isItalicAccent: true, isUnderlined: true };
      }
      if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
        return { text: part.slice(1, -1), isItalicAccent: true, isUnderlined: false };
      }
      if (part.startsWith("{") && part.endsWith("}") && part.length > 2) {
        return { text: part.slice(1, -1), isItalicAccent: false, isUnderlined: true };
      }
      return { text: part, isItalicAccent: false, isUnderlined: false };
    });
}


interface EditorialHeadingProps {
  text: string;
  as?: "h1" | "h2" | "h3" | "h4" | "span";
  theme?: CustomPageTheme;
  sectionStyles?: CustomPageSectionStyles;
  accentColorOverride?: string;
  className?: string;
  style?: React.CSSProperties;
  onClick?: (e: React.MouseEvent) => void;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
  title?: string;
  isEditable?: boolean;
  editConfig?: InlineEditConfig;
}

function resolveHeadingDynamicFontSize(tag: "h1" | "h2" | "h3" | "h4" | "span", titleFontSizePx?: number): string | undefined {
  if (typeof titleFontSizePx !== "number" || titleFontSizePx <= 0) return undefined;
  if (tag === "h1") {
    const heroMax = Math.max(48, Math.min(82, Math.round(titleFontSizePx * 1.65)));
    const heroMin = Math.max(30, Math.round(heroMax * 0.56));
    return `clamp(${heroMin}px, 5cqi, ${heroMax}px)`;
  }
  const scale = tag === "h2" ? 0.96 : tag === "h3" ? 0.78 : tag === "h4" ? 0.65 : 0.9;
  const targetPx = Math.round(titleFontSizePx * scale);
  return `clamp(${Math.max(17, Math.round(targetPx * 0.72))}px, 3cqi, ${targetPx}px)`;
}

function resolveCohesiveHeadingFont(theme: CustomPageTheme | undefined, isArabicText: boolean): string {
  const configured = theme?.headingFontFamily || theme?.fontFamily || "";
  if (!isArabicText) return configured || "var(--store-font-heading, inherit)";
  const hasArabicFont = /cairo|amiri|tajawal|reem kufi|aref ruqaa|ibm plex sans arabic/i.test(configured);
  if (hasArabicFont) return configured;
  const isSerif = /playfair|cormorant|bodoni|fraunces|lora|serif/i.test(configured);
  return isSerif
    ? `'Amiri', 'Cairo', serif`
    : `'Cairo', 'IBM Plex Sans Arabic', sans-serif`;
}

export const EditorialHeading: React.FC<EditorialHeadingProps> = ({
  text, as: Tag = "h2", theme, sectionStyles, accentColorOverride: _accentColorOverride, className = "", style,
  onClick, onMouseEnter, onMouseLeave, title, isEditable = false, editConfig,
}) => {
  const safeText = typeof text === "string" ? text : "";
  const [isEditing, setIsEditing] = useState(false);
  const [draftText, setDraftText] = useState(safeText);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => { if (!isEditing) setDraftText(safeText); }, [safeText, isEditing]);
  useEffect(() => { if (isEditing && inputRef.current) { inputRef.current.focus(); inputRef.current.select(); } }, [isEditing]);

  const tokens = parseEditorialHeadingTokens(safeText);
  const isArabicText = ARABIC_CHAR_REGEX.test(safeText);
  const letterSpacingEm = typeof sectionStyles?.letterSpacing === "number" ? sectionStyles.letterSpacing : theme?.letterSpacing;
  const hasExplicitLineHeight = typeof sectionStyles?.lineHeight === "number";
  const lineHeightVal = hasExplicitLineHeight ? sectionStyles.lineHeight : theme?.lineHeight;
  const explicitKickerColor =
    typeof sectionStyles?.kickerColor === "string" && sectionStyles.kickerColor.trim().length > 0
      ? sectionStyles.kickerColor.trim()
      : undefined;
  const headingFont = resolveCohesiveHeadingFont(theme, isArabicText);
  const dynamicFontSize = resolveHeadingDynamicFontSize(Tag, theme?.titleFontSizePx);
  const defaultHeroLineHeight = Tag === "h1" ? (isArabicText ? 1.18 : 0.98) : undefined;
  const defaultHeroTracking = Tag === "h1" && !isArabicText ? "-0.03em" : undefined;

  const combinedStyle: React.CSSProperties = {
    fontFamily: headingFont,
    fontWeight:
      typeof theme?.headingFontWeight === "number"
        ? theme.headingFontWeight
        : ("var(--store-heading-weight, 700)" as React.CSSProperties["fontWeight"]),
    ...(dynamicFontSize ? { fontSize: dynamicFontSize } : {}),
    ...style,
    ...(typeof letterSpacingEm === "number" && !isArabicText
      ? { letterSpacing: `${letterSpacingEm}em` }
      : defaultHeroTracking && !style?.letterSpacing
      ? { letterSpacing: defaultHeroTracking }
      : {}),
    ...(hasExplicitLineHeight
      ? { lineHeight: sectionStyles.lineHeight }
      : typeof lineHeightVal === "number"
      ? { lineHeight: Tag === "h1" && !isArabicText ? Math.min(lineHeightVal, 1.05) : lineHeightVal }
      : defaultHeroLineHeight && !style?.lineHeight
      ? { lineHeight: defaultHeroLineHeight }
      : {}),
  };

  if (isEditable && editConfig && isEditing) {
    return (
      <input
        ref={inputRef}
        type="text"
        value={draftText}
        dir={isArabicText ? "rtl" : undefined}
        draggable={false}
        data-testid={`canvas-inline-heading-${editConfig.settingKey}`}
        onDragStart={(e) => { e.preventDefault(); e.stopPropagation(); }}
        onClick={(e) => e.stopPropagation()}
        onMouseDown={(e) => e.stopPropagation()}
        onChange={(e) => {
          const next = e.target.value;
          setDraftText(next);
          emitSectionSettingPatch(editConfig, next);
        }}
        onBlur={() => setIsEditing(false)}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === "Enter") { e.preventDefault(); setIsEditing(false); }
          else if (e.key === "Escape") { e.preventDefault(); setDraftText(safeText); setIsEditing(false); emitSectionSettingPatch(editConfig, safeText); }
        }}
        style={combinedStyle}
        className={`${className} bg-white/95 text-slate-900 ring-2 ring-[var(--studio-focus,#2563EB)] rounded-lg px-2 py-0.5 outline-none shadow-sm w-full max-w-2xl`}
      />
    );
  }

  return (
    <Tag
      dir={isArabicText ? "rtl" : undefined}
      className={`${className} text-balance ${isEditable && editConfig ? "cursor-text" : ""}`}
      style={combinedStyle}
      onClick={(e) => {
        onClick?.(e);
        if (isEditable && editConfig) { e.stopPropagation(); setIsEditing(true); }
      }}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      title={title || (isEditable && editConfig ? "Cliquez pour modifier ce titre directement" : undefined)}
      data-testid={editConfig ? `canvas-heading-${editConfig.settingKey}` : undefined}
    >
      {tokens.map((tok, index) => {
        if (!tok.isItalicAccent && !tok.isUnderlined) return <React.Fragment key={index}>{tok.text}</React.Fragment>;
        const isTokenArabic = ARABIC_CHAR_REGEX.test(tok.text);
        const serifFallback = isTokenArabic
          ? "'IBM Plex Sans Arabic', 'Amiri', Georgia, serif"
          : theme?.headingFontFamily && /serif|cormorant|playfair|instrument|bodoni|fraunces|lora/i.test(theme.headingFontFamily)
            ? theme.headingFontFamily
            : "'Instrument Serif', 'Cormorant Garamond', Georgia, serif";

        return (
          <em
            key={index}
            data-editorial-emphasis="serif-italic"
            className={`${isTokenArabic ? "not-italic font-medium" : "italic font-normal"}`}
            style={{ fontFamily: serifFallback, color: explicitKickerColor || "inherit" }}
          >
            {tok.text}
          </em>
        );
      })}
    </Tag>
  );
};

interface EditorialDropCapParagraphProps {
  text: string;
  dropCap?: boolean;
  accentColor?: string;
  theme?: CustomPageTheme;
  className?: string;
  style?: React.CSSProperties;
  onClick?: (e: React.MouseEvent) => void;
  isEditable?: boolean;
  editConfig?: InlineEditConfig;
}

export const EditorialDropCapParagraph: React.FC<EditorialDropCapParagraphProps> = ({
  text, dropCap, accentColor = DEFAULT_MODERN_THEME.primaryColor, theme, className = "", style, onClick, isEditable = false, editConfig,
}) => {
  const trimmed = (text || "").trim();
  const isArabic = ARABIC_CHAR_REGEX.test(trimmed);
  const bodyStyle: React.CSSProperties = {
    fontFamily: theme?.bodyFontFamily || theme?.fontFamily || "var(--store-font-body, inherit)",
    fontSize: typeof theme?.bodyFontSizePx === "number" ? `${theme.bodyFontSizePx}px` : undefined,
    ...style,
  };

  if (isEditable && editConfig) {
    return (
      <CanvasInlineText as="p" multiline value={text} isEditable={isEditable} editConfig={editConfig} dir={isArabic ? "rtl" : undefined} style={bodyStyle} className={className} onClick={onClick} />
    );
  }
  if (!dropCap || trimmed.length < 2) {
    return <p dir={isArabic ? "rtl" : undefined} onClick={onClick} style={bodyStyle} className={className}>{text}</p>;
  }
  return (
    <p dir={isArabic ? "rtl" : undefined} onClick={onClick} style={bodyStyle} className={className}>
      <span
        className={`${isArabic ? "float-right ms-3" : "float-left me-3"} text-4xl @3xl/store:text-5xl font-serif font-extrabold leading-none px-2.5 py-1.5 rounded-md border select-none`}
        style={{
          fontFamily: isArabic ? "'Amiri', Georgia, serif" : theme?.headingFontFamily || "'Playfair Display', Georgia, serif",
          color: accentColor,
          borderColor: `color-mix(in srgb, ${accentColor} 19%, transparent)`,
          backgroundColor: `color-mix(in srgb, ${accentColor} 5%, transparent)`,
        }}
      >
        {trimmed.charAt(0)}
      </span>
      {trimmed.slice(1)}
    </p>
  );
};
