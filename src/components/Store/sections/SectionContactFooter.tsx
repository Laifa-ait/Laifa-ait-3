import React from "react";
import { Bell, Clock, Mail, MapPin, Phone, AtSign } from "lucide-react";
import type { CustomPageSection, CustomPageTheme } from "../../../domains/seller/customPage.types";
import type { SectionSubElement } from "../../../pages/Seller/StoreBuilder/store/useStudioStore";
import { EditorialHeading } from "../EditorialHeading";
import { buildSafeInstagramHref, buildSafeMailtoHref, buildSafeTelHref } from "./contactLinkUtils";

interface SectionContactFooterProps {
  section: CustomPageSection;
  theme: CustomPageTheme;
  isEditable?: boolean;
  onSelect?: () => void;
  sectionStyle: React.CSSProperties;
  containerClass: string;
  alignClass: string;
  accentColor: string;
  subtitleColor?: string;
  iconColor: string;
  cardBgColor: string;
  cardTextColor: string;
  cardBorderColor: string;
  subRing: (sub: SectionSubElement) => string;
  handleSubClick: (e: React.MouseEvent, sub: SectionSubElement) => void;
  divider: React.ReactNode;
}

export const SectionContactFooter: React.FC<SectionContactFooterProps> = ({
  section,
  theme,
  isEditable,
  onSelect,
  sectionStyle,
  containerClass,
  alignClass,
  accentColor,
  subtitleColor,
  iconColor,
  cardBgColor,
  cardTextColor,
  cardBorderColor,
  subRing,
  handleSubClick,
  divider,
}) => {
  const rawSettings = (section.settings || {}) as Record<string, unknown>;
  const styles = section.styles || {};
  const telHref = buildSafeTelHref(rawSettings.shopPhone);
  const mailHref = buildSafeMailtoHref(rawSettings.shopEmail);
  const instagram = buildSafeInstagramHref(rawSettings.socialInstagram);
  const pillStyle: React.CSSProperties = {
    backgroundColor: cardBgColor,
    color: cardTextColor,
    borderColor: cardBorderColor,
  };

  return (
    <section
      data-testid="contact-footer-section"
      onClick={isEditable ? onSelect : undefined}
      style={sectionStyle}
      className={`relative w-full py-10 px-5 @3xl/store:px-8 border-t border-[var(--store-border,rgba(128,128,128,0.16))] ${isEditable ? "cursor-pointer" : ""}`}
    >
      <div className={`${containerClass} flex flex-col @3xl/store:flex-row items-start @3xl/store:items-center justify-between gap-6 ${alignClass}`}>
        <div>
          <EditorialHeading
            text={(rawSettings.title as string) || section.title || "Assistance & *Suivi Client*"}
            as="h3"
            theme={theme}
            sectionStyles={styles}
            isEditable={isEditable}
            editConfig={{ sectionId: section.id, settingKey: "title", alsoUpdateSectionTitle: true }}
            accentColorOverride={accentColor}
            onClick={(e) => handleSubClick(e, "title")}
            className={`text-lg font-black tracking-tight px-1 inline-block break-words ${subRing("title")}`}
          />
          <p
            onClick={(e) => handleSubClick(e, "subtitle")}
            style={{ color: subtitleColor }}
            className={`text-xs opacity-75 mt-1 px-1 break-words ${subRing("subtitle")}`}
          >
            {(rawSettings.subtitle as string) || "Service client et suivi de commande assurés directement par la boutique et via Olmart."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5 text-xs font-semibold">
          {rawSettings.showInternalChannelBadge !== false && (
            <span data-testid="contact-footer-internal-channel" style={pillStyle} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border">
              <Bell className="w-3.5 h-3.5" style={{ color: iconColor }} />
              <span>
                {typeof rawSettings.internalChannelLabel === "string" && rawSettings.internalChannelLabel.trim()
                  ? rawSettings.internalChannelLabel.trim()
                  : "Notifications internes Olmart"}
              </span>
            </span>
          )}
          {telHref && (
            <a
              data-testid="contact-footer-phone-link"
              dir="ltr"
              href={telHref}
              style={pillStyle}
              onClick={(e) => { if (isEditable) e.preventDefault(); e.stopPropagation(); }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border hover:opacity-80 transition-opacity tabular-nums"
            >
              <Phone className="w-3.5 h-3.5" style={{ color: iconColor }} />
              <span>{String(rawSettings.shopPhone).trim()}</span>
            </a>
          )}
          {mailHref && (
            <a
              data-testid="contact-footer-email-link"
              dir="ltr"
              href={mailHref}
              style={pillStyle}
              onClick={(e) => { if (isEditable) e.preventDefault(); e.stopPropagation(); }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border hover:opacity-80 transition-opacity"
            >
              <Mail className="w-3.5 h-3.5" style={{ color: iconColor }} />
              <span>{String(rawSettings.shopEmail).trim()}</span>
            </a>
          )}
          {instagram && (
            <a
              data-testid="contact-footer-instagram-link"
              dir="ltr"
              href={instagram.href}
              target="_blank"
              rel="noopener noreferrer"
              style={pillStyle}
              onClick={(e) => { if (isEditable) e.preventDefault(); e.stopPropagation(); }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border hover:opacity-80 transition-opacity"
            >
              <AtSign className="w-3.5 h-3.5" style={{ color: iconColor }} />
              <span>{instagram.label}</span>
            </a>
          )}
          {Boolean(rawSettings.workingHours) && (
            <span onClick={(e) => handleSubClick(e, "card-0")} style={pillStyle} className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border ${subRing("card-0")}`}>
              <Clock className="w-3.5 h-3.5" style={{ color: iconColor }} />
              <span>{String(rawSettings.workingHours)}</span>
            </span>
          )}
          {(Boolean(rawSettings.address) || Boolean(rawSettings.wilaya)) && (
            <span onClick={(e) => handleSubClick(e, "card-1")} style={pillStyle} className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border ${subRing("card-1")}`}>
              <MapPin className="w-3.5 h-3.5" style={{ color: iconColor }} />
              <span>{String(rawSettings.address || rawSettings.wilaya)}</span>
            </span>
          )}
        </div>
      </div>
      {divider}
    </section>
  );
};
