import type { Aabb } from './worldNavigation';

/** Walkable grid of the town: hard obstacles (inflated by the walker radius), roads and zebras. */
export const CELL = 0.25;
export const GX0 = -18;
export const GZ0 = -11.6;
export const NX = 144;
export const NZ = 96;
export const AGENT_R = 0.3;

export const FREE = 0;
export const ROAD = 1;
export const ZEBRA = 2;
export const BLOCK = 3;

export interface Vec2 {
  x: number;
  z: number;
}

export interface NavGrid {
  /** Cell kind, inflated: BLOCK cells are never entered by an agent centre. */
  kind: Uint8Array;
  /** Raw (not inflated) solid cells, for "did it really touch a building" metrics. */
  solid: Uint8Array;
}

export interface RoadSpec {
  /** Rectangles (x0,x1,z0,z1) cars drive on: crossing costs extra and needs a gap in traffic. */
  roads: ReadonlyArray<readonly [number, number, number, number]>;
  /** Rectangles walkers may only cross on `zebras`. */
  noCross: ReadonlyArray<readonly [number, number, number, number]>;
  zebras: ReadonlyArray<readonly [number, number, number, number]>;
  water?: (x: number, z: number) => boolean;
}

export const cellX = (i: number) => GX0 + (i + 0.5) * CELL;
export const cellZ = (j: number) => GZ0 + (j + 0.5) * CELL;
export const ix = (x: number) => Math.floor((x - GX0) / CELL);
export const iz = (z: number) => Math.floor((z - GZ0) / CELL);
export const inGrid = (i: number, j: number) => i >= 0 && j >= 0 && i < NX && j < NZ;

const inRect = (x: number, z: number, r: readonly [number, number, number, number]) => x > r[0] && x < r[1] && z > r[2] && z < r[3];

export function buildNavGrid(obstacles: readonly Aabb[], spec: RoadSpec, radius = AGENT_R): NavGrid {
  const kind = new Uint8Array(NX * NZ);
  const solid = new Uint8Array(NX * NZ);
  for (let j = 0; j < NZ; j++) {
    for (let i = 0; i < NX; i++) {
      const x = cellX(i);
      const z = cellZ(j);
      const k = j * NX + i;
      let v = FREE;
      if (spec.roads.some((r) => inRect(x, z, r))) v = ROAD;
      if (spec.noCross.some((r) => inRect(x, z, r))) v = BLOCK;
      if (spec.zebras.some((r) => inRect(x, z, r))) v = ZEBRA;
      if (spec.water?.(x, z)) {
        v = BLOCK;
        solid[k] = 1;
      }
      for (const b of obstacles) {
        if (x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ) solid[k] = 1;
        if (x > b.minX - radius && x < b.maxX + radius && z > b.minZ - radius && z < b.maxZ + radius) v = BLOCK;
      }
      kind[k] = v;
    }
  }
  // inflate water by the radius too, so nobody walks along the edge of the river
  const water = new Uint8Array(NX * NZ);
  if (spec.water) {
    const r = Math.ceil(radius / CELL);
    for (let j = 0; j < NZ; j++)
      for (let i = 0; i < NX; i++)
        if (solid[j * NX + i] && spec.water(cellX(i), cellZ(j)))
          for (let dj = -r; dj <= r; dj++)
            for (let di = -r; di <= r; di++) if (inGrid(i + di, j + dj)) water[(j + dj) * NX + i + di] = 1;
    for (let k = 0; k < water.length; k++) if (water[k]) kind[k] = BLOCK;
  }
  // map border
  for (let i = 0; i < NX; i++) kind[i] = kind[(NZ - 1) * NX + i] = BLOCK;
  for (let j = 0; j < NZ; j++) kind[j * NX] = kind[j * NX + NX - 1] = BLOCK;
  return { kind, solid };
}

export function blockedAt(g: NavGrid, x: number, z: number): boolean {
  const i = ix(x);
  const j = iz(z);
  return !inGrid(i, j) || g.kind[j * NX + i] === BLOCK;
}

export function solidAt(g: NavGrid, x: number, z: number): boolean {
  const i = ix(x);
  const j = iz(z);
  return !inGrid(i, j) || g.solid[j * NX + i] === 1;
}

export const kindAt = (g: NavGrid, x: number, z: number): number => {
  const i = ix(x);
  const j = iz(z);
  return inGrid(i, j) ? g.kind[j * NX + i] : BLOCK;
};

/** Move to (x,z) unless blocked; slide along one axis; otherwise stay. `bumped` tells the caller. */
export function moveSafe(g: NavGrid, from: Vec2, x: number, z: number): { x: number; z: number; bumped: boolean } {
  if (!blockedAt(g, x, z)) return { x, z, bumped: false };
  if (!blockedAt(g, x, from.z)) return { x, z: from.z, bumped: true };
  if (!blockedAt(g, from.x, z)) return { x: from.x, z, bumped: true };
  return { x: from.x, z: from.z, bumped: true };
}

/** True when the straight segment enters no blocked cell. */
export function noWall(g: NavGrid, a: Vec2, b: Vec2): boolean {
  const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / (CELL / 4));
  for (let s = 1; s <= n; s++) if (blockedAt(g, a.x + ((b.x - a.x) * s) / n, a.z + ((b.z - a.z) * s) / n)) return false;
  return true;
}

/** Nearest walkable cell centre to a point (ring search), or null. */
export function snapToFree(g: NavGrid, x: number, z: number, maxR = 3): Vec2 | null {
  const i0 = ix(x);
  const j0 = iz(z);
  let best: Vec2 | null = null;
  let bd = Infinity;
  const R = Math.ceil(maxR / CELL);
  for (let dj = -R; dj <= R; dj++)
    for (let di = -R; di <= R; di++) {
      const i = i0 + di;
      const j = j0 + dj;
      if (!inGrid(i, j) || g.kind[j * NX + i] !== FREE) continue;
      const d = Math.hypot(cellX(i) - x, cellZ(j) - z);
      if (d < bd) {
        bd = d;
        best = { x: cellX(i), z: cellZ(j) };
      }
    }
  return best;
}

/** Distance to the first blocked cell along a ray (capped at `max`). */
export function rayDist(g: NavGrid, x: number, z: number, ang: number, max: number): number {
  const c = Math.cos(ang);
  const s = Math.sin(ang);
  for (let d = CELL; d < max; d += CELL) if (blockedAt(g, x + c * d, z + s * d)) return d;
  return max;
}

export const SENSE_ANGLES = [-1.05, -0.5, 0, 0.5, 1.05] as const;
export const SENSE_RANGE = 2.5;

/** Five whiskers in 0..1 (1 = clear): walls from the grid, plus other agents ahead. Writes into `out`. */
export function sense(g: NavGrid, x: number, z: number, th: number, others: ReadonlyArray<Vec2>, out: number[]): void {
  for (let k = 0; k < SENSE_ANGLES.length; k++) {
    const a = th + SENSE_ANGLES[k];
    let d = rayDist(g, x, z, a, SENSE_RANGE);
    const c = Math.cos(a);
    const s = Math.sin(a);
    for (const o of others) {
      const dx = o.x - x;
      const dz = o.z - z;
      const along = dx * c + dz * s;
      if (along > 0.05 && along < d && Math.abs(-dx * s + dz * c) < 0.55) d = along - 0.3;
    }
    out[k] = Math.max(0, d) / SENSE_RANGE;
  }
}

// ---------------------------------------------------------------- A*

const gScore = new Float32Array(NX * NZ);
const parent = new Int32Array(NX * NZ);
const seen = new Uint32Array(NX * NZ);
const done = new Uint32Array(NX * NZ);
let stamp = 0;

const COST = [1, 5, 1, Infinity];
const DIRS: ReadonlyArray<readonly [number, number, number]> = [
  [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
  [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2],
];

/** Heap of [f, node] pairs. */
class Heap {
  f: number[] = [];
  n: number[] = [];
  get size() {
    return this.f.length;
  }
  push(f: number, n: number) {
    let i = this.f.length;
    this.f.push(f);
    this.n.push(n);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (this.f[p] <= f) break;
      this.f[i] = this.f[p];
      this.n[i] = this.n[p];
      i = p;
    }
    this.f[i] = f;
    this.n[i] = n;
  }
  pop(): number {
    const top = this.n[0];
    const lf = this.f.pop()!;
    const ln = this.n.pop()!;
    const len = this.f.length;
    if (len) {
      let i = 0;
      for (;;) {
        let c = 2 * i + 1;
        if (c >= len) break;
        if (c + 1 < len && this.f[c + 1] < this.f[c]) c++;
        if (this.f[c] >= lf) break;
        this.f[i] = this.f[c];
        this.n[i] = this.n[c];
        i = c;
      }
      this.f[i] = lf;
      this.n[i] = ln;
    }
    return top;
  }
}

/** True when the straight segment crosses only plain ground (so smoothing never cuts a road or a corner). */
function lineFree(g: NavGrid, a: Vec2, b: Vec2): boolean {
  const len = Math.hypot(b.x - a.x, b.z - a.z);
  const n = Math.ceil(len / (CELL / 2));
  for (let s = 1; s < n; s++) {
    const x = a.x + ((b.x - a.x) * s) / n;
    const z = a.z + ((b.z - a.z) * s) / n;
    if (kindAt(g, x, z) !== FREE) return false;
  }
  return true;
}

/** A* over the grid (roads cost 5x, blocked cells never), then string-pulled. Empty array = no path. */
export function findPath(g: NavGrid, from: Vec2, to: Vec2): Vec2[] {
  // start where the walker stands, road and zebra included: snapping to the pavement left a path it could not follow
  const s0 = blockedAt(g, from.x, from.z) ? (snapToFree(g, from.x, from.z, 1.2) ?? from) : from;
  const si = ix(s0.x);
  const sj = iz(s0.z);
  const ti = ix(to.x);
  const tj = iz(to.z);
  if (!inGrid(si, sj) || !inGrid(ti, tj) || g.kind[tj * NX + ti] === BLOCK) return [];
  stamp++;
  const heap = new Heap();
  const start = sj * NX + si;
  const goal = tj * NX + ti;
  gScore[start] = 0;
  seen[start] = stamp;
  parent[start] = -1;
  heap.push(0, start);
  while (heap.size) {
    const cur = heap.pop();
    if (done[cur] === stamp) continue;
    done[cur] = stamp;
    if (cur === goal) break;
    const ci = cur % NX;
    const cj = (cur / NX) | 0;
    for (const [di, dj, w] of DIRS) {
      const i = ci + di;
      const j = cj + dj;
      if (!inGrid(i, j)) continue;
      const k = j * NX + i;
      const c = COST[g.kind[k]];
      if (c === Infinity) continue;
      if (di && dj && (g.kind[cj * NX + i] === BLOCK || g.kind[j * NX + ci] === BLOCK)) continue; // no corner cutting
      const ng = gScore[cur] + w * c;
      if (seen[k] !== stamp || ng < gScore[k]) {
        seen[k] = stamp;
        gScore[k] = ng;
        parent[k] = cur;
        const dx = Math.abs(i - ti);
        const dy = Math.abs(j - tj);
        const h = Math.max(dx, dy) + (Math.SQRT2 - 1) * Math.min(dx, dy);
        heap.push(ng + h, k);
      }
    }
  }
  if (seen[goal] !== stamp) return [];
  const cells: Vec2[] = [];
  for (let k = goal; k !== -1; k = parent[k]) cells.push({ x: cellX(k % NX), z: cellZ((k / NX) | 0) });
  cells.reverse();
  cells[0] = { x: s0.x, z: s0.z };
  cells.push({ x: to.x, z: to.z });
  // string pulling
  const out: Vec2[] = [cells[0]];
  let a = 0;
  while (a < cells.length - 1) {
    let b = cells.length - 1;
    while (b > a + 1 && !lineFree(g, cells[a], cells[b])) b--;
    out.push(cells[b]);
    a = b;
  }
  return out;
}
