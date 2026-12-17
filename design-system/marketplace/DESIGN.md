---
name: Olmart Marketplace (Maison Olmart)
description: Identité visuelle de la marketplace généraliste Olmart — Albâtre, Obsidienne et Rubis Profond (60-30-10).
---

## Overview

**Olmart Marketplace** est la vitrine principale de l'écosystème (`@../../DESIGN.md`). Sa direction artistique **Maison Olmart** associe la clarté d'une galerie commerciale contemporaine (Albâtre et Blanc pur) à l'autorité de l'Obsidienne et à une signature Rubis Profond réservée aux actions d'achat, de conversion et aux repères actifs.

Fichiers sources de référence :
- Tokens CSS globaux : `@../../src/index.css`
- Bouton générique à aligner (dérive `bg-emerald-600` détectée) : `@../../src/components/ui/Button.tsx`

## Colors

```yaml
colors:
  primary: "#9F1239"
  primary-hover: "#881337"
  on-primary: "#FFFFFF"
  accent: "#BE123C"
  accent-tint: "#FFF1F2"
  obsidian: "#141414"
  obsidian-soft: "#262626"
  on-obsidian: "#FFFFFF"
  surface: "#FFFFFF"
  canvas: "#F7F6F4"
  surface-muted: "#F1EFEA"
  on-surface: "#141414"
  on-surface-secondary: "#57534E"
  border-default: "#E5E2DC"
  border-strong: "#CFCAC0"
```

Palette Maison Olmart 60-30-10 :
- `{colors.canvas}` (`#F7F6F4` Albâtre) et `{colors.surface}` (`#FFFFFF`) constituent 60 % de l'écran pour valoriser la photographie produit.
- `{colors.obsidian}` (`#141414`), `{colors.obsidian-soft}` (`#262626`), `{colors.on-surface}` et `{colors.on-surface-secondary}` assurent 30 % d'ancrage typographique et structurel.
- `{colors.primary}` (`#9F1239` Rubis Profond), `{colors.primary-hover}` (`#881337` Rubis Foncé), `{colors.accent}` (`#BE123C` Carmin Vif) et `{colors.accent-tint}` (`#FFF1F2`) concentrent 10 % d'intention commerciale.
- `{colors.surface-muted}`, `{colors.border-default}` et `{colors.border-strong}` structurent les filtres, tableaux vendeur/acheteur et séparateurs.

## Typography

```yaml
typography:
  display-editorial:
    fontFamily: Playfair Display
    fontSize: 38px
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: -0.02em
  section-title:
    fontFamily: Plus Jakarta Sans
    fontSize: 24px
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: -0.015em
  product-title:
    fontFamily: Plus Jakarta Sans
    fontSize: 15px
    fontWeight: 600
    lineHeight: 1.4
  body-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.6
  cta-label:
    fontFamily: Plus Jakarta Sans
    fontSize: 14px
    fontWeight: 600
    lineHeight: 1.2
  price-dzd:
    fontFamily: JetBrains Mono
    fontSize: 16px
    fontWeight: 700
    lineHeight: 1.2
```

`Playfair Display` (`{typography.display-editorial}`) est réservé aux bannières éditoriales et héros de boutique. Les grilles produits, paniers et tableaux de bord acheteur/vendeur/admin utilisent `Plus Jakarta Sans` et `JetBrains Mono` (`{typography.price-dzd}`). En mode RTL arabe, `Cairo` remplace les deux familles latines.

## Layout

```yaml
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  2xl: 48px
```

Grille catalogue responsive (2 colonnes sur mobile avec gouttière `{spacing.sm}`, 4 à 5 colonnes sur desktop avec gouttière `{spacing.md}` dans un conteneur `1280px`). Les barres de checkout et tableaux de bord conservent une densité lisible avec des marges de section `{spacing.xl}` à `{spacing.2xl}`.

## Elevation & Depth

Les cartes produits reposent sur `{colors.surface}` avec bordure `1px solid {colors.border-default}` et ombre légère (`0 2px 10px -2px rgba(20, 20, 20, 0.05)`). Au survol, la bordure passe à `{colors.border-strong}` et l'élévation flottante révèle une ombre subtile teintée rubis (`rgba(159, 18, 57, 0.08)`).

## Shapes

```yaml
rounded:
  sm: 6px
  md: 8px
  lg: 12px
  xl: 16px
  full: 9999px
```

Les cartes produits et modales utilisent `{rounded.xl}` (`16px`). Les boutons `.btn-primary` / `.btn-secondary` et champs utilisent `{rounded.lg}` (`12px`). Les tags promotionnels compacts utilisent `{rounded.sm}` (`6px`).

## Motion & Micro-interaction

- **Hover feedback** : `200ms ease-out` (délai `0ms`) sur les cartes produits et boutons d'achat.
- **Drawer enter** : `250ms cubic-bezier(0.16, 1, 0.3, 1)` (délai `0ms`) sur le tiroir panier et les filtres mobiles.

Les transitions restent rapides pour ne jamais ralentir le parcours d'achat.

## Voice & Content Strategy

Clarté marchande avant tout : prix en `DA`, disponibilité en stock explicite, délai estimé par wilaya et preuve de confiance (vendeur vérifié, retour encadré). Aucune surcharge promotionnelle agressive.

## Components

```yaml
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.cta-label}"
    rounded: "{rounded.lg}"
    padding: "{spacing.md}"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
    textColor: "{colors.on-primary}"
    typography: "{typography.cta-label}"
    rounded: "{rounded.lg}"
    padding: "{spacing.md}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.cta-label}"
    rounded: "{rounded.lg}"
    padding: "{spacing.md}"
  button-obsidian:
    backgroundColor: "{colors.obsidian}"
    textColor: "{colors.on-obsidian}"
    typography: "{typography.cta-label}"
    rounded: "{rounded.lg}"
    padding: "{spacing.md}"
  button-obsidian-hover:
    backgroundColor: "{colors.obsidian-soft}"
    textColor: "{colors.on-obsidian}"
    typography: "{typography.cta-label}"
    rounded: "{rounded.lg}"
    padding: "{spacing.md}"
  product-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.product-title}"
    rounded: "{rounded.xl}"
    padding: "{spacing.md}"
  page-canvas:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.on-surface-secondary}"
    typography: "{typography.body-md}"
    rounded: "{rounded.md}"
    padding: "{spacing.lg}"
  filter-surface:
    backgroundColor: "{colors.surface-muted}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-md}"
    rounded: "{rounded.md}"
    padding: "{spacing.sm}"
  promo-tint-tag:
    backgroundColor: "{colors.accent-tint}"
    textColor: "{colors.primary}"
    typography: "{typography.cta-label}"
    rounded: "{rounded.sm}"
    padding: "{spacing.xs}"
  dark-banner-cta:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-primary}"
    typography: "{typography.cta-label}"
    rounded: "{rounded.lg}"
    padding: "{spacing.md}"
  divider-tag-default:
    backgroundColor: "{colors.border-default}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-md}"
    rounded: "{rounded.sm}"
    padding: "{spacing.xs}"
  divider-tag-strong:
    backgroundColor: "{colors.border-strong}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-md}"
    rounded: "{rounded.sm}"
    padding: "{spacing.xs}"
```

Les composants ci-dessus reflètent la cible officielle Maison Olmart pour les pages boutique, produit, panier et tableaux de bord acheteur, vendeur et administrateur.

## Do's and Don'ts

**Do**
- Aligner `@../../src/components/ui/Button.tsx` sur `{colors.primary}` (`#9F1239`) au lieu de `bg-emerald-600` afin d'unifier les boutons génériques avec `.btn-primary`.
- Remplacer progressivement les overrides `!important` de `#buyer-dashboard-root`, `#seller-dashboard-root` et `#admin-dashboard-root` dans `@../../src/index.css` par les tokens Maison Olmart.

**Don't**
- Ne pas réintroduire d'anciens codes couleur (`#1a73e8`, `orange-600`, `#1A1836`, `#42164B`) dans les écrans Marketplace ou Admin.
- Ne jamais utiliser `Playfair Display` sur les prix ou les libellés de boutons.
