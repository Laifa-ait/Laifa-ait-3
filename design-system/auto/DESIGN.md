---
name: Olma Auto (Showroom Algérie)
description: Identité visuelle de la plateforme automobile Olma Auto — Carbone, Graphite, Blanc Showroom et Rouge Racing.
---

## Overview

**Olma Auto** est la verticale automobile de l'écosystème Olmart (`@../../DESIGN.md`) dédiée aux annonces de véhicules, à la cote Argus, au comparateur et aux pièces détachées. Son identité **Showroom Algérie** s'appuie sur la rigueur mécanique du Carbone (`#111317`), la propreté d'un showroom blanc (`#FFFFFF` / `#F6F7F9`) et un accent Rouge Racing (`#C81E2B`) strictement calibré pour les appels à l'action et indicateurs actifs.

Fichiers sources de référence :
- Navigation showroom active : `@../../src/components/Auto/OlmaAutoNavbar.tsx`
- Pied de page showroom : `@../../src/components/Auto/OlmaAutoFooter.tsx`
- Primitives héritées à faire converger : `@../../src/components/Auto/ui/tokens.ts` et `@../../src/components/Auto/ui/AutoButton.tsx`

## Colors

```yaml
colors:
  primary: "#C81E2B"
  primary-hover: "#A31621"
  on-primary: "#FFFFFF"
  carbon: "#111317"
  graphite: "#1D2129"
  on-carbon: "#FFFFFF"
  surface: "#FFFFFF"
  canvas: "#F6F7F9"
  on-surface: "#111317"
  on-surface-muted: "#5B6270"
  border-default: "#E2E5EB"
  accent-tint: "#FEF2F2"
  verified-green: "#047857"
  sponsored-amber: "#B45309"
```

Palette Showroom Algérie :
- **Showroom lumineux (60 %)** : `{colors.canvas}` (`#F6F7F9`) et `{colors.surface}` (`#FFFFFF`) mettent en avant les photos carrosserie sans dominante chaude parasite.
- **Architecture Carbone (30 %)** : `{colors.carbon}` (`#111317`) et `{colors.graphite}` (`#1D2129`) portent l'en-tête sombre, le pied de page, les fiches techniques sombres et l'encre principale `{colors.on-surface}`, avec `{colors.on-surface-muted}` (`#5B6270`) pour les kilométrages, années et wilayas.
- **Accent Rouge Racing (10 %)** : `{colors.primary}` (`#C81E2B`, contraste 5.8:1 sur blanc) et `{colors.primary-hover}` (`#A31621`) marquent les liens actifs, le logo `OLMA AUTO` et le CTA principal (« Déposer une annonce », « Contacter le vendeur »).
- **Sémantique métier stricte** : `{colors.verified-green}` pour les contrôles vérifiés et `{colors.sponsored-amber}` exclusivement pour le marquage publicitaire « Sponsorisé » (jamais confondu avec « Vérifié »).

## Typography

```yaml
typography:
  showroom-display:
    fontFamily: Plus Jakarta Sans
    fontSize: 34px
    fontWeight: 800
    lineHeight: 1.15
    letterSpacing: -0.025em
  section-heading:
    fontFamily: Plus Jakarta Sans
    fontSize: 22px
    fontWeight: 800
    lineHeight: 1.25
    letterSpacing: -0.02em
  vehicle-title:
    fontFamily: Plus Jakarta Sans
    fontSize: 16px
    fontWeight: 700
    lineHeight: 1.35
  body-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 14px
    fontWeight: 500
    lineHeight: 1.55
  cta-label:
    fontFamily: Plus Jakarta Sans
    fontSize: 13px
    fontWeight: 700
    lineHeight: 1.2
  specs-mono:
    fontFamily: JetBrains Mono
    fontSize: 14px
    fontWeight: 700
    lineHeight: 1.2
```

Olma Auto n'utilise pas de police serif : toute l'interface privilégie la précision géométrique de `Plus Jakarta Sans` (`700`/`800` pour les modèles et marques) associée à `JetBrains Mono` (`{typography.specs-mono}`) avec `tabular-nums` pour les prix en millions/DZD, kilométrages et cotes Argus.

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

Navigation principale limitée à 5 entrées desktop (`Explorer`, `Cote Argus`, `Pièces Auto`, `Comparateur`, `Mon Garage`) et barre inférieure fixe mobile. Cible tactile minimale `44px` sur les filtres, boutons d'appel et sélecteurs de wilaya.

## Elevation & Depth

Les cartes véhicules utilisent une bordure technique nette `1px solid {colors.border-default}` sur `{colors.surface}` avec élévation sobre au survol. Les barres collantes (navbar `bg-white/95 backdrop-blur-md`, barre de comparaison et barre de contact mobile) s'appuient sur une séparation franche `1px` plutôt que sur des ombres lourdes.

## Shapes

```yaml
rounded:
  sm: 6px
  md: 8px
  lg: 12px
  xl: 16px
  full: 9999px
```

Angles nets et mécaniques : `{rounded.md}` (`8px`) pour le monogramme et les badges techniques, `{rounded.lg}` (`12px`) pour les boutons, champs et cartes véhicules, `{rounded.xl}` (`16px`) pour les panneaux de recherche et modales.

## Motion & Micro-interaction

- **Control snap** : `150ms ease-out` (délai `0ms`) sur les filtres de marque, ajouts au comparateur et bascules de galerie photo.
- **Drawer slide** : `220ms cubic-bezier(0.16, 1, 0.3, 1)` (délai `0ms`) sur les filtres latéraux et le menu mobile.

## Voice & Content Strategy

Précision factuelle automobile algérienne : distinction explicite entre papiers déclarés par le vendeur (`Carte Grise`, `Safia`, `Licence Moudjahid`) et documents vérifiés par Olmart. Les prix et kilométrages sont formatés sans ambiguïté.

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
  button-carbon:
    backgroundColor: "{colors.carbon}"
    textColor: "{colors.on-carbon}"
    typography: "{typography.cta-label}"
    rounded: "{rounded.lg}"
    padding: "{spacing.md}"
  footer-surface:
    backgroundColor: "{colors.graphite}"
    textColor: "{colors.on-carbon}"
    typography: "{typography.body-md}"
    rounded: "{rounded.md}"
    padding: "{spacing.lg}"
  vehicle-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.vehicle-title}"
    rounded: "{rounded.lg}"
    padding: "{spacing.md}"
  page-canvas:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.on-surface-muted}"
    typography: "{typography.body-md}"
    rounded: "{rounded.md}"
    padding: "{spacing.lg}"
  spec-chip:
    backgroundColor: "{colors.border-default}"
    textColor: "{colors.on-surface}"
    typography: "{typography.specs-mono}"
    rounded: "{rounded.sm}"
    padding: "{spacing.xs}"
  active-tint-badge:
    backgroundColor: "{colors.accent-tint}"
    textColor: "{colors.primary}"
    typography: "{typography.cta-label}"
    rounded: "{rounded.sm}"
    padding: "{spacing.xs}"
  verified-badge:
    backgroundColor: "{colors.verified-green}"
    textColor: "{colors.on-primary}"
    typography: "{typography.cta-label}"
    rounded: "{rounded.sm}"
    padding: "{spacing.xs}"
  sponsored-badge:
    backgroundColor: "{colors.sponsored-amber}"
    textColor: "{colors.on-primary}"
    typography: "{typography.cta-label}"
    rounded: "{rounded.sm}"
    padding: "{spacing.xs}"
```

Les composants ci-dessus définissent la cible unifiée **Showroom Algérie** (Carbone & Rouge Racing) qui aligne la navigation, les cartes véhicules, le comparateur et les formulaires d'annonce.

## Do's and Don'ts

**Do**
- Converger `@../../src/components/Auto/ui/tokens.ts`, `@../../src/components/Auto/ui/AutoButton.tsx` (actuellement Navy `#0B1730` / Lime `#D9F66F`) et `AutoJourneyStepperBar.tsx` (actuellement violet `#1A1836` / or `#E99856`) vers cette palette unique Carbone & Rouge Racing via variables CSS scopées `.olma-auto-scope`.
- Toujours afficher les prix, années et kilométrages avec `{typography.specs-mono}` (`tabular-nums`).

**Don't**
- Ne jamais laisser coexister trois palettes différentes (Navy/Lime, Violet/Or, Carbone/Rouge) sur le même parcours utilisateur Olma Auto.
- Ne jamais utiliser le badge `{colors.verified-green}` sur une annonce simplement sponsorisée (`{colors.sponsored-amber}`).
