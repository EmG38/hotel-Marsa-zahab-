import type { Room } from "./hotel-types";
import { resortRooms, type Pt } from "./resort-layout";

/* Resort geometry and walking routes, shared by the housekeeper map and the AI
   room order. World metres, x east, z south (sea at negative z). */

export const WALL = { minX: -120, maxX: 120, minZ: -140, maxZ: 111 };
export const promenadeZ = (x: number) => -107 - 0.0022 * x * x;
export const shoreZ = (x: number) => promenadeZ(x) - 9;
export const LAGOON = { cx: 0, cz: -47, rx: 96, rz: 20 };
export const CHANNEL = { x: 93, w: 8 };
export const ENTRANCE: Pt = [110, 106]; // staff / service gate, south-east
export const RECEPTION = { x: -21, z: 54, w: 42, h: 20 };

export function curve(fn: (x: number) => number, from: number, to: number, step = 10): Pt[] {
  const pts: Pt[] = [];
  for (let x = from; from < to ? x <= to : x >= to; x += from < to ? step : -step)
    pts.push([x, fn(x)]);
  return pts;
}

/* Walkways as polylines. Every crossing point is listed on both lines so the
   graph joins there. */
const ring = (cx: number, cz: number, r: number): Pt[] => {
  const pts: Pt[] = [];
  for (let i = 0; i <= 8; i++) {
    const a = Math.PI / 2 + (i * Math.PI) / 4; // starts at the south point
    pts.push([+(cx + r * Math.cos(a)).toFixed(2), +(cz + r * Math.sin(a)).toFixed(2)]);
  }
  return pts;
};

export const WALKWAYS: Pt[][] = [
  curve(promenadeZ, -110, 110), // beach promenade in front of the marina villas
  [
    [-110, -69.7],
    [0, -69.7],
    [110, -69.7],
  ], // between Marina and the lagoon
  [
    [0, promenadeZ(0)],
    [0, -69.7],
    [0, -27],
  ], // spine + lagoon boardwalk
  ring(-42, -46.7, 10),
  ring(42, -46.7, 10),
  [
    [-42, -36.7],
    [-42, -27],
  ],
  [
    [42, -36.7],
    [42, -27],
  ],
  [
    [-110, -27],
    [-80, -27],
    [-42, -27],
    [-27, -27],
    [0, -27],
    [27, -27],
    [42, -27],
    [80, -27],
    [110, -27],
  ],
  [
    [-110, promenadeZ(-110)],
    [-110, -69.7],
    [-110, -27],
    [-110, 16.9],
    [-110, 49.8],
  ],
  [[110, promenadeZ(110)], [110, -69.7], [110, -27], [110, 16.9], [110, 49.8], ENTRANCE],
  [
    [-80, -27],
    [-80, 16.9],
    [-80, 31.7],
    [-80, 49.8],
    [-80, 67.6],
  ],
  [
    [80, -27],
    [80, 16.9],
    [80, 31.7],
    [80, 49.8],
    [80, 67.6],
  ],
  [
    [-27, -27],
    [-27, 16.9],
  ],
  [
    [27, -27],
    [27, 16.9],
  ],
  [
    [-110, 16.9],
    [-80, 16.9],
    [-27, 16.9],
    [0, 16.9],
    [27, 16.9],
    [80, 16.9],
    [110, 16.9],
  ],
  [
    [-80, 31.7],
    [0, 31.7],
    [80, 31.7],
  ], // Palm middle lane
  [
    [0, 16.9],
    [0, 31.7],
    [0, 49.8],
  ],
  [
    [-110, 49.8],
    [-80, 49.8],
    [-42, 49.8],
    [0, 49.8],
    [42, 49.8],
    [80, 49.8],
    [110, 49.8],
  ],
  [
    [-42, 49.8],
    [-42, 67.6],
  ],
  [
    [42, 49.8],
    [42, 67.6],
  ],
  ...[-80, -42, 42, 80].map((c): Pt[] => [
    [c - 12, 67.6],
    [c, 67.6],
    [c + 12, 67.6],
  ]), // Dune sikka lanes
];

/* ───────────── Walkway graph + shortest paths ───────────── */

type Graph = { pts: Pt[]; edges: [number, number][]; dist: number[][]; nxt: number[][] };

const d2 = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);

function buildGraph(): Graph {
  const pts: Pt[] = [];
  const idx = new Map<string, number>();
  const id = (p: Pt) => {
    const k = `${p[0].toFixed(1)},${p[1].toFixed(1)}`;
    let i = idx.get(k);
    if (i === undefined) {
      i = pts.length;
      pts.push(p);
      idx.set(k, i);
    }
    return i;
  };
  const edges: [number, number][] = [];
  for (const line of WALKWAYS)
    for (let i = 1; i < line.length; i++) edges.push([id(line[i - 1]!), id(line[i]!)]);
  const n = pts.length;
  const dist = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => (i === j ? 0 : Infinity)),
  );
  const nxt = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => (i === j ? j : -1)),
  );
  for (const [a, b] of edges) {
    const w = d2(pts[a]!, pts[b]!);
    if (w < dist[a]![b]!) {
      dist[a]![b] = dist[b]![a] = w;
      nxt[a]![b] = b;
      nxt[b]![a] = a;
    }
  }
  for (let k = 0; k < n; k++)
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const v = dist[i]![k]! + dist[k]![j]!;
        if (v < dist[i]![j]!) {
          dist[i]![j] = v;
          nxt[i]![j] = nxt[i]![k]!;
        }
      }
  return { pts, edges, dist, nxt };
}

let graph: Graph | null = null;
const G = () => (graph ??= buildGraph());

/** Where a point joins the walkway network: the closest point on any walkway. */
function attach(p: Pt) {
  const g = G();
  let best = { e: 0, q: p as Pt, d: Infinity };
  g.edges.forEach(([a, b], e) => {
    const A = g.pts[a]!;
    const B = g.pts[b]!;
    const vx = B[0] - A[0];
    const vz = B[1] - A[1];
    const t = Math.max(
      0,
      Math.min(1, ((p[0] - A[0]) * vx + (p[1] - A[1]) * vz) / (vx * vx + vz * vz || 1)),
    );
    const q: Pt = [A[0] + t * vx, A[1] + t * vz];
    const d = d2(p, q);
    if (d < best.d) best = { e, q, d };
  });
  return best;
}

function nodePath(i: number, j: number): Pt[] {
  const g = G();
  if (g.nxt[i]![j] === -1) return [];
  const out = [g.pts[i]!];
  while (i !== j) {
    i = g.nxt[i]![j]!;
    out.push(g.pts[i]!);
  }
  return out;
}

/** Shortest walk between two points along the walkways. */
export function walkPath(from: Pt, to: Pt): Pt[] {
  const g = G();
  const A = attach(from);
  const B = attach(to);
  if (A.e === B.e) return [from, A.q, B.q, to];
  let best: Pt[] = [];
  let bestLen = Infinity;
  for (const a of g.edges[A.e]!) {
    for (const b of g.edges[B.e]!) {
      const len = d2(A.q, g.pts[a]!) + g.dist[a]![b]! + d2(g.pts[b]!, B.q);
      if (len < bestLen) {
        bestLen = len;
        best = [from, A.q, ...nodePath(a, b), B.q, to];
      }
    }
  }
  return best;
}

export const pathLength = (pts: Pt[]) =>
  pts.reduce((s, p, i) => (i ? s + d2(pts[i - 1]!, p) : 0), 0);

/** Metres on foot between two points along the walkways. */
export const walkDistance = (from: Pt, to: Pt) => pathLength(walkPath(from, to));

export const roomPoint = (room: Room): Pt => resortRooms[room.number] ?? [0, 0];

/** Minutes on foot (about 70 m a minute) from a room, or the staff gate, to a room. */
export function walkMinutes(from: Room | null, to: Room) {
  return Math.max(
    1,
    Math.round(pathLength(walkPath(from ? roomPoint(from) : ENTRANCE, roomPoint(to))) / 70),
  );
}
