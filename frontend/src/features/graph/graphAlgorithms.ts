export type GraphPoint = { x: number; y: number };

export interface GraphNodeLike {
  id: string;
  type: string;
}

export interface GraphEdgeLike {
  source: string;
  target: string;
  type: string;
}

/**
 * Places graph communities around fixed anchors while allowing connected
 * entities to pull toward one another. The deterministic simulation avoids
 * introducing random layout jumps between renders.
 */
export function computeHybridLayout(
  nodes: readonly GraphNodeLike[],
  relationships: readonly GraphEdgeLike[],
): Map<string, GraphPoint> {
  if (nodes.length === 0) return new Map();

  const anchors: Record<string, GraphPoint> = {
    Pathology: { x: 0, y: 0 },
    Cause: { x: -520, y: -30 },
    DiagnosticMethod: { x: 500, y: -40 },
    RepairSolution: { x: 40, y: 470 },
    Project: { x: -420, y: 430 },
    Module: { x: 420, y: 420 },
    Dataset: { x: -800, y: 430 },
    Criterion: { x: 820, y: 470 },
    EvidenceSource: { x: 820, y: 820 },
  };

  const points = nodes.map((node, index) => {
    const anchor = anchors[node.type] ?? { x: 0, y: 0 };
    const angle = index * 2.399963229728653;
    const radius = 75 + Math.sqrt(index + 1) * 34;
    return {
      id: node.id,
      type: node.type,
      x: anchor.x + Math.cos(angle) * radius,
      y: anchor.y + Math.sin(angle) * radius,
      vx: 0,
      vy: 0,
    };
  });

  const byId = new Map(points.map((point) => [point.id, point]));
  const links: Array<[typeof points[number], typeof points[number]]> = [];
  for (const relationship of relationships) {
    const source = byId.get(relationship.source);
    const target = byId.get(relationship.target);
    if (source && target) links.push([source, target]);
  }

  // Attraction between linked nodes, repulsion between all nodes, and a
  // category anchor keep the result hybrid rather than purely radial.
  for (let tick = 0; tick < 190; tick += 1) {
    const cooling = 1 - tick / 220;
    for (let i = 0; i < points.length; i += 1) {
      const a = points[i];
      for (let j = i + 1; j < points.length; j += 1) {
        const b = points[j];
        let dx = a.x - b.x;
        let dy = a.y - b.y;
        const distanceSq = Math.max(dx * dx + dy * dy, 36);
        const distance = Math.sqrt(distanceSq);
        const force = 1550 / distanceSq;
        dx = (dx / distance) * force;
        dy = (dy / distance) * force;
        a.vx += dx;
        a.vy += dy;
        b.vx -= dx;
        b.vy -= dy;
      }
    }

    for (const [source, target] of links) {
      const dx = target.x - source.x;
      const dy = target.y - source.y;
      const distance = Math.max(Math.hypot(dx, dy), 1);
      const force = (distance - 205) * 0.006;
      const fx = (dx / distance) * force;
      const fy = (dy / distance) * force;
      source.vx += fx;
      source.vy += fy;
      target.vx -= fx;
      target.vy -= fy;
    }

    for (const point of points) {
      const anchor = anchors[point.type] ?? { x: 0, y: 0 };
      point.vx += (anchor.x - point.x) * 0.0018;
      point.vy += (anchor.y - point.y) * 0.0018;
      point.vx *= 0.78;
      point.vy *= 0.78;
      point.x += Math.max(-12, Math.min(12, point.vx * cooling));
      point.y += Math.max(-12, Math.min(12, point.vy * cooling));
    }
  }

  const minX = Math.min(...points.map((point) => point.x), 0);
  const minY = Math.min(...points.map((point) => point.y), 0);
  return new Map(
    points.map((point) => [
      point.id,
      { x: point.x - minX + 90, y: point.y - minY + 90 },
    ]),
  );
}

/** Adds exactly one hop around matched nodes, independent of edge ordering. */
export function expandSearchContext<T extends GraphNodeLike>(
  allNodes: readonly T[],
  relationships: readonly GraphEdgeLike[],
  matchedIds: ReadonlySet<string>,
): T[] {
  const visibleIds = new Set(matchedIds);
  for (const relationship of relationships) {
    if (matchedIds.has(relationship.source)) visibleIds.add(relationship.target);
    if (matchedIds.has(relationship.target)) visibleIds.add(relationship.source);
  }
  return allNodes.filter((node) => visibleIds.has(node.id));
}

/** Returns the shortest directed path following relationship source -> target. */
export function findDirectedPath(
  startId: string,
  endId: string,
  relationships: readonly GraphEdgeLike[],
): string[] | null {
  if (!startId || !endId) return null;
  if (startId === endId) return [startId];

  const outgoing = new Map<string, string[]>();
  for (const relationship of relationships) {
    const targets = outgoing.get(relationship.source) ?? [];
    targets.push(relationship.target);
    outgoing.set(relationship.source, targets);
  }

  const queue = [startId];
  let queueIndex = 0;
  const previous = new Map<string, string | null>([[startId, null]]);

  while (queueIndex < queue.length) {
    const current = queue[queueIndex++];
    if (current === endId) break;
    for (const next of outgoing.get(current) ?? []) {
      if (!previous.has(next)) {
        previous.set(next, current);
        queue.push(next);
      }
    }
  }

  if (!previous.has(endId)) return null;

  const path: string[] = [];
  let cursor: string | null = endId;
  while (cursor !== null) {
    path.unshift(cursor);
    cursor = previous.get(cursor) ?? null;
  }
  return path;
}
