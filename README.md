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
└── vite.config.ts      # Configuration Vite avec proxy /api vers FastAPI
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
