# CivilGraph

CivilGraph est une application de connaissance et d'exploration des pathologies des ouvrages de génie civil. Elle utilise Relate pour stocker et interroger les relations entre pathologies, causes possibles, méthodes d'investigation et pistes de réparation.

## Architecture

- **Relate** stocke le graphe de connaissances.
- **FastAPI** fournit l'API applicative en Python.
- **HTTP Query API v2** relie le backend à Relate.
- **React, TypeScript et React Flow** fournissent l'explorateur web. Le calcul du layout et des chemins s'exécute dans le navigateur.

## Graphe de démonstration

Le dépôt contient un jeu de démonstration synthétique dans [`data/civilgraph-demo.cypher`](data/civilgraph-demo.cypher). Il crée 23 nœuds et 20 relations avec `MERGE`, donc peut être exécuté plusieurs fois sans dupliquer ces éléments. Les liens sont des associations illustratives, pas des diagnostics confirmés ni des prescriptions de réparation.

## Installer Relate

CivilGraph utilise le CLI et le serveur HTTP de Relate. Installez une version de Relate depuis le [dépôt officiel](https://github.com/relatedb/relate). L'installateur télécharge et exécute un script : lisez-le avant de l'exécuter si vous souhaitez en vérifier le contenu.

Sous Linux ou macOS, téléchargez puis examinez le script avant de l'exécuter :

```bash
curl -fsSLo install-relate.sh https://relatedb.ai/install.sh
less install-relate.sh
sh install-relate.sh
relate --version
```

Sous Windows, ouvrez PowerShell, téléchargez et examinez l'installateur, puis exécutez-le :

```powershell
Invoke-WebRequest https://relatedb.ai/install.ps1 -OutFile install-relate.ps1
notepad .\install-relate.ps1
.\install-relate.ps1
relate --version
```

## Initialiser la base de démonstration

Depuis la racine du dépôt, créez le graphe dans un magasin Relate local. Si le dossier existe déjà et contient des données, choisissez un autre chemin pour repartir d'une base neuve.

Linux ou macOS :

```bash
relate -d ./data/civilgraph-demo "$(cat data/civilgraph-demo.cypher)"
```

Windows PowerShell :

```powershell
relate -d .\data\civilgraph-demo (Get-Content -Raw .\data\civilgraph-demo.cypher)
```

Cette commande exécute le fichier Cypher sur le magasin local `data/civilgraph-demo`. Le jeu de démonstration contient des valeurs fictives et des relations indicatives.

## Démarrer Relate, l'API et l'interface

Lancez le serveur Relate depuis la racine du dépôt et laissez ce terminal ouvert. Relate écoute sur l'API HTTP au port `7474`. Par défaut, le CLI génère des identifiants et les écrit dans `data/civilgraph-demo.auth-token`.

```bash
relate serve --database ./data/civilgraph-demo --http 7474
```

Dans un deuxième terminal, créez l'environnement Python et installez le backend. Python 3.12 est utilisé par la CI du dépôt.

Linux ou macOS :

```bash
python3.12 -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements.txt
cp .env.example .env
```

Windows PowerShell :

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
```

Dans `.env`, vérifiez les valeurs suivantes. Le chemin `RELATE_AUTH_FILE` doit désigner le fichier créé par Relate et rester local à votre machine.

```dotenv
RELATE_URL=http://127.0.0.1:7474
RELATE_NAMESPACE=neo4j
RELATE_AUTH_FILE=./data/civilgraph-demo.auth-token
CIVILGRAPH_CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
```

Démarrez ensuite le backend depuis la racine du dépôt :

```bash
python -m uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8000
```

Dans un troisième terminal, installez et démarrez l'interface :

```bash
cd frontend
npm ci
npm run dev
```

Ouvrez <http://127.0.0.1:5173>. Vérifiez la connexion à Relate en ouvrant <http://127.0.0.1:8000/api/health>. La réponse doit indiquer `"status":"ok"`, `"relate":"connected"`, `"node_count":23` et `"relationship_count":20`.

## Vérifications automatisées

Depuis la racine du dépôt, exécutez les tests du backend :

```bash
python -m pip install -r requirements.txt
PYTHONPATH=backend python -m unittest discover -s backend/tests -v
```

Dans `frontend`, vérifiez la compilation, les tests du graphe et le lint :

```bash
npm ci
npm run build
npm test
npm run lint
```

## API

- `GET /api/health` : état du backend, connexion Relate et compteurs du graphe.
- `GET /api/knowledge/graph` : nœuds et relations, avec métadonnées de troncature si les limites sont dépassées.
- `GET /api/pathologies` : pathologies et liens associés.
- `GET /api/pathologies/{pathology_name}` : détail d'une pathologie.
- `/docs` : documentation interactive FastAPI.

## Sécurité et portée des données

Le backend n'expose pas de route d'exécution Cypher libre. Ses requêtes sont définies dans le code et les routes applicatives sont en lecture seule. Le fichier `.env` et le fichier `*.auth-token` ne doivent jamais être publiés. Le jeu fourni sert à explorer les fonctions de l'application et ne constitue pas un référentiel technique validé.

## Explorateur du graphe

La branche `main` inclut l'explorateur hybride : layout déterministe par communautés, recherche avec voisinage direct, plus court chemin orienté, inspecteur contextuel et filtres par famille. L'interface manipule les données reçues de l'API et ne modifie pas la base Relate.
