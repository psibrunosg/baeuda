import { evolve, forward, type Net } from './brain';
import { mulberry32 } from './cityLifeLogic';
import {
  CELL,
  FREE,
  NX,
  NZ,
  buildNavGrid,
  cellX,
  cellZ,
  findPath,
  moveSafe,
  sense,
  type NavGrid,
  type Vec2,
} from './npcNav';
import { N_FEATURES, POIS, features, idealUtility, isOpen, type ChoiceCtx } from './npcTown';
import trainedJson from './npcBrains.json';

const trained = trainedJson as Partial<Record<string, { sizes: number[]; w: number[]; score: number }>>;

// ---------------------------------------------------------------- steering

export const TURN_RATE = 5; // rad/s at full output
export interface Body {
  x: number;
  z: number;
  th: number;
}

/** Inputs: target (fwd, side, distance) + five whiskers. Outputs: turn, speed share. */
export function steerInputs(b: Body, tx: number, tz: number, whisk: readonly number[], out: number[]): number[] {
  const dx = tx - b.x;
  const dz = tz - b.z;
  const c = Math.cos(b.th);
  const s = Math.sin(b.th);
  const fwd = dx * c + dz * s;
  const side = -dx * s + dz * c;
  const d = Math.hypot(fwd, side);
  const k = d > 4 ? 4 / d : 1;
  out[0] = (fwd * k) / 4;
  out[1] = (side * k) / 4;
  out[2] = Math.min(d, 4) / 4;
  for (let i = 0; i < 5; i++) out[3 + i] = whisk[i];
  return out;
}

/** Turns and moves the body one step; returns [speed, bumped]. The grid is the safety layer. */
export function steerStep(
  net: Net,
  g: NavGrid,
  b: Body,
  tx: number,
  tz: number,
  whisk: readonly number[],
  vmax: number,
  dt: number,
  buf: number[],
): { speed: number; bumped: boolean } {
  const o = forward(net, steerInputs(b, tx, tz, whisk, buf));
  b.th += o[0] * TURN_RATE * dt;
  const sp = ((o[1] + 1) / 2) * vmax;
  const m = moveSafe(g, b, b.x + Math.cos(b.th) * sp * dt, b.z + Math.sin(b.th) * sp * dt);
  b.x = m.x;
  b.z = m.z;
  return { speed: sp, bumped: m.bumped };
}

interface Env {
  grid: NavGrid;
  free: Vec2[];
}

const ENV_N = 6;
let envs: Env[] | null = null;

function makeEnvs(): Env[] {
  return Array.from({ length: ENV_N }, (_, e) => {
    const r = mulberry32(5000 + e);
    const boxes = Array.from({ length: 6 + e }, () => {
      const cx = -7 + r() * 14;
      const cz = -5 + r() * 10;
      const hw = 0.5 + r() * 1.5;
      const hd = 0.5 + r() * 1.2;
      return { minX: cx - hw, maxX: cx + hw, minZ: cz - hd, maxZ: cz + hd };
    });
    const grid = buildNavGrid(boxes, { roads: [], noCross: [], zebras: [] });
    const free: Vec2[] = [];
    for (let j = 0; j < NZ; j++)
      for (let i = 0; i < NX; i++) {
        const x = cellX(i);
        const z = cellZ(j);
        if (grid.kind[j * NX + i] === FREE && Math.abs(x) < 8.5 && Math.abs(z) < 6.5) free.push({ x, z });
      }
    return { grid, free };
  });
}

export interface SteerResult {
  reached: number;
  bumps: number;
  close: number;
  score: number;
}

/** One seeded course: follow A* waypoints through random obstacles while two strangers wander across. */
export function steerEpisode(net: Net, ep: number, steps = 500, dt = 0.1): SteerResult {
  envs ??= makeEnvs();
  const env = envs[ep % ENV_N];
  const r = mulberry32(900 + ep);
  const pick = () => env.free[Math.floor(r() * env.free.length)];
  const start = pick();
  const b: Body = { x: start.x, z: start.z, th: r() * Math.PI * 2 };
  let path = findPath(env.grid, b, pick());
  let pi = 1;
  const strangers = [0, 1].map(() => {
    const p = pick();
    const a = r() * Math.PI * 2;
    return { x: p.x, z: p.z, vx: Math.cos(a) * 0.9, vz: Math.sin(a) * 0.9 };
  });
  const buf: number[] = [];
  const whisk: number[] = [0, 0, 0, 0, 0];
  let reached = 0;
  let bumps = 0;
  let close = 0;
  let score = 0;
  for (let s = 0; s < steps; s++) {
    for (const o of strangers) {
      const nx = o.x + o.vx * dt;
      const nz = o.z + o.vz * dt;
      if (moveSafe(env.grid, o, nx, nz).bumped) {
        o.vx = -o.vx;
        o.vz = -o.vz;
      } else {
        o.x = nx;
        o.z = nz;
      }
    }
    if (pi >= path.length) {
      path = findPath(env.grid, b, pick());
      pi = 1;
      if (path.length < 2) continue;
    }
    const wp = path[pi];
    const before = Math.hypot(wp.x - b.x, wp.z - b.z);
    sense(env.grid, b.x, b.z, b.th, strangers, whisk);
    const res = steerStep(net, env.grid, b, wp.x, wp.z, whisk, 1.1, dt, buf);
    const after = Math.hypot(wp.x - b.x, wp.z - b.z);
    score += (before - after) * 2;
    if (res.bumped) {
      bumps++;
      score -= 2;
    }
    if (after < 0.4) {
      pi++;
      reached++;
      score += 4;
    }
    if (strangers.some((o) => Math.hypot(o.x - b.x, o.z - b.z) < 0.55)) {
      close++;
      score -= 0.3;
    }
  }
  return { reached, bumps, close, score };
}

const steerFitness = (net: Net): number => {
  let t = 0;
  for (let e = 0; e < ENV_N; e++) t += steerEpisode(net, e).score;
  return t;
};

// ---------------------------------------------------------------- planner (where to go next)

/** One score per candidate destination (higher = go). */
export const PLAN_TEMP = 0.3;
/** Logit of the tanh output, so near-saturated nets still rank places apart; the walker samples softmax(score / PLAN_TEMP). */
export const planScore = (net: Net, c: ChoiceCtx): number => Math.atanh(Math.min(0.9995, Math.max(-0.9995, forward(net, features(c))[0])));

export function randomChoice(r: () => number, hour = r() * 24, rain = r() < 0.3): ChoiceCtx {
  const p = POIS[Math.floor(r() * POIS.length)];
  return {
    hour,
    rain,
    kind: p.kind,
    open: isOpen(p, hour),
    dist: r() * 30,
    taste: r(),
    since: r() < 0.4 ? 99 : r() * 6,
    isHome: p.kind === 4,
  };
}

/** Mean regret of the net's pick against the ideal routine over seeded menus of 8 places. */
export function plannerRegret(net: Net, menus = 120, seed = 77): number {
  const r = mulberry32(seed);
  let regret = 0;
  for (let m = 0; m < menus; m++) {
    const hour = r() * 24;
    const rain = r() < 0.3;
    const opts = Array.from({ length: 8 }, () => randomChoice(r, hour, rain));
    let bestU = -Infinity;
    const us = opts.map(idealUtility);
    const ss = opts.map((o) => planScore(net, o));
    const top = Math.max(...ss);
    const ws = ss.map((x) => Math.exp((x - top) / PLAN_TEMP));
    const tot = ws.reduce((a, v) => a + v, 0);
    for (const u of us) bestU = Math.max(bestU, u);
    regret += bestU - us.reduce((a, u, i) => a + (u * ws[i]) / tot, 0);
  }
  return regret / menus;
}

// ---------------------------------------------------------------- shipped brains

export interface NpcBrains {
  steer: Net;
  planner: Net;
}

export const NPC_BRAIN_SPECS: Record<keyof NpcBrains, { sizes: readonly number[]; fitness: (n: Net) => number; seed: number }> = {
  steer: { sizes: [8, 10, 2], fitness: steerFitness, seed: 11 },
  planner: { sizes: [N_FEATURES, 8, 1], fitness: (n) => -plannerRegret(n, 60, 31), seed: 12 },
};

let cache: NpcBrains | null = null;
export const CELL_SIZE = CELL;

/** Loads npcBrains.json; trains on the spot only if a shape changed (slow: run `npm run train:npc`). */
export function npcBrains(): NpcBrains {
  if (cache) return cache;
  const out = {} as NpcBrains;
  for (const k of Object.keys(NPC_BRAIN_SPECS) as Array<keyof NpcBrains>) {
    const spec = NPC_BRAIN_SPECS[k];
    const saved = trained[k];
    out[k] =
      saved && saved.sizes.join() === spec.sizes.join()
        ? { sizes: spec.sizes, w: Float32Array.from(saved.w) }
        : evolve(spec.sizes, spec.fitness, spec.seed, { pop: 40, gens: 30 }).net;
  }
  return (cache = out);
}
