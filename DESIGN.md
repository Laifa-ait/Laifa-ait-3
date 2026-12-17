---
name: Olmart Ecosystem (Identité Globale)
description: Socle de conception multi-plateformes Olmart (Algérie — 69 wilayas) unifiant Olmart Marketplace, Olma Auto, Olma Artisan et Olma Immo.
---

## Overview

Olmart est un écosystème numérique algérien structuré autour d'une maison mère éditoriale (**Maison Olmart**) et de quatre plateformes verticales spécialisées. Chaque verticale conserve une personnalité métier immédiatement reconnaissable tout en héritant d'un socle commun strict : lisibilité mobile-first, bilinguisme natif Français / Arabe (RTL `Cairo`), discipline typographique, accessibilité WCAG AA (>= 4.5:1) et sobriété architecturale.

Références des quatre verticales de l'écosystème :
- Marketplace : `@design-system/marketplace/DESIGN.md`
- Olma Auto : `@design-system/auto/DESIGN.md`
- Olma Artisan : `@design-system/artisan/DESIGN.md`
- Olma Immo : `@design-system/immo/DESIGN.md`

Source CSS racine actuelle : `@src/index.css`.

## Colors

```yaml
colors:
  primary: "#9F1239"
  primary-hover: "#881337"
  on-primary: "#FFFFFF"
  secondary: "#141414"
  on-secondary: "#FFFFFF"
  accent: "#BE123C"
  accent-tint: "#FFF1F2"
  surface: "#FFFFFF"
  surface-subtle: "#F7F6F4"
  surface-muted: "#F1EFEA"
  on-surface: "#141414"
  on-surface-muted: "#57534E"
  border-default: "#E5E2DC"
  border-strong: "#CFCAC0"
  status-success: "#047857"
  status-danger: "#B91C1C"
```

La règle **60-30-10** gouverne l'ensemble de l'écosystème :
- **60 % Canvas lumineux** : `{colors.surface-subtle}` et `{colors.surface}` créent un fond calme qui met en valeur les produits, véhicules, chantiers et biens immobiliers.
- **30 % Architecture sombre et encre** : `{colors.secondary}` et `{colors.on-surface}` ancrent les titres, barres de navigation sombres et repères de confiance, accompagnés de `{colors.on-surface-muted}` pour les métadonnées.
- **10 % Accent de marque** : `{colors.primary}` (et `{colors.primary-hover}` au survol, `{colors.accent}` sur fond sombre, `{colors.accent-tint}` en teinte douce) est réservé à l'action principale et aux repères actifs.
- **Séparateurs et statuts** : `{colors.border-default}` et `{colors.border-strong}` délimitent les surfaces sans bruit visuel ; `{colors.status-success}` et `{colors.status-danger}` servent exclusivement aux retours d'état métier.

## Typography

```yaml
typography:
  display:
    fontFamily: Playfair Display
    fontSize: 36px
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 28px
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: -0.015em
  headline-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 20px
    fontWeight: 700
    lineHeight: 1.3
  body-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 15px
    fontWeight: 400
    lineHeight: 1.6
  body-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 13px
    fontWeight: 500
    lineHeight: 1.5
  label-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 14px
    fontWeight: 600
    lineHeight: 1.25
  mono-price:
    fontFamily: JetBrains Mono
    fontSize: 15px
    fontWeight: 700
    lineHeight: 1.2
  arabic-body:
    fontFamily: Cairo
    fontSize: 15px
    fontWeight: 600
    lineHeight: 1.65
```

Règle typographique **2+1 + RTL** :
- `{typography.display}` porte l'expression éditoriale (remplacée par `Bricolage Grotesque` sur Olma Artisan et `Plus Jakarta Sans` sur Olma Auto).
- `{typography.headline-lg}`, `{typography.headline-md}`, `{typography.body-md}`, `{typography.body-sm}` et `{typography.label-md}` assurent la hiérarchie fonctionnelle en latin.
- `{typography.mono-price}` est imposé pour les montants en DZD, références commande et chiffres tabulaires (`tabular-nums`).
- `{typography.arabic-body}` bascule automatiquement sur `Cairo` dès que `dir="rtl"` est actif, avec annulation du `letter-spacing` positif (`rtl:tracking-normal`).

## Layout

```yaml
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  2xl: 48px
  3xl: 64px
```

Grille centrée `max-w-7xl` (`1280px`) avec gouttières mobiles `{spacing.md}` et desktop `{spacing.xl}`. Toute zone interactive mobile respecte une cible tactile minimale de `44px`. L'application s'exécute sur une grille fluide compatible LTR et RTL (`ms-*`, `me-*`, `ps-*`, `pe-*` privilégiés sur les marges directionnelles brutes).

## Elevation & Depth

La hiérarchie visuelle repose d'abord sur le contraste de surface (`{colors.surface}` posée sur `{colors.surface-subtle}`) et sur des bordures fines (`1px solid {colors.border-default}`). Les ombres restent diffuses, teintées à partir de l'encre de la verticale (`rgba(20, 20, 20, 0.05)` au repos, `0.12` au survol ou sur les éléments flottants) et ne remplacent jamais une bordure nette.

## Shapes

```yaml
rounded:
  none: 0px
  sm: 6px
  md: 8px
  lg: 12px
  xl: 16px
  full: 9999px
```

Les contrôles interactifs (boutons, champs, filtres) utilisent `{rounded.md}` ou `{rounded.lg}`. Les cartes de contenu utilisent `{rounded.xl}`. `{rounded.full}` est strictement réservé aux avatars circulaires et petits indicateurs de statut — jamais aux cartes ni aux boutons d'action principaux.

## Motion & Micro-interaction

- **State change** : `150ms ease-out` (délai `0ms`) pour les survols, pressions de boutons et sélections de filtres.
- **Surface enter** : `250ms cubic-bezier(0.16, 1, 0.3, 1)` (délai `0ms`) pour les tiroirs, modales et menus déroulants.
- **Surface exit** : `150ms ease-in` (délai `0ms`) pour la fermeture de panneaux.

Tout mouvement est neutralisé lorsque `@media (prefers-reduced-motion: reduce)` est actif.

## Voice & Content Strategy

Ton clair, fiable et ancré dans le marché algérien (69 wilayas, paiement à la livraison / CIB / Edahabia, prix affichés en `DA` / `DZD`). Les libellés de boutons sont directs et orientés action (« Commander », « Demander un devis », « Contacter le vendeur », « Réserver une visite »). Les textes en arabe utilisent un registre moderne, naturel et concis sans troncature de mots.

## Components

```yaml
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label-md}"
    rounded: "{rounded.lg}"
    padding: "{spacing.md}"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label-md}"
    rounded: "{rounded.lg}"
    padding: "{spacing.md}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.label-md}"
    rounded: "{rounded.lg}"
    padding: "{spacing.md}"
  button-dark:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.on-secondary}"
    typography: "{typography.label-md}"
    rounded: "{rounded.lg}"
    padding: "{spacing.md}"
  surface-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-md}"
    rounded: "{rounded.xl}"
    padding: "{spacing.lg}"
  surface-subtle-panel:
    backgroundColor: "{colors.surface-subtle}"
    textColor: "{colors.on-surface-muted}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.lg}"
    padding: "{spacing.md}"
  surface-muted-bar:
    backgroundColor: "{colors.surface-muted}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.md}"
    padding: "{spacing.sm}"
  accent-pill-badge:
    backgroundColor: "{colors.accent-tint}"
    textColor: "{colors.primary}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.sm}"
    padding: "{spacing.xs}"
  dark-accent-cta:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label-md}"
    rounded: "{rounded.lg}"
    padding: "{spacing.md}"
  border-chip-default:
    backgroundColor: "{colors.border-default}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.sm}"
    padding: "{spacing.xs}"
  border-chip-strong:
    backgroundColor: "{colors.border-strong}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.sm}"
    padding: "{spacing.xs}"
  status-badge-success:
    backgroundColor: "{colors.status-success}"
    textColor: "{colors.on-primary}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.sm}"
    padding: "{spacing.xs}"
  status-badge-danger:
    backgroundColor: "{colors.status-danger}"
    textColor: "{colors.on-primary}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.sm}"
    padding: "{spacing.xs}"
```

Les composants de base définissent le contrat visuel minimal partagé. Chaque verticale surcharge exclusivement ses tokens de palette et sa police d'affichage dans sa propre spécification `DESIGN.md`, sans altérer les contrats d'espacement, d'accessibilité ni de cibles tactiles.

## Do's and Don'ts

**Do**
- Utiliser systématiquement les tokens CSS exportés depuis `DESIGN.md` plutôt que des codes hexadécimaux bruts dans les composants React.
- Préserver un contraste texte/fond >= 4.5:1 (WCAG AA) sur tous les boutons, badges et cartes, y compris sur les verticales colorées.
- Scoper les variables spécifiques à une verticale (ex. `.olma-immo-scope`, `.oa-artisan-theme`, `.olma-auto-scope`) afin d'éviter toute fuite visuelle entre plateformes.
- Maintenir la compatibilité RTL (`dir="rtl"`, police `Cairo`) sur chaque nouveau composant.

**Don't**
- Ne jamais mélanger deux palettes de verticales dans un même parcours (ex. boutons `emerald-600`, `orange-600` ou violet `#1A1836` dans le Marketplace ou Olma Auto).
- Ne jamais empiler des overrides `!important` dans `src/index.css` pour masquer des couleurs codées en dur : corriger le composant à la source avec les tokens.
- Ne jamais utiliser de boutons pilules (`rounded-full`) sur les CTA primaires de formulaire ou de barre d'outils.
