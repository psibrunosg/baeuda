import { cityBrains, critterStep, driveShare, mayCross, type CritterState } from './cityBrains';
import {
  NODE_X,
  NODE_Z,
  SIGNALLED_CROSSING,
  canStartCrossing,
  carsHaveGreen,
  chooseNext,
  crossingIndex,
  learn,
  makeCars,
  makeWalker,
  mulberry32,
  punishWaiting,
  stepCars,
  CROSSWALK_XS,
  type Car,
  type Walker,
} from './cityLifeLogic';
import { npcBrains } from './npcBrains';
import { CELL, BLOCK, NX, NZ, findPath, ix, iz, moveSafe, solidAt, type Vec2 } from './npcNav';
import { SECS_PER_HOUR, intentOf, makeNpc, makePet, stepCat, stepDog, stepNpc, nearestCar, type CatMind, type Intent, type Npc, type Pet, type World } from './npcSim';
import { KIND, POIS, buildTown, gameHour, isNightHour, isOpen, NPC_SPECS } from './npcTown';

/**
 * Deterministic, browser-free simulation of the town's autonomous life.
 * Two "minds" run on the same cars, player and clock: `legacy` (the city before the autonomy work: four walkers on
 * a sidewalk graph, dog/cat steering without walls) and `autonomous` (this PR).
 */
export interface Env {
  t: number;
  hour: number;
  rain: boolean;
  cars: Car[];
  player: Vec2;
  rand: () => number;
}

export interface Snap {
  x: number;
  z: number;
  intent: Intent;
}

export interface Mind {
  name: string;
  walkers: Snap[];
  pets: Snap[];
  /** Goals picked / reached (autonomous mind only). */
  goals?: () => { picked: number; reached: number; replans: number; unstuck: number; bumps: number; failedPaths: number; chats: number };
  homeOf: (i: number) => number;
  step(env: Env, dt: number): void;
}

export const rainAt = (t: number) => {
  const h = 7 + t / SECS_PER_HOUR;
  const hh = h % 24;
  return Math.floor(h / 24) % 2 === 1 && hh >= 10 && hh < 18;
};
export const hourAt = (t: number) => (7 + t / SECS_PER_HOUR) % 24;

// ---------------------------------------------------------------- legacy mind (copy of the PR 49 behaviour)

const LEGACY_WALKERS = [
  { start: 1, loved: [3, 8], speed: 0.9 },
  { start: 6, loved: [0, 5], speed: 0.75 },
  { start: 3, loved: [2, 7], speed: 1.0 },
  { start: 8, loved: [4, 9], speed: 0.85 },
];

export function legacyMind(): Mind {
  const brains = cityBrains();
  const ws = LEGACY_WALKERS.map((s, i) => ({
    w: makeWalker(s.start, NODE_X.map((_, k) => (s.loved.includes(k) ? 1 : 0.1))) as Walker,
    rand: mulberry32(100 + i),
    target: s.start,
    fx: NODE_X[s.start] as number,
    fz: NODE_Z[s.start] as number,
    tx: NODE_X[s.start] as number,
    tz: NODE_Z[s.start] as number,
    p: 1,
    moving: false,
    waiting: false,
    speed: s.speed,
  }));
  const walkers: Snap[] = ws.map((m) => ({ x: m.fx, z: m.fz, intent: 'idle' as Intent }));
  const dog: CritterState = { x: -4, z: -2, th: 0 };
  const cat: CritterState = { x: -3.4, z: -1.85, th: 0 };
  const catGoal = { x: -3.4, z: -1.85, until: 0 };
  const catRand = mulberry32(404);
  const pets: Snap[] = [
    { x: dog.x, z: dog.z, intent: 'move' },
    { x: cat.x, z: cat.z, intent: 'move' },
  ];
  return {
    name: 'before (PR 49 graph walkers)',
    walkers,
    pets,
    homeOf: (i) => {
      // the nearest home door to where the walker starts
      let best = 0;
      let bd = Infinity;
      POIS.forEach((p, k) => {
        if (p.kind !== KIND.home) return;
        const d = Math.hypot(p.x - NODE_X[LEGACY_WALKERS[i].start], p.z - NODE_Z[LEGACY_WALKERS[i].start]);
        if (d < bd) [bd, best] = [d, k];
      });
      return best;
    },
    step(env, dt) {
      ws.forEach((m, i) => {
        m.waiting = false;
        if (!m.moving) {
          const next = chooseNext(m.w, m.rand);
          const ci = crossingIndex(m.w.node, next);
          const mayGo = ci < 0 || (ci === SIGNALLED_CROSSING ? canStartCrossing(env.t) : mayCross(brains.crosser, env.cars, CROSSWALK_XS[ci]));
          if (!mayGo) {
            punishWaiting(m.w, next, dt);
            m.waiting = true;
          } else {
            m.target = next;
            m.fx = NODE_X[m.w.node];
            m.fz = NODE_Z[m.w.node];
            m.tx = NODE_X[next];
            m.tz = NODE_Z[next];
            m.p = 0;
            m.moving = true;
          }
        } else {
          const len = Math.hypot(m.tx - m.fx, m.tz - m.fz);
          m.p = Math.min(1, m.p + (m.speed * dt) / len);
          if (m.p >= 1) {
            learn(m.w, m.target, m.rand);
            m.moving = false;
          }
        }
        walkers[i].x = m.fx + (m.tx - m.fx) * m.p;
        walkers[i].z = m.fz + (m.tz - m.fz) * m.p;
        walkers[i].intent = m.waiting ? 'wait' : 'move';
      });
      const o = walkers[0];
      const ang = Math.atan2(ws[0].tx - ws[0].fx, ws[0].tz - ws[0].fz);
      critterStep(brains.critter, dog, { x: o.x - Math.sin(ang) * 0.55 + Math.cos(ang) * 0.2, z: o.z - Math.cos(ang) * 0.55 - Math.sin(ang) * 0.2 }, nearestCar(env.cars, dog.x, dog.z), 1.6, dt);
      if (env.t > catGoal.until) {
        catGoal.x = -5 + catRand() * 3.4;
        catGoal.z = -1.95 + catRand() * 0.25;
        catGoal.until = env.t + 3 + catRand() * 5;
      }
      critterStep(brains.critter, cat, catGoal, nearestCar(env.cars, cat.x, cat.z), 0.9, dt);
      pets[0].x = dog.x;
      pets[0].z = dog.z;
      pets[1].x = cat.x;
      pets[1].z = cat.z;
    },
  };
}

// ---------------------------------------------------------------- autonomous mind

export function autonomousMind(nWalkers = NPC_SPECS.length): Mind {
  const town = buildTown();
  const b = cityBrains();
  const npcs: Npc[] = Array.from({ length: nWalkers }, (_, i) => makeNpc(i, town));
  const dog: Pet = makePet(npcs[0].x - 0.5, npcs[0].z);
  const cat: Pet = makePet(-3.4, -1.95);
  const mind: CatMind = { goal: { x: -3.4, z: -1.95 }, until: 0 };
  const walkers: Snap[] = npcs.map((n) => ({ x: n.x, z: n.z, intent: 'idle' as Intent }));
  const pets: Snap[] = [
    { x: dog.x, z: dog.z, intent: 'move' },
    { x: cat.x, z: cat.z, intent: 'move' },
  ];
  const world: World = {
    town,
    brains: npcBrains(),
    crosser: b.crosser,
    critter: b.critter,
    cars: [],
    player: null,
    t: 0,
    hour: 7,
    rain: false,
    rand: mulberry32(2024),
  };
  return {
    name: 'after (autonomous NPCs)',
    walkers,
    pets,
    homeOf: (i) => npcs[i].spec.home,
    goals: () => {
      const s = npcs.reduce(
        (a, n) => {
          a.picked += n.stats.goals;
          a.reached += n.stats.arrivals;
          a.replans += n.stats.replans;
          a.unstuck += n.stats.unstuck;
          a.bumps += n.stats.bumps;
          a.failedPaths += n.stats.failedPaths;
          a.chats += n.stats.chats;
          return a;
        },
        { picked: 0, reached: 0, replans: 0, unstuck: 0, bumps: 0, failedPaths: 0, chats: 0 },
      );
      return s;
    },
    step(env, dt) {
      world.cars = env.cars;
      world.player = env.player;
      world.t = env.t;
      world.hour = env.hour;
      world.rain = env.rain;
      for (let i = 0; i < npcs.length; i++) {
        const n = npcs[i];
        stepNpc(n, npcs, world, dt);
        walkers[i].x = n.state === 'inside' ? world.town.pois[n.at].sx : n.x;
        walkers[i].z = n.state === 'inside' ? world.town.pois[n.at].sz : n.z;
        walkers[i].intent = intentOf(n);
      }
      stepDog(dog, npcs[0], world, dt);
      stepCat(cat, mind, world, dt);
      pets[0].x = dog.x;
      pets[0].z = dog.z;
      pets[1].x = cat.x;
      pets[1].z = cat.z;
    },
  };
}

// ---------------------------------------------------------------- metrics

export interface Metrics {
  name: string;
  steps: number;
  simHours: number;
  walkerCount: number;
  /** Walker steps whose centre was inside a building or the river. */
  walkerCollisionSteps: number;
  /** Same for the dog and cat. */
  petCollisionSteps: number;
  /** Fraction of moving walker-time spent without progress for 10 s. */
  stuckFraction: number;
  /** Dwells (>=1.5 s within 1 m of a place) per walker per game hour. */
  visitsPerWalkerHour: number;
  goalSuccess: number | null;
  goalsPicked: number | null;
  /** Normalised entropy (0..1) of where walkers spend time, over walkable 1 m bins. */
  occupancyEntropy: number;
  /** Share of walker-time in the busiest 10% of bins (lower = more spread out). */
  top10Share: number;
  /** Fraction of walkable 1 m bins visited at least once. */
  coverage: number;
  /** Home -> elsewhere -> home loops completed, per walker per game day. */
  routineCyclesPerDay: number;
  /** Walker-time outdoors at night / walker-time at night. */
  nightOutdoorFraction: number;
  /** Share of walker-time spent outdoors. */
  outdoorFraction: number;
  /** Share of walkers outdoors for each hour of the day (0..23). */
  outdoorByHour: number[];
  /** Dwells at a place that was closed at the time. */
  closedVisits: number;
  /** Outdoor-place dwells per hour, dry vs rain. */
  outdoorVisitsDry: number;
  outdoorVisitsRain: number;
  carNearMisses: number;
  walkerOverlaps: number;
  playerBumps: number;
  bumps: number | null;
  replans: number | null;
  unstuck: number | null;
  chats: number | null;
  msPerStep: number;
}

export interface RunOpts {
  days?: number;
  dt?: number;
  seed?: number;
  /** The game's fixed atmosphere (same clock as CityLife). Omitted: a 24 h day with rain every other day. */
  atmosphere?: { timeOfDay: 'day' | 'night'; weather: 'sunny' | 'rainy' };
}

const BIN = 1;
const BX = Math.ceil((NX * CELL) / BIN);
const BZ = Math.ceil((NZ * CELL) / BIN);

export function runSim(mind: Mind, { days = 3, dt = 1 / 30, seed = 77, atmosphere }: RunOpts = {}): Metrics {
  const town = buildTown();
  const brains = cityBrains();
  const rand = mulberry32(seed);
  const cars = makeCars(14);
  const player: Vec2 = { x: 0, z: 1.4 };
  let pPath: Vec2[] = [];
  let pi = 0;
  let pWait = 0;
  const pr = mulberry32(seed + 1);
  const nW = mind.walkers.length;
  const total = Math.round((days * 24 * SECS_PER_HOUR) / dt);

  const walkable = new Uint8Array(BX * BZ);
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) if (town.grid.kind[j * NX + i] !== BLOCK) walkable[Math.floor((j * CELL) / BIN) * BX + Math.floor((i * CELL) / BIN)] = 1;
  const nWalkable = walkable.reduce((a, v) => a + v, 0);
  const occ = new Float64Array(BX * BZ);

  const binOf = (x: number, z: number) => Math.max(0, Math.min(BZ - 1, Math.floor((z - -11.6) / BIN))) * BX + Math.max(0, Math.min(BX - 1, Math.floor((x - -18) / BIN)));
  void ix;
  void iz;

  const ref = mind.walkers.map(() => ({ x: 1e9, z: 1e9, t: 0, moving: true }));
  const dwell = mind.walkers.map(() => ({ poi: -1, since: 0, counted: false, seq: [] as number[] }));
  const home = mind.walkers.map((_, i) => mind.homeOf(i));
  const cycles = mind.walkers.map(() => ({ out: false, n: 0 }));

  let collW = 0;
  let collP = 0;
  let moveSecs = 0;
  let stuckSecs = 0;
  let visits = 0;
  let closed = 0;
  let outdoorDry = 0;
  let outdoorRain = 0;
  const hourOut = new Float64Array(24);
  const hourN = new Float64Array(24);
  let nightSteps = 0;
  let nightOut = 0;
  let nearMiss = 0;
  let overlaps = 0;
  let playerBumps = 0;
  let wallMs = 0;

  const people: Vec2[] = [...mind.walkers, player];

  const isRaining = (t: number) => (atmosphere ? atmosphere.weather === 'rainy' : rainAt(t));

  for (let s = 0; s < total; s++) {
    const t = s * dt;
    const hour = atmosphere ? gameHour(t, atmosphere.timeOfDay === 'night') : hourAt(t);
    const rain = isRaining(t);
    // scripted player: strolls between places at 3 m/s, ignoring strangers
    if (pi >= pPath.length) {
      if ((pWait -= dt) <= 0) {
        const p = town.pois[Math.floor(pr() * town.pois.length)];
        pPath = findPath(town.grid, player, { x: p.sx, z: p.sz });
        pi = 1;
        pWait = 2;
      }
    } else {
      const wp = pPath[pi];
      const d = Math.hypot(wp.x - player.x, wp.z - player.z);
      if (d < 0.2) pi++;
      else {
        const m = moveSafe(town.grid, player, player.x + ((wp.x - player.x) / d) * 3.0 * dt, player.z + ((wp.z - player.z) / d) * 3.0 * dt);
        player.x = m.x;
        player.z = m.z;
      }
    }
    for (let i = 0; i < nW; i++) {
      people[i] = mind.walkers[i].intent === 'inside' ? { x: 99, z: 99 } : mind.walkers[i];
    }
    people[nW] = player;
    stepCars(cars, dt, { green: carsHaveGreen(t), people, rand, driver: (g, v) => driveShare(brains.driver, g, v) });

    const env: Env = { t, hour, rain, cars, player, rand: pr };
    const t0 = performance.now();
    mind.step(env, dt);
    wallMs += performance.now() - t0;

    const night = isNightHour(hour);
    for (let i = 0; i < nW; i++) {
      const a = mind.walkers[i];
      const inside = a.intent === 'inside';
      hourN[Math.floor(hour)]++;
      if (!inside) hourOut[Math.floor(hour)]++;
      if (night) {
        nightSteps++;
        if (!inside) nightOut++;
      }
      if (!inside) {
        if (solidAt(town.grid, a.x, a.z)) collW++;
        occ[binOf(a.x, a.z)]++;
        for (const c of cars) if (c.active && c.speed > 0.3 && Math.hypot(c.x - a.x, c.z - a.z) < 0.45) nearMiss++;
        if (Math.hypot(player.x - a.x, player.z - a.z) < 0.35) playerBumps++;
        for (let j = i + 1; j < nW; j++) {
          const o = mind.walkers[j];
          if (o.intent !== 'inside' && Math.hypot(o.x - a.x, o.z - a.z) < 0.4) overlaps++;
        }
      }
      // stuck windows of 10 s: wanting to move but going nowhere
      const r = ref[i];
      if (a.intent !== 'move') r.moving = false;
      if (t - r.t >= 10) {
        if (r.moving) {
          moveSecs += 10;
          if (Math.hypot(a.x - r.x, a.z - r.z) < 0.3) stuckSecs += 10;
        }
        r.x = a.x;
        r.z = a.z;
        r.t = t;
        r.moving = true;
      }
      // dwell detection
      let near = -1;
      for (let k = 0; k < town.pois.length; k++) if (Math.hypot(town.pois[k].sx - a.x, town.pois[k].sz - a.z) < 1.0) near = k;
      const d = dwell[i];
      const stopped = inside || a.intent === 'idle';
      if (near !== d.poi || !stopped) {
        d.poi = stopped ? near : -1;
        d.since = t;
        d.counted = false;
      } else if (!d.counted && near >= 0 && t - d.since >= 1.5) {
        d.counted = true;
        visits++;
        const p = town.pois[near];
        if (!isOpen(p, hour)) closed++;
        if (p.kind === KIND.outdoor) rain ? outdoorRain++ : outdoorDry++;
        const c = cycles[i];
        if (near === home[i]) {
          if (c.out) c.n++;
          c.out = false;
        } else c.out = true;
      }
    }
    for (const p of mind.pets) if (solidAt(town.grid, p.x, p.z)) collP++;
  }

  const hours = (total * dt) / SECS_PER_HOUR;
  const sum = occ.reduce((a, v) => a + v, 0) || 1;
  let ent = 0;
  for (let k = 0; k < occ.length; k++) if (occ[k] > 0) ent -= (occ[k] / sum) * Math.log(occ[k] / sum);
  const sorted = Array.from(occ).filter((_, k) => walkable[k]).sort((a, b) => b - a);
  const top = sorted.slice(0, Math.ceil(sorted.length * 0.1)).reduce((a, v) => a + v, 0);
  const g = mind.goals?.();
  const rainHours = Math.max(1e-9, (() => {
    let n = 0;
    for (let s = 0; s < total; s += 30) if (isRaining(s * dt)) n++;
    return (n * 30 * dt) / SECS_PER_HOUR;
  })());
  return {
    name: mind.name,
    steps: total,
    simHours: hours,
    walkerCount: nW,
    walkerCollisionSteps: collW,
    petCollisionSteps: collP,
    stuckFraction: moveSecs ? stuckSecs / moveSecs : 0,
    visitsPerWalkerHour: visits / nW / hours,
    goalSuccess: g ? g.reached / Math.max(1, g.picked) : null,
    goalsPicked: g ? g.picked : null,
    occupancyEntropy: ent / Math.log(Math.max(2, nWalkable)),
    top10Share: top / sum,
    coverage: occ.reduce((a, v, k) => a + (v > 0 && walkable[k] ? 1 : 0), 0) / nWalkable,
    routineCyclesPerDay: cycles.reduce((a, c) => a + c.n, 0) / nW / (hours / 24),
    nightOutdoorFraction: nightSteps ? nightOut / nightSteps : 0,
    outdoorFraction: hourOut.reduce((a, v) => a + v, 0) / (total * nW),
    outdoorByHour: Array.from(hourOut, (v, h) => Math.round((v / Math.max(1, hourN[h])) * 100) / 100),
    closedVisits: closed,
    outdoorVisitsDry: outdoorDry / Math.max(1e-9, hours - rainHours),
    outdoorVisitsRain: outdoorRain / rainHours,
    carNearMisses: nearMiss,
    walkerOverlaps: overlaps,
    playerBumps,
    bumps: g ? g.bumps : null,
    replans: g ? g.replans : null,
    unstuck: g ? g.unstuck : null,
    chats: g ? g.chats : null,
    msPerStep: wallMs / total,
  };
}
