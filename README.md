# CivilGraph

CivilGraph est une application de connaissance et d’exploration des pathologies des ouvrages de génie civil. Elle relie les pathologies à des causes possibles, des méthodes d’investigation et des pistes de réparation dans une base Relate.

## Architecture

- **Relate** stocke le graphe de connaissances.
- **FastAPI** fournit une API applicative en lecture seule.
- **HTTP Query API v2** relie le backend à Relate.
- **React, TypeScript et React Flow** fournissent le tableau de bord, le catalogue des pathologies et l’explorateur du graphe.
- **MultiCriteriaEvaluation** classe les solutions à partir de critères, de notes et de poids explicites. Le calcul s’exécute dans le navigateur; aucun modèle d’IA n’est appelé à l’exécution.

## Parcours juge rapide

CivilGraph utilise Relate en **mode directory**. Le store persistant de démonstration est versionné dans `data/civilgraph-demo-v3/`; le seed reproductible se trouve dans `data/civilgraph-demo.cypher`. Le fichier `data/civilgraph-demo-v3.auth-token` est généré localement au démarrage et n’est jamais versionné.

Sur Linux ou macOS, après avoir installé Relate, Python 3, Node.js et npm, lancez depuis la racine du dépôt :

```bash
git clone https://github.com/Eudes4615/CivilGraph.git
cd CivilGraph
chmod +x scripts/judge-quick-start.sh
./scripts/judge-quick-start.sh
```

Le script initialise le store si nécessaire, crée l’environnement Python, démarre Relate et l’API FastAPI, installe les dépendances frontend puis lance l’interface. Ouvrez ensuite <http://127.0.0.1:5173>. La connexion et les comptes du graphe sont visibles sur <http://127.0.0.1:8000/api/health>; la réponse attendue contient `"status":"ok"`, `"relate":"connected"`, `"node_count":89` et `"relationship_count":195`.

Le script écoute sur toutes les interfaces (`0.0.0.0`) pour fonctionner derrière un proxy de démonstration. Pour un lancement strictement local, utilisez `CIVILGRAPH_BIND_HOST=127.0.0.1 ./scripts/judge-quick-start.sh`.

Pour arrêter les services, appuyez sur `Ctrl+C` dans le terminal du script.

## Déploiement public permanent

Le dépôt contient aussi une configuration Render prête à l’emploi (`Dockerfile`, `deploy/render-entrypoint.sh` et `render.yaml`). Elle compile le frontend React, installe Relate, démarre le store local et fait servir le frontend compilé par FastAPI sur la même URL HTTPS. Le port Relate `7474` reste interne au conteneur.

Dans Render, choisissez **New > Blueprint**, connectez le dépôt GitHub et sélectionnez `render.yaml`. Le Blueprint utilise le plan gratuit pour cette démo en lecture seule. Ce plan peut mettre le service en veille après une période sans trafic et son système de fichiers est temporaire; le store versionné est donc recréé à partir du dépôt au redémarrage. Le health check est `/api/health`. Pour une disponibilité plus régulière, un moniteur HTTP gratuit peut visiter cette route toutes les 5 à 10 minutes, sans jamais modifier les données.

## Comptes du graphe

Le socle du projet a été rapporté comme comportant 53 nœuds. Le dépôt publie maintenant un seed de démonstration élargi et reproductible qui crée **89 nœuds et 195 relations** dans une base Relate neuve. Ce seed est distinct de la base de travail historique. Les associations causes-investigations et les notes sont synthétiques. Les liens de réparation portent des sources techniques et leurs contextes d’application.

Le jeu comprend 15 pathologies, 17 causes, 18 méthodes d’investigation, 17 solutions de réparation, neuf nœuds de sources, le projet et ses cinq modules, un nœud de jeu de données et six critères. Il contient 19 liens `POSSIBLE_TREATMENT`, 17 liens `DOCUMENTED_BY` et 102 notes `RATED_ON` fictives. Une pathologie sans option suffisamment documentée n’a pas de traitement attribué. Les sources, contextes et limites figurent dans le graphe et dans [`docs/REPARATIONS_DOCUMENTEES.md`](docs/REPARATIONS_DOCUMENTEES.md).

Le fichier [`data/civilgraph-demo.cypher`](data/civilgraph-demo.cypher) utilise `MERGE` pour que les imports répétés dans la même base ne créent pas de doublons. Pour reproduire les comptes indiqués, créez une base vide sous le chemin `data/civilgraph-demo-v3`.

## Installer Relate

CivilGraph utilise le CLI et le serveur HTTP de Relate. Installez une version de Relate depuis le [dépôt officiel](https://github.com/relatedb/relate). L’installateur télécharge et exécute un script; examinez-le avant de le lancer si vous souhaitez en vérifier le contenu.

Sous Linux ou macOS :

```bash
curl -fsSLo install-relate.sh https://relatedb.ai/install.sh
less install-relate.sh
sh install-relate.sh
relate --version
```

Sous Windows PowerShell :

```powershell
Invoke-WebRequest https://relatedb.ai/install.ps1 -OutFile install-relate.ps1
notepad .\install-relate.ps1
.\install-relate.ps1
relate --version
```

## Initialiser la base de démonstration

Utilisez un nouveau répertoire. Ne réutilisez pas une base contenant une version précédente du seed si vous voulez obtenir les comptes `89/195`.

Linux ou macOS, depuis la racine du dépôt :

```bash
relate --database ./data/civilgraph-demo-v3 -c "$(cat data/civilgraph-demo.cypher)"
```

Windows PowerShell :

```powershell
$seed = Get-Content -Raw .\data\civilgraph-demo.cypher
relate --database .\data\civilgraph-demo-v3 -c $seed
```

Les liens réparation-source indiquent le domaine décrit par le document, pas une prescription pour un ouvrage particulier. Les causes et investigations restent illustratives. Les notes du classement sont fictives et ne sont pas dérivées des sources techniques.

## Démarrer Relate, l’API et l’interface

Lancez le serveur Relate depuis la racine du dépôt et laissez ce terminal ouvert. Relate écoute sur le port HTTP `7474` et crée un fichier d’identification `data/civilgraph-demo-v3.auth-token`.

```bash
relate serve --database ./data/civilgraph-demo-v3 --http 7474
```

Dans un deuxième terminal, créez l’environnement Python et installez le backend. Python 3.12 est utilisé par la CI du dépôt.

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

Dans `.env`, adaptez `RELATE_AUTH_FILE` pour qu’il pointe vers le fichier de jeton créé par Relate. Gardez `.env` et le jeton sur votre machine.

```dotenv
RELATE_URL=http://127.0.0.1:7474
RELATE_NAMESPACE=neo4j
RELATE_AUTH_FILE=./data/civilgraph-demo-v3.auth-token
CIVILGRAPH_CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
```

Démarrez l’API depuis la racine du dépôt :

```bash
python -m uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8000
```

Dans un troisième terminal, démarrez l’interface :

```bash
cd frontend
npm ci
npm run dev
```

Ouvrez <http://127.0.0.1:5173>. Vérifiez la connexion à Relate sur <http://127.0.0.1:8000/api/health>. Avec le seed neuf, la réponse doit indiquer `"status":"ok"`, `"relate":"connected"`, `"node_count":89` et `"relationship_count":195`.

## Évaluation multicritère

L’écran **Évaluation multicritère** compare les solutions reliées à une pathologie, ou toutes les solutions du graphe. Il affiche les notes brutes, les contributions pondérées de chaque critère, le score sur 100 et un classement.

Chaque note est une valeur de démonstration de 1 à 5. Le calcul suppose que les écarts entre deux notes successives sont comparables. Les critères à maximiser sont normalisés par `(note − 1) / 4`; ceux à minimiser par `(5 − note) / 4`. CivilGraph normalise les poids saisis par leur somme, puis calcule la somme pondérée. Une option à laquelle il manque une note est écartée. Une somme de poids nulle suspend le calcul.

La plage de rang compare le classement de base à des scénarios où chaque poids varie séparément de ±10 points, puis est renormalisé. Cette sensibilité univariée aide à voir si le classement réagit aux préférences saisies; elle ne couvre pas toutes les combinaisons de poids possibles. Les poids, critères et notes doivent être adaptés au projet et validés avant toute utilisation réelle. Les résultats sont une aide exploratoire, pas un avis d’ingénieur ni une recommandation de réparation.

La méthode et ses limites sont décrites dans [`docs/MULTICRITERIA_METHOD.md`](docs/MULTICRITERIA_METHOD.md). Les sources de conception incluent le [guide MCDA de l’Analysis Function du gouvernement britannique](https://analysisfunction.civilservice.gov.uk/policy-store/an-introductory-guide-to-mcda/), une [étude de méthodes de réparation de talus](https://doi.org/10.1080/10286608.2021.1923699), une [comparaison de méthodes de priorisation de réhabilitation](https://www.mdpi.com/2073-4441/9/2/68) et une [revue de la maintenance des bâtiments](https://www.mdpi.com/2075-5309/15/18/3258).

## Vérifications automatisées

Depuis la racine du dépôt, exécutez les tests backend :

```bash
python -m pip install -r requirements.txt
PYTHONPATH=backend python -m unittest discover -s backend/tests -v
```

Dans `frontend`, compilez, testez et vérifiez le lint :

```bash
npm ci
npm run build
npm test
npm run lint
```

## API

- `GET /api/health` renvoie l’état du backend, la connexion Relate et les comptes du graphe.
- `GET /api/knowledge/graph` renvoie les nœuds, les relations, leurs métadonnées publiques et les indicateurs de troncature. Pour `RATED_ON`, l’API expose la note numérique `score`.
- `GET /api/pathologies` renvoie les pathologies et leurs relations de connaissance.
- `GET /api/pathologies/{pathology_name}` renvoie le détail d’une pathologie.
- `/docs` ouvre la documentation interactive FastAPI.

## Sécurité et portée des données

Le backend n’expose pas de route d’exécution Cypher libre. Ses requêtes sont définies dans le code et les routes applicatives sont en lecture seule. Ne publiez jamais le fichier `.env` ni un fichier `*.auth-token`. Les données du seed servent à explorer les fonctions de l’application; elles ne forment pas un référentiel technique validé.

## Explorateur du graphe

L’explorateur propose un layout déterministe par communautés, la recherche avec voisinage direct, le plus court chemin orienté, un inspecteur contextuel et des filtres par famille. L’interface lit les données reçues de l’API et ne modifie pas la base Relate.

## Déclaration d’utilisation de l’IA

La déclaration complète, en anglais et prête à coller sur Devpost, se trouve dans [`docs/DEVPOST_AI_DISCLOSURE.md`](docs/DEVPOST_AI_DISCLOSURE.md). Elle couvre les contributions de ChatGPT et Manus, la génération du seed et l’absence d’appel à un modèle d’IA dans l’application à l’exécution.
