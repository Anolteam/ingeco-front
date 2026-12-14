# Frontend INGECO CONNECT — Territoires

Interface web **mobile-first** minimaliste d'INGECO CONNECT construite avec React 19, TypeScript strict, Tailwind CSS et Vite, conforme à la charte graphique [`docs/charte_graphique.md`](docs/charte_graphique.md).

## Architecture & expérience centrée sur la carte

- **Shell d'application (`src/components/layout/`)** :
  - `TopBar` : barre fixe (ou îlots flottants translucides-sans-ombre sur la carte en plein écran `floating`) intégrant le logo officiel ([`src/assets/logo.jpg`](src/assets/logo.jpg) issu de `docs/logo.jpg`), le lien d'évitement clavier (`Aller au contenu principal`), `ThemeToggle` (système / clair / sombre) et le menu utilisateur.
  - `BottomDock` (`<nav aria-label="Navigation principale">`) : dock fixe en bas d'écran (`env(safe-area-inset-bottom)`) avec cibles tactiles `>= 44x44px` et `border-radius: 12px` (`--dock-item-radius`) sur les boutons actifs (**Accueil**, **Emploi**, **Services**, **Agenda**, **Mobilité**).
  - `AppShell` : bascule automatiquement en mode plein écran `h-dvh w-screen overflow-hidden` sans marges sur les vues cartographiques (`mobilite` et `espace-chauffeur`).
- **Expérience Passager & Chauffeur type Uber (`MobilitePage`, `ChauffeurWorkspacePage`)** :
  - Carte Leaflet plein écran (`100vw × 100dvh`, contexte isolé `isolate z-[var(--z-map)]`).
  - Barre de recherche d'adresse flottante en superposition (`Où allez-vous ?`) et bottom-sheet pliable au-dessus du dock (`--z-map-overlay: 20`).
  - Espace Chauffeur doté d'une pilule directe **En ligne** / **Hors ligne** et du suivi des courses proposées/en cours sur la carte plein écran.
- **Responsive Desktop vs Mobile** :
  - `DesktopHeroBanner` (`hidden lg:grid`, breakpoint `>= 1024px`) présente l'initiative et le logo officiel sur ordinateur tout en préservant l'interface plein écran sur mobile.

## Personnalisation visuelle des composants

Le design reste **strictement plat (`box-shadow: none`)** et s'appuie sur deux couches de custom properties dans [`src/styles/tokens.css`](src/styles/tokens.css) (mappées dans [`tailwind.config.js`](tailwind.config.js)) :

- **Couche 1 (sémantique)** : `--surface-100`, `--surface-200`, `--surface-300`, `--border`, `--ink`, `--ink-muted`, `--brand`, `--brand-soft`, `--accent`, `--success`, `--danger`, `--z-map`, `--z-map-overlay`, `--z-dropdown`, `--z-sticky`, `--z-dock`, `--z-modal`, rayons (`8px` / `12px` / `999px`) et transitions (`150ms ease`).
- **Couche 2 (composants)** : `--btn-*`, `--card-*`, `--field-*`, `--badge-radius`, `--dock-bg`, `--dock-border`, `--dock-active-bg`, `--dock-item-radius` (`12px`), `--dock-container-radius` (`16px`).

## Commandes

```bash
npm run dev            # Serveur de développement Vite (proxy /api vers FastAPI)
npm run typecheck      # Vérification TypeScript strict
npm run lint           # Vérification ESLint
npm run test:coverage  # Tests unitaires Vitest + couverture (seuil 80%)
npm run build          # Build de production (tsc -b && vite build)
npm run test:e2e       # Tests E2E Playwright
```
