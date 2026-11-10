# Architecture and System Context — ingeco-front

This document provides system, business, and architectural context for AI agents and engineers working on the `ingeco-front` repository.

---

## 1. Global Project Context: INGECO CONNECT

**INGECO CONNECT** is a territorial digital multi-service platform for **INGECO TERRITOIRES** in **Seine-Saint-Denis (93), France**. The platform targets young individuals and adults in professional and social integration, project creators, and local residents.

The platform is designed around 9 key user spaces:
1. **Mon Espace Personnel**: Authentication, user profile, application history, saved bookmarks.
2. **Emploi et Opportunités**: Job board, apprenticeships, career briefs for local high-demand sectors.
3. **Formation - Potentiel Réussite**: Training catalog, soft skills workshops, digital literacy, FLE.
4. **HUB JEUNESSE**: Dedicated youth support (16–25), CV reviews, financial assistance directory, Erasmus+.
5. **Espace de Travail & Accès Numérique**: Computer and coworking room reservations, AI literacy tools.
6. **Services de Proximité - Direct Dépann'Age**: Home assistance, emergency repairs, solidarity errands.
7. **Entrepreneuriat**: Startup kits, business plan guides, local mentoring networks.
8. **Agenda & Actualités**: Dynamic event schedule, workshops, masterclasses, regional news.
9. **Mobilité Inclusive & Transport Solidaire**: Inclusive mobility support, solidarity ride booking, chauffeur tracking.

---

## 2. Role of the `front` Service

`ingeco-front` is the user-facing Single Page Application (SPA) / Progressive Web App (PWA) client for INGECO CONNECT.

### Key Objectives & UX Principles
- **Mobile-First**: Priority given to mobile interfaces, as smartphones are the primary access devices for the target audience in Seine-Saint-Denis.
- **Cognitive Accessibility & FALC**: "Facile à Lire et à Comprendre" (Easy to Read and Understand) principles with clean pictograms, minimal administrative jargon, and clear action flows.
- **Web Accessibility**: Compliance with **WCAG 2.2 AA / RGAA** standards (high contrast, keyboard navigation, semantic HTML, screen reader labels).

### Architectural Structure: Clean Architecture on React
The application strictly separates presentation components, business hooks, API infrastructure, and type models:

```
front/
├── src/
│   ├── components/      # UI components (atoms, molecules, feature-specific)
│   │   └── projects/    # Feature domain component slices (Form, List, Cards)
│   ├── hooks/           # Custom React hooks encapsulating UI state and business rules
│   │   └── useProjects.ts
│   ├── services/        # HTTP API Client & infrastructure services
│   │   ├── apiClient.ts      # Fetch wrapper with envelope parsing and error handling
│   │   └── projectService.ts # Feature-specific endpoint calls
│   ├── types/           # TypeScript definitions (Models, DTOs, API Envelopes)
│   │   └── project.ts
│   ├── test/            # Test setup and mocks (Vitest, Testing Library)
│   ├── App.tsx          # Root application layout and routing
│   ├── main.tsx         # React root mounting point
│   └── index.css        # Tailwind CSS utility and base styles
├── e2e/                 # Playwright end-to-end test scenarios
├── vite.config.ts       # Vite configuration with /api proxy to backend (http://127.0.0.1:8000)
└── tailwind.config.js   # Tailwind design tokens and layout styling
```

---

## 3. Ecosystem & Service Integrations

- **Backend (`ingeco-back`)**: Vite proxies all `/api/*` requests to the FastAPI backend (`http://127.0.0.1:8000`). All incoming data is unwrapped through standard envelopes defined in `types/`.
- **Database (`ingeco-db`)**: Indirectly queried via backend APIs. Front-end types reflect backend DTO contracts.
- **Docker Environment (`ingeco-images`)**: Mounted in a Node 22 container with Vite HMR (`CHOKIDAR_USEPOLLING=true`) for instant live reload during development.
- **End-to-End Testing**: Integrated with Playwright to validate end-to-end user journeys (User Personas A, B, C, and D) against the live FastAPI backend.

---

## 4. Architectural Rules and Non-Negotiables

1. **Separation of Concerns**:
   - UI components (`components/`) must never perform direct HTTP requests. All communication must go through `services/` via custom hooks (`hooks/`).
2. **Type Safety**:
   - Strict TypeScript is enforced without `any`. All API responses and form states must have explicit type contracts in `types/`.
3. **State Management**:
   - Leverage immutable updates, custom hooks, and React state primitives before introducing external state stores.
4. **Test Coverage & Quality**:
   - Minimum 80% coverage on unit and integration tests (`npm run test:coverage`).
   - Clean ESLint and TypeScript compilation (`npm run lint`, `npm run typecheck`).
   - Playwright E2E tests for core user journeys (`npm run test:e2e`).

---

## 5. Reference Files for Additional Detail
- [README.md](file:///C:/Users/Anolty_/Documents/playground/ingeco/front/README.md): Setup, dev server, test scripts, and CI details.
- [AGENTS.md](file:///C:/Users/Anolty_/Documents/playground/ingeco/front/AGENTS.md): Instructions and behavior guidelines for AI coding agents.
- [DESIGN.md](file:///C:/Users/Anolty_/Documents/playground/ingeco/front/DESIGN.md): Design system, UX guidelines, accessibility standards, and component architecture.
- [CONVENTIONS.md](file:///C:/Users/Anolty_/Documents/playground/ingeco/front/CONVENTIONS.md): React, TypeScript, and Tailwind CSS coding standards.
