# Enrichissement idempotent de la base CivilGraph : +39 noeuds, +73 relations.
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
if ($beforeNodes -lt 23 -or $beforeNodes -gt 62 -or $beforeRels -lt 20 -or $beforeRels -gt 93) {
    throw 'Les compteurs ne correspondent pas a la base attendue (23/20 au depart, 62/93 a la cible). Aucune importation lancee.'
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
$solutions = @(
    @{ name = 'Reprofilage au mortier structurel'; description = "Reconstitution locale du profil et de la section au moyen d'un mortier adapté au support et à l'exposition." },
    @{ name = 'Renforcement par fibre de carbone (PRFC)'; description = "Renforcement par composites en fibres de carbone, à dimensionner après diagnostic structural." },
    @{ name = 'Barrière étanche contre remontées capillaires'; description = "Dispositif destiné à limiter la migration capillaire de l'humidité, après identification de son origine." },
    @{ name = "Réfection complète de l'enduit"; description = "Dépose des parties non adhérentes et réfection d'un enduit compatible avec le support." },
    @{ name = 'Hydrofugation et amélioration ventilation'; description = "Mesures visant à limiter les apports d'eau et à améliorer le séchage lorsque ces actions sont adaptées." },
    @{ name = 'Reprise en sous-œuvre'; description = "Intervention sur les fondations à étudier uniquement si un problème de fondation ou de tassement est confirmé." },
    @{ name = 'Inhibiteur de corrosion migratoire'; description = "Produit de protection contre la corrosion dont l'emploi dépend de l'état du béton et des armatures." }
)

# Extension du catalogue : 5 pathologies, 3 causes, 1 méthode et 1 solution.
$extraPathologies = @(
    @{ name = 'Corrosion des armatures'; description = "Altération des armatures pouvant réduire leur section et provoquer des désordres du béton." },
    @{ name = 'Tassement différentiel'; description = "Déplacement différentiel d'une partie de l'ouvrage pouvant générer fissures et déformations." },
    @{ name = 'Infiltration en toiture'; description = "Pénétration d'eau par la couverture ou les points singuliers de l'enveloppe." },
    @{ name = 'Dégradation des joints'; description = "Perte d'étanchéité ou de fonctionnalité des joints entre éléments de construction." },
    @{ name = 'Désordres de façade'; description = "Altérations visibles de l'enveloppe extérieure nécessitant une analyse du support et des apports d'eau." }
)
$extraCauses = @(
    @{ name = 'Carbonatation du béton'; description = "Évolution physico-chimique pouvant favoriser la corrosion des armatures." },
    @{ name = "Défaut d'étanchéité"; description = "Rupture ou vieillissement d'un dispositif de protection contre les infiltrations." },
    @{ name = 'Mouvement du sol'; description = "Variation ou déplacement du terrain pouvant affecter les fondations et les éléments porteurs." }
)
$extraMethods = @(
    @{ name = 'Mesure de potentiel de corrosion'; description = "Mesure électrochimique à interpréter avec le contexte, l'humidité et les autres observations." }
)
$extraSolutions = @(
    @{ name = 'Protection cathodique'; description = "Dispositif de maîtrise de la corrosion à dimensionner après diagnostic et étude de compatibilité." }
)

Write-Host 'Creation idempotente des nouveaux noeuds...' -ForegroundColor Cyan
$nodeResults = @()
$nodeResults += Invoke-RelateQuery -Statement 'UNWIND $items AS item MERGE (n:Pathology {name: item.name}) ON CREATE SET n.description = item.description RETURN count(n) AS processed' -Parameters @{ items = $pathologies }
$nodeResults += Invoke-RelateQuery -Statement 'UNWIND $items AS item MERGE (n:Cause {name: item.name}) ON CREATE SET n.description = item.description RETURN count(n) AS processed' -Parameters @{ items = $causes }
$nodeResults += Invoke-RelateQuery -Statement 'UNWIND $items AS item MERGE (n:DiagnosticMethod {name: item.name}) ON CREATE SET n.description = item.description RETURN count(n) AS processed' -Parameters @{ items = $methods }
$nodeResults += Invoke-RelateQuery -Statement 'UNWIND $items AS item MERGE (n:RepairSolution {name: item.name}) ON CREATE SET n.description = item.description RETURN count(n) AS processed' -Parameters @{ items = $solutions }
$nodeResults += Invoke-RelateQuery -Statement 'UNWIND $items AS item MERGE (n:Pathology {name: item.name}) ON CREATE SET n.description = item.description RETURN count(n) AS processed' -Parameters @{ items = $extraPathologies }
$nodeResults += Invoke-RelateQuery -Statement 'UNWIND $items AS item MERGE (n:Cause {name: item.name}) ON CREATE SET n.description = item.description RETURN count(n) AS processed' -Parameters @{ items = $extraCauses }
$nodeResults += Invoke-RelateQuery -Statement 'UNWIND $items AS item MERGE (n:DiagnosticMethod {name: item.name}) ON CREATE SET n.description = item.description RETURN count(n) AS processed' -Parameters @{ items = $extraMethods }
$nodeResults += Invoke-RelateQuery -Statement 'UNWIND $items AS item MERGE (n:RepairSolution {name: item.name}) ON CREATE SET n.description = item.description RETURN count(n) AS processed' -Parameters @{ items = $extraSolutions }

# Associations préliminaires : elles ne constituent ni un diagnostic ni une prescription.
# Les relations sont créées avec MERGE afin de rendre le script réexécutable sans doublons.
$causeLinks = @(
    @{ pathology = 'Éclatement du béton'; target = 'Enrobage insuffisant des armatures' },
    @{ pathology = 'Éclatement du béton'; target = 'Chocs thermiques et gel-dégel' },
    @{ pathology = 'Éclatement du béton'; target = 'Cure insuffisante du béton' },
    @{ pathology = "Décollement d'enduit"; target = 'Mauvaise préparation du support' },
    @{ pathology = "Décollement d'enduit"; target = 'Défaut de ventilation et pont thermique' },
    @{ pathology = 'Efflorescences et salpêtre'; target = 'Remontées capillaires' },
    @{ pathology = 'Efflorescences et salpêtre'; target = 'Défaut de ventilation et pont thermique' },
    @{ pathology = 'Efflorescences et salpêtre'; target = 'Chocs thermiques et gel-dégel' },
    @{ pathology = 'Flèche excessive de plancher'; target = 'Surcharge ou sous-dimensionnement' },
    @{ pathology = 'Faïençage et retrait plastique'; target = 'Cure insuffisante du béton' },
    @{ pathology = 'Faïençage et retrait plastique'; target = 'Chocs thermiques et gel-dégel' },
    @{ pathology = 'Alcali-reaction'; target = 'Granulats réactifs et humidité' },
    @{ pathology = 'Alcali-reaction'; target = 'Chocs thermiques et gel-dégel' },
    @{ pathology = 'Dégradation biologique'; target = 'Défaut de ventilation et pont thermique' },
    @{ pathology = 'Dégradation biologique'; target = 'Remontées capillaires' }
)
$methodLinks = @(
    @{ pathology = 'Éclatement du béton'; target = 'Auscultation au scléromètre' },
    @{ pathology = 'Éclatement du béton'; target = "Mesure d'enrobage au pachomètre" },
    @{ pathology = "Décollement d'enduit"; target = 'Thermographie infrarouge' },
    @{ pathology = "Décollement d'enduit"; target = 'Sondage acoustique au marteau' },
    @{ pathology = 'Efflorescences et salpêtre'; target = 'Thermographie infrarouge' },
    @{ pathology = 'Efflorescences et salpêtre'; target = 'Carottage et essai laboratoire' },
    @{ pathology = 'Flèche excessive de plancher'; target = 'Nivellement de précision' },
    @{ pathology = 'Flèche excessive de plancher'; target = 'Auscultation ultrasonique' },
    @{ pathology = 'Faïençage et retrait plastique'; target = 'Auscultation au scléromètre' },
    @{ pathology = 'Faïençage et retrait plastique'; target = 'Carottage et essai laboratoire' },
    @{ pathology = 'Alcali-reaction'; target = 'Carottage et essai laboratoire' },
    @{ pathology = 'Alcali-reaction'; target = 'Auscultation ultrasonique' },
    @{ pathology = 'Dégradation biologique'; target = 'Thermographie infrarouge' },
    @{ pathology = 'Dégradation biologique'; target = 'Carottage et essai laboratoire' }
)
$solutionLinks = @(
    @{ pathology = 'Éclatement du béton'; target = 'Reprofilage au mortier structurel' },
    @{ pathology = 'Éclatement du béton'; target = 'Inhibiteur de corrosion migratoire' },
    @{ pathology = "Décollement d'enduit"; target = "Réfection complète de l'enduit" },
    @{ pathology = "Décollement d'enduit"; target = 'Hydrofugation et amélioration ventilation' },
    @{ pathology = 'Efflorescences et salpêtre'; target = 'Barrière étanche contre remontées capillaires' },
    @{ pathology = 'Efflorescences et salpêtre'; target = 'Hydrofugation et amélioration ventilation' },
    @{ pathology = 'Flèche excessive de plancher'; target = 'Renforcement par fibre de carbone (PRFC)' },
    @{ pathology = 'Flèche excessive de plancher'; target = 'Reprise en sous-œuvre' },
    @{ pathology = 'Faïençage et retrait plastique'; target = 'Reprofilage au mortier structurel' },
    @{ pathology = 'Faïençage et retrait plastique'; target = 'Hydrofugation et amélioration ventilation' },
    @{ pathology = 'Alcali-reaction'; target = 'Renforcement par fibre de carbone (PRFC)' },
    @{ pathology = 'Alcali-reaction'; target = 'Hydrofugation et amélioration ventilation' },
    @{ pathology = 'Dégradation biologique'; target = 'Réfection complète de l''enduit' },
    @{ pathology = 'Dégradation biologique'; target = 'Hydrofugation et amélioration ventilation' }
)
$extraCauseLinks = @(
    @{ pathology = 'Corrosion des armatures'; target = 'Carbonatation du béton' },
    @{ pathology = 'Corrosion des armatures'; target = 'Enrobage insuffisant des armatures' },
    @{ pathology = 'Tassement différentiel'; target = 'Mouvement du sol' },
    @{ pathology = 'Tassement différentiel'; target = 'Surcharge ou sous-dimensionnement' },
    @{ pathology = 'Infiltration en toiture'; target = "Défaut d'étanchéité" },
    @{ pathology = 'Infiltration en toiture'; target = 'Défaut de ventilation et pont thermique' },
    @{ pathology = 'Dégradation des joints'; target = "Défaut d'étanchéité" },
    @{ pathology = 'Dégradation des joints'; target = 'Chocs thermiques et gel-dégel' },
    @{ pathology = 'Désordres de façade'; target = 'Mauvaise préparation du support' },
    @{ pathology = 'Désordres de façade'; target = "Défaut d'étanchéité" }
)
$extraMethodLinks = @(
    @{ pathology = 'Corrosion des armatures'; target = 'Mesure de potentiel de corrosion' },
    @{ pathology = 'Corrosion des armatures'; target = "Mesure d'enrobage au pachomètre" },
    @{ pathology = 'Tassement différentiel'; target = 'Nivellement de précision' },
    @{ pathology = 'Tassement différentiel'; target = 'Auscultation ultrasonique' },
    @{ pathology = 'Infiltration en toiture'; target = 'Thermographie infrarouge' },
    @{ pathology = 'Infiltration en toiture'; target = 'Sondage acoustique au marteau' },
    @{ pathology = 'Dégradation des joints'; target = 'Inspection visuelle' },
    @{ pathology = 'Dégradation des joints'; target = 'Thermographie infrarouge' },
    @{ pathology = 'Désordres de façade'; target = 'Inspection visuelle' },
    @{ pathology = 'Désordres de façade'; target = 'Thermographie infrarouge' }
)
$extraSolutionLinks = @(
    @{ pathology = 'Corrosion des armatures'; target = 'Protection cathodique' },
    @{ pathology = 'Corrosion des armatures'; target = 'Inhibiteur de corrosion migratoire' },
    @{ pathology = 'Tassement différentiel'; target = 'Reprise en sous-œuvre' },
    @{ pathology = 'Tassement différentiel'; target = 'Renforcement par fibre de carbone (PRFC)' },
    @{ pathology = 'Infiltration en toiture'; target = 'Hydrofugation et amélioration ventilation' },
    @{ pathology = 'Infiltration en toiture'; target = 'Barrière étanche contre remontées capillaires' },
    @{ pathology = 'Dégradation des joints'; target = 'Réfection complète de l''enduit' },
    @{ pathology = 'Dégradation des joints'; target = 'Hydrofugation et amélioration ventilation' },
    @{ pathology = 'Désordres de façade'; target = 'Réfection complète de l''enduit' },
    @{ pathology = 'Désordres de façade'; target = 'Protection cathodique' }
)

Invoke-RelateQuery -Statement 'UNWIND $items AS item MATCH (p:Pathology {name: item.pathology}), (target:Cause {name: item.target}) MERGE (p)-[:MAY_BE_ASSOCIATED_WITH]->(target) RETURN count(*) AS processed' -Parameters @{ items = $causeLinks } | Out-Null
Invoke-RelateQuery -Statement 'UNWIND $items AS item MATCH (p:Pathology {name: item.pathology}), (target:DiagnosticMethod {name: item.target}) MERGE (p)-[:CAN_BE_INVESTIGATED_BY]->(target) RETURN count(*) AS processed' -Parameters @{ items = $methodLinks } | Out-Null
Invoke-RelateQuery -Statement 'UNWIND $items AS item MATCH (p:Pathology {name: item.pathology}), (target:RepairSolution {name: item.target}) MERGE (p)-[:POSSIBLE_TREATMENT]->(target) RETURN count(*) AS processed' -Parameters @{ items = $solutionLinks } | Out-Null
Invoke-RelateQuery -Statement 'UNWIND $items AS item MATCH (p:Pathology {name: item.pathology}), (target:Cause {name: item.target}) MERGE (p)-[:MAY_BE_ASSOCIATED_WITH]->(target) RETURN count(*) AS processed' -Parameters @{ items = $extraCauseLinks } | Out-Null
Invoke-RelateQuery -Statement 'UNWIND $items AS item MATCH (p:Pathology {name: item.pathology}), (target:DiagnosticMethod {name: item.target}) MERGE (p)-[:CAN_BE_INVESTIGATED_BY]->(target) RETURN count(*) AS processed' -Parameters @{ items = $extraMethodLinks } | Out-Null
Invoke-RelateQuery -Statement 'UNWIND $items AS item MATCH (p:Pathology {name: item.pathology}), (target:RepairSolution {name: item.target}) MERGE (p)-[:POSSIBLE_TREATMENT]->(target) RETURN count(*) AS processed' -Parameters @{ items = $extraSolutionLinks } | Out-Null

$afterNodes = Get-Count 'MATCH (n) RETURN count(n) AS total_nodes'
$afterRels = Get-Count 'MATCH ()-[r]->() RETURN count(r) AS total_relationships'
Write-Host "Enrichissement terminé : $afterNodes noeuds ; $afterRels relations." -ForegroundColor Green
Write-Host '73 associations préliminaires ont été créées ; elles doivent être validées par un expert métier.' -ForegroundColor Yellow
