import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { WILD_STEPS, type WildTarget } from '../../domain/wildlifeVisit';
import { CAMPSITE_TOWN_DOOR } from '../campsiteLayout';
import { MOUNTAIN_TOWN_DOOR } from '../mountainLayout';
import { merge } from '../toyKit';
import { isWaterBlocked, TOWN_OBSTACLES } from '../townObstacles';
import {
  WILD_ACACIAS,
  WILD_BAMBOO,
  WILD_EXIT,
  WILD_FENCES,
  WILD_GRASS,
  WILD_OBSTACLES,
  WILD_RAILS,
  WILD_SHORE_Z,
  WILD_TARGETS,
  wildlifeBlocked,
  WILDLIFE_TOWN_DOOR,
  WILDLIFE_TOWN_RETURN,
  type WildSpot,
} from '../wildlifeLayout';
import { WILD_GEOMETRY } from '../wildlifeProps';
import { ACTIVE_WORLD_MAPS, resolveObstacleCollision, WORLD_MAP_REGISTRY, type Aabb } from '../worldNavigation';

const config = WORLD_MAP_REGISTRY.wildlife_park;
const town = WORLD_MAP_REGISTRY.town;
type Pt = readonly [number, number];
const spawn: Pt = [config.defaultSpawn.x, config.defaultSpawn.z];
const spots = Object.entries(WILD_TARGETS) as [WildTarget, WildSpot][];
const exit: Pt = [WILD_EXIT.position[0], WILD_EXIT.position[2]];
const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const distToBox = (x: number, z: number, o: Aabb) => Math.hypot(Math.max(o.minX - x, 0, x - o.maxX), Math.max(o.minZ - z, 0, z - o.maxZ));
const clearance = (path: readonly Pt[], obstacles: readonly Aabb[]) =>
  Math.min(...path.flatMap(([x, z]) => obstacles.map((o) => distToBox(x, z, o))));

/** Walks as the maps do (3.2 m/s, 60 fps, slide along obstacles). */
function walk(from: Pt, to: Pt, obstacles = WILD_OBSTACLES, bounds = config.bounds, blocker = wildlifeBlocked) {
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

const ROUTE = WILD_STEPS.map((s) => s.target);

describe('wildlife park map', () => {
  it('is an active exterior with the way back out of reach of the spawn and the stands', () => {
    expect(ACTIVE_WORLD_MAPS).toContain('wildlife_park');
    expect(config.kind).toBe('exterior');
    expect(dist(spawn, exit)).toBeGreaterThan(WILD_EXIT.proximityRadius);
    for (const [id, { stand }] of spots) expect(dist(stand, exit), id).toBeGreaterThan(WILD_EXIT.proximityRadius);
  });

  it('builds every merged geometry', () => {
    for (const [kind, parts] of Object.entries(WILD_GEOMETRY)) {
      expect(merge(parts()).getAttribute('position').count, kind).toBeGreaterThan(0);
    }
  });

  it('keeps the targets near the middle and the scenery, fences and rails out of reach', () => {
    for (const [id, { at }] of spots) expect(Math.abs(at[0]), id).toBeLessThanOrEqual(3);
    expect(WILD_TARGETS.flamingo.at[2]).toBeLessThan(WILD_SHORE_Z);
    for (const [x, z] of [...WILD_ACACIAS, ...WILD_GRASS, ...WILD_BAMBOO, ...WILD_FENCES]) {
      expect(Math.abs(x) > config.bounds.maxX || z < WILD_SHORE_Z, `${x} ${z}`).toBe(true);
    }
    for (const [x, z] of WILD_RAILS) expect(wildlifeBlocked(x, z), `${x} ${z}`).toBe(true);
  });

  it('keeps the spawn, every stand and the exit 0.6 m clear', () => {
    for (const [id, [x, z]] of [...spots.map(([id, s]) => [id, s.stand] as const), ['spawn', spawn] as const, ['exit', exit] as const]) {
      for (const o of WILD_OBSTACLES) expect(distToBox(x, z, o), `${id} ${JSON.stringify(o)}`).toBeGreaterThanOrEqual(0.6);
    }
  });

  it('keeps obstacles apart so none can trap the avatar', () => {
    for (const [i, a] of WILD_OBSTACLES.entries()) {
      for (const b of WILD_OBSTACLES.slice(i + 1)) {
        const apart = a.maxX < b.minX || b.maxX < a.minX || a.maxZ < b.minZ || b.maxZ < a.minZ;
        expect(apart, `${JSON.stringify(a)} ${JSON.stringify(b)}`).toBe(true);
      }
    }
  });

  it('walks the mission by tapping, clear of everything', () => {
    let from = spawn;
    for (const id of ROUTE) {
      const to = WILD_TARGETS[id].stand;
      const { end, path } = walk(from, to);
      expect(dist(end, to), id).toBeLessThan(0.1);
      expect(clearance(path, WILD_OBSTACLES), id).toBeGreaterThanOrEqual(0.5);
      for (const p of path) expect(dist(p, exit), id).toBeGreaterThan(WILD_EXIT.proximityRadius);
      from = to;
    }
    expect(dist(walk(spawn, exit).end, exit)).toBeLessThan(0.1);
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
    const rectOf = (camera: THREE.Camera, { at, hit }: WildSpot) => {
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
    const centre = (camera: THREE.Camera, { at, hit }: WildSpot) => toScreen(camera, at[0], at[1] + hit[1] / 2, at[2]);

    for (const [id, spot] of spots) {
      const rect = rectOf(cameraAt(spot.stand), spot);
      onScreen({ x: (rect.x0 + rect.x1) / 2, y: (rect.y0 + rect.y1) / 2 }, id);
      expect(rect.x1 - rect.x0, id).toBeGreaterThanOrEqual(30);
      expect(rect.y1 - rect.y0, id).toBeGreaterThanOrEqual(30);
    }
    const [ex, ey, ez] = WILD_EXIT.position;
    onScreen(toScreen(cameraAt(spawn), ex, ey, ez), 'exit');

    // Each next target shows from where the learner already is.
    let from = spawn;
    for (const id of ROUTE) {
      onScreen(centre(cameraAt(from), WILD_TARGETS[id]), `${id} from ${from}`);
      from = WILD_TARGETS[id].stand;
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

describe('wildlife gate in the town', () => {
  const door: Pt = [WILDLIFE_TOWN_DOOR.position[0], WILDLIFE_TOWN_DOOR.position[2]];
  const back: Pt = [WILDLIFE_TOWN_RETURN.x, WILDLIFE_TOWN_RETURN.z];
  const start: Pt = [town.defaultSpawn.x, town.defaultSpawn.z];
  // Main avenue to West Street, north to its end, then west to the arch.
  const way: Pt[] = [start, [-6.6, start[1]], [-6.6, door[1]], door, back];

  it('has the door and the return on open ground, out of reach of the portals around', () => {
    for (const p of [door, back]) {
      expect(p[1]).toBeGreaterThanOrEqual(town.bounds.minZ);
      for (const o of TOWN_OBSTACLES) expect(distToBox(p[0], p[1], o), `${p}`).toBeGreaterThanOrEqual(0.6);
      expect(isWaterBlocked(p[0], p[1])).toBe(false);
    }
    expect(dist(back, door)).toBeGreaterThan(WILDLIFE_TOWN_DOOR.proximityRadius);
    for (const other of [MOUNTAIN_TOWN_DOOR, CAMPSITE_TOWN_DOOR]) {
      expect(dist(back, [other.position[0], other.position[2]])).toBeGreaterThan(other.proximityRadius);
    }
    // the way to the mountain arch turns east at the top of West Street, out of this door's reach
    expect(dist([-6.6, door[1]], door)).toBeGreaterThan(WILDLIFE_TOWN_DOOR.proximityRadius);
  });

  it('is reached on foot from the town spawn and left again, 0.6 m clear', () => {
    let at = way[0]!;
    for (const stop of way.slice(1)) {
      const { end, path } = walk(at, stop, TOWN_OBSTACLES, town.bounds, isWaterBlocked);
      expect(dist(end, stop), `to ${stop}`).toBeLessThan(0.1);
      expect(clearance(path, TOWN_OBSTACLES), `to ${stop}`).toBeGreaterThanOrEqual(0.6);
      at = end;
    }
  });
});
