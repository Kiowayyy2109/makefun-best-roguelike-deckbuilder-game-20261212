// The cloth map: a branching road of dye vats, stalls and drying racks
// that always ends at the Deep Vat, where the run is won or lost.
import { RUN } from "./config.js";

// floors[f] = [{ type, x (0..1 across), next: [indices into floors[f+1]], done }]
export function generateMap(rng) {
  const floors = [];
  const rows = RUN.floors - 1; // last floor is the boss alone
  for (let f = 0; f < rows; f++) {
    const count = f === 0 ? 3 : rng.range(3, 4);
    const nodes = [];
    for (let i = 0; i < count; i++) {
      nodes.push({ type: rollNodeType(rng, f, rows), x: (i + 0.5) / count, next: [], done: false });
    }
    floors.push(nodes);
  }
  floors.push([{ type: "boss", x: 0.5, next: [], done: false }]);
  // guarantee the road offers rest + shop before the boss
  floors[rows - 1][0].type = "rest";
  if (!floors.flat().some((n) => n.type === "shop")) floors[3][0].type = "shop";
  if (!floors.flat().some((n) => n.type === "elite")) floors[4][floors[4].length - 1].type = "elite";
  // stitch edges: each node reaches 1-2 nodes on the next row, never crossing far
  for (let f = 0; f < floors.length - 1; f++) {
    const cur = floors[f], nxt = floors[f + 1];
    cur.forEach((node, i) => {
      const center = Math.round(node.x * nxt.length - 0.5);
      const targets = new Set([clamp(center, 0, nxt.length - 1)]);
      if (rng.chance(0.55)) targets.add(clamp(center + (rng.chance(0.5) ? 1 : -1), 0, nxt.length - 1));
      node.next = [...targets].sort((a, b) => a - b);
      void i;
    });
    // every next-row node must be reachable from somewhere
    nxt.forEach((_, j) => {
      if (!cur.some((n) => n.next.includes(j))) {
        const nearest = cur.reduce((best, n, i) =>
          Math.abs(n.x - nxt[j].x) < Math.abs(cur[best].x - nxt[j].x) ? i : best, 0);
        cur[nearest].next.push(j);
        cur[nearest].next.sort((a, b) => a - b);
      }
    });
  }
  return floors;
}

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

function rollNodeType(rng, floor, rows) {
  if (floor === 0) return "battle";
  if (floor === rows - 1) return rng.chance(0.6) ? "rest" : "battle";
  const roll = rng.next();
  if (floor >= 2 && roll < 0.14) return "elite";
  if (roll < 0.24) return "event";
  if (roll < 0.34) return "shop";
  if (roll < 0.44) return "rest";
  return "battle";
}

// Which nodes may the player step to right now?
export function reachableNodes(map, pos) {
  if (!pos) return map[0].map((_, i) => ({ floor: 0, idx: i }));
  const node = map[pos.floor][pos.idx];
  return node.next.map((j) => ({ floor: pos.floor + 1, idx: j }));
}

export function mapStats(map) {
  const counts = {};
  for (const row of map) for (const n of row) counts[n.type] = (counts[n.type] || 0) + 1;
  return counts;
}
