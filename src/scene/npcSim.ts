import type { Net } from './brain';
import { critterStep, mayCross, type CritterState } from './cityBrains';
import { CROSSWALK_XS, canStartCrossing, type Car } from './cityLifeLogic';
import { NPC_SPECS, POIS, isNightHour, isOpen, KIND, type NpcSpec, type Town } from './npcTown';
import { ROAD, ZEBRA, findPath, kindAt, moveSafe, sense, snapToFree, type Vec2 } from './npcNav';
import { PLAN_TEMP, planScore, steerStep, type NpcBrains } from './npcBrains';

/** Seconds of play per game hour: one day lasts 24 minutes (a trip across town takes 1-2 game hours). */
export const SECS_PER_HOUR = 60;

export type Intent = 'move' | 'wait' | 'inside' | 'chat' | 'idle';

export interface World {
  town: Town;
  brains: NpcBrains;
  crosser: Net;
  critter: Net;
  cars: readonly Car[];
  player: Vec2 | null;
  t: number;
  hour: number;
  rain: boolean;
  rand: () => number;
}

export interface NpcStats {
  goals: number;
  arrivals: number;
  failedPaths: number;
  bumps: number;
  replans: number;
  unstuck: number;
  chats: number;
  stuckSeconds: number;
}

export interface Npc {
  id: number;
  spec: NpcSpec;
  x: number;
  z: number;
  th: number;
  state: 'idle' | 'walk' | 'inside' | 'chat';
  waiting: boolean;
  /** Index into POIS of the current goal, or of the place the NPC is at/in. */
  goal: number;
  at: number;
  path: Vec2[];
  pi: number;
  timer: number;
  last: number[];
  chatCd: number;
  refX: number;
  refZ: number;
  refT: number;
  stuckRuns: number;
  trail: Vec2[];
  trailT: number;
  /** Time the walker last advanced along its path (orbit watchdog). */
  piT: number;
  stats: NpcStats;
}

export const intentOf = (n: Npc): Intent =>
  n.state === 'inside' ? 'inside' : n.state === 'chat' ? 'chat' : n.state === 'idle' ? 'idle' : n.waiting ? 'wait' : 'move';

export function makeNpc(i: number, town: Town): Npc {
  const spec = NPC_SPECS[i % NPC_SPECS.length];
  const home = town.pois[spec.home];
  return {
    id: i,
    spec,
    x: home.sx + (i % 3) * 0.3,
    z: home.sz,
    th: i,
    state: 'idle',
    waiting: false,
    goal: spec.home,
    at: spec.home,
    path: [],
    pi: 0,
    timer: i * 2.5,
    last: POIS.map(() => -1e9),
    chatCd: 0,
    refX: home.sx,
    refZ: home.sz,
    refT: 0,
    stuckRuns: 0,
    trail: [],
    trailT: 0,
    piT: 0,
    stats: { goals: 0, arrivals: 0, failedPaths: 0, bumps: 0, replans: 0, unstuck: 0, chats: 0, stuckSeconds: 0 },
  };
}

function chooseGoal(n: Npc, w: World): number {
  const scores: number[] = [];
  const idx: number[] = [];
  for (let k = 0; k < POIS.length; k++) {
    const p = w.town.pois[k];
    const dist = Math.hypot(p.sx - n.x, p.sz - n.z);
    // only places that will still be open when we get there (walking ~1 game hour per 3 min)
    if (k === n.at || (w.rain && p.kind === KIND.outdoor) || !isOpen(p, w.hour) || !isOpen(p, w.hour + dist / (n.spec.speed * SECS_PER_HOUR) + 0.2)) continue;
    const c = {
      hour: w.hour,
      rain: w.rain,
      kind: p.kind,
      open: true,
      dist,
      taste: p.kind === KIND.home ? (k === n.spec.home ? 1 : 0) : n.spec.taste[p.kind],
      since: (w.t - n.last[k]) / SECS_PER_HOUR,
      isHome: k === n.spec.home,
    };
    // nobody walks into a stranger's house
    if (p.kind === KIND.home && k !== n.spec.home) continue;
    idx.push(k);
    scores.push(planScore(w.brains.planner, c));
  }
  if (!idx.length) return -1;
  const m = Math.max(...scores);
  let tot = 0;
  const ps = scores.map((s) => (tot += Math.exp((s - m) / PLAN_TEMP)));
  const r = w.rand() * tot;
  return idx[ps.findIndex((p) => r <= p)] ?? idx[0];
}

function plan(n: Npc, w: World, goal: number): boolean {
  const p = w.town.pois[goal];
  const path = findPath(w.town.grid, n, { x: p.sx, z: p.sz });
  if (path.length < 2) {
    n.stats.failedPaths++;
    return false;
  }
  n.goal = goal;
  n.path = path;
  n.pi = 1;
  n.piT = w.t;
  n.state = 'walk';
  n.refX = n.x;
  n.refZ = n.z;
  n.refT = w.t;
  return true;
}

/** True when walking onto road cell (nx,nz) is safe right now (zebra rules, then a gap in traffic). */
function gateOpen(w: World, nx: number, nz: number): boolean {
  const k = kindAt(w.town.grid, nx, nz);
  if (k === ZEBRA) {
    const cx = CROSSWALK_XS.reduce((b, c) => (Math.abs(c - nx) < Math.abs(b - nx) ? c : b));
    return cx === 0 ? canStartCrossing(w.t) : mayCross(w.crosser, w.cars, cx);
  }
  for (const c of w.cars) {
    if (!c.active || c.speed < 0.3) continue;
    const dx = nx - c.x;
    const dz = nz - c.z;
    const ahead = dx * c.hx + dz * c.hz;
    if (ahead > -0.8 && ahead < 3.4 && Math.abs(dx * c.hz - dz * c.hx) < 1.0) return false;
  }
  return true;
}

const near: Vec2[] = [];
const whisk = [0, 0, 0, 0, 0];
const buf: number[] = [];

function arrive(n: Npc, w: World): void {
  const p = w.town.pois[n.goal];
  n.stats.arrivals++;
  n.at = n.goal;
  n.last[n.goal] = w.t;
  n.path = [];
  n.waiting = false;
  if (p.kind === KIND.outdoor) {
    n.state = 'idle';
    n.timer = 6 + w.rand() * 10;
  } else {
    n.state = 'inside';
    n.timer = 8 + w.rand() * 12;
  }
}

/** Gentle push away from anyone standing too close (loiterers, people queueing at a zebra). */
function separate(n: Npc, others: readonly Npc[], w: World, dt: number): void {
  for (const o of others) {
    if (o === n || o.state === 'inside') continue;
    const dx = n.x - o.x;
    const dz = n.z - o.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.6) {
      const k = (0.6 - d) / (d || 1);
      const m = moveSafe(w.town.grid, n, n.x + (d ? dx : 1) * k * dt * 2, n.z + (d ? dz : 0) * k * dt * 2);
      n.x = m.x;
      n.z = m.z;
    }
  }
}

export function stepNpc(n: Npc, others: readonly Npc[], w: World, dt: number): void {
  n.timer -= dt;
  n.chatCd -= dt;
  n.trailT += dt;
  if (n.trailT > 0.15) {
    n.trailT = 0;
    n.trail.push({ x: n.x, z: n.z });
    if (n.trail.length > 6) n.trail.shift();
  }
  if (n.state === 'inside') {
    const atHome = n.at === n.spec.home;
    if (n.timer <= 0 && !(atHome && (isNightHour(w.hour) || w.hour < 6.5))) {
      const p = w.town.pois[n.at];
      n.x = p.sx;
      n.z = p.sz;
      n.state = 'idle';
      n.timer = 0.5 + w.rand() * 2;
    }
    return;
  }
  const toPlayer = w.player ? Math.hypot(w.player.x - n.x, w.player.z - n.z) : Infinity;
  if (n.state === 'chat') {
    // face the player, then carry on
    if (w.player) {
      const want = Math.atan2(w.player.z - n.z, w.player.x - n.x);
      n.th += Math.atan2(Math.sin(want - n.th), Math.cos(want - n.th)) * Math.min(1, dt * 6);
    }
    if (n.timer <= 0) {
      n.state = n.path.length ? 'walk' : 'idle';
      n.piT = w.t;
      n.timer = 0.5;
      n.refX = n.x;
      n.refZ = n.z;
      n.refT = w.t;
    }
    return;
  }
  if (toPlayer < 1.7 && n.chatCd <= 0 && !w.rain) {
    n.chatCd = 30;
    if (w.rand() < 0.5) {
      n.state = 'chat';
      n.timer = 2.5;
      n.stats.chats++;
      n.waiting = false;
      return;
    }
  }
  if (n.state === 'idle') {
    n.waiting = false;
    separate(n, others, w, dt);
    if (n.timer > 0) return;
    const g = chooseGoal(n, w);
    if (g < 0 || !plan(n, w, g)) n.timer = 2;
    else n.stats.goals++;
    return;
  }
  // walking: rain cancels trips to open-air places
  if (w.rain && w.town.pois[n.goal].kind === KIND.outdoor) {
    n.state = 'idle';
    n.path = [];
    n.timer = 0;
    return;
  }
  const wp = n.path[n.pi];
  const last = n.pi === n.path.length - 1;
  if (Math.hypot(wp.x - n.x, wp.z - n.z) < (last ? 0.35 : 0.5)) {
    if (last) arrive(n, w);
    else {
      n.pi++;
      n.piT = w.t;
    }
    return;
  }
  // orbiting a waypoint it cannot quite reach: skip it, or re-snap if it is the last
  if (w.t - n.piT > 12) {
    n.stats.unstuck++;
    n.piT = w.t;
    if (!last) n.pi++;
    else if (!plan(n, w, n.goal)) n.state = 'idle';
    return;
  }
  near.length = 0;
  for (const o of others) if (o !== n && o.state !== 'inside' && Math.abs(o.x - n.x) < 3 && Math.abs(o.z - n.z) < 3) near.push(o);
  if (toPlayer < 3 && w.player) near.push(w.player);
  // a stopped car is yielding to us: whiskers ignore it, or the pair would stare at each other forever
  for (const c of w.cars) if (c.active && c.speed > 0.3 && Math.abs(c.x - n.x) < 3 && Math.abs(c.z - n.z) < 3) near.push(c);
  sense(w.town.grid, n.x, n.z, n.th, near, whisk);
  const vmax = n.spec.speed * (w.rain ? 1.25 : 1);
  // gate: do not step onto a road or zebra unless it is safe
  const cur = kindAt(w.town.grid, n.x, n.z);
  const ahead = kindAt(w.town.grid, n.x + Math.cos(n.th) * 0.45, n.z + Math.sin(n.th) * 0.45);
  if ((ahead === ROAD || ahead === ZEBRA) && (ahead === ROAD || (cur !== ROAD && cur !== ZEBRA)) && !gateOpen(w, n.x + Math.cos(n.th) * 0.45, n.z + Math.sin(n.th) * 0.45)) {
    n.waiting = true;
    separate(n, others, w, dt);
    n.piT = w.t;
    n.refT = w.t;
    n.refX = n.x;
    n.refZ = n.z;
    return;
  }
  n.waiting = false;
  const r = steerStep(w.brains.steer, w.town.grid, n, wp.x, wp.z, whisk, vmax, dt, buf);
  if (r.bumped) n.stats.bumps++;
  // stuck watchdog: no progress for 3 s while meant to move -> replan, then hop to the next waypoint
  if (w.t - n.refT >= 3) {
    if (Math.hypot(n.x - n.refX, n.z - n.refZ) < 0.3) {
      n.stats.stuckSeconds += 3;
      n.stuckRuns++;
      n.stats.replans++;
      if (n.stuckRuns >= 2) {
        const s = snapToFree(w.town.grid, wp.x, wp.z, 1.5);
        if (s) {
          n.x = s.x;
          n.z = s.z;
        }
        n.stats.unstuck++;
        n.stuckRuns = 0;
      }
      if (!plan(n, w, n.goal)) n.state = 'idle';
    } else n.stuckRuns = 0;
    n.refX = n.x;
    n.refZ = n.z;
    n.refT = w.t;
  }
}

// ---------------------------------------------------------------- pets

export interface Pet extends CritterState {
  bumps: number;
  unstuck: number;
}

export const makePet = (x: number, z: number): Pet => ({ x, z, th: 0, bumps: 0, unstuck: 0 });

export function nearestCar(cars: readonly Car[], x: number, z: number): Vec2 | null {
  let best: Vec2 | null = null;
  let bd = 3;
  for (const c of cars) {
    if (!c.active) continue;
    const d = Math.hypot(c.x - x, c.z - z);
    if (d < bd) {
      bd = d;
      best = c;
    }
  }
  return best;
}

/** Moves a critter with the shared steering net, then keeps it out of walls and water. Returns its speed. */
export function stepPet(p: Pet, goal: Vec2, vmax: number, w: World, dt: number): number {
  const from = { x: p.x, z: p.z };
  const sp = critterStep(w.critter, p, goal, nearestCar(w.cars, p.x, p.z), vmax, dt);
  const m = moveSafe(w.town.grid, from, p.x, p.z);
  if (m.bumped) p.bumps++;
  p.x = m.x;
  p.z = m.z;
  return sp;
}

/** The dog trails its owner's breadcrumbs (always walkable) and hops back to them if it falls behind. */
export function stepDog(dog: Pet, owner: Npc, w: World, dt: number): number {
  const goal = owner.trail[0] ?? owner;
  if (Math.hypot(goal.x - dog.x, goal.z - dog.z) > 4.5) {
    dog.x = goal.x;
    dog.z = goal.z;
    dog.unstuck++;
  }
  return stepPet(dog, goal, 1.6, w, dt);
}

/** Kerb spots the cat likes; when it rains it picks the one nearest the bakery awning. */
export const CAT_SPOTS: readonly Vec2[] = [
  { x: -4.8, z: -2.0 },
  { x: -3.0, z: -2.0 },
  { x: -1.8, z: -2.0 },
  { x: 1.8, z: -2.0 },
  { x: 3.2, z: -2.05 },
  { x: 5.8, z: -2.0 },
];

export interface CatMind {
  goal: Vec2;
  until: number;
}

export function stepCat(cat: Pet, mind: CatMind, w: World, dt: number): number {
  if (w.t > mind.until) {
    mind.goal = w.rain ? CAT_SPOTS[4] : CAT_SPOTS[Math.floor(w.rand() * CAT_SPOTS.length)];
    mind.until = w.t + 3 + w.rand() * 5;
  }
  return stepPet(cat, mind.goal, 0.9, w, dt);
}
