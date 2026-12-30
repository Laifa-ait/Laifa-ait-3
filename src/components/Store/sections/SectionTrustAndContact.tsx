import React from "react";
import { ShieldCheck, Truck, RotateCcw, HelpCircle, Star, CheckCircle2, ChevronDown } from "lucide-react";
import { CustomPageSection, CustomPageTheme } from "../../../domains/seller/customPage.types";
import { EditorialHeading } from "../EditorialHeading";
import { useStudioStore, SectionSubElement } from "../../../pages/Seller/StoreBuilder/store/useStudioStore";
import { usePuckOverlayPortal } from "./usePuckOverlayPortal";
import { buildSectionContainerStyle, resolveContainerWidthClass, SectionDividerRenderer } from "./sectionStyleHelper";
import { readableTextColor } from "./themeColorUtils";
import { SectionContactFooter } from "./SectionContactFooter";

interface SectionTrustAndContactProps {
  section: CustomPageSection; theme: CustomPageTheme; wrapperClass?: string; isEditable?: boolean;
  onSelect?: () => void; isSubActive?: (sub: string) => boolean; handleSubElementClick?: (sub: string, e: React.MouseEvent) => void;
}
interface NormalizedTariff { label: string; price?: number; meta?: string; }
function normalizeCustomTariffs(raw: unknown): NormalizedTariff[] {
  if (!Array.isArray(raw)) return [];
  const out: NormalizedTariff[] = [];
  for (const t of raw) {
    const o = (t || {}) as Record<string, unknown>;
    const label = String(o.wilayaName || o.label || o.wilaya || "").trim();
    if (!label) continue;
    const price = Number(o.priceDZD ?? o.price ?? o.home ?? o.stopDesk ?? NaN);
    const meta = typeof o.estimatedDays === "string" && o.estimatedDays.trim() ? o.estimatedDays.trim() : undefined;
    out.push({ label, price: Number.isFinite(price) && price > 0 ? price : undefined, meta });
  }
  return out;
}

export const SectionTrustAndContact: React.FC<SectionTrustAndContactProps> = ({ section, theme, isEditable, onSelect }) => {
  const activeSubElement = useStudioStore((s) => (isEditable && s.selectedSectionId === section.id ? s.selectedSubElement : null));
  const faqPortalRef = usePuckOverlayPortal<HTMLDivElement>(Boolean(isEditable && section.type === "faq_accordion"), true);
  const rawSettings = (section.settings || {}) as Record<string, unknown>;
  const styles = section.styles || {};
  const primaryColor = styles.headingColor || theme.primaryColor || "var(--store-primary, #0F172A)";
  const iconColor = styles.iconColor || primaryColor;
  const accentColor = styles.kickerColor || theme.accentColor || primaryColor;
  const subtitleColor = styles.subtitleColor || styles.textColor || theme.mutedTextColor;
  const cardBgColor = styles.cardBgColor || "color-mix(in srgb, var(--store-text, #0F172A) 4%, transparent)";
  const cardTextColor = styles.cardTextColor || styles.textColor || "var(--store-text, #0F172A)";
  const cardBorderColor = styles.cardBorderColor || "var(--store-border, rgba(128,128,128,0.16))";
  const radiusPx = theme.borderRadiusPx ?? 16;
  const containerClass = resolveContainerWidthClass(styles.containerWidth);
  const textAlignment = typeof rawSettings.textAlignment === "string" ? rawSettings.textAlignment : undefined;
  const alignClass = textAlignment === "center" ? "text-center items-center" : textAlignment === "right" ? "text-end items-end" : "";
  const sectionStyle = buildSectionContainerStyle(styles, theme.surfaceColor || "var(--store-surface, #FFFFFF)", theme.textColor || "var(--store-text, #0F172A)", theme);
  const cardStyle: React.CSSProperties = { backgroundColor: cardBgColor, color: cardTextColor, borderColor: cardBorderColor, borderRadius: `${radiusPx}px` };

  const isSubSelected = (sub: SectionSubElement) => Boolean(isEditable && activeSubElement === sub);
  const subRing = (sub: SectionSubElement) =>
    isEditable ? `${isSubSelected(sub) ? "ring-2 ring-[var(--studio-focus,#2563EB)] rounded-lg" : "hover:ring-1 hover:ring-[var(--studio-focus,#2563EB)]/50 rounded-lg"} cursor-pointer transition-shadow` : "";
  const handleSubClick = (e: React.MouseEvent, sub: SectionSubElement) => {
    if (!isEditable) return;
    e.stopPropagation();
    useStudioStore.getState().selectSection(section.id, sub);
    onSelect?.();
  };
  const divider = <SectionDividerRenderer divider={styles.divider} color={styles.dividerColor} theme={theme} />;

  if (section.type === "verified_reviews") {
    const minRating = Number(rawSettings.filterMinRating ?? 4);
    const maxReviews = Math.min(24, Math.max(1, Number(rawSettings.maxReviews ?? 6)));
    const customReviews = Array.isArray(rawSettings.customReviews)
      ? (rawSettings.customReviews as Array<{ id?: string; author?: string; wilaya?: string; rating?: number; text?: string; comment?: string; verifiedLabel?: string }>)
          .filter((r) => Boolean(r && (r.author || r.text || r.comment)))
      : [];
    const reviews = customReviews.filter((r) => (r.rating ?? 5) >= minRating).slice(0, maxReviews);
    if (!isEditable && reviews.length === 0) return null;
    const subtitle = typeof rawSettings.subtitle === "string" && rawSettings.subtitle.trim() ? rawSettings.subtitle.trim() : undefined;
    const revColsStyle = {
      "--ol-cols-mobile": String(Math.min(3, Math.max(1, Number(rawSettings.columnsMobile || 1)))),
      "--ol-cols-tablet": String(Math.min(4, Math.max(1, Number(rawSettings.columnsTablet || 2)))),
      "--ol-cols-desktop": String(Math.min(6, Math.max(1, Number(rawSettings.columnsDesktop || 3)))),
    } as React.CSSProperties;
    return (
      <section onClick={isEditable ? onSelect : undefined} style={sectionStyle} className={`relative w-full py-12 px-5 @3xl/store:px-8 border-b border-[var(--store-border,rgba(128,128,128,0.12))] ${isEditable ? "cursor-pointer" : ""}`}>
        <div className={containerClass}>
          <div className={`flex flex-col @3xl/store:flex-row @3xl/store:items-end justify-between mb-8 gap-3 ${alignClass}`}>
            <div>
              <span onClick={(e) => handleSubClick(e, "badge")} style={{ color: accentColor }} className={`inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-[0.2em] mb-1.5 px-1 ${subRing("badge")}`}>
                <CheckCircle2 className="w-3.5 h-3.5" /> Acheteurs Vérifiés Olmart
              </span>
              <EditorialHeading text={(rawSettings.title as string) || section.title || "Ils nous font *confiance*"} as="h2" theme={theme} sectionStyles={styles} isEditable={isEditable} editConfig={{ sectionId: section.id, settingKey: "title", alsoUpdateSectionTitle: true }} accentColorOverride={accentColor} onClick={(e) => handleSubClick(e, "title")} className={`text-2xl @3xl/store:text-3xl font-black tracking-tight px-1 break-words ${subRing("title")}`} />
              {subtitle && <p onClick={(e) => handleSubClick(e, "subtitle")} style={{ color: subtitleColor }} className={`text-xs @3xl/store:text-sm opacity-80 mt-1.5 px-1 break-words ${subRing("subtitle")}`}>{subtitle}</p>}
            </div>
            {reviews.length > 0 && (
              <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-amber-500/15 text-amber-600 text-xs font-black tabular-nums">
                <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                <span>{reviews.length} avis client{reviews.length > 1 ? "s" : ""}</span>
              </div>
            )}
          </div>
          {reviews.length === 0 ? (
            <div data-testid="verified-reviews-empty-state" style={{ borderColor: cardBorderColor, backgroundColor: cardBgColor }} className="p-6 rounded-2xl border border-dashed text-center space-y-1.5">
              <p className="text-sm font-bold opacity-80">Aucun avis client configuré pour le moment</p>
              <p className="text-xs opacity-60 max-w-md mx-auto">Ajoutez de vrais témoignages clients depuis l&apos;onglet Contenu ou masquez cette section.</p>
            </div>
          ) : (
            <div className="ol-atelier-grid gap-5" style={revColsStyle}>
              {reviews.map((rev, i) => (
                <div key={rev.id || i} onClick={(e) => handleSubClick(e, `review-${i}`)} style={cardStyle} className={`p-6 border flex flex-col justify-between ${subRing(`review-${i}`)}`}>
                  <div>
                    <div className="flex items-center gap-1 mb-3">
                      {Array.from({ length: Math.min(5, Math.max(1, Number(rev.rating ?? 5))) }).map((_, idx) => <Star key={idx} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />)}
                    </div>
                    <p className="text-sm opacity-85 leading-relaxed mb-4 break-words">&ldquo;{rev.text || rev.comment}&rdquo;</p>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t text-xs" style={{ borderColor: cardBorderColor }}>
                    <span className="font-bold">{rev.author || "Client"} {rev.wilaya ? `• ${rev.wilaya}` : ""}</span>
                    <span className="text-[10px] font-bold text-emerald-500">{rev.verifiedLabel || "Achat vérifié"}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        {divider}
      </section>
    );
  }

  if (section.type === "delivery_info") {
    const freeAbove = Number(rawSettings.freeShippingAbove || 0);
    const stopDeskPrice = Number(rawSettings.stopDeskPrice || 0);
    const homeDeliveryPrice = Number(rawSettings.homeDeliveryPrice || 0);
    const customTariffs = normalizeCustomTariffs(rawSettings.customTariffs);
    const timeframe = (rawSettings.defaultTimeframe as string) || "24h à 72h";
    const carriersText = (rawSettings.carriersText as string) || "Livraison à domicile & Stop-Desk dans les 69 Wilayas";
    const highlightText = (rawSettings.codText as string) || "Vérification du colis & paiement espèces à la livraison disponibles";
    const hasTariffSummary = stopDeskPrice > 0 || homeDeliveryPrice > 0 || customTariffs.length > 0;
    return (
      <section onClick={isEditable ? onSelect : undefined} style={sectionStyle} className={`relative w-full py-10 px-5 @3xl/store:px-8 border-b border-[var(--store-border,rgba(128,128,128,0.12))] ${isEditable ? "cursor-pointer" : ""}`}>
        <div className={containerClass}>
          <EditorialHeading text={(rawSettings.title as string) || section.title || "Livraison *69 Wilayas*"} as="h2" theme={theme} sectionStyles={styles} isEditable={isEditable} editConfig={{ sectionId: section.id, settingKey: "title", alsoUpdateSectionTitle: true }} accentColorOverride={accentColor} onClick={(e) => handleSubClick(e, "title")} className={`text-xl @3xl/store:text-2xl font-black tracking-tight mb-6 px-1 inline-block break-words ${subRing("title")}`} />
          <div className={`grid grid-cols-1 @3xl/store:grid-cols-3 gap-4 ${alignClass}`}>
            <div onClick={(e) => handleSubClick(e, "card-0")} style={cardStyle} className={`p-5 border flex items-start gap-3.5 ${subRing("card-0")}`}>
              <Truck className="w-6 h-6 shrink-0 mt-0.5" style={{ color: iconColor }} />
              <div>
                <h3 className="font-bold text-sm">Expédition Nationale (69 Wilayas)</h3>
                <p className="text-xs opacity-75 mt-1">Délai moyen constaté : <strong>{timeframe}</strong> ({carriersText}).</p>
              </div>
            </div>
            <div onClick={(e) => handleSubClick(e, "card-1")} style={cardStyle} className={`p-5 border flex items-start gap-3.5 ${subRing("card-1")}`}>
              <ShieldCheck className="w-6 h-6 shrink-0 mt-0.5" style={{ color: iconColor }} />
              <div>
                <h3 className="font-bold text-sm">Paiement à la réception (COD)</h3>
                <p className="text-xs opacity-75 mt-1">{highlightText}.</p>
              </div>
            </div>
            <div onClick={(e) => handleSubClick(e, "card-2")} style={cardStyle} className={`p-5 border flex items-start gap-3.5 ${subRing("card-2")}`}>
              <CheckCircle2 className="w-6 h-6 shrink-0 mt-0.5" style={{ color: iconColor }} />
              <div className="min-w-0">
                <h3 className="font-bold text-sm tabular-nums">{freeAbove > 0 ? `Livraison offerte dès ${freeAbove.toLocaleString("fr-DZ")} DA` : "Tarifs wilaya transparents"}</h3>
                {hasTariffSummary ? (
                  <div data-testid="delivery-tariffs-summary" className="text-xs opacity-80 mt-1 flex flex-wrap gap-x-2 gap-y-0.5 tabular-nums">
                    {stopDeskPrice > 0 && <span>Stop-Desk : <strong>{stopDeskPrice.toLocaleString("fr-DZ")} DA</strong></span>}
                    {homeDeliveryPrice > 0 && <span>Domicile : <strong>{homeDeliveryPrice.toLocaleString("fr-DZ")} DA</strong></span>}
                    {customTariffs.length > 0 && (
                      <span>
                        {customTariffs.slice(0, 3).map((t) => `${t.label}${t.price ? ` (${t.price.toLocaleString("fr-DZ")} DA)` : ""}`).join(" · ")}
                        {customTariffs.length > 3 ? ` +${customTariffs.length - 3}` : ""}
                      </span>
                    )}
                  </div>
                ) : (
                  <p className="text-xs opacity-75 mt-1">Calcul automatique du tarif exact au moment de la commande.</p>
                )}
              </div>
            </div>
          </div>
        </div>
        {divider}
      </section>
    );
  }

  if (section.type === "return_policy") {
    const delayDays = Number(rawSettings.delayDays || 7);
    const feeBy = rawSettings.returnShippingFeeBy === "free" ? "retours gratuits / pris en charge sans frais" : rawSettings.returnShippingFeeBy === "seller" ? "pris en charge par la boutique" : "à la charge de l'acheteur (sauf défaut avéré)";
    const badgeBg = styles.iconColor || theme.primaryColor || "#0F172A";
    return (
      <section onClick={isEditable ? onSelect : undefined} style={sectionStyle} className={`relative w-full py-10 px-5 @3xl/store:px-8 border-b border-[var(--store-border,rgba(128,128,128,0.12))] ${isEditable ? "cursor-pointer" : ""}`}>
        <div className={`${containerClass} max-w-4xl p-6 @3xl/store:p-8 border flex flex-col @3xl/store:flex-row items-start gap-5 ${alignClass}`} style={cardStyle}>
          <div className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0" style={{ backgroundColor: badgeBg, color: readableTextColor(badgeBg) }}><RotateCcw className="w-6 h-6" /></div>
          <div>
            <EditorialHeading text={(rawSettings.title as string) || section.title || "Politique de *Retours & Échanges*"} as="h2" theme={theme} sectionStyles={styles} isEditable={isEditable} editConfig={{ sectionId: section.id, settingKey: "title", alsoUpdateSectionTitle: true }} accentColorOverride={accentColor} onClick={(e) => handleSubClick(e, "title")} className={`text-xl font-black tracking-tight px-1 inline-block break-words ${subRing("title")}`} />
            <p onClick={(e) => handleSubClick(e, "description")} style={{ color: subtitleColor }} className={`text-sm opacity-85 mt-2 leading-relaxed px-1 break-words ${subRing("description")}`}>
              {(rawSettings.conditions as string) || `Vous disposez de ${delayDays} jours après réception de votre colis pour demander un échange ou un retour.`}
            </p>
            <p className="text-xs font-semibold opacity-70 mt-2 tabular-nums">Délai : <strong>{delayDays} jours</strong> • Frais de retour : <strong>{feeBy}</strong>.</p>
          </div>
        </div>
        {divider}
      </section>
    );
  }

  if (section.type === "faq_accordion") {
    const rawItems = Array.isArray(rawSettings.items) ? (rawSettings.items as Array<{ question: string; answer: string }>) : [];
    const hasExplicitItems = "items" in rawSettings;
    const items = rawItems.length > 0 ? rawItems : hasExplicitItems && !isEditable ? [] : [
      { question: "Quels sont les délais de livraison vers ma wilaya ?", answer: "Les expéditions prennent généralement 24h à 48h pour les grandes wilayas et jusqu'à 72h pour le Sud." },
      { question: "Puis-je payer à la livraison (Cash on Delivery) ?", answer: "Oui, vous réglez votre commande en espèces directement au livreur lors de la remise du colis." },
    ];
    if (!isEditable && items.length === 0) return null;
    return (
      <section onClick={isEditable ? onSelect : undefined} style={sectionStyle} className={`relative w-full py-12 px-5 @3xl/store:px-8 border-b border-[var(--store-border,rgba(128,128,128,0.12))] ${isEditable ? "cursor-pointer" : ""}`}>
        <div className={`${containerClass} max-w-3xl`}>
          <div className={`flex items-center gap-2.5 mb-6 ${textAlignment === "center" ? "justify-center" : ""}`}>
            <HelpCircle className="w-5 h-5" style={{ color: iconColor }} />
            <EditorialHeading text={(rawSettings.title as string) || section.title || "Questions *Fréquentes*"} as="h2" theme={theme} sectionStyles={styles} isEditable={isEditable} editConfig={{ sectionId: section.id, settingKey: "title", alsoUpdateSectionTitle: true }} accentColorOverride={accentColor} onClick={(e) => handleSubClick(e, "title")} className={`text-2xl font-black tracking-tight px-1 break-words ${subRing("title")}`} />
          </div>
          <div ref={faqPortalRef} data-puck-overlay-portal="faq" className="space-y-3">
            {items.map((item, idx) => (
              <details key={`${idx}-${item.question.slice(0, 12)}`} onClick={(e) => handleSubClick(e, `faq-${idx}`)} open={idx === 0 ? true : undefined} style={{ ...cardStyle, borderRadius: `${Math.min(radiusPx, 16)}px` }} className={`group border px-5 py-4 ${subRing(`faq-${idx}`)}`}>
                <summary className="font-bold text-sm cursor-pointer list-none flex items-center justify-between gap-2">
                  <span className="break-words">{item.question}</span>
                  <ChevronDown className="w-4 h-4 opacity-50 group-open:rotate-180 transition-transform shrink-0" />
                </summary>
                <p className="text-xs @3xl/store:text-sm opacity-80 mt-2.5 leading-relaxed break-words">{item.answer}</p>
              </details>
            ))}
          </div>
        </div>
        {divider}
      </section>
    );
  }

  return (
    <SectionContactFooter
      section={section}
      theme={theme}
      isEditable={isEditable}
      onSelect={onSelect}
      sectionStyle={sectionStyle}
      containerClass={containerClass}
      alignClass={alignClass}
      accentColor={accentColor}
      subtitleColor={subtitleColor}
      iconColor={iconColor}
      cardBgColor={cardBgColor}
      cardTextColor={cardTextColor}
      cardBorderColor={cardBorderColor}
      subRing={subRing}
      handleSubClick={handleSubClick}
      divider={divider}
    />
  );
};
