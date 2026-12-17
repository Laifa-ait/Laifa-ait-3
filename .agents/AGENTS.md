# Guide Opérationnel des Compétences Agent — Écosystème OLMART

Ce répertoire intègre les compétences officielles issues de **Google Gemini DemoLab** (`https://github.com/google-gemini/demolab`, commit `6a5e364114af46a31afd64f833a41e3d83271da6`, licence **Apache-2.0**) dans le workflow des agents de développement d'Olmart.

Ces fichiers concernent uniquement l'ingénierie assistée par agent. Ils ne sont **jamais** une dépendance runtime de l'application publique et sont exclus du contexte Docker (`.dockerignore`).

---

## 1. Inventaire et intégrité des compétences installées

| Compétence | Fichier source conservé à l'identique | Version | Empreinte SHA-256 vérifiée |
| :--- | :--- | :--- | :--- |
| `gemini-frontend-design` | `.agents/skills/gemini-frontend-design/SKILL.md` | `1.0.0` | `ddb259be8994bd83beaac0c70eaa0d199175c4b54e4200bed5b82c0ec1614e23` |
| `deep-research` | `.agents/skills/deep-research/SKILL.md` | `1.0.0` | `8a6281487e06c65348a51eb0862b1f1782c8355cf1ceece096350f66acd86b8e` |
| Licence Apache-2.0 | `.agents/skills/LICENSE` | `Apache-2.0` | `c95bae1d1ce0235ecccd3560b772ec1efb97f348a79f0fbe0a634f0c2ccefe2c` |

* Attribution complète : voir `.agents/skills/NOTICE` et `.agents/skills/LICENSE`.
* Commande de vérification d'intégrité :
  ```bash
  sha256sum .agents/skills/gemini-frontend-design/SKILL.md .agents/skills/deep-research/SKILL.md .agents/skills/LICENSE
  ```
* Ne pas modifier les fichiers `SKILL.md` localement sans raison documentée. Toute adaptation propre à Olmart doit rester dans ce fichier `.agents/AGENTS.md` ou dans `GEMINI.md`.

---

## 2. Mécanisme de chargement dans Google AI Studio Build

* **Limitation vérifiée :** Google AI Studio Build ne scanne pas automatiquement `.agents/skills/*/SKILL.md` dans sa liste interne `<skills>`.
* **Pont actif :** Le fichier racine `GEMINI.md` est chargé automatiquement à chaque tour par Google AI Studio Build (`<user_rules>`). Sa section 5 impose à l'agent de lire `.agents/AGENTS.md` puis le `SKILL.md` correspondant via `view_file` **avant** d'exécuter toute tâche correspondante.
* **Outils compatibles nativement :** Les agents compatibles avec le standard `agentskills.io` (Claude Code, Cursor, Codex, Antigravity) peuvent lire directement `.agents/skills/*/SKILL.md`.

---

## 3. Règles d'activation et arbitrage Olmart

### A. `gemini-frontend-design` (`.agents/skills/gemini-frontend-design/SKILL.md`)

**Quand la consulter obligatoirement (avant toute édition de code UI) :**
* Interfaces utilisateurs (acheteur, vendeur, administrateur).
* Pages publiques (accueil, fiches produit, vitrines, pages éditoriales).
* Tableaux de bord et consoles de gestion.
* Olmart Studio.
* Composants React réutilisables (`src/components/`).
* Expériences mobiles et responsive (vérification `390×844` + RTL arabe).
* Refontes UX/UI sur Olmart Marketplace, Olma Auto, Olma Artisan ou Olma Immo.

**Hiérarchie stricte de résolution des conflits (du plus prioritaire au moins prioritaire) :**
1. **Exigences explicites du brief utilisateur et règles métier Olmart** (accessibilité WCAG AA, support FR/AR/EN + RTL, sécurité, performance).
2. **Design System officiel Olmart (`DESIGN.md` global et `design-system/{marketplace,auto,artisan,immo}/DESIGN.md` + tokens `--ds-*` exportés par `@google/design.md`).**
3. **`.agents/skills/gemini-frontend-design/SKILL.md`** (principes de composition, typographie, discipline d'écran d'ouverture, imagerie, transitions, suppression du bruit visuel).

**Garde-fous métier :**
* Ne jamais appliquer aveuglément une règle esthétique qui dégraderait une interface métier dense (filtres e-commerce, tableaux de commandes, statuts sémantiques, prix DZD en `tabular-nums`, badges d'état fonctionnels).
* Respecter la règle de la compétence elle-même : *« In an existing codebase, respect its established framework and design tokens »*.

**Limitation Google AI Studio Build :**
* Aucun outil intégré de capture d'écran navigateur n'est garanti dans toutes les sessions Build : si la capture directe n'est pas disponible, vérifier le rendu via la prévisualisation AI Studio ou les tests Playwright existants et le mentionner explicitement.

---

### B. `deep-research` (`.agents/skills/deep-research/SKILL.md`)

**Quand la consulter obligatoirement (avant d'engager la recherche) :**
* Analyses et comparatifs d'architectures logicielles.
* Tendances UX/UI fondées sur des études vérifiables.
* Études de plateformes concurrentes (e-commerce, auto, artisanat, immobilier).
* Meilleures pratiques du commerce électronique et paiements/logistique.
* Évaluations de solutions techniques, SDK, sécurité ou infrastructure.
* Choix stratégiques structurants de l'écosystème Olmart.

**Quand NE PAS l'activer :**
* Questions factuelles simples, recherches ponctuelles ou dépannage ciblé dans le dépôt local.

**Règles Olmart obligatoires :**
* Exiger des **sources primaires vérifiables** (documentation officielle, dépôts, RFC, études publiées) avec citations cliquables.
* Séparer explicitement dans le rapport : **Faits vérifiés**, **Recommandations pour Olmart**, et **Points non résolus / limites**.
* **Repli obligatoire dans Google AI Studio Build :** les outils de sous-agents parallèles (`research`, `browser`) ne sont pas disponibles dans cet environnement. Conformément à l'étape 2 du `SKILL.md` (*« If subagent tools are unavailable, execute the search tracks directly »*), exécuter les pistes de recherche directement avec `search_web` et `curl` (lecture de sources primaires) et **signaler explicitement cette limitation** en début de rapport.

---

## 4. Synchronisation amont

Pour vérifier si une mise à jour officielle existe sur `google-gemini/demolab` sans altérer le runtime d'Olmart :
1. Comparer le commit courant (`6a5e364114af46a31afd64f833a41e3d83271da6`) avec `https://api.github.com/repos/google-gemini/demolab/commits/main`.
2. Relire intégralement les différences des `SKILL.md` avant toute mise à jour.
3. Mettre à jour les empreintes SHA-256 dans ce fichier et dans `.agents/skills/NOTICE`.
