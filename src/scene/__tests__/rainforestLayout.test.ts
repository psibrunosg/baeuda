import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { RAINFOREST_STEPS, type RainforestTarget } from '../../domain/rainforestWalk';
import {
  bridgeSpan,
  onWalkway,
  RAINFOREST_BRIDGES,
  RAINFOREST_CANOPY,
  RAINFOREST_CROWNS,
  RAINFOREST_DECKS,
  RAINFOREST_EXIT,
  RAINFOREST_FAR_TREES,
  RAINFOREST_OBSTACLES,
  RAINFOREST_TARGETS,
  RAINFOREST_TOWN_DOOR,
  RAINFOREST_TOWN_RETURN,
  RAINFOREST_WATERFALL_AT,
  rainforestBlocked,
  type RainforestSpot,
} from '../rainforestLayout';
import { RAINFOREST_GEOMETRY } from '../rainforestProps';
import { merge } from '../toyKit';
import { isWaterBlocked, TOWN_OBSTACLES } from '../townObstacles';
import { ACTIVE_WORLD_MAPS, resolveObstacleCollision, WORLD_MAP_REGISTRY, type Aabb } from '../worldNavigation';

const config = WORLD_MAP_REGISTRY.rainforest_canopy;
const town = WORLD_MAP_REGISTRY.town;
type Pt = readonly [number, number];
const spawn: Pt = [config.defaultSpawn.x, config.defaultSpawn.z];
const spots = Object.entries(RAINFOREST_TARGETS) as [RainforestTarget, RainforestSpot][];
const exit: Pt = [RAINFOREST_EXIT.position[0], RAINFOREST_EXIT.position[2]];
const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const distToBox = (x: number, z: number, o: Aabb) => Math.hypot(Math.max(o.minX - x, 0, x - o.maxX), Math.max(o.minZ - z, 0, z - o.maxZ));
const clearance = (path: readonly Pt[], obstacles: readonly Aabb[]) =>
  Math.min(...path.flatMap(([x, z]) => obstacles.map((o) => distToBox(x, z, o))));

/** Walks as the maps do (3.2 m/s, 60 fps, slide along obstacles). */
function walk(from: Pt, to: Pt, obstacles = RAINFOREST_OBSTACLES, bounds = config.bounds, blocker = rainforestBlocked) {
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

const ROUTE = RAINFOREST_STEPS.map((s) => s.target);

describe('rainforest canopy map', () => {
  it('is an active exterior with the way down out of reach of the spawn and the stands', () => {
    expect(ACTIVE_WORLD_MAPS).toContain('rainforest_canopy');
    expect(config.kind).toBe('exterior');
    expect(dist(spawn, exit)).toBeGreaterThan(RAINFOREST_EXIT.proximityRadius);
    for (const [id, { stand }] of spots) expect(dist(stand, exit), id).toBeGreaterThan(RAINFOREST_EXIT.proximityRadius);
  });

  it('builds every merged geometry', () => {
    for (const [kind, parts] of Object.entries(RAINFOREST_GEOMETRY)) {
      expect(merge(parts()).getAttribute('position').count, kind).toBeGreaterThan(0);
    }
  });

  it('puts the spawn, the exit and every stand on the walkway, and blocks the drop beside it', () => {
    for (const [id, p] of [...spots.map(([id, s]) => [id, s.stand] as const), ['spawn', spawn] as const, ['exit', exit] as const]) {
      expect(onWalkway(p[0], p[1], 0.05), id).toBe(true);
      expect(rainforestBlocked(p[0], p[1]), id).toBe(false);
    }
    // between the decks, away from the bridges
    expect(rainforestBlocked(0.4, 1.6)).toBe(true);
    expect(rainforestBlocked(-3, 5)).toBe(true);
  });

  it('keeps the decks apart, the bridges spanning gaps and the leaves off the walkway', () => {
    const decks = Object.values(RAINFOREST_DECKS);
    for (const [i, a] of decks.entries()) {
      for (const b of decks.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.z - b.z), `${a.x} ${b.x}`).toBeGreaterThan(a.r + b.r);
    }
    for (const bridge of RAINFOREST_BRIDGES) {
      const [a, b] = bridgeSpan(bridge);
      expect(dist(a, b), `${bridge}`).toBeGreaterThan(0.1);
    }
    for (const [x, z] of RAINFOREST_CANOPY) expect(onWalkway(x, z, -0.5), `${x} ${z}`).toBe(false);
    for (const [x, z] of RAINFOREST_FAR_TREES) expect(onWalkway(x, z, -1), `${x} ${z}`).toBe(false);
    expect(RAINFOREST_CANOPY.length).toBeGreaterThan(30);
  });

  it('keeps the spawn, every stand and the exit 0.6 m clear', () => {
    for (const [id, [x, z]] of [...spots.map(([id, s]) => [id, s.stand] as const), ['spawn', spawn] as const, ['exit', exit] as const]) {
      for (const o of RAINFOREST_OBSTACLES) expect(distToBox(x, z, o), `${id} ${JSON.stringify(o)}`).toBeGreaterThanOrEqual(0.6);
    }
  });

  it('never lets the avatar walk into a target', () => {
    for (const [id, { at }] of spots) expect(rainforestBlocked(at[0], at[2]), id).toBe(true);
  });

  it('keeps obstacles apart so none can trap the avatar', () => {
    for (const [i, a] of RAINFOREST_OBSTACLES.entries()) {
      for (const b of RAINFOREST_OBSTACLES.slice(i + 1)) {
        const apart = a.maxX < b.minX || b.maxX < a.minX || a.maxZ < b.minZ || b.maxZ < a.minZ;
        expect(apart, `${JSON.stringify(a)} ${JSON.stringify(b)}`).toBe(true);
      }
    }
  });

  it('walks the mission by tapping, over the decks and bridges, clear of everything', () => {
    let from = spawn;
    for (const id of ROUTE) {
      const to = RAINFOREST_TARGETS[id].stand;
      const { end, path } = walk(from, to);
      expect(dist(end, to), id).toBeLessThan(0.1);
      expect(clearance(path, RAINFOREST_OBSTACLES), id).toBeGreaterThanOrEqual(0.5);
      for (const p of path) expect(dist(p, exit), id).toBeGreaterThan(RAINFOREST_EXIT.proximityRadius);
      from = to;
    }
    // home over the last bridge, then down the ladder
    const home: Pt = [RAINFOREST_BRIDGES.at(-1)![2], RAINFOREST_BRIDGES.at(-1)![3]];
    expect(dist(walk(from, home).end, home)).toBeLessThan(0.1);
    expect(dist(walk(home, spawn).end, spawn)).toBeLessThan(0.1);
    expect(dist(walk(spawn, exit).end, exit)).toBeLessThan(0.1);
  });

  it.each([
    // width, height, top bars, bottom guidance pill and buttons
    [375, 812, 200, 190],
    [1366, 768, 100, 130],
  ])('keeps targets on screen, clear of the HUD and of the crowns at %ix%i', (width, height, top, bottom) => {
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
    const rectOf = (camera: THREE.Camera, { at, hit }: RainforestSpot) => {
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
    const centre = (camera: THREE.Camera, { at, hit }: RainforestSpot) => toScreen(camera, at[0], at[1] + hit[1] / 2, at[2]);
    // a crown in the way would swallow the tap
    const unhidden = (camera: THREE.Camera, { at, hit }: RainforestSpot, what: string) => {
      const point = new THREE.Vector3(at[0], at[1] + hit[1] / 2, at[2]);
      const ray = new THREE.Ray(camera.position.clone(), point.clone().sub(camera.position).normalize());
      for (const [x, y, z, r] of RAINFOREST_CROWNS) {
        const hitAt = ray.intersectSphere(new THREE.Sphere(new THREE.Vector3(x, y, z), r), new THREE.Vector3());
        expect(hitAt === null || hitAt.distanceTo(camera.position) > point.distanceTo(camera.position), `${what} under a crown`).toBe(true);
      }
    };

    for (const [id, spot] of spots) {
      const camera = cameraAt(spot.stand);
      const rect = rectOf(camera, spot);
      onScreen({ x: (rect.x0 + rect.x1) / 2, y: (rect.y0 + rect.y1) / 2 }, id);
      expect(rect.x1 - rect.x0, id).toBeGreaterThanOrEqual(30);
      expect(rect.y1 - rect.y0, id).toBeGreaterThanOrEqual(30);
      unhidden(camera, spot, id);
    }
    const [ex, ey, ez] = RAINFOREST_EXIT.position;
    onScreen(toScreen(cameraAt(spawn), ex, ey, ez), 'exit');
    // The waterfall shows from the giant tree, falling past the walkway's level.
    const [wx, , wz] = RAINFOREST_WATERFALL_AT;
    onScreen(toScreen(cameraAt(RAINFOREST_TARGETS.tree.stand), wx, 0, wz), 'waterfall');

    // Each next target shows from where the learner already is.
    let from = spawn;
    for (const id of ROUTE) {
      const camera = cameraAt(from);
      onScreen(centre(camera, RAINFOREST_TARGETS[id]), `${id} from ${from}`);
      unhidden(camera, RAINFOREST_TARGETS[id], `${id} from ${from}`);
      from = RAINFOREST_TARGETS[id].stand;
    }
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

describe('rainforest door in the town', () => {
  const at2 = (p: readonly [number, number, number]): Pt => [p[0], p[2]];
  const door = at2(RAINFOREST_TOWN_DOOR.position);
  const back: Pt = [RAINFOREST_TOWN_RETURN.x, RAINFOREST_TOWN_RETURN.z];
  const start: Pt = [town.defaultSpawn.x, town.defaultSpawn.z];
  type Door = { position: [number, number, number]; proximityRadius: number };
  // every other town door, so a new one cannot slip in unnoticed
  const layouts = import.meta.glob<Record<string, unknown>>('../*Layout.ts', { eager: true });
  const others: Door[] = [
    ...Object.values(layouts).flatMap((m) =>
      Object.entries(m)
        .filter(([name]) => name.endsWith('_TOWN_DOOR') && name !== 'RAINFOREST_TOWN_DOOR')
        .map(([, d]) => d as Door),
    ),
    { position: [-17.2, 0.04, -0.5], proximityRadius: 0.56 }, // farm, not a named layout constant
    // doors of open PRs, not on master yet: lakeside (#43) and desert (#41)
    { position: [6.2, 0.04, 11.4], proximityRadius: 0.7 },
    { position: [-17.0, 0.04, -11.3], proximityRadius: 0.7 },
  ];
  // Main avenue west, down the west street, east along the south avenue,
  // then down the gap beside the post office onto the sand.
  const way: Pt[] = [start, [-6.6, start[1]], [-6.6, 6.5], [door[0], 6.5], back, door];

  it('stands 3 m or more from every other door in town', () => {
    expect(others.length).toBeGreaterThan(25);
    for (const other of others) expect(dist(door, at2(other.position)), `${other.position}`).toBeGreaterThanOrEqual(3);
  });

  it('has the door and the return on open ground off the streets, out of reach of the portals around', () => {
    for (const p of [door, back]) {
      expect(p[1]).toBeLessThanOrEqual(town.bounds.maxZ);
      for (const o of TOWN_OBSTACLES) expect(distToBox(p[0], p[1], o), `${p}`).toBeGreaterThanOrEqual(0.6);
      expect(isWaterBlocked(p[0], p[1])).toBe(false);
    }
    // south of the post office and of the south avenue, short of the sea
    expect(door[1] - RAINFOREST_TOWN_DOOR.proximityRadius).toBeGreaterThan(9.8);
    expect(door[1] + RAINFOREST_TOWN_DOOR.radius).toBeLessThan(12.2);
    expect(dist(back, door)).toBeGreaterThan(RAINFOREST_TOWN_DOOR.proximityRadius);
    for (const other of others) expect(dist(back, at2(other.position))).toBeGreaterThan(other.proximityRadius);
  });

  it('is reached on foot from the town spawn, 0.6 m clear and without entering another portal', () => {
    let from = way[0]!;
    for (const stop of way.slice(1)) {
      const { end, path } = walk(from, stop, TOWN_OBSTACLES, town.bounds, isWaterBlocked);
      expect(dist(end, stop), `to ${stop}`).toBeLessThan(0.1);
      expect(clearance(path, TOWN_OBSTACLES), `to ${stop}`).toBeGreaterThanOrEqual(0.6);
      for (const other of others) {
        for (const p of path) expect(dist(p, at2(other.position)), `to ${stop}`).toBeGreaterThan(other.proximityRadius);
      }
      from = end;
    }
  });
});
