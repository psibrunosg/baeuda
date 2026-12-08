import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { SportsTarget } from '../../domain/sportsParkVisit';
import {
  SPORTS_BOUNDS,
  SPORTS_EXIT,
  SPORTS_OBSTACLES,
  SPORTS_SPAWN,
  SPORTS_TARGETS,
  SPORTS_TOWN_DOOR,
  SPORTS_TOWN_OBSTACLES,
  SPORTS_TOWN_RETURN,
  type SportsSpot,
} from '../sportsParkLayout';
import { SPORTS_GEOMETRY } from '../sportsProps';
import { LAKE_TOWN_DOOR } from '../lakesideLayout';
import { STATION_TOWN_DOOR } from '../stationLayout';
import { CINEMA_TOWN_DOOR } from '../cinemaLayout';
import { merge } from '../toyKit';
import { isWaterBlocked, TOWN_OBSTACLES } from '../townObstacles';
import { ACTIVE_WORLD_MAPS, resolveObstacleCollision, WORLD_MAP_REGISTRY, type Aabb } from '../worldNavigation';

const config = WORLD_MAP_REGISTRY.sports_park;
const town = WORLD_MAP_REGISTRY.town;
type Pt = readonly [number, number];
const spawn: Pt = [config.defaultSpawn.x, config.defaultSpawn.z];
const spots = Object.entries(SPORTS_TARGETS) as [SportsTarget, SportsSpot][];
const exit: Pt = [SPORTS_EXIT.position[0], SPORTS_EXIT.position[2]];
const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const distToBox = (x: number, z: number, o: Aabb) => Math.hypot(Math.max(o.minX - x, 0, x - o.maxX), Math.max(o.minZ - z, 0, z - o.maxZ));
const clearance = (path: readonly Pt[], obstacles: readonly Aabb[]) =>
  Math.min(...path.flatMap(([x, z]) => obstacles.map((o) => distToBox(x, z, o))));

/** Walks as the maps do (3.2 m/s, 60 fps, slide along obstacles). */
function walk(from: Pt, to: Pt, obstacles = SPORTS_OBSTACLES, bounds = config.bounds, blocker?: (x: number, z: number) => boolean) {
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

const ROUTE: readonly SportsTarget[] = ['coach', 'cones', 'hurdle', 'goal', 'hoop', 'weights', 'bottle', 'scoreboard'];

describe('sports park map', () => {
  it('is an active exterior on its own bounds, with the way back out of reach of the spawn and the stands', () => {
    expect(ACTIVE_WORLD_MAPS).toContain('sports_park');
    expect(config.kind).toBe('exterior');
    expect(config.bounds).toEqual(SPORTS_BOUNDS);
    expect(config.defaultSpawn).toEqual(SPORTS_SPAWN);
    expect(dist(spawn, exit)).toBeGreaterThan(SPORTS_EXIT.proximityRadius);
    for (const [id, { stand }] of spots) expect(dist(stand, exit), id).toBeGreaterThan(SPORTS_EXIT.proximityRadius);
  });

  it('builds every merged geometry', () => {
    for (const [kind, parts] of Object.entries(SPORTS_GEOMETRY)) {
      expect(merge(parts()).getAttribute('position').count, kind).toBeGreaterThan(0);
    }
  });

  it('keeps every target inside the bounds and near the middle', () => {
    for (const [id, { at, stand }] of spots) {
      expect(Math.abs(at[0]), id).toBeLessThanOrEqual(3);
      expect(stand[0] > SPORTS_BOUNDS.minX && stand[0] < SPORTS_BOUNDS.maxX, id).toBe(true);
      expect(stand[1] > SPORTS_BOUNDS.minZ && stand[1] < SPORTS_BOUNDS.maxZ, id).toBe(true);
    }
  });

  it('keeps the spawn, every stand and the exit 0.6 m clear', () => {
    for (const [id, [x, z]] of [...spots.map(([id, s]) => [id, s.stand] as const), ['spawn', spawn] as const, ['exit', exit] as const]) {
      for (const o of SPORTS_OBSTACLES) expect(distToBox(x, z, o), `${id} ${JSON.stringify(o)}`).toBeGreaterThanOrEqual(0.6);
    }
  });

  it('keeps obstacles apart so none can trap the avatar', () => {
    for (const [i, a] of SPORTS_OBSTACLES.entries()) {
      for (const b of SPORTS_OBSTACLES.slice(i + 1)) {
        const apart = a.maxX < b.minX || b.maxX < a.minX || a.maxZ < b.minZ || b.maxZ < a.minZ;
        expect(apart, `${JSON.stringify(a)} ${JSON.stringify(b)}`).toBe(true);
      }
    }
  });

  it('walks the mission by tapping, clear of everything', () => {
    let from = spawn;
    for (const id of ROUTE) {
      const to = SPORTS_TARGETS[id].stand;
      const { end, path } = walk(from, to);
      expect(dist(end, to), id).toBeLessThan(0.1);
      expect(clearance(path, SPORTS_OBSTACLES), id).toBeGreaterThanOrEqual(0.5);
      for (const p of path) expect(dist(p, exit), id).toBeGreaterThan(SPORTS_EXIT.proximityRadius);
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
    const rectOf = (camera: THREE.Camera, { at, hit }: SportsSpot) => {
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
    const centre = (camera: THREE.Camera, { at, hit }: SportsSpot) => toScreen(camera, at[0], at[1] + hit[1] / 2, at[2]);

    for (const [id, spot] of spots) {
      const rect = rectOf(cameraAt(spot.stand), spot);
      onScreen({ x: (rect.x0 + rect.x1) / 2, y: (rect.y0 + rect.y1) / 2 }, id);
      expect(rect.x1 - rect.x0, id).toBeGreaterThanOrEqual(30);
      expect(rect.y1 - rect.y0, id).toBeGreaterThanOrEqual(30);
    }
    const [ex, ey, ez] = SPORTS_EXIT.position;
    onScreen(toScreen(cameraAt(spawn), ex, ey, ez), 'exit');

    // Each next target shows from where the learner already is.
    let from = spawn;
    for (const id of ROUTE) {
      onScreen(centre(cameraAt(from), SPORTS_TARGETS[id]), `${id} from ${from}`);
      from = SPORTS_TARGETS[id].stand;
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

describe('sports park gate in the town', () => {
  const door: Pt = [SPORTS_TOWN_DOOR.position[0], SPORTS_TOWN_DOOR.position[2]];
  const back: Pt = [SPORTS_TOWN_RETURN.x, SPORTS_TOWN_RETURN.z];
  const start: Pt = [town.defaultSpawn.x, town.defaultSpawn.z];
  const at2 = (p: readonly [number, number, number]): Pt => [p[0], p[2]];
  const others = [LAKE_TOWN_DOOR, STATION_TOWN_DOOR, CINEMA_TOWN_DOOR];
  // East along the avenue, down the middle of the east-centre street (clear of the cinema), then east onto the sand.
  const way: Pt[] = [start, [7.4, start[1]], [7.4, back[1]], back];

  it('keeps its lot inside the town, off the water and 0.6 m from the other obstacles', () => {
    const [lot] = SPORTS_TOWN_OBSTACLES;
    expect(TOWN_OBSTACLES).toContain(lot);
    expect(lot!.minX).toBeGreaterThanOrEqual(town.bounds.minX);
    expect(lot!.maxX).toBeLessThanOrEqual(town.bounds.maxX);
    expect(lot!.maxZ).toBeLessThanOrEqual(town.bounds.maxZ);
    for (let x = lot!.minX; x <= lot!.maxX + 1e-9; x += 0.05) {
      for (let z = lot!.minZ; z <= lot!.maxZ + 1e-9; z += 0.05) expect(isWaterBlocked(x, z), `${x} ${z}`).toBe(false);
    }
    for (const o of TOWN_OBSTACLES) {
      if (o === lot) continue;
      const gap = Math.hypot(Math.max(o.minX - lot!.maxX, 0, lot!.minX - o.maxX), Math.max(o.minZ - lot!.maxZ, 0, lot!.minZ - o.maxZ));
      expect(gap, JSON.stringify(o)).toBeGreaterThanOrEqual(0.6);
    }
  });

  it('has the return on open ground and the door on the step, out of reach of the portals around', () => {
    for (const o of TOWN_OBSTACLES) expect(distToBox(back[0], back[1], o), `back ${JSON.stringify(o)}`).toBeGreaterThanOrEqual(0.6);
    for (const o of TOWN_OBSTACLES) expect(distToBox(door[0], door[1], o), `door ${JSON.stringify(o)}`).toBeGreaterThanOrEqual(0.35);
    for (const p of [door, back]) expect(isWaterBlocked(p[0], p[1])).toBe(false);
    expect(dist(back, door)).toBeGreaterThan(SPORTS_TOWN_DOOR.proximityRadius);
    for (const other of others) expect(dist(back, at2(other.position))).toBeGreaterThan(other.proximityRadius);
  });

  it('is reached on foot from the town spawn, 0.6 m clear and without entering another portal', () => {
    let at = way[0]!;
    for (const stop of way.slice(1)) {
      const { end, path } = walk(at, stop, TOWN_OBSTACLES, town.bounds, isWaterBlocked);
      expect(dist(end, stop), `to ${stop}`).toBeLessThan(0.1);
      expect(clearance(path, TOWN_OBSTACLES), `to ${stop}`).toBeGreaterThanOrEqual(0.6);
      for (const other of others) {
        for (const p of path) expect(dist(p, at2(other.position)), `to ${stop}`).toBeGreaterThan(other.proximityRadius);
      }
      at = end;
    }
    expect(dist(walk(back, door, TOWN_OBSTACLES, town.bounds, isWaterBlocked).end, door)).toBeLessThan(SPORTS_TOWN_DOOR.proximityRadius);
  });
});
