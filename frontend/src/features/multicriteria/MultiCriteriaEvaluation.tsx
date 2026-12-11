import { useMemo, useState } from "react";
import { ArrowDownWideNarrow, ArrowUpWideNarrow, CircleAlert, RotateCcw, Scale } from "lucide-react";
import { evaluateAlternatives, type EvaluationAlternative, type EvaluationCriterion } from "./scoring";
import "./multicriteria.css";

type GraphNode = {
  id: string;
  type: string;
  name: string;
  description?: string;
  direction?: string;
  weight?: number;
  unit?: string;
};
type GraphRelation = { source: string; target: string; type: string; score?: number };
type GraphData = { nodes: GraphNode[]; relationships: GraphRelation[] };
type PathologyData = { name: string; possible_treatments: Array<{ name: string }> };

const SOURCES = [
  { label: "Guide MCDA du gouvernement britannique", href: "https://analysisfunction.civilservice.gov.uk/policy-store/an-introductory-guide-to-mcda/" },
  { label: "Réparation de talus : système multicritère (2021)", href: "https://doi.org/10.1080/10286608.2021.1923699" },
  { label: "Comparaison des méthodes de priorisation (2017)", href: "https://www.mdpi.com/2073-4441/9/2/68" },
  { label: "Revue MCDM en maintenance des bâtiments (2025)", href: "https://www.mdpi.com/2075-5309/15/18/3258" },
];

export default function MultiCriteriaEvaluation({
  graph,
  pathologies,
}: {
  graph: GraphData | null;
  pathologies: PathologyData[];
}) {
  const [weights, setWeights] = useState<Record<string, number>>({});
  const [selectedPathology, setSelectedPathology] = useState("");

  const criteria = useMemo<EvaluationCriterion[]>(() => (graph?.nodes ?? [])
    .filter((node) => node.type === "Criterion")
    .map((node) => ({
      id: node.id,
      name: node.name,
      description: node.description ?? "Critère de comparaison.",
      direction: node.direction === "cost" ? "cost" : "benefit",
      weight: Number.isFinite(node.weight) ? Number(node.weight) : 0,
      unit: node.unit ?? "note sur 5",
    })), [graph]);

  const allAlternatives = useMemo<EvaluationAlternative[]>(() => {
    const bySolution = new Map<string, EvaluationAlternative>();
    for (const node of graph?.nodes ?? []) {
      if (node.type === "RepairSolution") {
        bySolution.set(node.id, { id: node.id, name: node.name, description: node.description, scores: {} });
      }
    }
    for (const relation of graph?.relationships ?? []) {
      if (relation.type !== "RATED_ON" || !Number.isFinite(relation.score)) continue;
      const alternative = bySolution.get(relation.source);
      if (alternative) alternative.scores[relation.target] = Number(relation.score);
    }
    return [...bySolution.values()];
  }, [graph]);

  const options = useMemo(() => {
    if (!selectedPathology) return allAlternatives;
    const recommended = new Set(pathologies.find((item) => item.name === selectedPathology)
      ?.possible_treatments.map((item) => item.name) ?? []);
    return allAlternatives.filter((item) => recommended.has(item.name));
  }, [allAlternatives, pathologies, selectedPathology]);

  const completeOptions = useMemo(() => options.filter((alternative) =>
    criteria.length > 0 && criteria.every((criterion) => {
      const score = alternative.scores[criterion.id];
      return Number.isFinite(score) && score >= 1 && score <= 5;
    }),
  ),
  [options, criteria]);
  const weightsByCriterion = useMemo(() => Object.fromEntries(criteria.map((criterion) =>
    [criterion.id, weights[criterion.id] ?? criterion.weight])), [criteria, weights]);
  const totalWeight = Object.values(weightsByCriterion).reduce((sum, value) => sum + Math.max(0, value), 0);
  const ranked = useMemo(() => {
    try {
      return criteria.length > 0 && completeOptions.length > 0
        ? evaluateAlternatives(criteria, completeOptions, weightsByCriterion, 10)
        : [];
    } catch {
      return [];
    }
  }, [criteria, completeOptions, weightsByCriterion]);
  const best = ranked[0];
  const incompleteCount = options.length - completeOptions.length;

  const resetWeights = () => setWeights(Object.fromEntries(criteria.map((criterion) => [criterion.id, criterion.weight])));

  return (
    <>
      <header className="section-heading">
        <div>
          <div className="eyebrow">OUTIL D’AIDE À LA DÉCISION</div>
          <h1>Évaluation multicritère</h1>
          <p>Comparez les solutions envisageables selon des critères explicites et des pondérations modifiables.</p>
        </div>
        <span className="data-badge"><Scale size={15} /> Modèle de somme pondérée</span>
      </header>

      <div className="mce-notice" role="note">
        <CircleAlert size={18} />
        <div><strong>Démonstration, pas recommandation d’ingénierie</strong>
          <span>Les notes du seed sont fictives et servent uniquement à illustrer le calcul. Les sources techniques documentent des méthodes dans des contextes précis, mais ne justifient aucune note multicritère. Faites valider les critères et les performances par un professionnel du génie civil avant tout usage réel.</span>
        </div>
      </div>

      <div className="mce-controls-grid">
        <section className="content-card mce-card">
          <div className="mce-card-heading">
            <div><div className="eyebrow">PÉRIMÈTRE</div><h2>Solutions à comparer</h2></div>
            <span className="mce-count">{completeOptions.length} option(s)</span>
          </div>
          <label className="mce-field">
            <span>Filtrer par pathologie</span>
            <select value={selectedPathology} onChange={(event) => setSelectedPathology(event.target.value)}>
              <option value="">Toutes les solutions du graphe</option>
              {pathologies.map((item) => <option key={item.name} value={item.name}>{item.name}</option>)}
            </select>
          </label>
          <div className="mce-method-note">
            <strong>Calcul transparent</strong>
            <span>Chaque note est exprimée sur une échelle de 1 à 5, avec l’hypothèse que les écarts entre deux notes successives sont comparables. Les critères « bénéfice » sont maximisés et les critères « coût » sont inversés. Le score final est la somme des utilités normalisées pondérées, ramenée sur 100.</span>
          </div>
          {incompleteCount > 0 && <p className="mce-small-note">{incompleteCount} option(s) écartée(s) car une ou plusieurs notes sont absentes.</p>}
        </section>

        <section className="content-card mce-card">
          <div className="mce-card-heading">
            <div><div className="eyebrow">PRÉFÉRENCES</div><h2>Pondération des critères</h2></div>
            <button className="mce-reset" onClick={resetWeights} title="Rétablir les poids initiaux"><RotateCcw size={14} /> Réinitialiser</button>
          </div>
          <div className="mce-weight-total">Total saisi <strong>{totalWeight.toFixed(0)} points</strong><span>Les poids sont normalisés automatiquement pour le calcul.</span></div>
          {criteria.map((criterion) => (
            <label className="mce-criterion" key={criterion.id}>
              <span className="mce-criterion-copy"><strong>{criterion.name}</strong><small>{criterion.description}</small></span>
              <span className={`mce-direction ${criterion.direction}`}>{criterion.direction === "benefit" ? "À maximiser" : "À minimiser"}</span>
              <input aria-label={`Poids : ${criterion.name}`} type="range" min="0" max="100" step="1"
                value={weightsByCriterion[criterion.id] ?? 0}
                onChange={(event) => setWeights((current) => ({ ...current, [criterion.id]: Number(event.target.value) }))} />
              <input className="mce-weight-input" aria-label={`Valeur du poids : ${criterion.name}`} type="number" min="0" max="100" step="1"
                value={weightsByCriterion[criterion.id] ?? 0}
                onChange={(event) => setWeights((current) => ({ ...current, [criterion.id]: Math.max(0, Math.min(100, Number(event.target.value) || 0)) }))} />
            </label>
          ))}
          {totalWeight <= 0 && <p className="mce-validation" role="alert">Attribuez un poids positif à au moins un critère.</p>}
        </section>
      </div>

      <section className="content-card mce-results">
        <div className="mce-card-heading">
          <div><div className="eyebrow">CLASSEMENT SELON VOS POIDS</div><h2>Résultats comparatifs</h2></div>
          {best && <span className="mce-winner">En tête : {best.name}</span>}
        </div>
        {ranked.length ? <>
          <div className="mce-results-intro">Le rang indiqué dépend des poids saisis. La colonne « stabilité » montre la plage de rang observée lorsque chaque poids varie séparément de ±10 points, puis est renormalisé.</div>
          <div className="mce-ranking-list">
            {ranked.map((item) => (
              <article className={item.rank === 1 ? "mce-rank-row winner" : "mce-rank-row"} key={item.id}>
                <div className="mce-rank-number">{String(item.rank).padStart(2, "0")}</div>
                <div className="mce-rank-main">
                  <div className="mce-rank-title"><strong>{item.name}</strong><span>{item.score.toFixed(1)} / 100</span></div>
                  <div className="mce-bar-track"><div className="mce-bar-fill" style={{ width: `${Math.max(0, Math.min(100, item.score))}%` }} /></div>
                  {item.description && <small>{item.description}</small>}
                </div>
                <div className="mce-stability" title="Rang min.–max. sous perturbation des poids">
                  {item.rankMin === item.rankMax ? <ArrowUpWideNarrow size={15} /> : <ArrowDownWideNarrow size={15} />}
                  <span>Rangs {item.rankMin}–{item.rankMax}</span>
                </div>
              </article>
            ))}
          </div>
          <div className="mce-table-wrap">
            <table className="mce-score-table">
              <thead><tr><th>Solution</th>{criteria.map((criterion) => <th key={criterion.id}>{criterion.name}<small>{criterion.direction === "benefit" ? "↑ meilleur" : "↓ préférable"}</small></th>)}</tr></thead>
              <tbody>{ranked.map((item) => <tr key={item.id}><th>{item.name}</th>{criteria.map((criterion) => <td key={criterion.id}>{item.scores[criterion.id]} / 5<small>+{item.contributions[criterion.id].toFixed(1)} pt</small></td>)}</tr>)}</tbody>
            </table>
          </div>
        </> : <div className="mce-empty">{criteria.length === 0
          ? "Aucun nœud Criterion n’a été chargé. Importez le seed de démonstration mis à jour dans Relate."
          : totalWeight <= 0 ? "Le calcul est en pause tant que la somme des poids est nulle."
            : "Aucune solution complète n’est disponible pour cette sélection."}</div>}
      </section>

      <section className="content-card mce-sources">
        <div className="eyebrow">BASE MÉTHODOLOGIQUE</div>
        <p>Le guide MCDA recommande de rendre les critères et les poids explicites, d’examiner les classements et de tester leur sensibilité. Les critères et notes restent propres au contexte du projet.</p>
        <div className="mce-source-links">{SOURCES.map((source) => <a key={source.href} href={source.href} target="_blank" rel="noreferrer">{source.label}</a>)}</div>
      </section>
    </>
  );
}
