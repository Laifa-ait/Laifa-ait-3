---
name: Olma Immo (Soft-UI Immobilier Mobile-First)
description: Identité visuelle tactile et lumineuse d'Olma Immo — Blanc Glacé #F7F9FC, Bleu Nuit #0D2B5B, Cobalt Électrique #1565F6, surfaces en relief doux et ombres froides aériennes.
---

## Overview

**Olma Immo** est la verticale immobilière (achat, location longue durée et séjours) de l'écosystème Olmart (`@../../DESIGN.md`). Sa direction artistique **Soft-UI Immobilier Mobile-First** adopte les codes d'une application native moderne et tactile : fond blanc glacé (`#F7F9FC`), surfaces blanches flottantes aux bords lumineux, champs et filtres actifs légèrement creusés (ombres internes subtiles), CTA principaux en Bleu Nuit profond (`#0D2B5B`) et accents dynamiques en Bleu Cobalt (`#1565F6`) pour guider immédiatement l'œil vers la recherche, les catégories et le prix en DZD.

Fichiers sources de référence :
- Feuille de thème scopée `.olma-immo-scope` : `@../../src/components/OlmaImmo/styles/theme.css`
- Registre TypeScript des tokens : `@../../src/components/OlmaImmo/styles/tokens.ts`

## Colors

```yaml
colors:
  primary: "#0D2B5B"
  primary-dark: "#081E42"
  primary-light: "#193F7A"
  on-primary: "#FFFFFF"
  secondary: "#475870"
  accent: "#1565F6"
  accent-dark: "#104FC4"
  accent-soft: "#E7F0FD"
  on-accent: "#FFFFFF"
  canvas: "#F7F9FC"
  surface: "#FFFFFF"
  surface-secondary: "#EDF2FA"
  border-default: "#DCE5F2"
  border-strong: "#C3D2E6"
  text-primary: "#0B1A33"
  text-secondary: "#52637A"
  text-muted: "#475870"
  status-success: "#0F7A4D"
  status-success-light: "#EAF8F1"
  status-danger: "#B91C1C"
  status-danger-light: "#FEF2F2"
```

Palette **Soft-UI Immobilier** strictement scopée dans `.olma-immo-scope` :
- **Surfaces glacées et relief tactile** : `{colors.canvas}` (`#F7F9FC`) unifie l'arrière-plan mobile et desktop, `{colors.surface}` (`#FFFFFF`) porte les cartes immobilières, les pilules de transaction inactives et les vignettes de catégories surélevées, tandis que `{colors.surface-secondary}` (`#EDF2FA`) et `{colors.accent-soft}` (`#E7F0FD`) matérialisent les contrôles creusés (barre de recherche, onglet actif, catégorie sélectionnée).
- **Encre & CTA Bleu Nuit** : `{colors.primary}` (`#0D2B5B`), `{colors.primary-dark}` (`#081E42`) et `{colors.primary-light}` (`#193F7A`) donnent une forte présence aux boutons d'action principaux (`+ Ajouter`, pilule flottante `Carte (N)`). `{colors.text-primary}` (`#0B1A33`), `{colors.text-secondary}` (`#52637A`) et `{colors.text-muted}` (`#475870`) garantissent un contraste WCAG AA (>= 4.5:1).
- **Accent Bleu Cobalt** : `{colors.accent}` (`#1565F6`) et `{colors.accent-dark}` (`#104FC4`) soulignent le suffixe de marque `IMMO`, l'icône des filtres, la catégorie active (icône, texte et barre lumineuse inférieure) et le prix principal en DZD.
- **Bordures et statuts** : `{colors.border-default}` (`#DCE5F2`) et `{colors.border-strong}` (`#C3D2E6`) tracent les séparateurs discrets (comme le filet horizontal à droite du compteur de biens) ; `{colors.status-success}` (`#0F7A4D`, plus vert émeraude décoratif `#10B981` sur l'icône palmier `Villas`) et `{colors.status-danger}` assurent la lecture des statuts.

## Typography

```yaml
typography:
  editorial-display:
    fontFamily: Plus Jakarta Sans
    fontSize: 32px
    fontWeight: 800
    lineHeight: 1.15
    letterSpacing: -0.025em
  section-heading:
    fontFamily: Plus Jakarta Sans
    fontSize: 19px
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: -0.015em
  body-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 15px
    fontWeight: 500
    lineHeight: 1.5
  body-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 13px
    fontWeight: 500
    lineHeight: 1.4
  price-tabular:
    fontFamily: Plus Jakarta Sans
    fontSize: 19px
    fontWeight: 800
    lineHeight: 1.2
```

Système mono-famille géométrique et fluide (`Plus Jakarta Sans`, avec bascule automatique vers `Cairo` en RTL arabe) :
- Wordmark d'en-tête : `OLMA` en graisse ExtraBold (`800`, `#0B1A33`) suivi de `IMMO` en Medium/SemiBold (`#1565F6`).
- Titres de section et localisation de carte (`{typography.section-heading}`) en Bold `#0B1A33`.
- Prix (`{typography.price-tabular}`) en ExtraBold `#1565F6` avec `font-variant-numeric: tabular-nums`.

## Layout

```yaml
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  2xl: 32px
  3xl: 48px
  4xl: 64px
```

Architecture mobile-first façon application native (`px-4` sur mobile, `max-w-[1600px]` sur desktop pour la vue liste + carte interactive `OlmaVectorMap`). Chaque zone interactive respecte un rythme vertical compact mais respirant (`12px` à `16px` entre la barre de recherche, les pilules de transaction, les vignettes de catégories et le flux des biens) et des cibles tactiles >= `44px`.

## Elevation & Depth

Double langage de profondeur **Soft-UI froid** (teinté bleu nuit `rgba(13, 43, 91, ...)`):
- **Surface creusée (Inset)** : barre de recherche pilule, onglet de transaction actif (`Tout`) et vignette de catégorie active (`Tout`) — fond dégradé bleuté doux (`#E3EEFD` -> `#F3F7FD`), ombre interne supérieure `inset 0 2px 6px rgba(13, 43, 91, 0.12)` et reflet inférieur blanc `inset 0 -2px 4px rgba(255, 255, 255, 0.92)`.
- **Surface flottante (Raised)** : bouton Filtres circulaire à double anneau, pilules de transaction inactives, vignettes de catégories blanches et cartes immobilières — fond `#FFFFFF`, bordure lumineuse `1px solid rgba(255, 255, 255, 0.95)` et ombre diffuse froide `0 10px 26px -8px rgba(13, 43, 91, 0.10)`.
- **Élévation CTA Bleu Nuit** : boutons `+ Ajouter` et `Carte (N)` portés par une ombre ambiante bleu marine `0 10px 24px -5px rgba(13, 43, 91, 0.42)`.

## Shapes

```yaml
rounded:
  sm: 8px
  md: 12px
  lg: 16px
  xl: 18px
  2xl: 22px
  3xl: 26px
  full: 9999px
```

Géométrie douce et organique : `{rounded.full}` pour la barre de recherche, les pilules de transaction, le bouton Filtres double anneau, le CTA `+ Ajouter`, le sélecteur de langue, l'avatar profil et la pilule flottante `Carte (N)` ; `{rounded.xl}` (`18px`) pour les tuiles carrées de catégories ; `{rounded.3xl}` (`26px`) pour le conteneur des cartes immobilières et `{rounded.2xl}` (`22px`) pour la photo intégrée.

## Motion & Micro-interaction

- **Interaction tactile** : `160ms cubic-bezier(0.22, 1, 0.36, 1)` avec propriétés explicites (`transform`, `box-shadow`, `background-color`, `border-color` — jamais `transition: all`).
- **Feedback d'appui** : léger tassement `active:scale-[0.98]` sur les pilules et vignettes de catégories.
- **Accessibilité** : toute animation est coupée sous `@media (prefers-reduced-motion: reduce)`.

## Voice & Content Strategy

Texte concis, immédiat et 100 % issu des données réelles : invite de recherche en deux lignes (`Où cherchez-vous ?` / `Wilaya, commune...`), compteur clair (`1 bien disponible`), localisation prioritaire (`Commune, Wilaya`), type et transaction à droite avec icône de localisation (`Villa · Location`), caractéristiques illustrées (`m²`, `pces`, `sdb`) et prix cobalt net en `DZD`.

## Components

```yaml
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.full}"
    padding: "{spacing.md}"
  button-primary-dark:
    backgroundColor: "{colors.primary-dark}"
    textColor: "{colors.on-primary}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.full}"
    padding: "{spacing.md}"
  button-primary-hover:
    backgroundColor: "{colors.primary-light}"
    textColor: "{colors.on-primary}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.full}"
    padding: "{spacing.md}"
  button-secondary:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.full}"
    padding: "{spacing.md}"
  accent-highlight:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.full}"
    padding: "{spacing.sm}"
  accent-subtle-tag:
    backgroundColor: "{colors.accent-soft}"
    textColor: "{colors.accent-dark}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.xl}"
    padding: "{spacing.sm}"
  canvas-section:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.text-primary}"
    typography: "{typography.body-md}"
    rounded: "{rounded.sm}"
    padding: "{spacing.lg}"
  property-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text-primary}"
    typography: "{typography.price-tabular}"
    rounded: "{rounded.3xl}"
    padding: "{spacing.lg}"
  recessed-surface:
    backgroundColor: "{colors.surface-secondary}"
    textColor: "{colors.text-muted}"
    typography: "{typography.body-md}"
    rounded: "{rounded.full}"
    padding: "{spacing.lg}"
  muted-meta-on-canvas:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.text-secondary}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.sm}"
    padding: "{spacing.xs}"
  border-chip-default:
    backgroundColor: "{colors.border-default}"
    textColor: "{colors.text-primary}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.sm}"
    padding: "{spacing.xs}"
  border-chip-strong:
    backgroundColor: "{colors.border-strong}"
    textColor: "{colors.text-primary}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.sm}"
    padding: "{spacing.xs}"
  status-confirmed:
    backgroundColor: "{colors.status-success-light}"
    textColor: "{colors.status-success}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.sm}"
    padding: "{spacing.xs}"
  status-alert:
    backgroundColor: "{colors.status-danger-light}"
    textColor: "{colors.status-danger}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.sm}"
    padding: "{spacing.xs}"
```

Tous les composants Olma Immo s'exécutent à l'intérieur du conteneur `.olma-immo-scope` défini dans `@../../src/components/OlmaImmo/styles/theme.css`, mappé sur les variables exportées `--ds-immo-*`.

## Do's and Don'ts

**Do**
- Maintenir le contraste entre le fond blanc glacé (`#F7F9FC`), les cartes blanches surélevées (`#FFFFFF`) et les contrôles creusés bleutés (`#E7F0FD` / `#EDF2FA`).
- Garder `+ Ajouter` visible avec son libellé sur mobile et desktop en Bleu Nuit `#0D2B5B`, ainsi que le prix en Bleu Cobalt `#1565F6`.
- Préserver la stricte isolation de `.olma-immo-scope` vis-à-vis du Marketplace, d'Olma Auto et d'Olma Artisan.

**Don't**
- Ne jamais réintroduire de fond beige chaud, de voile sombre opaque en bas des photos de cartes ou de bordures grises dures entre chaque bloc mobile.
- Ne jamais utiliser `transition: all` ni d'icônes marketing inventées.
