export type CriterionDirection = "benefit" | "cost";

export interface EvaluationCriterion {
  id: string;
  name: string;
  description: string;
  direction: CriterionDirection;
  weight: number;
  unit: string;
}

export interface EvaluationAlternative {
  id: string;
  name: string;
  description?: string;
  scores: Record<string, number>;
}

export interface RankedAlternative extends EvaluationAlternative {
  score: number;
  contributions: Record<string, number>;
  rank: number;
  rankMin: number;
  rankMax: number;
}

function normalizedWeights(
  criteria: readonly EvaluationCriterion[],
  weights: Readonly<Record<string, number>>,
): Record<string, number> {
  const clean = Object.fromEntries(criteria.map((criterion) => {
    const value = weights[criterion.id] ?? criterion.weight;
    return [criterion.id, Number.isFinite(value) ? Math.max(0, value) : 0];
  }));
  const total = Object.values(clean).reduce((sum, value) => sum + value, 0);
  if (total <= 0) throw new Error("La somme des poids doit être supérieure à zéro.");
  return Object.fromEntries(Object.entries(clean).map(([id, value]) => [id, value / total]));
}

function utility(value: number, direction: CriterionDirection): number {
  if (!Number.isFinite(value) || value < 1 || value > 5) {
    throw new Error("Chaque note doit être comprise entre 1 et 5.");
  }
  const benefit = (value - 1) / 4;
  return direction === "benefit" ? benefit : 1 - benefit;
}

function rankAlternatives(
  criteria: readonly EvaluationCriterion[],
  alternatives: readonly EvaluationAlternative[],
  weights: Readonly<Record<string, number>>,
): Array<{ alternative: EvaluationAlternative; score: number; contributions: Record<string, number>; rank: number }> {
  if (criteria.length === 0) throw new Error("Au moins un critère est requis.");
  const normalized = normalizedWeights(criteria, weights);
  const ranked = alternatives.map((alternative) => {
    const contributions: Record<string, number> = {};
    const score = criteria.reduce((total, criterion) => {
      const value = alternative.scores[criterion.id];
      if (value === undefined) throw new Error(`Note absente pour ${alternative.name} / ${criterion.name}.`);
      contributions[criterion.id] = utility(value, criterion.direction) * normalized[criterion.id] * 100;
      return total + contributions[criterion.id];
    }, 0);
    return { alternative, score, contributions, rank: 0 };
  }).sort((a, b) => b.score - a.score || a.alternative.name.localeCompare(b.alternative.name, "fr"));
  return ranked.map((item, index) => ({ ...item, rank: index + 1 }));
}

/** Weighted-sum model on a 1–5 scale; lower-is-better criteria are inverted. */
export function evaluateAlternatives(
  criteria: readonly EvaluationCriterion[],
  alternatives: readonly EvaluationAlternative[],
  weights: Readonly<Record<string, number>>,
  sensitivityPoints = 10,
): RankedAlternative[] {
  const baseline = rankAlternatives(criteria, alternatives, weights);
  const rankSamples = new Map(alternatives.map((alternative) => [alternative.id, [
    baseline.find((item) => item.alternative.id === alternative.id)?.rank ?? alternatives.length,
  ]]));

  for (const criterion of criteria) {
    const original = weights[criterion.id] ?? criterion.weight;
    for (const delta of [-sensitivityPoints, sensitivityPoints]) {
      const varied = { ...weights, [criterion.id]: Math.max(0, original + delta) };
      if (Object.values(varied).reduce((sum, value) => sum + Math.max(0, Number.isFinite(value) ? value : 0), 0) <= 0) continue;
      for (const item of rankAlternatives(criteria, alternatives, varied)) {
        rankSamples.get(item.alternative.id)?.push(item.rank);
      }
    }
  }

  return baseline.map(({ alternative, score, contributions, rank }) => {
    const samples = rankSamples.get(alternative.id) ?? [rank];
    return {
      ...alternative,
      score,
      contributions,
      rank,
      rankMin: Math.min(...samples),
      rankMax: Math.max(...samples),
    };
  });
}
