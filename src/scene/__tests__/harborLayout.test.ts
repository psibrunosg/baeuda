import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { HARBOR_STEPS, INITIAL, tap, type HarborTarget } from '../../domain/harborVisit';
import { BEACH_TOWN_DOOR } from '../beachLayout';
import { CINEMA_TOWN_DOOR } from '../cinemaLayout';
import { LAKE_TOWN_DOOR } from '../lakesideLayout';
import { PET_SHOP_TOWN_DOOR } from '../petShopLayout';
import { POST_BANK_TOWN_DOOR } from '../postBankLayout';
import { SPORTS_TOWN_DOOR } from '../sportsParkLayout';
import {
  HARBOR_BUOYS,
  HARBOR_EXIT,
  HARBOR_MAP_CONFIG as config,
  HARBOR_OBSTACLES,
  HARBOR_SEA_Z,
  HARBOR_TARGETS,
  HARBOR_TOWN_DOOR,
  HARBOR_TOWN_OBSTACLES,
  HARBOR_TOWN_RETURN,
  harborBlocked,
  type HarborSpot,
} from '../harborLayout';
import { HARBOR_GEOMETRY } from '../harborProps';
import { merge } from '../toyKit';
import { isWaterBlocked, TOWN_OBSTACLES } from '../townObstacles';
import { ACTIVE_WORLD_MAPS, resolveObstacleCollision, WORLD_MAP_REGISTRY, type Aabb } from '../worldNavigation';

const town = WORLD_MAP_REGISTRY.town;
type Pt = readonly [number, number];
const spawn: Pt = [config.defaultSpawn.x, config.defaultSpawn.z];
const spots = Object.entries(HARBOR_TARGETS) as [HarborTarget, HarborSpot][];
const exit: Pt = [HARBOR_EXIT.position[0], HARBOR_EXIT.position[2]];
const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const distToBox = (x: number, z: number, o: Aabb) => Math.hypot(Math.max(o.minX - x, 0, x - o.maxX), Math.max(o.minZ - z, 0, z - o.maxZ));
const clearance = (path: readonly Pt[], obstacles: readonly Aabb[]) => Math.min(...path.flatMap(([x, z]) => obstacles.map((o) => distToBox(x, z, o))));
const at2 = (p: readonly [number, number, number]): Pt => [p[0], p[2]];

/** Walks as the maps do (3.2 m/s, 60 fps, slide along obstacles). */
function walk(from: Pt, to: Pt, obstacles: readonly Aabb[] = HARBOR_OBSTACLES, bounds = config.bounds, blocker = harborBlocked) {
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

describe('harbor map', () => {
  it('is registered as an active exterior with this config', () => {
    expect(ACTIVE_WORLD_MAPS).toContain('harbor');
    expect(WORLD_MAP_REGISTRY.harbor).toEqual(config);
    expect(config.kind).toBe('exterior');
  });

  it('builds every merged geometry', () => {
    for (const [kind, parts] of Object.entries(HARBOR_GEOMETRY)) {
      expect(merge(parts()).getAttribute('position').count, kind).toBeGreaterThan(0);
    }
  });

  it('puts the boats on the water and everything else on the quay', () => {
    for (const id of ['boatWest', 'boatEast'] as const) expect(HARBOR_TARGETS[id].at[2], id).toBeLessThan(HARBOR_SEA_Z);
    for (const [id, { at }] of spots) {
      if (id.startsWith('boat')) continue;
      expect(at[2], id).toBeGreaterThan(HARBOR_SEA_Z);
      expect(harborBlocked(at[0], at[2]) && id === 'compass', id).toBe(false);
    }
    // west is on the left of the screen, east on the right, as the compass shows
    expect(HARBOR_TARGETS.boatWest.at[0]).toBeLessThan(HARBOR_TARGETS.boatEast.at[0]);
    for (const [x, z] of HARBOR_BUOYS) expect(harborBlocked(x, z)).toBe(false);
  });

  it('keeps the spawn, every stand and the exit 0.6 m clear, and the exit out of their reach', () => {
    for (const [id, [x, z]] of [...spots.map(([id, s]) => [id, s.stand] as const), ['spawn', spawn] as const, ['exit', exit] as const]) {
      for (const o of HARBOR_OBSTACLES) expect(distToBox(x, z, o), `${id} ${JSON.stringify(o)}`).toBeGreaterThanOrEqual(0.6);
    }
    expect(dist(spawn, exit)).toBeGreaterThan(HARBOR_EXIT.proximityRadius);
    for (const [id, { stand }] of spots) expect(dist(stand, exit), id).toBeGreaterThan(HARBOR_EXIT.proximityRadius);
  });

  it('keeps obstacles apart so none can trap the avatar', () => {
    for (const [i, a] of HARBOR_OBSTACLES.entries()) {
      for (const b of HARBOR_OBSTACLES.slice(i + 1)) {
        const apart = a.maxX < b.minX || b.maxX < a.minX || a.maxZ < b.minZ || b.maxZ < a.minZ;
        expect(apart, `${JSON.stringify(a)} ${JSON.stringify(b)}`).toBe(true);
      }
    }
  });

  it('walks the visit by tapping, to every target (also the wrong ones), clear of everything', () => {
    const moves: { from: Pt; to: HarborTarget }[] = [];
    let state = INITIAL;
    let from = spawn;
    for (const { target } of HARBOR_STEPS) {
      moves.push({ from, to: target });
      state = tap(state, target).state;
      from = HARBOR_TARGETS[target].stand;
    }
    expect(moves.map((m) => m.to)).toEqual(HARBOR_STEPS.map((s) => s.target));
    const extra = (['boatWest', 'net'] as const).map((to) => ({ from: HARBOR_TARGETS.compass.stand, to }));
    for (const { from, to } of [...moves, ...extra]) {
      const goal = HARBOR_TARGETS[to].stand;
      const { end, path } = walk(from, goal);
      expect(dist(end, goal), `${from} ${to}`).toBeLessThan(0.1);
      expect(clearance(path, HARBOR_OBSTACLES), `${from} ${to}`).toBeGreaterThanOrEqual(0.6);
      for (const p of path) expect(dist(p, exit), to).toBeGreaterThan(HARBOR_EXIT.proximityRadius);
    }
    expect(dist(walk(spawn, exit).end, exit)).toBeLessThan(0.1);
  });

  it.each([
    // width, height, top bars, bottom guidance pill and buttons
    [375, 812, 200, 190],
    [1366, 768, 100, 130],
  ])('keeps every target whole on screen and clear of the HUD at %ix%i', (width, height, top, bottom) => {
    const side = 12;
    const aspect = width / height;
    const fov = aspect < 1 ? Math.min(42, Math.round(27 / Math.pow(aspect, 0.45))) : 27;
    const k = aspect < 1 ? 1 + (1 - aspect) * (config.portraitPullback ?? 0) : 1;
    const cameraAt = ([x, z]: Pt) => {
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
    for (const [id, { at, hit, stand }] of spots) {
      const camera = cameraAt(stand);
      const corners = [-0.5, 0.5].flatMap((dx) =>
        [0, 1].flatMap((dy) => [-0.5, 0.5].map((dz) => toScreen(camera, at[0] + dx * hit[0], at[1] + dy * hit[1], at[2] + dz * hit[2]))),
      );
      const x0 = Math.min(...corners.map((c) => c.x));
      const x1 = Math.max(...corners.map((c) => c.x));
      const y0 = Math.min(...corners.map((c) => c.y));
      const y1 = Math.max(...corners.map((c) => c.y));
      expect(x0, id).toBeGreaterThan(side);
      expect(x1, id).toBeLessThan(width - side);
      expect((y0 + y1) / 2, id).toBeGreaterThan(top);
      expect((y0 + y1) / 2, id).toBeLessThan(height - bottom);
      expect(x1 - x0, id).toBeGreaterThanOrEqual(30);
      expect(y1 - y0, id).toBeGreaterThanOrEqual(30);
    }
    // the next thing to tap is on screen from where the learner stands after the last one
    const stands = [spawn, ...HARBOR_STEPS.map((s) => HARBOR_TARGETS[s.target].stand)];
    HARBOR_STEPS.forEach(({ target }, i) => {
      const { at, hit } = HARBOR_TARGETS[target];
      const p = toScreen(cameraAt(stands[i]!), at[0], at[1] + hit[1] / 2, at[2]);
      expect(p.x, `${target} from step ${i}`).toBeGreaterThan(side);
      expect(p.x, `${target} from step ${i}`).toBeLessThan(width - side);
      expect(p.y, `${target} from step ${i}`).toBeGreaterThan(top);
      expect(p.y, `${target} from step ${i}`).toBeLessThan(height - bottom);
    });
    const [ex, ey, ez] = HARBOR_EXIT.position;
    const p = toScreen(cameraAt(spawn), ex, ey, ez);
    expect(p.x).toBeGreaterThan(side);
    expect(p.y).toBeGreaterThan(top);
    expect(p.y).toBeLessThan(height - bottom);
  });
});

describe('harbor gate in the town', () => {
  const door: Pt = [HARBOR_TOWN_DOOR.position[0], HARBOR_TOWN_DOOR.position[2]];
  const back: Pt = [HARBOR_TOWN_RETURN.x, HARBOR_TOWN_RETURN.z];
  const start: Pt = [town.defaultSpawn.x, town.defaultSpawn.z];
  const others = [LAKE_TOWN_DOOR, SPORTS_TOWN_DOOR, CINEMA_TOWN_DOOR, BEACH_TOWN_DOOR, POST_BANK_TOWN_DOOR, PET_SHOP_TOWN_DOOR];
  // East along the avenue, down the east-centre street, west along the south avenue, then down between the Post & Bank and the bench.
  const way: Pt[] = [start, [7.4, start[1]], [7.4, 6.5], [2.4, 6.5], [2.4, back[1]], back];

  it('keeps its lot inside the town, off the water and 0.6 m from the other obstacles', () => {
    const [lot] = HARBOR_TOWN_OBSTACLES;
    expect(TOWN_OBSTACLES).toContain(lot);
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
    expect(dist(back, door)).toBeGreaterThan(HARBOR_TOWN_DOOR.proximityRadius);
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
    expect(dist(walk(back, door, TOWN_OBSTACLES, town.bounds, isWaterBlocked).end, door)).toBeLessThan(HARBOR_TOWN_DOOR.proximityRadius);
  });
});
