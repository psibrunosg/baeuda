import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { HALL_IDEAS, INITIAL, tap, validTargets, type HallTarget } from '../../domain/townHallDebate';
import { CAMPSITE_TOWN_DOOR } from '../campsiteLayout';
import { NEWS_TOWN_DOOR } from '../newsStudioLayout';
import { ECO_PARK_TOWN_DOOR, ECO_PARK_TOWN_RETURN } from '../ecoParkLayout';
import { SUPERMARKET_TOWN_DOOR, SUPERMARKET_TOWN_RETURN } from '../supermarketLayout';
import {
  HALL_AISLE_Z,
  HALL_BACK_Z,
  HALL_CHAIRS,
  HALL_CLOCK_AT,
  HALL_CLOCK_R,
  HALL_EXIT,
  HALL_IDEA_SPOTS,
  HALL_OBSTACLES,
  HALL_TARGETS,
  HALL_TOWN_DOOR,
  HALL_TOWN_OBSTACLES,
  HALL_TOWN_RETURN,
  HALL_TREES,
  hallBlocked,
  type HallSpot,
} from '../townHallLayout';
import { HALL_GEOMETRY } from '../townHallProps';
import { merge } from '../toyKit';
import { isWaterBlocked, TOWN_OBSTACLES } from '../townObstacles';
import { ACTIVE_WORLD_MAPS, resolveObstacleCollision, WORLD_MAP_REGISTRY, type Aabb } from '../worldNavigation';

const config = WORLD_MAP_REGISTRY.town_hall;
const town = WORLD_MAP_REGISTRY.town;
type Pt = readonly [number, number];
const spawn: Pt = [config.defaultSpawn.x, config.defaultSpawn.z];
const spots = Object.entries(HALL_TARGETS) as [HallTarget, HallSpot][];
const exit: Pt = [HALL_EXIT.position[0], HALL_EXIT.position[2]];
const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const distToBox = (x: number, z: number, o: Aabb) => Math.hypot(Math.max(o.minX - x, 0, x - o.maxX), Math.max(o.minZ - z, 0, z - o.maxZ));
const clearance = (path: readonly Pt[], obstacles: readonly Aabb[]) =>
  Math.min(...path.flatMap(([x, z]) => obstacles.map((o) => distToBox(x, z, o))));

/** Walks as the maps do (3.2 m/s, 60 fps, slide along obstacles). */
function walk(from: Pt, to: Pt, obstacles = HALL_OBSTACLES, bounds = config.bounds, blocker = hallBlocked) {
  let [x, z] = from;
  const step = 3.2 / 60;
  const path: Pt[] = [[x, z]];
  for (let i = 0; i < 60 * 40; i++) {
    const d = Math.hypot(to[0] - x, to[1] - z);
    if (d < 0.08) break;
    const s = Math.min(d, step);
    const [nx, nz] = resolveObstacleCollision(
      THREE.MathUtils.clamp(x + ((to[0] - x) / d) * s, bounds.minX, bounds.maxX),
      THREE.MathUtils.clamp(z + ((to[1] - z) / d) * s, bounds.minZ, bounds.maxZ),
      x,
      z,
      obstacles,
      blocker,
    );
    if (Math.hypot(nx - x, nz - z) < s * 0.15) break;
    [x, z] = [nx, nz];
    path.push([x, z]);
  }
  return { end: [x, z] as Pt, path };
}

/** Every walk the mission can ask for: from where the learner is to each target that moves it on. */
function missionMoves() {
  const moves = new Map<string, { from: Pt; to: HallTarget }>();
  const seen = new Set<string>();
  const visit = (state: typeof INITIAL, from: Pt) => {
    const key = `${JSON.stringify(state)} ${from}`;
    if (seen.has(key)) return;
    seen.add(key);
    for (const to of validTargets(state)) {
      moves.set(`${from} ${to}`, { from, to });
      visit(tap(state, to).state, HALL_TARGETS[to].stand);
    }
  };
  visit(INITIAL, spawn);
  return [...moves.values()];
}

describe('town hall map', () => {
  it('is an active exterior with the way back out of reach of the spawn and the stands', () => {
    expect(ACTIVE_WORLD_MAPS).toContain('town_hall');
    expect(config.kind).toBe('exterior');
    expect(dist(spawn, exit)).toBeGreaterThan(HALL_EXIT.proximityRadius);
    for (const [id, { stand }] of spots) expect(dist(stand, exit), id).toBeGreaterThan(HALL_EXIT.proximityRadius);
  });

  it('builds every merged geometry', () => {
    for (const [kind, parts] of Object.entries(HALL_GEOMETRY)) {
      expect(merge(parts()).getAttribute('position').count, kind).toBeGreaterThan(0);
    }
  });

  it('keeps the targets near the middle and the chairs and trees out of the way', () => {
    for (const [id, { at }] of spots) expect(Math.abs(at[0]), id).toBeLessThanOrEqual(3);
    for (const [x, z] of HALL_CHAIRS) {
      expect(hallBlocked(x, z), `${x} ${z}`).toBe(true);
      expect(z, `${x} ${z}`).toBeGreaterThan(HALL_AISLE_Z);
    }
    for (const [x, z] of HALL_TREES) expect(Math.abs(x) > config.bounds.maxX || z < HALL_BACK_Z, `${x} ${z}`).toBe(true);
    for (const [x, , z] of HALL_IDEA_SPOTS) expect(hallBlocked(x, z)).toBe(true);
  });

  it('keeps the spawn, every stand and the exit 0.6 m clear', () => {
    for (const [id, [x, z]] of [...spots.map(([id, s]) => [id, s.stand] as const), ['spawn', spawn] as const, ['exit', exit] as const]) {
      for (const o of HALL_OBSTACLES) expect(distToBox(x, z, o), `${id} ${JSON.stringify(o)}`).toBeGreaterThanOrEqual(0.6);
    }
  });

  it('keeps obstacles apart so none can trap the avatar', () => {
    for (const [i, a] of HALL_OBSTACLES.entries()) {
      for (const b of HALL_OBSTACLES.slice(i + 1)) {
        const apart = a.maxX < b.minX || b.maxX < a.minX || a.maxZ < b.minZ || b.maxZ < a.minZ;
        expect(apart, `${JSON.stringify(a)} ${JSON.stringify(b)}`).toBe(true);
      }
    }
  });

  it('walks the mission by tapping, in every order, clear of everything', () => {
    const moves = missionMoves();
    // all ten targets are asked for at some point, except the blunt card
    expect(new Set(moves.map((m) => m.to)).size).toBe(spots.length - 1);
    for (const { from, to } of [...moves, { from: HALL_TARGETS.polite.stand, to: 'blunt' as const }]) {
      const goal = HALL_TARGETS[to].stand;
      const { end, path } = walk(from, goal);
      expect(dist(end, goal), `${from} ${to}`).toBeLessThan(0.1);
      expect(clearance(path, HALL_OBSTACLES), `${from} ${to}`).toBeGreaterThanOrEqual(0.5);
      for (const p of path) expect(dist(p, exit), to).toBeGreaterThan(HALL_EXIT.proximityRadius);
    }
    expect(dist(walk(spawn, exit).end, exit)).toBeLessThan(0.1);
    expect(dist(walk(HALL_TARGETS.polite.stand, exit).end, exit)).toBeLessThan(0.1);
  });

  it.each([
    // width, height, top bars, bottom guidance pill and buttons
    [375, 812, 200, 190],
    [1366, 768, 100, 130],
  ])('keeps targets on screen and clear of the HUD at %ix%i', (width, height, top, bottom) => {
    const cameraAt = ([x, z]: Pt) => {
      const aspect = width / height;
      const fov = aspect < 1 ? Math.min(42, Math.round(27 / Math.pow(aspect, 0.45))) : 27;
      const k = aspect < 1 ? 1 + (1 - aspect) * (config.portraitPullback ?? 0) : 1;
      const camera = new THREE.PerspectiveCamera(fov, aspect, 0.1, 200);
      const { cameraOffset: o, cameraTargetOffset: t } = config;
      camera.position.set(x + o[0] * k, o[1] * k, z + o[2] * k);
      camera.lookAt(x + t[0], t[1], z + t[2]);
      camera.updateMatrixWorld();
      return camera;
    };
    const toScreen = (camera: THREE.Camera, x: number, y: number, z: number) => {
      const n = new THREE.Vector3(x, y, z).project(camera);
      return { x: ((n.x + 1) / 2) * width, y: ((1 - n.y) / 2) * height };
    };
    const rectOf = (camera: THREE.Camera, { at, hit }: HallSpot) => {
      const corners = [-0.5, 0.5].flatMap((dx) =>
        [0, 1].flatMap((dy) => [-0.5, 0.5].map((dz) => toScreen(camera, at[0] + dx * hit[0], at[1] + dy * hit[1], at[2] + dz * hit[2]))),
      );
      return {
        x0: Math.min(...corners.map((c) => c.x)),
        x1: Math.max(...corners.map((c) => c.x)),
        y0: Math.min(...corners.map((c) => c.y)),
        y1: Math.max(...corners.map((c) => c.y)),
      };
    };
    const onScreen = (p: { x: number; y: number }, what: string) => {
      expect(p.x, what).toBeGreaterThan(0);
      expect(p.x, what).toBeLessThan(width);
      expect(p.y, what).toBeGreaterThan(top);
      expect(p.y, what).toBeLessThan(height - bottom);
    };
    const centre = (camera: THREE.Camera, { at, hit }: HallSpot) => toScreen(camera, at[0], at[1] + hit[1] / 2, at[2]);

    for (const [id, spot] of spots) {
      const rect = rectOf(cameraAt(spot.stand), spot);
      onScreen({ x: (rect.x0 + rect.x1) / 2, y: (rect.y0 + rect.y1) / 2 }, id);
      expect(rect.x1 - rect.x0, id).toBeGreaterThanOrEqual(30);
      expect(rect.y1 - rect.y0, id).toBeGreaterThanOrEqual(30);
    }
    const [ex, ey, ez] = HALL_EXIT.position;
    onScreen(toScreen(cameraAt(spawn), ex, ey, ez), 'exit');

    // Each next target shows from where the learner already is, whatever the order and the choices.
    for (const { from, to } of missionMoves()) onScreen(centre(cameraAt(from), HALL_TARGETS[to]), `${to} from ${from}`);
    // both speech cards show side by side when it is time to choose
    for (const idea of HALL_IDEAS) {
      for (const card of ['polite', 'blunt'] as const) {
        onScreen(centre(cameraAt(HALL_TARGETS[idea].stand), HALL_TARGETS[card]), `${card} from ${idea}`);
      }
    }
    // The civic clock shows from where the mayor is heard, and both new ideas from where the debate ends.
    onScreen(toScreen(cameraAt(HALL_TARGETS.mayor.stand), ...HALL_CLOCK_AT), 'clock');
    for (const [x, , z] of HALL_IDEA_SPOTS) onScreen(toScreen(cameraAt(HALL_TARGETS.polite.stand), x, 0.5, z), `idea at ${x}`);

    // From the way in the whole dial clears the top bar's central pill (it ends near y 62).
    const [cx, cy, cz] = HALL_CLOCK_AT;
    for (const [dx, dy] of [[0, HALL_CLOCK_R], [0, -HALL_CLOCK_R], [-HALL_CLOCK_R, 0], [HALL_CLOCK_R, 0]] as const) {
      const p = toScreen(cameraAt(spawn), cx + dx, cy + dy, cz);
      expect(p.y, 'clock from spawn').toBeGreaterThan(70);
      expect(p.x, 'clock from spawn').toBeGreaterThan(0);
      expect(p.x, 'clock from spawn').toBeLessThan(width);
    }
    // the rim stays above the door (its top is at y 1.245)
    expect(cy - HALL_CLOCK_R).toBeGreaterThan(1.245);

    // No target's centre lands inside another's box, so a tap is never stolen.
    for (const eye of [spawn, ...spots.map(([, s]) => s.stand)]) {
      const camera = cameraAt(eye);
      for (const [a, sa] of spots) {
        const p = centre(camera, sa);
        for (const [b, sb] of spots) {
          if (a === b) continue;
          const r = rectOf(camera, sb);
          expect(p.x > r.x0 && p.x < r.x1 && p.y > r.y0 && p.y < r.y1, `${a} under ${b} from ${eye}`).toBe(false);
        }
      }
    }
  });
});

describe('town hall door in the town', () => {
  const door: Pt = [HALL_TOWN_DOOR.position[0], HALL_TOWN_DOOR.position[2]];
  const back: Pt = [HALL_TOWN_RETURN.x, HALL_TOWN_RETURN.z];
  const start: Pt = [town.defaultSpawn.x, town.defaultSpawn.z];
  const others = [SUPERMARKET_TOWN_DOOR, ECO_PARK_TOWN_DOOR, CAMPSITE_TOWN_DOOR, NEWS_TOWN_DOOR];
  const at2 = (p: readonly [number, number, number]): Pt => [p[0], p[2]];
  // Avenue, up the riverside street, round the head of the river, south-east of it east along the
  // lane north of the Tech shop, then up the strip at x 17 (east of the supermarket) to the door.
  const strip = 17.0;
  const way: Pt[] = [start, [8.3, start[1]], [8.3, -9.3], [12.7, -9.3], [12.7, -5.9], [strip, -5.9], [strip, back[1]], back, door];

  const walkTown = (stops: readonly Pt[], avoid: readonly { position: [number, number, number]; proximityRadius: number }[]) => {
    let at = stops[0]!;
    for (const stop of stops.slice(1)) {
      const { end, path } = walk(at, stop, TOWN_OBSTACLES, town.bounds, isWaterBlocked);
      expect(dist(end, stop), `to ${stop}`).toBeLessThan(0.1);
      expect(clearance(path, TOWN_OBSTACLES), `to ${stop}`).toBeGreaterThanOrEqual(0.6);
      for (const other of avoid) {
        for (const p of path) expect(dist(p, at2(other.position)), `to ${stop}`).toBeGreaterThan(other.proximityRadius);
      }
      at = end;
    }
    return at;
  };

  it('has the door and the return on open ground, out of reach of the portals around', () => {
    for (const p of [door, back]) {
      expect(p[1]).toBeGreaterThanOrEqual(town.bounds.minZ);
      for (const o of TOWN_OBSTACLES) expect(distToBox(p[0], p[1], o), `${p}`).toBeGreaterThanOrEqual(0.6);
      expect(isWaterBlocked(p[0], p[1])).toBe(false);
    }
    expect(dist(back, door)).toBeGreaterThan(HALL_TOWN_DOOR.proximityRadius);
    for (const other of others) expect(dist(back, at2(other.position))).toBeGreaterThan(other.proximityRadius);
  });

  it('has a free strip east of the supermarket up to the door and the return', () => {
    for (let z = -5.9; z >= back[1]; z -= 0.1) {
      for (const o of TOWN_OBSTACLES) expect(distToBox(strip, z, o), `z ${z}`).toBeGreaterThanOrEqual(0.6);
      expect(isWaterBlocked(strip, z)).toBe(false);
    }
    // the return and the door stay east of the supermarket's roof line
    expect(Math.min(door[0], back[0])).toBeGreaterThan(Math.max(...TOWN_OBSTACLES.filter((o) => o.minX < 14 && o.maxX > 16 && o.minZ > -9.5 && o.maxZ < -7).map((o) => o.maxX)));
  });

  it('keeps its lot off the river and the other buildings', () => {
    const [lot] = HALL_TOWN_OBSTACLES;
    expect(lot!.maxZ).toBeLessThan(-8.5);
    for (const o of TOWN_OBSTACLES) {
      if (o === lot) continue;
      const apart = lot!.maxX < o.minX || o.maxX < lot!.minX || lot!.maxZ < o.minZ || o.maxZ < lot!.minZ;
      expect(apart, JSON.stringify(o)).toBe(true);
    }
  });

  it('is reached on foot from the town spawn, 0.6 m clear and without entering another portal', () => {
    const end = walkTown(way, others);
    expect(dist(end, door)).toBeLessThan(HALL_TOWN_DOOR.proximityRadius);
  });

  it('is not entered by accident on the ways to the camp, the Eco-Park and the supermarket', () => {
    const camp: Pt[] = [start, [8.3, start[1]], [8.3, CAMPSITE_TOWN_DOOR.position[2]], at2(CAMPSITE_TOWN_DOOR.position)];
    const ecoBack: Pt = [ECO_PARK_TOWN_RETURN.x, ECO_PARK_TOWN_RETURN.z];
    const eco: Pt[] = [start, [8.3, start[1]], [8.3, -9.3], [ecoBack[0], -9.3], at2(ECO_PARK_TOWN_DOOR.position)];
    const market: Pt[] = [[SUPERMARKET_TOWN_RETURN.x, SUPERMARKET_TOWN_RETURN.z], [12.6, -6.4], [12.6, -9.3], [8.3, -9.3]];
    for (const route of [camp, eco, market]) walkTown(route, [HALL_TOWN_DOOR]);
  });
});
