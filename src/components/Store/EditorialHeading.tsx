import React, { useState, useEffect, useRef } from "react";
import type {
  CustomPageSectionStyles,
  CustomPageTheme,
  EditorialHeadingAccentStyle,
  EditorialUnderlineStyle,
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
  if (!rawText) return [];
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

function EditorialUnderlineSvg({ styleVariant, strokeColor }: { styleVariant: EditorialUnderlineStyle; strokeColor: string }) {
  if (styleVariant === "hairline") {
    return (
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-1 start-0 w-full h-[1.5px] opacity-85"
        style={{ backgroundColor: strokeColor }}
      />
    );
  }
  if (styleVariant === "golden-wave") {
    return (
      <svg viewBox="0 0 120 12" preserveAspectRatio="none" aria-hidden="true" className="pointer-events-none absolute -bottom-1.5 start-0 w-full h-2.5 overflow-visible">
        <path d="M2 7 C 22 2, 42 10, 62 6 C 82 2, 100 10, 118 5" fill="none" stroke={strokeColor} strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 120 12" preserveAspectRatio="none" aria-hidden="true" className="pointer-events-none absolute -bottom-1 start-0 w-full h-2 overflow-visible">
      <path d="M2 7 Q 60 3 118 6.5" fill="none" stroke={strokeColor} strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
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
  const scale = tag === "h1" ? 1.15 : tag === "h2" ? 0.92 : tag === "h3" ? 0.78 : tag === "h4" ? 0.65 : 0.9;
  const targetPx = Math.round(titleFontSizePx * scale);
  return `clamp(${Math.max(16, Math.round(targetPx * 0.68))}px, 3.2vw, ${targetPx}px)`;
}

export const EditorialHeading: React.FC<EditorialHeadingProps> = ({
  text, as: Tag = "h2", theme, sectionStyles, accentColorOverride, className = "", style,
  onClick, onMouseEnter, onMouseLeave, title, isEditable = false, editConfig,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [draftText, setDraftText] = useState(text);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => { if (!isEditing) setDraftText(text); }, [text, isEditing]);
  useEffect(() => { if (isEditing && inputRef.current) { inputRef.current.focus(); inputRef.current.select(); } }, [isEditing]);

  const tokens = parseEditorialHeadingTokens(text);
  const isArabicText = ARABIC_CHAR_REGEX.test(text);
  const letterSpacingEm = typeof sectionStyles?.letterSpacing === "number" ? sectionStyles.letterSpacing : theme?.letterSpacing;
  const lineHeightVal = typeof sectionStyles?.lineHeight === "number" ? sectionStyles.lineHeight : theme?.lineHeight;
  const accentStyle: EditorialHeadingAccentStyle = sectionStyles?.headingAccentStyle || theme?.headingAccentStyle || "accent-color";
  const underlineStyle: EditorialUnderlineStyle = sectionStyles?.headingUnderlineStyle || theme?.headingUnderlineStyle || "hairline";
  const accentHex = accentColorOverride || theme?.accentColor || theme?.primaryColor || DEFAULT_MODERN_THEME.accentColor || "#2563EB";
  const headingFont = theme?.headingFontFamily || theme?.fontFamily || "var(--store-font-heading, inherit)";
  const dynamicFontSize = resolveHeadingDynamicFontSize(Tag, theme?.titleFontSizePx);

  const combinedStyle: React.CSSProperties = {
    fontFamily: headingFont,
    ...(typeof theme?.headingFontWeight === "number" ? { fontWeight: theme.headingFontWeight } : {}),
    ...(dynamicFontSize ? { fontSize: dynamicFontSize } : {}),
    ...style,
    ...(typeof letterSpacingEm === "number" && !isArabicText ? { letterSpacing: `${letterSpacingEm}em` } : {}),
    ...(typeof lineHeightVal === "number" ? { lineHeight: lineHeightVal } : {}),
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
          else if (e.key === "Escape") { e.preventDefault(); setDraftText(text); setIsEditing(false); emitSectionSettingPatch(editConfig, text); }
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
        const tokenFont = tok.isItalicAccent
          ? isTokenArabic ? "'Amiri', 'Reem Kufi', Georgia, serif" : theme?.headingFontFamily || "'Playfair Display', Georgia, serif"
          : undefined;
        const gradientClass =
          tok.isItalicAccent && accentStyle === "metallic-gold"
            ? "bg-clip-text text-transparent bg-gradient-to-r from-[#C5A059] via-[#E6C77B] to-[#9A7115]"
            : tok.isItalicAccent && accentStyle === "copper-bronze"
            ? "bg-clip-text text-transparent bg-gradient-to-r from-[#64748B] via-[#94A3B8] to-[#334155]"
            : "";
        const underlineStroke = accentStyle === "metallic-gold" ? "#D4AF37" : accentStyle === "copper-bronze" ? "#64748B" : accentHex;

        return (
          <span
            key={index}
            className={`relative inline-block px-0.5 ${tok.isItalicAccent && !isTokenArabic ? "italic font-semibold" : ""} ${gradientClass}`}
            style={{ fontFamily: tokenFont, color: tok.isItalicAccent && accentStyle === "accent-color" ? accentHex : undefined }}
          >
            {tok.text}
            {tok.isUnderlined && <EditorialUnderlineSvg styleVariant={underlineStyle} strokeColor={underlineStroke} />}
          </span>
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
        className={`${isArabic ? "float-right ms-3" : "float-left me-3"} text-4xl @md:text-5xl font-serif font-extrabold leading-none px-2.5 py-1.5 rounded-md border select-none`}
        style={{
          fontFamily: isArabic ? "'Amiri', Georgia, serif" : theme?.headingFontFamily || "'Playfair Display', Georgia, serif",
          color: accentColor, borderColor: `${accentColor}30`, backgroundColor: `${accentColor}0D`,
        }}
      >
        {trimmed.charAt(0)}
      </span>
      {trimmed.slice(1)}
    </p>
  );
};
