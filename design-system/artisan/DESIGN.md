---
name: Olma Artisan (Chantier & Métal)
description: Identité visuelle de la verticale métiers & travaux Olma Artisan — Anthracite Métal, Orange Sécurité, Jaune Chantier et Blanc Plâtre.
---

## Overview

**Olma Artisan** est la verticale services et métiers du bâtiment de l'écosystème Olmart (`@../../DESIGN.md`) dédiée aux devis, interventions d'urgence et artisans vérifiés à travers les 69 wilayas. Son univers **Chantier & Métal** conjugue solidité industrielle (Anthracite Métal, Gris Béton), clarté opérationnelle (Blanc Plâtre) et haute lisibilité terrain (Orange Sécurité et Jaune Chantier).

Fichiers sources de référence :
- Tokens et utilitaires centralisés : `@../../src/components/artisans/design/artisanTheme.ts`
- Variables CSS `--oa-*` actuelles : `@../../src/index.css`

## Colors

```yaml
colors:
  primary: "#C24A03"
  primary-hover: "#9A3412"
  on-primary: "#F5F6F7"
  safety-orange-vivid: "#E85D04"
  on-safety-vivid: "#111418"
  safety-gold: "#F2A900"
  anthracite: "#1E242B"
  anthracite-elevated: "#272F38"
  on-anthracite: "#F5F6F7"
  canvas: "#F5F6F7"
  surface: "#FFFFFF"
  surface-subtle: "#EAECF0"
  surface-tint: "#FEF7E6"
  accent-tint: "#FFF3EB"
  ink: "#1E242B"
  ink-secondary: "#3F4852"
  ink-muted: "#5C6670"
```

Palette Chantier & Métal calibrée WCAG AA :
- **Blanc Plâtre & Surfaces (60 %)** : `{colors.canvas}` (`#F5F6F7`), `{colors.surface}` (`#FFFFFF`) et `{colors.surface-subtle}` (`#EAECF0`) garantissent un contraste lisible même en extérieur sur smartphone.
- **Anthracite Métal & Gris Béton (30 %)** : `{colors.anthracite}` (`#1E242B`) et `{colors.anthracite-elevated}` (`#272F38`) portent les héros architecturaux, filtres actifs et l'encre `{colors.ink}`, complétés par `{colors.ink-secondary}` (`#3F4852`) et `{colors.ink-muted}` (`#5C6670`).
- **Signalisation Sécurité (10 %)** : `{colors.primary}` (`#C24A03`, contraste >= 4.5:1 avec texte clair `#F5F6F7`) et `{colors.primary-hover}` (`#9A3412`) sécurisent les boutons texte blanc conformes WCAG AA ; `{colors.safety-orange-vivid}` (`#E85D04`) et `{colors.safety-gold}` (`#F2A900`) s'emploient avec encre sombre `{colors.ink}` (`#1E242B`) ou en bordures/anneaux de focus. `{colors.surface-tint}` et `{colors.accent-tint}` fournissent des fonds doux d'alerte et de mise en avant.

## Typography

```yaml
typography:
  chantier-display:
    fontFamily: Bricolage Grotesque
    fontSize: 32px
    fontWeight: 800
    lineHeight: 1.15
    letterSpacing: -0.025em
  section-heading:
    fontFamily: Bricolage Grotesque
    fontSize: 24px
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: -0.025em
  card-title:
    fontFamily: Plus Jakarta Sans
    fontSize: 16px
    fontWeight: 700
    lineHeight: 1.35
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
  metric-mono:
    fontFamily: JetBrains Mono
    fontSize: 14px
    fontWeight: 700
    lineHeight: 1.2
```

`Bricolage Grotesque` (`{typography.chantier-display}`, `{typography.section-heading}`) donne son caractère robuste à Olma Artisan via la classe `.oa-artisan-theme`. Les devis, tarifs horaires et scores qualité s'affichent en `JetBrains Mono` (`{typography.metric-mono}`).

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

Conteneur `max-w-7xl`, cartes d'artisans et devis organisés en blocs clairs avec actions principales (« Demander un devis », « Accepter », « Contacter ») accessibles au pouce sur mobile.

## Elevation & Depth

Surfaces nettes `border: 1px solid rgba(30, 36, 43, 0.1)` (`--oa-border`) sur `{colors.surface}` avec ombre discrète (`0 1px 2px rgba(30, 36, 43, 0.05)`). Au survol, la bordure se teinte en `{colors.safety-gold}` et la carte se soulève franchement (`0 12px 26px -14px rgba(30, 36, 43, 0.16)`).

## Shapes

```yaml
rounded:
  sm: 6px
  md: 8px
  lg: 12px
  xl: 16px
  full: 9999px
```

Géométrie franche d'atelier : `{rounded.md}` (`8px`) pour les boutons, filtres et champs, `{rounded.lg}` (`12px`) pour les cartes d'offres et panneaux de devis, `{rounded.xl}` (`16px`) pour les modales.

## Motion & Micro-interaction

- **Tactile press** : `150ms ease-out` (délai `0ms`) avec léger enfoncement `active:scale-[0.99]` sur les CTA.
- **Card lift** : `200ms cubic-bezier(0.16, 1, 0.3, 1)` (délai `0ms`) sur le survol des fiches artisan.

## Voice & Content Strategy

Direct, concret et rassurant : corps de métier explicite (Plomberie, Électricité, Climatisation, Maçonnerie...), zone d'intervention par wilaya/commune, transparence du devis et avis clients vérifiés.

## Components

```yaml
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.cta-label}"
    rounded: "{rounded.md}"
    padding: "{spacing.md}"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
    textColor: "{colors.on-primary}"
    typography: "{typography.cta-label}"
    rounded: "{rounded.md}"
    padding: "{spacing.md}"
  button-vivid-dark-ink:
    backgroundColor: "{colors.safety-orange-vivid}"
    textColor: "{colors.on-safety-vivid}"
    typography: "{typography.cta-label}"
    rounded: "{rounded.md}"
    padding: "{spacing.md}"
  badge-safety-gold:
    backgroundColor: "{colors.safety-gold}"
    textColor: "{colors.ink}"
    typography: "{typography.cta-label}"
    rounded: "{rounded.sm}"
    padding: "{spacing.xs}"
  hero-anthracite:
    backgroundColor: "{colors.anthracite}"
    textColor: "{colors.on-anthracite}"
    typography: "{typography.chantier-display}"
    rounded: "{rounded.lg}"
    padding: "{spacing.xl}"
  panel-anthracite-elevated:
    backgroundColor: "{colors.anthracite-elevated}"
    textColor: "{colors.on-anthracite}"
    typography: "{typography.body-md}"
    rounded: "{rounded.lg}"
    padding: "{spacing.md}"
  artisan-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.card-title}"
    rounded: "{rounded.lg}"
    padding: "{spacing.md}"
  canvas-block:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink-secondary}"
    typography: "{typography.body-md}"
    rounded: "{rounded.md}"
    padding: "{spacing.lg}"
  filter-idle:
    backgroundColor: "{colors.surface-subtle}"
    textColor: "{colors.ink-muted}"
    typography: "{typography.body-md}"
    rounded: "{rounded.md}"
    padding: "{spacing.sm}"
  quote-highlight-tint:
    backgroundColor: "{colors.surface-tint}"
    textColor: "{colors.ink}"
    typography: "{typography.body-md}"
    rounded: "{rounded.md}"
    padding: "{spacing.md}"
  alert-orange-tint:
    backgroundColor: "{colors.accent-tint}"
    textColor: "{colors.primary}"
    typography: "{typography.cta-label}"
    rounded: "{rounded.sm}"
    padding: "{spacing.xs}"
```

Les composants artisan consomment exclusivement les variables `--oa-*` (et leurs alias générés) documentées ci-dessus.

## Do's and Don'ts

**Do**
- Utiliser `{colors.primary}` (`#C24A03`) dès qu'un texte clair (`#F5F6F7`) est posé sur un bouton orange, ou `{colors.on-safety-vivid}` (`#111418`, contraste >= 4.5:1) sur `{colors.safety-orange-vivid}` (`#E85D04`) — le linter `@google/design.md` a mesuré `#1E242B` sur `#E85D04` à `4.47:1` (sous le seuil WCAG AA).
- Migrer progressivement les variables `--oa-*` de `:root` dans `@../../src/index.css` vers le sélecteur `.oa-artisan-theme` pour un cloisonnement complet.

**Don't**
- Ne jamais poser de texte blanc sur `{colors.safety-gold}` (`#F2A900`) ou `{colors.safety-orange-vivid}` (`#E85D04`) sur de petits libellés (contraste insuffisant < 4.5:1).
- Ne pas introduire le Rubis Marketplace (`#9F1239`) dans les parcours devis ou profils artisans.
