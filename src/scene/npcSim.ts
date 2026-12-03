import type { Net } from './brain';
import { critterStep, type CritterState } from './cityBrains';
import { canStartCrossing, type Car } from './cityLifeLogic';
import { NPC_SPECS, POIS, visitorSpec, isNightHour, isOpen, placeUtility, KIND, SECS_PER_HOUR, type NpcSpec, type Town } from './npcTown';
import { FREE, ROAD, ZEBRA, findPath, kindAt, moveSafe, noWall, sense, type Vec2 } from './npcNav';
import { steerStep, type NpcBrains } from './npcBrains';

export { SECS_PER_HOUR };

export type Intent = 'move' | 'wait' | 'inside' | 'chat' | 'idle';

export interface World {
  town: Town;
  brains: NpcBrains;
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
  state: 'idle' | 'walk' | 'inside' | 'chat' | 'gone';
  waiting: boolean;
  /** Index into POIS of the current goal, or of the place the NPC is at/in. */
  goal: number;
  at: number;
  path: Vec2[];
  pi: number;
  timer: number;
  last: number[];
  chatCd: number;
  /** Drives in from the car park: a few stops, then back to the car and gone. */
  visitor: boolean;
  trips: number;
  maxTrips: number;
  refX: number;
  refZ: number;
  /** Walking seconds since the last progress check. Summed from dt: a clock jump while frozen must not count. */
  refAge: number;
  stuckRuns: number;
  /** Seconds left walking straight at the waypoint instead of using the steering net. */
  direct: number;
  trail: Vec2[];
  trailT: number;
  /** Walking seconds without getting closer to the current waypoint (orbit watchdog), and the closest so far. */
  piAge: number;
  wpBest: number;
  stats: NpcStats;
}

export const intentOf = (n: Npc): Intent =>
  n.state === 'inside' || n.state === 'gone' ? 'inside' : n.state === 'chat' ? 'chat' : n.state === 'idle' ? 'idle' : n.waiting ? 'wait' : 'move';

export function makeNpc(i: number, town: Town, spec: NpcSpec = NPC_SPECS[i % NPC_SPECS.length]): Npc {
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
    visitor: false,
    trips: 0,
    maxTrips: 0,
    refX: home.sx,
    refZ: home.sz,
    refAge: 0,
    stuckRuns: 0,
    direct: 0,
    trail: [],
    trailT: 0,
    piAge: 0,
    wpBest: Infinity,
    stats: { goals: 0, arrivals: 0, failedPaths: 0, bumps: 0, replans: 0, unstuck: 0, chats: 0, stuckSeconds: 0 },
  };
}

/** How adventurous the pick is: higher spreads choices over less wanted places. */
const PLAN_TEMP = 0.3;

/** Every place this resident could head for now, with its utility. */
export function scorePlaces(n: Npc, w: World): Array<{ k: number; score: number }> {
  const out: Array<{ k: number; score: number }> = [];
  for (let k = 0; k < POIS.length; k++) {
    const p = w.town.pois[k];
    const dist = Math.hypot(p.sx - n.x, p.sz - n.z);
    // only places still open when we get there (the walked path is ~1.5x the straight line)
    if (k === n.at || (w.rain && p.kind === KIND.outdoor) || !isOpen(p, w.hour) || !isOpen(p, w.hour + (dist * 1.5) / (n.spec.speed * SECS_PER_HOUR) + 0.2)) continue;
    const c = {
      hour: w.hour,
      rain: w.rain,
      kind: p.kind,
      dist,
      taste: p.kind === KIND.home ? (k === n.spec.home ? 1 : 0) : n.spec.taste[p.kind],
      since: (w.t - n.last[k]) / SECS_PER_HOUR,
    };
    // nobody walks into a stranger's house
    if (p.kind === KIND.home && (k !== n.spec.home || n.visitor)) continue;
    out.push({ k, score: placeUtility(c) });
  }
  return out;
}

function chooseGoal(n: Npc, w: World): number {
  const places = scorePlaces(n, w);
  if (!places.length) return -1;
  const scores = places.map((p) => p.score);
  const m = Math.max(...scores);
  let tot = 0;
  const ps = scores.map((s) => (tot += Math.exp((s - m) / PLAN_TEMP)));
  const r = w.rand() * tot;
  return (places[ps.findIndex((p) => r <= p)] ?? places[0]).k;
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
  n.piAge = 0;
  n.wpBest = Infinity;
  n.direct = 0;
  n.state = 'walk';
  n.refX = n.x;
  n.refZ = n.z;
  n.refAge = 0;
  return true;
}

/** True when walking onto road cell (nx,nz) is safe right now (zebra rules, then a gap in traffic). */
function gateOpen(w: World, nx: number, nz: number): boolean {
  const k = kindAt(w.town.grid, nx, nz);
  if (k === ZEBRA) {
    // every zebra has a light now: step out only on the pedestrian (red-for-cars) phase
    return canStartCrossing(w.t);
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
  if (n.visitor && n.goal === n.spec.home) {
    n.state = 'gone'; // back in the car
    n.at = n.goal;
    n.path = [];
    return;
  }
  if (n.visitor) n.trips++;
  n.at = n.goal;
  n.last[n.goal] = w.t;
  n.path = [];
  n.waiting = false;
  // shut while we walked over: turn away at once and pick somewhere else
  if (!isOpen(p, w.hour)) {
    n.state = 'idle';
    n.timer = 0;
    return;
  }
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
    if (o === n || o.state === 'inside' || o.state === 'gone') continue;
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

/** A visitor for car park bay `i`, parked out of sight until `emerge`. */
export function makeVisitor(i: number, town: Town): Npc {
  const n = makeNpc(i, town, visitorSpec(i));
  n.visitor = true;
  n.state = 'gone';
  return n;
}

/** The driver steps out of the car at (x,z) and heads for 1-2 places. */
export function emerge(n: Npc, x: number, z: number, w: World): void {
  n.x = x;
  n.z = z;
  n.state = 'idle';
  n.timer = 0.8;
  n.trips = 0;
  n.maxTrips = 1 + Math.floor(w.rand() * 2);
  n.at = n.spec.home;
  n.last.fill(-1e9);
}

export function stepNpc(n: Npc, others: readonly Npc[], w: World, dt: number): void {
  if (n.state === 'gone') return;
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
      n.piAge = 0;
      n.timer = 0.5;
      n.refX = n.x;
      n.refZ = n.z;
      n.refAge = 0;
    }
    return;
  }
  // only on plain ground: stopping to chat on a road or zebra holds up the traffic
  if (toPlayer < 1.7 && n.chatCd <= 0 && !w.rain && kindAt(w.town.grid, n.x, n.z) === FREE) {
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
    const g = n.visitor && n.trips >= n.maxTrips ? n.spec.home : chooseGoal(n, w);
    if (n.visitor && g < 0 ? !plan(n, w, n.spec.home) : g < 0 || !plan(n, w, g)) n.timer = 2;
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
  const dist = Math.hypot(wp.x - n.x, wp.z - n.z);
  // a corner waypoint only counts once the next one is in sight, or the walker presses into the wall it rounds
  if (dist < (last ? 0.35 : 0.5) && (last || dist < 0.2 || noWall(w.town.grid, n, n.path[n.pi + 1]))) {
    if (last) arrive(n, w);
    else {
      n.pi++;
      n.piAge = 0;
      n.wpBest = Infinity;
    }
    return;
  }
  // orbiting a waypoint (the net circles past a narrow gap): walk the path itself for a while
  n.refAge += dt;
  if (dist < n.wpBest - 0.3) {
    n.wpBest = dist;
    n.piAge = 0;
  } else n.piAge += dt;
  if (n.piAge > 6) {
    n.stats.unstuck++;
    if (!plan(n, w, n.goal)) n.state = 'idle';
    n.direct = 3;
    return;
  }
  near.length = 0;
  for (const o of others) if (o !== n && o.state !== 'inside' && o.state !== 'gone' && Math.abs(o.x - n.x) < 3 && Math.abs(o.z - n.z) < 3) near.push(o);
  if (toPlayer < 3 && w.player) near.push(w.player);
  // a stopped car is yielding to us: whiskers ignore it, or the pair would stare at each other forever
  for (const c of w.cars) if (c.active && c.speed > 0.3 && Math.abs(c.x - n.x) < 3 && Math.abs(c.z - n.z) < 3) near.push(c);
  sense(w.town.grid, n.x, n.z, n.th, near, whisk);
  const vmax = n.spec.speed * (w.rain ? 1.25 : 1);
  if (n.direct > 0) n.th = Math.atan2(wp.z - n.z, wp.x - n.x);
  // gate: do not step onto a road or zebra unless it is safe
  const cur = kindAt(w.town.grid, n.x, n.z);
  const ahead = kindAt(w.town.grid, n.x + Math.cos(n.th) * 0.45, n.z + Math.sin(n.th) * 0.45);
  if ((ahead === ROAD || ahead === ZEBRA) && (ahead === ROAD || (cur !== ROAD && cur !== ZEBRA)) && !gateOpen(w, n.x + Math.cos(n.th) * 0.45, n.z + Math.sin(n.th) * 0.45)) {
    n.waiting = true;
    separate(n, others, w, dt);
    n.piAge = 0;
    n.refAge = 0;
    n.refX = n.x;
    n.refZ = n.z;
    return;
  }
  n.waiting = false;
  if (n.direct > 0) {
    n.direct -= dt;
    // no whiskers here, so wait rather than walk through the player
    const p = w.player;
    if (!p || toPlayer > 0.6 || (p.x - n.x) * Math.cos(n.th) + (p.z - n.z) * Math.sin(n.th) <= 0) {
      const m = moveSafe(w.town.grid, n, n.x + Math.cos(n.th) * vmax * dt, n.z + Math.sin(n.th) * vmax * dt);
      n.x = m.x;
      n.z = m.z;
      if (m.bumped) n.stats.bumps++;
    }
  } else if (steerStep(w.brains.steer, w.town.grid, n, wp.x, wp.z, whisk, vmax, dt, buf).bumped) n.stats.bumps++;
  // stuck watchdog: no progress for 2 s while meant to move -> replan; twice in a row -> also walk the path directly
  if (n.refAge >= 2) {
    if (Math.hypot(n.x - n.refX, n.z - n.refZ) < 0.3) {
      n.stats.stuckSeconds += 2;
      n.stuckRuns++;
      n.th += (w.rand() - 0.5) * 2.4; // shake loose from a head-on stand-off
      n.stats.replans++;
      const giveUpSteering = n.stuckRuns >= 2;
      if (!plan(n, w, n.goal)) n.state = 'idle';
      if (giveUpSteering) {
        // steering keeps failing here: walk the path itself for a while (no teleport, the player may be looking)
        n.direct = 3;
        n.stats.unstuck++;
        n.stuckRuns = 0;
      }
    } else n.stuckRuns = 0;
    n.refX = n.x;
    n.refZ = n.z;
    n.refAge = 0;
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
