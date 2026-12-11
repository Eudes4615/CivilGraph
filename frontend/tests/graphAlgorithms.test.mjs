import test from "node:test";
import assert from "node:assert/strict";

import {
  computeHybridLayout,
  expandSearchContext,
  findDirectedPath,
} from "../src/features/graph/graphAlgorithms.ts";

test("hybrid layout is deterministic and returns a position for every node", () => {
  const nodes = [
    { id: "p1", type: "Pathology" },
    { id: "c1", type: "Cause" },
    { id: "m1", type: "DiagnosticMethod" },
  ];
  const edges = [{ source: "p1", target: "c1", type: "MAY_BE_ASSOCIATED_WITH" }];
  const first = computeHybridLayout(nodes, edges);
  const second = computeHybridLayout(nodes, edges);

  assert.equal(first.size, nodes.length);
  for (const node of nodes) {
    assert.deepEqual(first.get(node.id), second.get(node.id));
    assert.ok(Number.isFinite(first.get(node.id).x));
    assert.ok(Number.isFinite(first.get(node.id).y));
  }
});

test("hybrid layout handles an empty graph", () => {
  assert.equal(computeHybridLayout([], []).size, 0);
});

test("search context includes exactly one hop and is independent of edge order", () => {
  const nodes = [
    { id: "pathology", type: "Pathology" },
    { id: "cause", type: "Cause" },
    { id: "method", type: "DiagnosticMethod" },
    { id: "solution", type: "RepairSolution" },
  ];
  const relationships = [
    { source: "cause", target: "method", type: "RELATED" },
    { source: "pathology", target: "cause", type: "CAUSE" },
    { source: "method", target: "solution", type: "RELATED" },
  ];

  const visible = expandSearchContext(nodes, relationships, new Set(["pathology"]));
  assert.deepEqual(visible.map((node) => node.id), ["pathology", "cause"]);
});

test("directed path returns the shortest existing route", () => {
  const relationships = [
    { source: "a", target: "b", type: "R1" },
    { source: "a", target: "c", type: "R2" },
    { source: "b", target: "d", type: "R3" },
    { source: "c", target: "d", type: "R4" },
  ];

  assert.deepEqual(findDirectedPath("a", "d", relationships), ["a", "b", "d"]);
});

test("directed path does not invent a reverse relationship", () => {
  const relationships = [{ source: "pathology", target: "cause", type: "MAY_BE_ASSOCIATED_WITH" }];
  assert.equal(findDirectedPath("cause", "pathology", relationships), null);
});

test("directed path handles cycles and identical endpoints", () => {
  const relationships = [
    { source: "a", target: "b", type: "R1" },
    { source: "b", target: "a", type: "R2" },
    { source: "b", target: "c", type: "R3" },
  ];
  assert.deepEqual(findDirectedPath("a", "c", relationships), ["a", "b", "c"]);
  assert.deepEqual(findDirectedPath("a", "a", relationships), ["a"]);
});
