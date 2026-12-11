# Réparations documentées dans CivilGraph

Le graphe relie les pathologies à des options de réparation uniquement lorsque des documents techniques accessibles étayent la méthode dans un contexte défini. Douze des quinze pathologies du seed disposent d’au moins une option dans ce périmètre documentaire. Pour les trois autres, aucune réparation n’est attribuée plutôt que d’inventer une solution à partir du seul nom du désordre.

Les liens `POSSIBLE_TREATMENT` portent le contexte d’application, la limite principale et la citation. Chaque solution est aussi reliée à un nœud `EvidenceSource` par `DOCUMENTED_BY`. Les causes et méthodes d’investigation du seed restent illustratives. Les 102 notes multicritères sont fictives et ne sont pas dérivées des sources ci-dessous.

| Pathologie | Option reliée dans le graphe | Portée documentée et limite |
|---|---|---|
| Fissuration | Injection époxy | Seulement pour une fissure non mobile dans du béton de pont en zone d’embruns ou sous l’eau. La méthode ne s’applique pas aux fissures mobiles et ne renforce pas le béton d’origine. [1] |
| Infiltration d’eau | Réparation du système pluvial défaillant | Pour un bâtiment où l’inspection rattache l’entrée d’eau à une gouttière, une descente ou un système d’évacuation défectueux ou inadéquat. La cause doit être établie avant intervention. [2] |
| Corrosion des armatures | Réparation locale du béton autour des armatures | Le guide du Bureau of Reclamation décrit la dépose du béton altéré, la préparation de l’acier et du support, puis la réparation. Le choix dépend de la cause, des chlorures et de l’état de la barre. [3] |
| Éclatement du béton | Réparation d’épaufrure d’un élément de pont | Pour les membres de pont en béton, TxDOT classe le dommage selon sa profondeur, sa surface, sa cause et les armatures exposées avant de choisir matériau et méthode. [4] |
| Affaissement local | Réparation pleine profondeur, patch partiel ou micro-rabotage | Ces options du manuel WSDOT concernent des dépressions localisées de chaussée. Le choix dépend de la cause; un tassement sérieux peut exiger la réparation du sol support avant le patch. [5] |
| Humidité en pied de mur | Réparation du système pluvial ou drainant défaillant | Option limitée au cas où l’investigation relie l’humidité à ce système. La seule localisation au pied d’un mur ne démontre pas une remontée capillaire; une investigation adaptée est requise pour les bâtiments traditionnels. [2] [12] |
| Déformation de poutre | Platine acier locale ou flitching | Le guide décrit ces renforcements pour des poutres maîtresses de planchers anciens en bois. Le flitching stabilise une poutre affaissée, sans la redresser. [6] |
| Nids de gravier | Dépose du béton défectueux et réparation adaptée | Pour les vides dus au nid-de-gravier dans un élément de pont en béton, TxDOT demande d’examiner l’étendue du défaut, d’enlever le matériau défectueux, puis de catégoriser le dommage et de choisir une méthode adaptée. Les torons de précontrainte ne doivent pas être traités sans accord de l’ingénieur. [4] |
| Décollement de revêtement | Aucune option attribuée | Le terme ne précise ni le support ni le type de revêtement. Les documents consultés ne justifient pas un traitement commun au décollement de peinture, d’un enduit, d’une couche de chaussée ou d’un coating béton. |
| Désagrégation de surface | Réparation partielle | La FHWA documente cette méthode pour des épaufrures et popouts localisés de chaussées en béton PCC, avec vérification de la profondeur. Cette portée ne s’étend pas à toute désagrégation de surface. [7] |
| Fissures en escalier | Aucune réparation attribuée | Le motif seul ne permet pas de choisir une reprise en sous-œuvre, un rejointoiement ou une injection. Historic England recommande une inspection par un ingénieur connaissant les bâtiments anciens si un mouvement continu est suspecté. [10] |
| Décollement d’enduit | Réancrage ou reprise localisée à la chaux | Pour un enduit ou plâtre traditionnel à la chaux décollé après mouillage dans un bâtiment historique, Historic England décrit le réancrage par résines et vis, ou une reprise locale avec un matériau compatible. [9] |
| Efflorescences | Brossage, aspiration, rinçage ou mortier de chaux sacrificiel | Historic England indique que les dépôts visibles sur les murs peuvent être brossés, aspirés ou lavés. Après eau de mer, la maçonnerie tendre peut être rincée à l’eau douce puis séchée lentement. Pour certains pavages historiques touchés par migration de sels, des joints de chaux perméables et sacrificiels peuvent être refaits. [8] |
| Flèche excessive de plancher | Flitching ou poteaux de soutien | Pour un plancher ancien en bois, le flitching peut stabiliser une poutre maîtresse affaissée sans redresser le plancher. Le guide présente les poteaux comme une solution lourde de dernier recours. [6] |
| Faïençage de surface | Aucune réparation attribuée | La fiche NRMCA décrit un faïençage superficiel du béton, souvent peu profond, mais ne prescrit pas de méthode curative. Le graphe ne lui associe donc pas de réparation inventée. [11] |

## Références

[1]: https://www.fhwa.dot.gov/bridge/nbis/pubs/nhi23029.pdf "Underwater Bridge Repair, Rehabilitation, and Countermeasures"
[2]: https://historicengland.org.uk/advice/technical-advice/retrofit-and-energy-efficiency-in-historic-buildings/resilient-rainwater-systems/inspection-maintenance-and-repair-of-rainwater-systems/ "Inspection, Maintenance and Repair of Rainwater Systems"
[3]: https://www.usbr.gov/tsc/techreferences/mands/mands-pdfs/Guide2ConcreteRepair2015_Final.pdf "Guide to Concrete Repair"
[4]: https://www.txdot.gov/content/dam/txdotoms/brg/crm/crm.pdf "Concrete Repair Manual"
[5]: https://wsdot.wa.gov/publications/manuals/fulltext/m51-01/chapter3.pdf "Maintenance Manual M 51-01 Chapter 3: Pavement Patching and Repair"
[6]: https://www.newforestnpa.gov.uk/wp-content/uploads/2018/03/HistoricBuildings_Flooring_00142.pdf "Flooring in Historic Buildings"
[7]: https://www.fhwa.dot.gov/pavement/concrete/repair02.cfm "Selection of Candidate Projects: Partial-Depth Repairs"
[8]: https://historicengland.org.uk/advice/technical-advice/flooding-and-historic-buildings/repair-and-emergency-works/decontamination/ "Flooding and Historic Buildings: Decontamination"
[9]: https://historicengland.org.uk/advice/technical-advice/flooding-and-historic-buildings/repair-and-emergency-works/repair/ "Flooding and Historic Buildings: Repair"
[10]: https://historicengland.org.uk/advice/your-home/maintain-repair/structural-movement/ "Structural Movement"
[11]: https://www.nrmca.org/wp-content/uploads/2021/01/03pr.pdf "CIP 3: Crazing Concrete Surfaces"
[12]: https://historicengland.org.uk/content/docs/advice/joint-position-statement-investigation-moisture-traditional-buildings "Investigation of Moisture and Its Effects on Traditional Buildings"
