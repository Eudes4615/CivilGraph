# CivilGraph — Frontend

Interface React + TypeScript de la plateforme CivilGraph.

## Prérequis

- Node.js 22 (compatible avec Vite 8).
- npm.
- Backend FastAPI démarré sur `http://127.0.0.1:8000`.
- Relate accessible par le backend.

## Installation

Depuis le dossier `frontend` :

```bash
npm ci
```

## Développement

```bash
npm run dev
```

Vite démarre sur `http://127.0.0.1:5173`. Les appels `/api` sont redirigés vers le backend configuré dans `vite.config.ts`.

## Vérifications

```bash
npm run build
npm test
npm run lint
```

- `build` vérifie TypeScript et produit le bundle de production.
- `test` exécute les tests des algorithmes du graphe avec le test runner natif de Node.
- `lint` exécute Oxlint.

## Explorateur du graphe

Le module `src/features/graph/graphAlgorithms.ts` contient les algorithmes isolés et testés :

- disposition hybride déterministe par communautés ;
- extension du contexte de recherche à un seul niveau ;
- recherche du plus court chemin orienté en suivant les relations de la source vers la cible.

L'interface utilise React Flow pour afficher et manipuler la vue. Le layout est calculé côté client à partir des nœuds et relations transmis par l'API.

## Variables et données

Le frontend ne se connecte pas directement à Relate et ne contient aucun secret. Il communique exclusivement avec l'API FastAPI via les routes `/api`.
