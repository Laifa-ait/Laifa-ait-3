import React from "react";
import { FieldGroup, FieldTab, type ComponentConfig, type WithPuckProps } from "@puckeditor/core";
import { ArrowRight } from "lucide-react";
import { usePuckStoreRuntime } from "../puck.runtimeContext";
import { resolveTextAlignClass, resolveVisibilityClasses } from "../adapters/theme.adapter";
import { formatProductPriceDzd, resolveLiveProductsForBlock } from "../adapters/product.adapter";
import { isSafeClientPuckUrl } from "../puck.data";
import { MediaPickerField } from "../fields/MediaPickerField";
import { ThemeColorField } from "../fields/ThemeColorField";
import { ProductSelectorField } from "../fields/ProductSelectorField";
import { ResponsiveVisibilityField } from "../fields/ResponsiveVisibilityField";
import { SafeRichHtmlRenderer } from "./safeRichHtmlRenderer";
import { SpacerBlockConfig } from "./spacerBlockConfig";
import { FocalPointControl } from "../../components/inspector/controls/FocalPointControl";
import { resolveObjectPositionCss } from "../../utils/imageRatioCheck";
import type { RichEditorialTextProps } from "../puck.types";

export { SpacerBlockConfig };

const RichEditorialTextView: React.FC<WithPuckProps<RichEditorialTextProps> & { id?: string }> = ({
  id, kicker, heading, body, ctaLabel, ctaUrl, accentColor, featuredProductIds, mediaUrl, mediaFocalPosition, visibility, puck,
}) => {
  const { isEditable, previewViewport, theme, products } = usePuckStoreRuntime();
  const vis = resolveVisibilityClasses(visibility, isEditable, previewViewport);
  if (vis.hiddenInPublic && !isEditable) return null;

  const safeMedia = mediaUrl && isSafeClientPuckUrl(mediaUrl) ? mediaUrl : "";
  const safeCtaUrl = ctaUrl && isSafeClientPuckUrl(ctaUrl) ? ctaUrl : "";
  const alignClass = resolveTextAlignClass(visibility?.textAlign);
  const resolvedAccent = accentColor || theme.primaryColor || "var(--store-primary, #0F172A)";
  const objectPosition = resolveObjectPositionCss(mediaFocalPosition);
  const linkedProducts =
    Array.isArray(featuredProductIds) && featuredProductIds.length > 0
      ? resolveLiveProductsForBlock(products, { productIds: featuredProductIds, maxItems: 4 })
      : [];

  const hasKicker = typeof kicker === "string" ? kicker.trim().length > 0 : Boolean(kicker);

  return (
    <article
      ref={puck?.dragRef}
      id={`studio-section-${id || "editorial"}`}
      data-puck-structural="RichEditorialText"
      className={`w-full max-w-7xl mx-auto px-4 @3xl/store:px-6 py-6 text-start ${vis.className}`.trim()}
    >
      <div className={`grid gap-6 items-center ${safeMedia ? "grid-cols-1 @3xl/store:grid-cols-12" : "grid-cols-1"}`}>
        <div className={`flex flex-col gap-3 ${alignClass} ${safeMedia ? "@3xl/store:col-span-7" : "max-w-3xl"}`}>
          {hasKicker && (
            <span
              className="text-[13px] font-medium"
              style={{
                color: resolvedAccent,
                fontFamily: "var(--store-font-body, inherit)",
              }}
            >
              {kicker}
            </span>
          )}
          <h2
            className="tracking-tight text-balance"
            style={{
              color: theme.textColor || "var(--store-text, #0F172A)",
              fontFamily: "var(--store-font-heading, inherit)",
              fontWeight: "var(--store-heading-weight, 700)",
              fontSize: "clamp(1.375rem, 1.05rem + 1.5cqi, 2.25rem)",
              lineHeight: "var(--store-line-height, 1.18)",
            }}
          >
            {heading || "Titre éditorial de votre boutique"}
          </h2>
          {body && (
            <SafeRichHtmlRenderer
              content={body}
              className="max-w-[65ch]"
              style={{
                color: theme.mutedTextColor || "var(--store-muted-text, #475569)",
                fontFamily: "var(--store-font-body, inherit)",
                fontSize: "clamp(0.9375rem, 0.9rem + 0.25cqi, 1.0625rem)",
                lineHeight: "1.6",
              }}
            />
          )}
          {ctaLabel && (
            <div className="pt-1">
              <a
                href={safeCtaUrl || "#"}
                onClick={isEditable ? (e) => e.preventDefault() : undefined}
                className="inline-flex items-center gap-2 px-5 min-h-[44px] rounded-lg text-[13.5px] font-semibold text-white transition-opacity hover:opacity-90"
                style={{ backgroundColor: resolvedAccent }}
              >
                <span>{ctaLabel}</span><ArrowRight className="w-4 h-4 rtl:rotate-180" />
              </a>
            </div>
          )}
        </div>

        {safeMedia && (
          <div className="@3xl/store:col-span-5">
            <div className="aspect-[4/3] w-full overflow-hidden rounded-xl border border-black/10 bg-slate-100">
              <img
                src={safeMedia}
                alt={typeof heading === "string" ? heading : "Visuel éditorial"}
                referrerPolicy="no-referrer"
                data-testid="editorial-media-image"
                style={{ objectPosition }}
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        )}
      </div>

      {linkedProducts.length > 0 && (
        <div className="mt-6 pt-5 border-t border-black/10 grid grid-cols-2 @3xl/store:grid-cols-4 gap-3">
          {linkedProducts.map((product) => (
            <div key={product.id} className="rounded-lg border border-black/10 bg-white overflow-hidden">
              <div className="aspect-square bg-slate-100 overflow-hidden">
                {product.image && <img src={product.image} alt={product.name} referrerPolicy="no-referrer" className="w-full h-full object-cover" />}
              </div>
              <div className="p-2.5 text-start">
                <p className="text-[13px] font-semibold text-slate-900 truncate">{product.name}</p>
                <p dir="ltr" className="text-[13px] font-bold mt-0.5 tabular-nums" style={{ color: resolvedAccent }}>{formatProductPriceDzd(product.promoPrice ?? product.price)}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </article>
  );
};

export const RichEditorialTextConfig: ComponentConfig<RichEditorialTextProps> = {
  label: "Bloc Éditorial & Produits",
  inline: true,
  defaultProps: {
    kicker: "",
    heading: "L'exigence du détail, livrée chez vous",
    body: "<p>Présentez votre <strong>collection phare</strong>, votre savoir-faire ou vos engagements qualité avec un visuel dédié et vos articles en direct du catalogue.</p>",
    ctaLabel: "Voir la collection",
    ctaUrl: "#catalogue",
    accentColor: "",
    featuredProductIds: [],
    mediaUrl: "",
    mediaFocalPosition: "center",
    visibility: { textAlign: "left" },
  },
  fields: {
    kicker: { type: "text", label: "Sur-titre", contentEditable: true },
    heading: { type: "text", label: "Titre principal", contentEditable: true },
    body: {
      type: "richtext", label: "Texte éditorial enrichi", contentEditable: true, initialHeight: 150,
      options: { heading: { levels: [2, 3, 4] }, textAlign: {}, code: false, codeBlock: false },
    },
    ctaLabel: { type: "text", label: "Texte du bouton", contentEditable: true },
    ctaUrl: { type: "text", label: "Lien du bouton" },
    accentColor: {
      type: "custom", label: "Couleur d'accent",
      render: ({ value, onChange }) => <ThemeColorField label="Couleur d'accent" value={value} onChange={onChange} />,
    },
    mediaUrl: {
      type: "custom", label: "Image d'accompagnement",
      render: ({ value, onChange }) => (
        <MediaPickerField label="Image d'accompagnement" value={value} onChange={onChange} expectedAspectRatio={4 / 3} />
      ),
    },
    mediaFocalPosition: {
      type: "custom", label: "Point focal",
      render: ({ value, onChange }) => (
        <FocalPointControl label="Cadrage (point focal)" value={value} onChange={onChange} testIdPrefix="editorial-focal" />
      ),
    },
    featuredProductIds: {
      type: "custom", label: "Produits liés (catalogue live)",
      render: ({ value, onChange }) => <ProductSelectorField label="Produits mis en avant" value={value} onChange={onChange} maxSelection={4} />,
    },
    visibility: {
      type: "custom", label: "Visibilité & Alignement",
      render: ({ value, onChange }) => <ResponsiveVisibilityField value={value} onChange={onChange} showAlignment />,
    },
  },
  resolveFields: (data, { fields }) => {
    const next = { ...fields };
    if (!(typeof data.props.ctaLabel === "string" && data.props.ctaLabel.trim().length > 0)) {
      delete next.ctaUrl;
    }
    if (!(typeof data.props.mediaUrl === "string" && data.props.mediaUrl.trim().length > 0)) {
      delete next.mediaFocalPosition;
    }
    return next;
  },
  renderFields: ({ fields }) => (
    <div className="space-y-3">
      <FieldTab label="Contenu">
        <FieldGroup label="Texte & Mise en forme" defaultExpanded>
          <FieldGroup.Item>{fields.kicker}</FieldGroup.Item>
          <FieldGroup.Item>{fields.heading}</FieldGroup.Item>
          <FieldGroup.Item>{fields.body}</FieldGroup.Item>
        </FieldGroup>
        <FieldGroup label="Visuel & Produits liés" defaultExpanded>
          <FieldGroup.Item>{fields.mediaUrl}</FieldGroup.Item>
          {fields.mediaFocalPosition && <FieldGroup.Item>{fields.mediaFocalPosition}</FieldGroup.Item>}
          <FieldGroup.Item>{fields.featuredProductIds}</FieldGroup.Item>
        </FieldGroup>
        <FieldGroup label="Bouton d'action" defaultExpanded={false}>
          <FieldGroup.Item>{fields.ctaLabel}</FieldGroup.Item>
          {fields.ctaUrl && <FieldGroup.Item>{fields.ctaUrl}</FieldGroup.Item>}
        </FieldGroup>
      </FieldTab>
      <FieldTab label="Style">
        <FieldGroup label="Couleur & Alignement" defaultExpanded>
          <FieldGroup.Item>{fields.accentColor}</FieldGroup.Item>
          <FieldGroup.Item>{fields.visibility}</FieldGroup.Item>
        </FieldGroup>
      </FieldTab>
    </div>
  ),
  render: (props) => <RichEditorialTextView {...props} />,
};
