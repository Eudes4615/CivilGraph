// CivilGraph demo seed: 23 nodes and 20 relationships.
// All links are illustrative associations, not confirmed diagnoses or repair advice.

MERGE (n:Pathology {name: 'Fissures diagonales'}) SET
  n.description = 'Fissures inclinées observées sur un élément ou une paroi ; leur origine dépend du contexte.';
MERGE (n:Pathology {name: 'Nids de gravier'}) SET
  n.description = 'Zones localement poreuses ou mal compactées dans le béton.';
MERGE (n:Pathology {name: 'Désagrégation de surface'}) SET
  n.description = 'Perte progressive de matière en surface, à caractériser selon le matériau et l’exposition.';
MERGE (n:Pathology {name: 'Humidité en pied de mur'}) SET
  n.description = 'Traces d’humidité observées près du bas d’un mur.';
MERGE (n:Pathology {name: 'Affaissement local'}) SET
  n.description = 'Déformation ou baisse de niveau localisée à mesurer et à contextualiser.';
MERGE (n:Pathology {name: 'Fissuration de dallage'}) SET
  n.description = 'Fissures visibles sur un dallage ; leur activité et leur cause restent à établir.';
MERGE (n:Pathology {name: 'Déformation de poutre'}) SET
  n.description = 'Déformation perceptible d’une poutre nécessitant des mesures et une analyse structurelle.';
MERGE (n:Pathology {name: 'Décollement de revêtement'}) SET
  n.description = 'Perte d’adhérence d’un revêtement par rapport à son support.';

MERGE (n:Cause {name: 'Retrait du béton'}) SET
  n.description = 'Variation dimensionnelle du béton pouvant contribuer à certaines fissures.';
MERGE (n:Cause {name: 'Compactage insuffisant'}) SET
  n.description = 'Mise en place ou compactage insuffisant du béton frais.';
MERGE (n:Cause {name: 'Exposition répétée à l’eau'}) SET
  n.description = 'Apports d’eau répétés susceptibles d’altérer certains matériaux.';
MERGE (n:Cause {name: 'Drainage insuffisant'}) SET
  n.description = 'Évacuation de l’eau insuffisante autour ou sous un ouvrage.';
MERGE (n:Cause {name: 'Déformation du support'}) SET
  n.description = 'Mouvement ou déformation du support à vérifier par des mesures.';

MERGE (n:DiagnosticMethod {name: 'Inspection visuelle'}) SET
  n.description = 'Repérage et description des signes visibles ; ne remplace pas les investigations adaptées.';
MERGE (n:DiagnosticMethod {name: 'Cartographie des fissures'}) SET
  n.description = 'Relevé de la position, de l’orientation et de l’évolution des fissures.';
MERGE (n:DiagnosticMethod {name: 'Mesure d’humidité'}) SET
  n.description = 'Mesure comparative de l’humidité avec une méthode adaptée au matériau.';
MERGE (n:DiagnosticMethod {name: 'Nivellement de précision'}) SET
  n.description = 'Mesure de niveaux pour suivre les déplacements et déformations.';
MERGE (n:DiagnosticMethod {name: 'Sondage au marteau'}) SET
  n.description = 'Sondage de surface pour repérer des zones pouvant présenter un décollement.';

MERGE (n:RepairSolution {name: 'Réparation locale du béton'}) SET
  n.description = 'Réparation à définir après caractérisation du support et de l’étendue du désordre.';
MERGE (n:RepairSolution {name: 'Amélioration du drainage'}) SET
  n.description = 'Aménagement à étudier pour mieux évacuer l’eau lorsque le diagnostic le justifie.';
MERGE (n:RepairSolution {name: 'Renforcement à étudier'}) SET
  n.description = 'Piste à dimensionner par un professionnel après vérification structurelle.';
MERGE (n:RepairSolution {name: 'Réfection du revêtement'}) SET
  n.description = 'Réfection à envisager après recherche de la cause de la perte d’adhérence.';
MERGE (n:RepairSolution {name: 'Suivi instrumenté'}) SET
  n.description = 'Suivi de l’évolution par des mesures adaptées à l’ouvrage.';

MATCH (p:Pathology {name: 'Fissures diagonales'}), (c:Cause {name: 'Retrait du béton'})
MERGE (p)-[:MAY_BE_ASSOCIATED_WITH]->(c);
MATCH (p:Pathology {name: 'Fissures diagonales'}), (m:DiagnosticMethod {name: 'Cartographie des fissures'})
MERGE (p)-[:CAN_BE_INVESTIGATED_BY]->(m);
MATCH (p:Pathology {name: 'Fissures diagonales'}), (r:RepairSolution {name: 'Suivi instrumenté'})
MERGE (p)-[:POSSIBLE_TREATMENT]->(r);

MATCH (p:Pathology {name: 'Nids de gravier'}), (c:Cause {name: 'Compactage insuffisant'})
MERGE (p)-[:MAY_BE_ASSOCIATED_WITH]->(c);
MATCH (p:Pathology {name: 'Nids de gravier'}), (m:DiagnosticMethod {name: 'Inspection visuelle'})
MERGE (p)-[:CAN_BE_INVESTIGATED_BY]->(m);
MATCH (p:Pathology {name: 'Nids de gravier'}), (r:RepairSolution {name: 'Réparation locale du béton'})
MERGE (p)-[:POSSIBLE_TREATMENT]->(r);

MATCH (p:Pathology {name: 'Désagrégation de surface'}), (c:Cause {name: 'Exposition répétée à l’eau'})
MERGE (p)-[:MAY_BE_ASSOCIATED_WITH]->(c);
MATCH (p:Pathology {name: 'Désagrégation de surface'}), (m:DiagnosticMethod {name: 'Inspection visuelle'})
MERGE (p)-[:CAN_BE_INVESTIGATED_BY]->(m);
MATCH (p:Pathology {name: 'Désagrégation de surface'}), (r:RepairSolution {name: 'Réparation locale du béton'})
MERGE (p)-[:POSSIBLE_TREATMENT]->(r);

MATCH (p:Pathology {name: 'Humidité en pied de mur'}), (c:Cause {name: 'Drainage insuffisant'})
MERGE (p)-[:MAY_BE_ASSOCIATED_WITH]->(c);
MATCH (p:Pathology {name: 'Humidité en pied de mur'}), (m:DiagnosticMethod {name: 'Mesure d’humidité'})
MERGE (p)-[:CAN_BE_INVESTIGATED_BY]->(m);
MATCH (p:Pathology {name: 'Humidité en pied de mur'}), (r:RepairSolution {name: 'Amélioration du drainage'})
MERGE (p)-[:POSSIBLE_TREATMENT]->(r);

MATCH (p:Pathology {name: 'Affaissement local'}), (c:Cause {name: 'Déformation du support'})
MERGE (p)-[:MAY_BE_ASSOCIATED_WITH]->(c);
MATCH (p:Pathology {name: 'Affaissement local'}), (m:DiagnosticMethod {name: 'Nivellement de précision'})
MERGE (p)-[:CAN_BE_INVESTIGATED_BY]->(m);
MATCH (p:Pathology {name: 'Affaissement local'}), (r:RepairSolution {name: 'Suivi instrumenté'})
MERGE (p)-[:POSSIBLE_TREATMENT]->(r);

MATCH (p:Pathology {name: 'Fissuration de dallage'}), (m:DiagnosticMethod {name: 'Cartographie des fissures'})
MERGE (p)-[:CAN_BE_INVESTIGATED_BY]->(m);

MATCH (p:Pathology {name: 'Déformation de poutre'}), (m:DiagnosticMethod {name: 'Nivellement de précision'})
MERGE (p)-[:CAN_BE_INVESTIGATED_BY]->(m);
MATCH (p:Pathology {name: 'Déformation de poutre'}), (r:RepairSolution {name: 'Renforcement à étudier'})
MERGE (p)-[:POSSIBLE_TREATMENT]->(r);

MATCH (p:Pathology {name: 'Décollement de revêtement'}), (m:DiagnosticMethod {name: 'Sondage au marteau'})
MERGE (p)-[:CAN_BE_INVESTIGATED_BY]->(m);
MATCH (p:Pathology {name: 'Décollement de revêtement'}), (r:RepairSolution {name: 'Réfection du revêtement'})
MERGE (p)-[:POSSIBLE_TREATMENT]->(r);
