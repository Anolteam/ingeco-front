# Frontend - React + Vite Clean Architecture

Architecture modulaire et scalable pour application React + TypeScript :

```
front/
├── src/
│   ├── components/     # Composants d'interface réutilisables ou orientés feature
│   │   └── projects/
│   │       ├── ProjectForm.tsx
│   │       └── ProjectList.tsx
│   ├── hooks/          # Custom hooks gérant la logique métier et le state local
│   │   └── useProjects.ts
│   ├── services/       # Couche d'infrastructure API REST (Fetch / ApiClient)
│   │   ├── apiClient.ts
│   │   └── projectService.ts
│   ├── types/          # Définitions TypeScript partagées (Modèles et DTOs)
│   │   └── project.ts
│   ├── App.tsx         # Layout principal
│   ├── main.tsx        # Point de montage React
│   └── index.css       # Styles globaux Tailwind CSS
├── index.html
├── package.json
├── tailwind.config.js
├── tsconfig.json
└── vite.config.ts      # Configuration Vite (proxy /api vers FastAPI) et Vitest
```

## Démarrage rapide

1. **Installer les dépendances** :
   ```bash
   npm install
   ```
2. **Lancer le serveur de développement Vite** :
   ```bash
   npm run dev
   ```
   L'application sera accessible sur [http://localhost:5173](http://localhost:5173). Les requêtes `/api/*` sont automatiquement redirigées vers le backend FastAPI (`http://127.0.0.1:8000`).
3. **Qualité** (exécutée par la CI `.github/workflows/ci.yml` : tests/couverture d'abord, puis lint) :
   ```bash
   npm run test:coverage   # seuil minimum 80 %
   npm run lint
   npm run typecheck
   npm run build
   ```


## Tests d'intégration (front + back)

Les tests E2E Playwright sont dans `e2e/`. Ils démarrent le back FastAPI et le front Vite (via `playwright.config.ts`) puis pilotent un vrai navigateur (liste, création, suppression d'un projet, erreur API).

En local (back venv activé, `npm install` déjà fait) :

```bash
npx playwright install chromium
BACK_DIR=../back npm run test:e2e   # PowerShell : $env:BACK_DIR="../back"; npm run test:e2e
```

Variables : `BACK_DIR` (dossier du back, défaut `../back`), `BACK_PYTHON` (exécutable Python, défaut `python`).

En CI, le job `integration` clone `Anolteam/ingeco-back` (même branche si elle existe, sinon `dev`).

**Secret à ajouter dans ce repo** (*Settings → Secrets and variables → Actions*) :

| Secret | Contenu |
|---|---|
| `BACK_REPO_TOKEN` | PAT fine-grained avec accès **Contents : Read** sur `Anolteam/ingeco-back` |

## Espace 2 — Emploi et Opportunités

Onglet « Emploi » de la barre de navigation (`src/components/ui/job-listing.tsx`).

- Liste des offres : recherche par mot-clé, filtre par type de contrat, pagination. Profils partenaire et admin : publication, modification et suppression.
- Vue détaillée (`offer-detail.tsx`) : toute la carte est cliquable et ouvre la page de l'offre (description complète, mots-clés, salaire, niveau d'étude, dates, contact). Un e-mail ou un numéro de téléphone devient un lien « Écrire à » ou « Appeler le ».
- Mobile first : une colonne sur téléphone et tablette, avec « En bref » et le contact avant la description ; deux colonnes à partir de `lg`.
- Accessibilité : chaque carte est nommée par son titre, le focus va au titre de l'offre à l'ouverture et revient sur la carte au retour, les icônes décoratives sont masquées aux lecteurs d'écran (`aria-hidden`), zones tactiles d'au moins 44 px.
- Libellés et icônes partagés : `offer-labels.ts`, `offer-icons.tsx`. Scénarios E2E : `e2e/projects.spec.ts`, `e2e/offer-detail.spec.ts` (clavier seul, téléphone, tablette).

## Espace 8 — Agenda et Actualités

Accessible depuis l'onglet « Agenda et actualités » de la barre de navigation (`src/components/agenda/`).

- Calendrier en vue mois ou semaine, filtrable par thème (emploi, formation, culture, jeunesse, entreprendre, numérique) et par mot-clé.
- Fiche événement : date, lieu, accès, intervenants, places restantes, inscription ou annulation en un clic (connexion requise).
- Actualités : articles, alertes recrutement et nouveautés partenaires, filtrables par catégorie.
- Profils partenaire et admin : publication et suppression d'événements et d'actualités.
- Hooks `useAgenda` / `useActualites`, services `evenementService` / `actualiteService`, scénario E2E `e2e/agenda.spec.ts`.
