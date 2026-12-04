import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { EcoTarget } from '../../domain/ecoParkVisit';
import {
  ECO_BINS,
  ECO_EXIT,
  ECO_OBSTACLES,
  ECO_PARK_TOWN_DOOR,
  ECO_PARK_TOWN_RETURN,
  ECO_TARGETS,
  ecoParkBlocked,
  type EcoSpot,
} from '../ecoParkLayout';
import { ECO_GEOMETRY } from '../ecoParkProps';
import { SUPERMARKET_TOWN_DOOR, SUPERMARKET_TOWN_RETURN } from '../supermarketLayout';
import { merge } from '../toyKit';
import { isWaterBlocked, TOWN_OBSTACLES } from '../townObstacles';
import { ACTIVE_WORLD_MAPS, resolveObstacleCollision, WORLD_MAP_REGISTRY, type Aabb } from '../worldNavigation';

const config = WORLD_MAP_REGISTRY.eco_park;
const town = WORLD_MAP_REGISTRY.town;
type Pt = readonly [number, number];
const spawn: Pt = [config.defaultSpawn.x, config.defaultSpawn.z];
const spots = Object.entries(ECO_TARGETS) as [EcoTarget, EcoSpot][];
const exit: Pt = [ECO_EXIT.position[0], ECO_EXIT.position[2]];
const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const distToBox = (x: number, z: number, o: Aabb) => Math.hypot(Math.max(o.minX - x, 0, x - o.maxX), Math.max(o.minZ - z, 0, z - o.maxZ));
const clearance = (path: readonly Pt[], obstacles: readonly Aabb[]) =>
  Math.min(...path.flatMap(([x, z]) => obstacles.map((o) => distToBox(x, z, o))));

/** Walks as the maps do (3.2 m/s, 60 fps, slide along obstacles). */
function walk(from: Pt, to: Pt, obstacles = ECO_OBSTACLES, bounds = config.bounds, blocker = ecoParkBlocked) {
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

/** Every order the mission allows. */
const ROUTES: readonly (readonly EcoTarget[])[] = (['turbine', 'panel'] as const).flatMap((energy) =>
  (['garden', 'can'] as const).map((water): EcoTarget[] => ['educator', ...ECO_BINS, energy, water]),
);

describe('eco park map', () => {
  it('is an active exterior with the way back out of reach of the spawn and the stands', () => {
    expect(ACTIVE_WORLD_MAPS).toContain('eco_park');
    expect(config.kind).toBe('exterior');
    expect(dist(spawn, exit)).toBeGreaterThan(ECO_EXIT.proximityRadius);
    for (const [id, { stand }] of spots) expect(dist(stand, exit), id).toBeGreaterThan(ECO_EXIT.proximityRadius);
  });

  it('builds every merged geometry', () => {
    for (const [kind, parts] of Object.entries(ECO_GEOMETRY)) {
      expect(merge(parts()).getAttribute('position').count, kind).toBeGreaterThan(0);
    }
  });

  it('keeps the spawn, every stand and the exit 0.6 m clear', () => {
    for (const [id, [x, z]] of [...spots.map(([id, s]) => [id, s.stand] as const), ['spawn', spawn] as const, ['exit', exit] as const]) {
      for (const o of ECO_OBSTACLES) expect(distToBox(x, z, o), `${id} ${JSON.stringify(o)}`).toBeGreaterThanOrEqual(0.6);
    }
  });

  it('keeps obstacles apart so none can trap the avatar', () => {
    for (const [i, a] of ECO_OBSTACLES.entries()) {
      for (const b of ECO_OBSTACLES.slice(i + 1)) {
        const apart = a.maxX < b.minX || b.maxX < a.minX || a.maxZ < b.minZ || b.maxZ < a.minZ;
        expect(apart, `${JSON.stringify(a)} ${JSON.stringify(b)}`).toBe(true);
      }
    }
  });

  it('walks every mission route by tapping, clear of everything', () => {
    for (const route of ROUTES) {
      let from = spawn;
      for (const id of route) {
        const to = ECO_TARGETS[id].stand;
        const { end, path } = walk(from, to);
        expect(dist(end, to), `${route} ${id}`).toBeLessThan(0.1);
        expect(clearance(path, ECO_OBSTACLES), `${route} ${id}`).toBeGreaterThanOrEqual(0.5);
        for (const p of path) expect(dist(p, exit), id).toBeGreaterThan(ECO_EXIT.proximityRadius);
        from = to;
      }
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
    const rectOf = (camera: THREE.Camera, { at, hit }: EcoSpot) => {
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
    const centre = (camera: THREE.Camera, { at, hit }: EcoSpot) => toScreen(camera, at[0], at[1] + hit[1] / 2, at[2]);

    for (const [id, spot] of spots) {
      const rect = rectOf(cameraAt(spot.stand), spot);
      onScreen({ x: (rect.x0 + rect.x1) / 2, y: (rect.y0 + rect.y1) / 2 }, id);
      expect(rect.x1 - rect.x0, id).toBeGreaterThanOrEqual(30);
      expect(rect.y1 - rect.y0, id).toBeGreaterThanOrEqual(30);
    }
    const [ex, ey, ez] = ECO_EXIT.position;
    onScreen(toScreen(cameraAt(spawn), ex, ey, ez), 'exit');

    // Each next target shows from where the learner already is.
    for (const route of ROUTES) {
      let from = spawn;
      for (const id of route) {
        onScreen(centre(cameraAt(from), ECO_TARGETS[id]), `${id} from ${from}`);
        from = ECO_TARGETS[id].stand;
      }
    }
    // All four bins are on screen together from the educator and from any bin.
    for (const eye of ['educator', ...ECO_BINS] as const) {
      for (const id of ECO_BINS) onScreen(centre(cameraAt(ECO_TARGETS[eye].stand), ECO_TARGETS[id]), `${id} from ${eye}`);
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

describe('eco park gate in the town', () => {
  const door: Pt = [ECO_PARK_TOWN_DOOR.position[0], ECO_PARK_TOWN_DOOR.position[2]];
  const back: Pt = [ECO_PARK_TOWN_RETURN.x, ECO_PARK_TOWN_RETURN.z];
  const start: Pt = [town.defaultSpawn.x, town.defaultSpawn.z];
  // Avenue, riverside lane, round the head of the river, then north to the arch.
  const way: Pt[] = [start, [8.3, start[1]], [8.3, -9.3], [back[0], -9.3], door];

  it('has the door and the return on open ground, out of reach of the portals around', () => {
    for (const p of [door, back]) {
      expect(p[1]).toBeGreaterThanOrEqual(town.bounds.minZ);
      for (const o of TOWN_OBSTACLES) expect(distToBox(p[0], p[1], o), `${p}`).toBeGreaterThanOrEqual(0.6);
      expect(isWaterBlocked(p[0], p[1])).toBe(false);
    }
    expect(dist(back, door)).toBeGreaterThan(ECO_PARK_TOWN_DOOR.proximityRadius);
    expect(back[1]).toBeGreaterThan(door[1]);
    const market: Pt = [SUPERMARKET_TOWN_DOOR.position[0], SUPERMARKET_TOWN_DOOR.position[2]];
    expect(dist(back, market)).toBeGreaterThan(SUPERMARKET_TOWN_DOOR.proximityRadius);
    expect(dist([SUPERMARKET_TOWN_RETURN.x, SUPERMARKET_TOWN_RETURN.z], door)).toBeGreaterThan(ECO_PARK_TOWN_DOOR.proximityRadius);
    for (const x of [door[0] - 0.72, door[0] + 0.72]) {
      for (const o of TOWN_OBSTACLES) expect(distToBox(x, door[1] - 0.55, o), `post ${x}`).toBeGreaterThan(0);
    }
  });

  it('is reached on foot from the town spawn, 0.6 m clear', () => {
    let at = way[0];
    for (const stop of way.slice(1)) {
      const { end, path } = walk(at, stop, TOWN_OBSTACLES, town.bounds, isWaterBlocked);
      expect(dist(end, stop), `to ${stop}`).toBeLessThan(0.1);
      expect(clearance(path, TOWN_OBSTACLES), `to ${stop}`).toBeGreaterThanOrEqual(0.6);
      at = end;
    }
    expect(dist(at, door)).toBeLessThan(ECO_PARK_TOWN_DOOR.proximityRadius);
  });
});
