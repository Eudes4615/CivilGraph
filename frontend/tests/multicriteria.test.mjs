import test from "node:test";
import assert from "node:assert/strict";

import { evaluateAlternatives } from "../src/features/multicriteria/scoring.ts";

const criteria = [
  { id: "quality", name: "Efficacité", description: "", direction: "benefit", weight: 50, unit: "note sur 5" },
  { id: "cost", name: "Coût relatif", description: "", direction: "cost", weight: 50, unit: "note sur 5" },
];

const alternatives = [
  { id: "repair-a", name: "Réparation A", scores: { quality: 5, cost: 5 } },
  { id: "repair-b", name: "Réparation B", scores: { quality: 4, cost: 1 } },
];

test("normalise les poids et classe selon la somme pondérée", () => {
  const result = evaluateAlternatives(criteria, alternatives, { quality: 20, cost: 20 });
  assert.equal(result[0].name, "Réparation B");
  assert.equal(result[0].score, 87.5);
  assert.equal(result[0].contributions.quality, 37.5);
  assert.equal(result[0].contributions.cost, 50);
});

test("inverse un critère de coût : une note brute plus basse est préférable", () => {
  const oneCriterion = [criteria[1]];
  const ranked = evaluateAlternatives(oneCriterion, alternatives, { cost: 100 });
  assert.equal(ranked[0].id, "repair-b");
  assert.equal(ranked[0].score, 100);
});

test("rejects invalid ratings and a zero total weight", () => {
  assert.throws(
    () => evaluateAlternatives(criteria, [{ id: "bad", name: "Option invalide", scores: { quality: 6, cost: 1 } }], { quality: 1, cost: 1 }),
    /comprise entre 1 et 5/,
  );
  assert.throws(
    () => evaluateAlternatives(criteria, [{ id: "missing", name: "Note manquante", scores: { quality: 4 } }], { quality: 1, cost: 1 }),
    /Note absente/,
  );
  assert.throws(() => evaluateAlternatives(criteria, alternatives, { quality: 0, cost: 0 }), /supérieure à zéro/);
});

test("uses stable alphabetical tie-breaking for equal scores", () => {
  const tied = [
    { id: "z", name: "Solution Z", scores: { quality: 3, cost: 3 } },
    { id: "a", name: "Solution A", scores: { quality: 3, cost: 3 } },
  ];
  const ranked = evaluateAlternatives(criteria, tied, { quality: 50, cost: 50 });
  assert.deepEqual(ranked.map((item) => item.name), ["Solution A", "Solution Z"]);
  assert.equal(ranked[0].score, ranked[1].score);
});

test("returns an uncertainty range for rankings under one-at-a-time weight changes", () => {
  const closeAlternatives = [
    { id: "repair-a", name: "Réparation A", scores: { quality: 5, cost: 2 } },
    { id: "repair-b", name: "Réparation B", scores: { quality: 4, cost: 1 } },
  ];
  const ranked = evaluateAlternatives(criteria, closeAlternatives, { quality: 50, cost: 50 }, 10);
  assert.ok(ranked.every((item) => item.rankMin <= item.rank && item.rank <= item.rankMax));
  assert.ok(ranked.some((item) => item.rankMin !== item.rankMax));
});
