# Évaluation multicritère dans CivilGraph

## Méthode retenue

CivilGraph utilise un modèle de somme pondérée (Weighted Sum Model) sur une échelle de notes de 1 à 5. Les six critères du seed sont l’efficacité technique, la sécurité, la durabilité, le coût relatif, la durée des travaux et l’impact environnemental. Les trois premiers sont des critères à maximiser. Le coût, la durée et l’impact sont à minimiser.

Pour une note brute `x` comprise entre 1 et 5, l’utilité normalisée vaut `(x − 1) / 4` pour un critère à maximiser et `(5 − x) / 4` pour un critère à minimiser. Cette transformation suppose que les écarts entre notes successives sont comparables. Les poids positifs sont normalisés par leur somme. Le score final est la somme des utilités pondérées, multipliée par 100. Une note manquante exclut l’option du classement. Si tous les poids valent zéro, le calcul est interrompu.

L’interface permet de modifier les poids, d’afficher les notes et les points apportés par chaque critère, et de filtrer les options selon les traitements liés à une pathologie. La colonne de stabilité donne le rang minimal et maximal observé après variation individuelle de chaque poids de ±10 points, puis renormalisation. Il s’agit d’une analyse de sensibilité univariée; elle n’explore pas simultanément toutes les combinaisons possibles.

## Pourquoi ce modèle

Le guide de l’Analysis Function du gouvernement britannique recommande de définir clairement les options, les critères, leurs échelles et les poids, puis de vérifier l’effet des hypothèses sur les classements. La somme pondérée est retenue ici pour rendre le calcul lisible dans un prototype et permettre au visiteur de modifier les préférences sans outil spécialisé.

Les études ne consacrent pas une méthode unique comme valable pour tous les cas. Une étude de réparation de talus combine des poids entropiques et TOPSIS avec des critères propres aux travaux routiers. Une comparaison de méthodes de priorisation de réhabilitation montre que les résultats peuvent varier avec la méthode et les poids. Une revue de la maintenance des bâtiments décrit des critères, méthodes et jugements d’experts dépendants du contexte. Les critères du prototype sont donc une structure d’exploration, pas une norme d’évaluation des ouvrages.

## Portée des données

Toutes les notes `RATED_ON` du seed CivilGraph sont des valeurs fictives écrites pour démontrer l’interface et le calcul. Elles ne proviennent ni d’un relevé de chantier ni d’une validation d’expert. Les liens entre pathologies et réparations renvoient à des documents techniques dans les contextes explicités; ils ne valident pas les notes multicritères. Les associations de causes et de méthodes d’investigation restent illustratives. Les résultats servent uniquement à explorer l’effet des préférences. Une évaluation réelle exige des critères adaptés au projet, des échelles définies avec les parties concernées et des performances validées par un professionnel compétent.

## Références

- UK Government Analysis Function, [*An introductory guide to MCDA*](https://analysisfunction.civilservice.gov.uk/policy-store/an-introductory-guide-to-mcda/).
- Anbari Moghadam et al. (2025), [*Synthesis of Multi-Criteria Decision-Making Applications in Facilities Management and Building Maintenance*](https://www.mdpi.com/2075-5309/15/18/3258), *Buildings*, 15(18), 3258.
- Adhikari et al. (2021), [*Early stage multi-criteria decision support system for recommending slope repair methods*](https://doi.org/10.1080/10286608.2021.1923699), *Civil Engineering and Environmental Systems*, 38(2), 127–144.
- Tscheikner-Gratl et al. (2017), [*Comparison of multi-criteria decision support methods for integrated rehabilitation prioritization*](https://www.mdpi.com/2073-4441/9/2/68), *Water*, 9(2), 68.
