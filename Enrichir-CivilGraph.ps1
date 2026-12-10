# Enrichissement idempotent de la base CivilGraph : +29 noeuds, +43 relations.
# A executer depuis C:\dev\civilgraph avec Relate demarre en mode ecriture.
$ErrorActionPreference = 'Stop'
$ProjectRoot = 'C:\dev\civilgraph'
$AuthFile = Join-Path $ProjectRoot 'database.auth-token'
$BackupPath = Join-Path $ProjectRoot 'backups\civilgraph-before-enrichment-20261210.rl'
$Uri = 'http://127.0.0.1:7474/db/neo4j/query/v2'

if (-not (Test-Path $AuthFile)) { throw "Fichier d'authentification introuvable : $AuthFile" }
if (-not (Test-Path $BackupPath)) {
    throw "Sauvegarde introuvable : $BackupPath. Verifie la copie de securite avant de continuer."
}
$tcp = Test-NetConnection 127.0.0.1 -Port 7474 -WarningAction SilentlyContinue
if (-not $tcp.TcpTestSucceeded) { throw 'Relate ne repond pas sur le port 7474. Demarre le serveur avant de lancer ce script.' }

$credential = (Get-Content -LiteralPath $AuthFile -Raw).Trim()
$basic = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($credential))
$headers = @{ Authorization = "Basic $basic" }

function Invoke-RelateQuery {
    param(
        [Parameter(Mandatory=$true)][string]$Statement,
        [hashtable]$Parameters = @{}
    )
    $payload = @{ statement = $Statement; parameters = $Parameters } | ConvertTo-Json -Depth 100 -Compress
    $response = Invoke-RestMethod -Uri $Uri -Method Post -Headers $headers -ContentType 'application/json; charset=utf-8' -Body $payload
    if ($response.errors -and $response.errors.Count -gt 0) {
        throw ("Erreur Cypher Relate : " + ($response.errors | ConvertTo-Json -Depth 10 -Compress))
    }
    return $response
}

function Get-Count {
    param([string]$Statement)
    $result = Invoke-RelateQuery -Statement $Statement
    return [int]$result.data.values[0][0]
}

Write-Host 'Verification de la base avant enrichissement...' -ForegroundColor Cyan
$beforeNodes = Get-Count 'MATCH (n) RETURN count(n) AS total_nodes'
$beforeRels = Get-Count 'MATCH ()-[r]->() RETURN count(r) AS total_relationships'
Write-Host "Etat actuel : $beforeNodes noeuds ; $beforeRels relations."
if ($beforeNodes -lt 23 -or $beforeNodes -gt 52 -or $beforeRels -lt 20 -or $beforeRels -gt 63) {
    throw 'Les compteurs ne correspondent pas a la base attendue (23/20 au depart, 52/63 a la cible). Aucune importation lancee.'
}

# 7 nouvelles pathologies
$pathologies = @(
    @{ name = 'Éclatement du béton'; description = "Perte locale de matière ou détachement du béton, parfois avec armatures apparentes." },
    @{ name = "Décollement d'enduit"; description = "Perte d'adhérence de l'enduit par rapport à son support." },
    @{ name = 'Efflorescences et salpêtre'; description = "Dépôts de sels visibles à la surface des matériaux, souvent associés à des circulations d'humidité." },
    @{ name = 'Flèche excessive de plancher'; description = "Déformation d'un plancher qui peut dépasser les niveaux de service attendus et nécessite une vérification." },
    @{ name = 'Faïençage et retrait plastique'; description = "Réseau de fissures superficielles pouvant apparaître au jeune âge du béton." },
    @{ name = 'Alcali-reaction'; description = "Réaction expansive impliquant des granulats réactifs, les alcalins du béton et une humidité suffisante." },
    @{ name = 'Dégradation biologique'; description = "Altération de matériaux favorisée par des conditions locales d'humidité et le développement d'organismes." }
)

# 8 nouvelles causes
$causes = @(
    @{ name = 'Enrobage insuffisant des armatures'; description = "Epaisseur de béton de protection des armatures insuffisante." },
    @{ name = 'Remontées capillaires'; description = "Migration de l'humidité depuis le sol dans les matériaux poreux." },
    @{ name = 'Surcharge ou sous-dimensionnement'; description = "Actions appliquées supérieures aux hypothèses prévues ou capacité insuffisante de l'élément." },
    @{ name = 'Cure insuffisante du béton'; description = "Protection et maintien de l'humidité du béton frais insuffisants pendant sa prise et son durcissement." },
    @{ name = 'Défaut de ventilation et pont thermique'; description = "Conditions favorisant condensation et humidité persistante dans certaines zones." },
    @{ name = 'Mauvaise préparation du support'; description = "Préparation ou nettoyage insuffisant du support avant application de l'enduit." },
    @{ name = 'Granulats réactifs et humidité'; description = "Présence de granulats réactifs et d'une humidité suffisante pour permettre une réaction expansive." },
    @{ name = 'Chocs thermiques et gel-dégel'; description = "Variations thermiques ou cycles de gel et dégel susceptibles d'endommager les matériaux exposés." }
)

# 7 nouvelles méthodes d'investigation
$methods = @(
    @{ name = 'Auscultation au scléromètre'; description = "Essai indirect de dureté de surface du béton ; les résultats doivent être interprétés avec précaution." },
    @{ name = 'Auscultation ultrasonique'; description = "Mesure de propagation ultrasonique pour apprécier l'homogénéité et détecter certaines anomalies." },
    @{ name = 'Thermographie infrarouge'; description = "Imagerie thermique pour repérer des anomalies de température pouvant révéler humidité ou décollement." },
    @{ name = 'Sondage acoustique au marteau'; description = "Sondage de surface pour repérer des zones pouvant présenter un décollement ou une sonorité anormale." },
    @{ name = "Mesure d'enrobage au pachomètre"; description = "Repérage des armatures et estimation de leur profondeur d'enrobage." },
    @{ name = 'Carottage et essai laboratoire'; description = "Prélèvement de carottes pour essais et analyses en laboratoire adaptés à la question étudiée." },
    @{ name = 'Nivellement de précision'; description = "Mesure géométrique de niveaux pour suivre les déformations et variations d'altitude." }
)

# 7 nouvelles solutions
solutions = @(
    @{ name = 'Reprofilage au mortier structurel'; description = "Reconstitution locale du profil et de la section au moyen d'un mortier adapté au support et à l'exposition." },
    @{ name = 'Renforcement par fibre de carbone (PRFC)'; description = "Renforcement par composites en fibres de carbone, à dimensionner après diagnostic structural." },
    @{ name = 'Barrière étanche contre remontées capillaires'; description = "Dispositif destiné à limiter la migration capillaire de l'humidité, après identification de son origine." },
    @{ name = "Réfection complète de l'enduit"; description = "Dépose des parties non adhérentes et réfection d'un enduit compatible avec le support." },
    @{ name = 'Hydrofugation et amélioration ventilation'; description = "Mesures visant à limiter les apports d'eau et à améliorer le séchage lorsque ces actions sont adaptées." },
    @{ name = 'Reprise en sous-œuvre'; description = "Intervention sur les fondations à étudier uniquement si un problème de fondation ou de tassement est confirmé." },
    @{ name = 'Inhibiteur de corrosion migratoire'; description = "Produit de protection contre la corrosion dont l'emploi dépend de l'état du béton et des armatures." }
)

Write-Host 'Creation idempotente des nouveaux noeuds...' -ForegroundColor Cyan
$nodeResults = @()
$nodeResults += Invoke-RelateQuery -Statement 'UNWIND $items AS item MERGE (n:Pathology {name: item.name}) ON CREATE SET n.description = item.description RETURN count(n) AS processed' -Parameters @{ items = $pathologies }
$nodeResults += Invoke-RelateQuery -Statement 'UNWIND $items AS item MERGE (n:Cause {name: item.name}) ON CREATE SET n.description = item.description RETURN count(n) AS processed' -Parameters @{ items = $causes }
$nodeResults += Invoke-RelateQuery -Statement 'UNWIND $items AS item MERGE (n:DiagnosticMethod {name: item.name}) ON CREATE SET n.description = item.description RETURN count(n) AS processed' -Parameters @{ items = $methods }
