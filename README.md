# CivilGraph

CivilGraph est une application de connaissance et d'exploration des
pathologies des ouvrages de genie civil, construite autour de Relate.

## Architecture actuelle

- Relate : stockage et interrogation du graphe de connaissances.
- FastAPI : API applicative Python.
- HTTP Query API v2 : communication entre le backend et Relate.

## Contenu initial de la base

La base de connaissances de départ contient 23 noeuds et 20 relations.
Le script d'enrichissement ajoute 39 noeuds et 73 associations préliminaires,
soit une cible de 62 noeuds et 93 relations :
- Project
- Module
- Pathology
- Cause
- DiagnosticMethod
- RepairSolution

Le catalogue enrichi comprend notamment la corrosion des armatures, les
tassements différentiels, les infiltrations en toiture, les désordres de
façade et la dégradation des joints.

## Precaution scientifique

Les liens entre pathologies, causes et traitements representent des
associations preliminaires. Ils ne constituent pas des causes prouvees,
des prescriptions de reparation ou des diagnostics confirmes.

Les methodes d'investigation sont des pistes a examiner. Une conclusion
technique doit tenir compte des observations, des mesures, du contexte
de l'ouvrage et des preuves disponibles.

## Installation

1. Installer Python 3.14 ou une version compatible.
2. Creer un environnement virtuel :

   `python -m venv .venv`

3. Installer les dependances :

   `.venv\Scripts\python.exe -m pip install -r requirements.txt`

4. Copier `.env.example` vers `.env` et renseigner les chemins locaux.
5. Demarrer Relate sur l'API HTTP locale, en lecture seule.
6. Demarrer le backend :

   `.venv\Scripts\python.exe -m uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8000`

## API

- `GET /api/health` : etat du backend et statistiques du graphe.
- `GET /api/knowledge/graph` : noeuds et relations.
- `GET /api/pathologies` : pathologies et liens associes.
- `GET /api/pathologies/{pathology_name}` : detail d'une pathologie.
- `/docs` : documentation interactive.

## Securite

Le backend ne propose pas de route d'execution Cypher libre.
Les requetes utilisees sont definies dans le code.
Le fichier d'authentification Relate et le fichier `.env` ne doivent
jamais etre publies sur GitHub.

## Explorateur Neural (branche de développement)

La branche `feat/civilgraph-neural-explorer` introduit une première version de l'explorateur hybride sombre :

- disposition déterministe des communautés par forces d'attraction, de répulsion et d'ancrage ;
- recherche avec conservation du voisinage direct, sans expansion récursive ;
- calcul du plus court chemin orienté en respectant le sens des relations ;
- inspecteur contextuel et filtres par famille ;
- tests automatisés des algorithmes du graphe.

Pour installer et lancer l'interface, consulter [frontend/README.md](frontend/README.md).

Le layout est calculé côté client. Cette branche ne modifie pas la base Relate et ne prétend pas valider les associations scientifiques existantes.
