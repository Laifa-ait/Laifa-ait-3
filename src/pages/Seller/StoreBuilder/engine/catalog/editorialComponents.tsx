import React from "react";
import {
  FieldGroup,
  FieldTab,
  type ComponentConfig,
  type WithPuckProps,
} from "@puckeditor/core";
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
import type { RichEditorialTextProps, SpacerBlockProps } from "../puck.types";

const SpacerBlockView: React.FC<WithPuckProps<SpacerBlockProps> & { id?: string }> = ({
  id, heightPx = 32, showDivider = false, dividerColor, visibility, puck,
}) => {
  const { isEditable, previewViewport, theme } = usePuckStoreRuntime();
  const vis = resolveVisibilityClasses(visibility, isEditable, previewViewport);
  if (vis.hiddenInPublic && !isEditable) return null;
  const clampedHeight = Math.max(8, Math.min(200, Number(heightPx) || 32));

  return (
    <div
      ref={puck?.dragRef}
      id={`studio-section-${id || "spacer"}`}
      data-puck-structural="SpacerBlock"
      className={`w-full max-w-7xl mx-auto px-4 @md/store:px-6 flex items-center ${vis.className}`.trim()}
      style={{ height: `${clampedHeight}px` }}
    >
      {showDivider && (
        <hr
          className="w-full border-0 h-px"
          style={{ backgroundColor: dividerColor || theme.borderColor || "#E2E8F0" }}
        />
      )}
    </div>
  );
};

const RichEditorialTextView: React.FC<WithPuckProps<RichEditorialTextProps> & { id?: string }> = ({
  id, kicker, heading, body, ctaLabel, ctaUrl, accentColor, featuredProductIds, mediaUrl, visibility, puck,
}) => {
  const { isEditable, previewViewport, theme, products } = usePuckStoreRuntime();
  const vis = resolveVisibilityClasses(visibility, isEditable, previewViewport);
  if (vis.hiddenInPublic && !isEditable) return null;

  const safeMedia = mediaUrl && isSafeClientPuckUrl(mediaUrl) ? mediaUrl : "";
  const safeCtaUrl = ctaUrl && isSafeClientPuckUrl(ctaUrl) ? ctaUrl : "";
  const alignClass = resolveTextAlignClass(visibility?.textAlign);
  const resolvedAccent = accentColor || theme.primaryColor || "#0F172A";
  const linkedProducts =
    Array.isArray(featuredProductIds) && featuredProductIds.length > 0
      ? resolveLiveProductsForBlock(products, { productIds: featuredProductIds, maxItems: 4 })
      : [];

  return (
    <article
      ref={puck?.dragRef}
      id={`studio-section-${id || "editorial"}`}
      data-puck-structural="RichEditorialText"
      className={`w-full max-w-7xl mx-auto px-4 @md/store:px-6 py-6 ${vis.className}`.trim()}
    >
      <div className={`grid gap-6 items-center ${safeMedia ? "grid-cols-1 @md/store:grid-cols-12" : "grid-cols-1"}`}>
        <div className={`flex flex-col gap-3 ${alignClass} ${safeMedia ? "@md/store:col-span-7" : "max-w-3xl"}`}>
          {(kicker || isEditable) && (
            <span className="text-xs font-bold uppercase tracking-[0.14em]" style={{ color: resolvedAccent }}>{kicker || ""}</span>
          )}
          <h2 className="text-2xl @md/store:text-3xl font-bold tracking-tight text-balance" style={{ color: theme.textColor || "#0F172A" }}>
            {heading || "Titre éditorial de votre boutique"}
          </h2>
          {body && (
            <SafeRichHtmlRenderer content={body} className="text-[15px] leading-relaxed max-w-[65ch]" style={{ color: theme.mutedTextColor || "#475569" }} />
          )}
          {ctaLabel && (
            <div className="pt-1">
              <a
                href={safeCtaUrl || "#"}
                onClick={isEditable ? (e) => e.preventDefault() : undefined}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold text-white transition-opacity hover:opacity-90"
                style={{ backgroundColor: resolvedAccent }}
              >
                <span>{ctaLabel}</span><ArrowRight className="w-4 h-4" />
              </a>
            </div>
          )}
        </div>

        {safeMedia && (
          <div className="@md/store:col-span-5">
            <div className="aspect-[4/3] w-full overflow-hidden rounded-xl border border-black/10 bg-slate-100">
              <img src={safeMedia} alt={typeof heading === "string" ? heading : "Visuel éditorial"} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
            </div>
          </div>
        )}
      </div>

      {linkedProducts.length > 0 && (
        <div className="mt-6 pt-5 border-t border-black/10 grid grid-cols-2 @md/store:grid-cols-4 gap-3">
          {linkedProducts.map((product) => (
            <div key={product.id} className="rounded-lg border border-black/10 bg-white overflow-hidden">
              <div className="aspect-square bg-slate-100 overflow-hidden">
                {product.image && <img src={product.image} alt={product.name} referrerPolicy="no-referrer" className="w-full h-full object-cover" />}
              </div>
              <div className="p-2.5">
                <p className="text-xs font-semibold text-slate-900 truncate">{product.name}</p>
                <p className="text-xs font-bold mt-0.5 tabular-nums" style={{ color: resolvedAccent }}>{formatProductPriceDzd(product.promoPrice ?? product.price)}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </article>
  );
};

export const SpacerBlockConfig: ComponentConfig<SpacerBlockProps> = {
  label: "Espacement & Séparateur",
  inline: true,
  defaultProps: { heightPx: 36, showDivider: true, dividerColor: "", visibility: {} },
  fields: {
    heightPx: { type: "number", label: "Hauteur (px)", min: 8, max: 200 },
    showDivider: {
      type: "radio", label: "Ligne de séparation",
      options: [{ label: "Afficher", value: true }, { label: "Espace vide", value: false }],
    },
    dividerColor: {
      type: "custom", label: "Couleur de ligne",
      render: ({ value, onChange }) => <ThemeColorField label="Couleur du filet" value={value} onChange={onChange} />,
    },
    visibility: {
      type: "custom", label: "Visibilité",
      render: ({ value, onChange }) => <ResponsiveVisibilityField value={value} onChange={onChange} showAlignment={false} />,
    },
  },
  resolveFields: (data, { fields }) => {
    if (!data.props.showDivider) {
      const { dividerColor: _hidden, ...rest } = fields;
      return rest;
    }
    return fields;
  },
  renderFields: ({ fields }) => (
    <div className="space-y-3">
      <FieldTab label="Contenu">
        <FieldGroup label="Ligne de séparation" defaultExpanded>
          <FieldGroup.Item>{fields.showDivider}</FieldGroup.Item>
        </FieldGroup>
      </FieldTab>
      <FieldTab label="Style">
        <FieldGroup label="Hauteur & Couleur" defaultExpanded>
          <FieldGroup.Item>{fields.heightPx}</FieldGroup.Item>
          {fields.dividerColor && <FieldGroup.Item>{fields.dividerColor}</FieldGroup.Item>}
        </FieldGroup>
        <FieldGroup label="Affichage par écran" defaultExpanded={false}>
          <FieldGroup.Item>{fields.visibility}</FieldGroup.Item>
        </FieldGroup>
      </FieldTab>
    </div>
  ),
  render: (props) => <SpacerBlockView {...props} />,
};

export const RichEditorialTextConfig: ComponentConfig<RichEditorialTextProps> = {
  label: "Bloc Éditorial & Produits",
  inline: true,
  defaultProps: {
    kicker: "Savoir-faire & Engagement",
    heading: "L'exigence du détail, livrée chez vous",
    body: "<p>Présentez votre <strong>collection phare</strong>, votre savoir-faire ou vos engagements qualité avec un visuel dédié et vos articles en direct du catalogue.</p>",
    ctaLabel: "Voir la collection",
    ctaUrl: "#catalogue",
    accentColor: "",
    featuredProductIds: [],
    mediaUrl: "",
    visibility: { textAlign: "left" },
  },
  fields: {
    kicker: { type: "text", label: "Sur-titre", contentEditable: true },
    heading: { type: "text", label: "Titre principal", contentEditable: true },
    body: {
      type: "richtext",
      label: "Texte éditorial enrichi",
      contentEditable: true,
      initialHeight: 150,
      options: {
        heading: { levels: [2, 3, 4] },
        textAlign: {},
        code: false,
        codeBlock: false,
      },
    },
    ctaLabel: { type: "text", label: "Texte du bouton", contentEditable: true },
    ctaUrl: { type: "text", label: "Lien du bouton" },
    accentColor: {
      type: "custom", label: "Couleur d'accent",
      render: ({ value, onChange }) => <ThemeColorField label="Couleur d'accent" value={value} onChange={onChange} />,
    },
    mediaUrl: {
      type: "custom", label: "Image d'accompagnement",
      render: ({ value, onChange }) => <MediaPickerField label="Image d'accompagnement" value={value} onChange={onChange} />,
    },
    featuredProductIds: {
      type: "custom", label: "Produits liés (catalogue live)",
      render: ({ value, onChange }) => (
        <ProductSelectorField label="Produits mis en avant" value={value} onChange={onChange} maxSelection={4} />
      ),
    },
    visibility: {
      type: "custom", label: "Visibilité & Alignement",
      render: ({ value, onChange }) => <ResponsiveVisibilityField value={value} onChange={onChange} showAlignment />,
    },
  },
  resolveFields: (data, { fields }) => {
    const hasCta = typeof data.props.ctaLabel === "string" && data.props.ctaLabel.trim().length > 0;
    if (!hasCta) {
      const { ctaUrl: _hiddenUrl, ...rest } = fields;
      return rest;
    }
    return fields;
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
