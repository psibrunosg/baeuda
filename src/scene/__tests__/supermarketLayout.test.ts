import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { VISIT_STEPS } from '../../domain/supermarketVisit';
import { BAKERY_TOWN_RETURN } from '../bakeryLayout';
import { BARBER_TOWN_DOOR, BARBER_TOWN_RETURN } from '../barberLayout';
import { CONSTRUCTION_TOWN_RETURN } from '../constructionLayout';
import { STATION_TOWN_DOOR, STATION_TOWN_OBSTACLES } from '../stationLayout';
import {
  SUPERMARKET_BOUNDS,
  SUPERMARKET_EXIT,
  SUPERMARKET_OBSTACLES,
  SUPERMARKET_SPAWN,
  SUPERMARKET_TARGETS,
  SUPERMARKET_TOWN_BUILDING,
  SUPERMARKET_TOWN_DOOR,
  SUPERMARKET_TOWN_OBSTACLES,
  SUPERMARKET_TOWN_RETURN,
  type SupermarketSpot,
} from '../supermarketLayout';
import { TECH_SHOP_TOWN_DOOR, TECH_SHOP_TOWN_RETURN } from '../techShopLayout';
import { TIRE_SHOP_TOWN_RETURN } from '../tireShopLayout';
import { lotBox, resolveObstacleCollision, WORLD_MAP_REGISTRY, type Aabb } from '../worldNavigation';

type Pt = readonly [number, number];
const townBounds = WORLD_MAP_REGISTRY.town.bounds;
const inside = (x: number, z: number, o: Aabb) => x > o.minX && x < o.maxX && z > o.minZ && z < o.maxZ;
const gap = (x: number, z: number, o: Aabb) => Math.hypot(Math.max(o.minX - x, 0, x - o.maxX), Math.max(o.minZ - z, 0, z - o.maxZ));
const clearanceTo = (path: readonly Pt[], obstacles: readonly Aabb[]) =>
  Math.min(...path.flatMap(([x, z]) => obstacles.map((o) => gap(x, z, o))));
const hitBox = ({ at, hit }: SupermarketSpot) =>
  new THREE.Box3(
    new THREE.Vector3(at[0] - hit[0] / 2, at[1], at[2] - hit[2] / 2),
    new THREE.Vector3(at[0] + hit[0] / 2, at[1] + hit[1], at[2] + hit[2] / 2),
  );

/** Walks as WorldMapBase does (3.2 m/s, 60 fps, slide along obstacles). */
function walk(
  from: Pt,
  to: Pt,
  obstacles: readonly Aabb[],
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number },
  blocker?: (x: number, z: number) => boolean,
) {
  let [x, z] = from;
  const step = 3.2 / 60;
  const path: [number, number][] = [[x, z]];
  for (let i = 0; i < 60 * 60; i++) {
    const dist = Math.hypot(to[0] - x, to[1] - z);
    if (dist < 0.08) break;
    const s = Math.min(dist, step);
    const [nx, nz] = resolveObstacleCollision(
      THREE.MathUtils.clamp(x + ((to[0] - x) / dist) * s, bounds.minX, bounds.maxX),
      THREE.MathUtils.clamp(z + ((to[1] - z) / dist) * s, bounds.minZ, bounds.maxZ),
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

/** Keyboard: hold left/right until the column is right, then up/down. */
function keys(from: Pt, to: Pt, obstacles: readonly Aabb[], bounds: typeof townBounds, blocker?: (x: number, z: number) => boolean) {
  const a = walk(from, [to[0], from[1]], obstacles, bounds, blocker);
  const b = walk(a.end, to, obstacles, bounds, blocker);
  return { end: b.end, path: [...a.path, ...b.path] };
}

describe('supermarket interior', () => {
  const spots = Object.entries(SUPERMARKET_TARGETS);
  const spawn: Pt = [SUPERMARKET_SPAWN.x, SUPERMARKET_SPAWN.z];
  const exit: Pt = [SUPERMARKET_EXIT.position[0], SUPERMARKET_EXIT.position[2]];
  const places: (readonly [string, Pt])[] = [...spots.map(([id, s]) => [id, s.stand] as const), ['spawn', spawn]];
  const exitDistance = ([x, z]: Pt) => Math.hypot(x - exit[0], z - exit[1]);
  const run = (a: Pt, b: Pt) => walk(a, b, SUPERMARKET_OBSTACLES, SUPERMARKET_BOUNDS);
  const near = (end: Pt, to: Pt) => Math.hypot(end[0] - to[0], end[1] - to[1]) < 0.1;

  it('lists the stops in the order of the visit, west to east, with the cashier last', () => {
    const xs = VISIT_STEPS.map(({ target }) => SUPERMARKET_TARGETS[target].at[0]);
    expect([...xs].sort((a, b) => a - b)).toEqual(xs);
    expect(VISIT_STEPS.at(-1)!.target).toBe('cashier');
    expect(Object.keys(SUPERMARKET_TARGETS).sort()).toEqual(VISIT_STEPS.map((s) => s.target).sort());
  });

  it('keeps every hit box inside the shop and apart from the others', () => {
    const boxes = spots.map(([id, s]) => [id, hitBox(s)] as const);
    for (const [id, box] of boxes) {
      expect(box.min.x, id).toBeGreaterThanOrEqual(SUPERMARKET_BOUNDS.minX);
      expect(box.max.x, id).toBeLessThanOrEqual(SUPERMARKET_BOUNDS.maxX);
      expect(box.min.z, id).toBeGreaterThanOrEqual(SUPERMARKET_BOUNDS.minZ);
      expect(box.max.z, id).toBeLessThanOrEqual(SUPERMARKET_BOUNDS.maxZ);
    }
    for (const [i, [a, ba]] of boxes.entries()) {
      for (const [b, bb] of boxes.slice(i + 1)) expect(ba.intersectsBox(bb), `${a}/${b}`).toBe(false);
    }
  });

  it('keeps every stand and the spawn 0.6 m clear of the furniture and out of reach of the door mat', () => {
    expect(SUPERMARKET_EXIT.proximityRadius).toBeLessThanOrEqual(0.6);
    for (const [id, [x, z]] of places) {
      for (const o of SUPERMARKET_OBSTACLES) expect(gap(x, z, o), id).toBeGreaterThanOrEqual(0.6);
      expect(exitDistance([x, z]), id).toBeGreaterThan(SUPERMARKET_EXIT.proximityRadius);
    }
    for (const o of SUPERMARKET_OBSTACLES) expect(gap(exit[0], exit[1], o)).toBeGreaterThanOrEqual(0.6);
  });

  it('is reached by tapping, straight, from the spawn and from every stop, never through the way out', () => {
    for (const [fromId, a] of places) {
      for (const [toId, b] of places) {
        const { end, path } = run(a, b);
        expect(near(end, b), `${fromId} -> ${toId}`).toBe(true);
        expect(clearanceTo(path, SUPERMARKET_OBSTACLES), `${fromId} -> ${toId}`).toBeGreaterThanOrEqual(0.6);
        for (const p of path) expect(exitDistance(p), `${fromId} -> ${toId}`).toBeGreaterThan(SUPERMARKET_EXIT.proximityRadius);
      }
      const out = run(a, exit);
      expect(near(out.end, exit), `${fromId} -> exit`).toBe(true);
      expect(clearanceTo(out.path, SUPERMARKET_OBSTACLES), `${fromId} -> exit`).toBeGreaterThanOrEqual(0.6);
    }
  });

  it('is reached with the keyboard: along the row, then up or down', () => {
    for (const [fromId, a] of places) {
      for (const [toId, b] of [...places, ['exit', exit] as const]) {
        const { end, path } = keys(a, b, SUPERMARKET_OBSTACLES, SUPERMARKET_BOUNDS);
        expect(near(end, b), `${fromId} -> ${toId}`).toBe(true);
        expect(clearanceTo(path, SUPERMARKET_OBSTACLES), `${fromId} -> ${toId}`).toBeGreaterThanOrEqual(0.6);
        if (toId !== 'exit') for (const p of path) expect(exitDistance(p), `${fromId} -> ${toId}`).toBeGreaterThan(SUPERMARKET_EXIT.proximityRadius);
      }
    }
  });
});

/** Mirrors CameraRig (ExperienceCanvas) with the avatar at the spawn and the interior view offset that frames the HUD. */
function spawnCamera(width: number, height: number) {
  const config = WORLD_MAP_REGISTRY.interior_supermarket;
  const aspect = width / height;
  const fov = aspect < 1 ? Math.min(42, Math.round(27 / Math.pow(aspect, 0.45))) : 27;
  const k = aspect < 1 ? 1 + (1 - aspect) * (config.portraitPullback ?? 0) : 1;
  const camera = new THREE.PerspectiveCamera(fov, aspect, 0.1, 200);
  camera.setViewOffset(width, height, (width - width * 1.2) / 2, height * -0.02, width * 1.2, height * 1.2);
  const { defaultSpawn: p, cameraOffset: o, cameraTargetOffset: t } = config;
  camera.position.set(p.x + o[0] * k, o[1] * k, p.z + o[2] * k);
  camera.lookAt(p.x + t[0], t[1], p.z + t[2]);
  camera.updateMatrixWorld();
  return camera;
}

describe('supermarket on screen', () => {
  const ids = Object.keys(SUPERMARKET_TARGETS) as (keyof typeof SUPERMARKET_TARGETS)[];
  const box = (id: (typeof ids)[number]) => hitBox(SUPERMARKET_TARGETS[id]);

  it.each([
    // width, height, top bars, bottom guidance pill and buttons
    [375, 812, 200, 190],
    [1366, 768, 100, 130],
  ])('keeps every target, the way out and the spawn big, on screen and unobstructed at %ix%i', (width, height, top, bottom) => {
    const camera = spawnCamera(width, height);
    const toScreen = (v: THREE.Vector3) => {
      const n = v.clone().project(camera);
      return { x: ((n.x + 1) / 2) * width, y: ((1 - n.y) / 2) * height };
    };
    const onScreen = (p: { x: number; y: number }, what: string) => {
      expect(p.x, what).toBeGreaterThan(0);
      expect(p.x, what).toBeLessThan(width);
      expect(p.y, what).toBeGreaterThan(top);
      expect(p.y, what).toBeLessThan(height - bottom);
    };

    for (const id of ids) {
      const b = box(id);
      const corners = [b.min.x, b.max.x].flatMap((x) =>
        [b.min.y, b.max.y].flatMap((y) => [b.min.z, b.max.z].map((z) => toScreen(new THREE.Vector3(x, y, z)))),
      );
      const xs = corners.map((c) => c.x);
      const ys = corners.map((c) => c.y);
      expect(Math.min(...xs), id).toBeGreaterThan(0);
      expect(Math.max(...xs), id).toBeLessThan(width);
      expect(Math.min(...ys), id).toBeGreaterThan(top);
      expect(Math.max(...ys), id).toBeLessThan(height - bottom);
      expect(Math.max(...xs) - Math.min(...xs), id).toBeGreaterThanOrEqual(44);
      expect(Math.max(...ys) - Math.min(...ys), id).toBeGreaterThanOrEqual(30);

      // No other hit box covers the inner part of this one, seen from the camera.
      const centre = b.getCenter(new THREE.Vector3());
      const size = b.getSize(new THREE.Vector3());
      for (const dx of [-0.45, 0, 0.45]) {
        for (const dy of [-0.45, 0, 0.45]) {
          const point = centre.clone().add(new THREE.Vector3(dx * size.x, dy * size.y, size.z / 2));
          const ray = new THREE.Ray(camera.position, point.clone().sub(camera.position).normalize());
          const first = ids
            .map((other) => ({ other, p: ray.intersectBox(box(other), new THREE.Vector3()) }))
            .filter((hit) => hit.p)
            .sort((a, c) => camera.position.distanceTo(a.p!) - camera.position.distanceTo(c.p!))[0];
          expect(first.other, `${id} at ${dx},${dy}`).toBe(id);
        }
      }

      // The hint arrow stays below the top bars (HintMarker: base at hit + 0.22, bob 0.06, half height 0.12).
      const { at, hit } = SUPERMARKET_TARGETS[id];
      expect(toScreen(new THREE.Vector3(at[0], at[1] + hit[1] + 0.4, at[2])).y, id).toBeGreaterThan(top);
    }

    const [x, y, z] = SUPERMARKET_EXIT.position;
    const r = SUPERMARKET_EXIT.radius;
    for (const [dx, dz] of [[-r, 0], [r, 0], [0, -r], [0, r]]) onScreen(toScreen(new THREE.Vector3(x + dx, y, z + dz)), 'exit');
    onScreen(toScreen(new THREE.Vector3(SUPERMARKET_SPAWN.x, SUPERMARKET_SPAWN.y, SUPERMARKET_SPAWN.z)), 'spawn');
  });
});

describe('supermarket in the town', () => {
  const [bx, bz] = SUPERMARKET_TOWN_BUILDING;
  const door = SUPERMARKET_TOWN_DOOR;
  const to: Pt = [door.position[0], door.position[2]];
  const ret: Pt = [SUPERMARKET_TOWN_RETURN.x, SUPERMARKET_TOWN_RETURN.z];
  const dist = (a: Pt, p: { position: readonly number[] }) => Math.hypot(a[0] - p.position[0], a[1] - p.position[2]);

  /** East of the town (NeighborhoodMap OBSTACLE_AABBS), the park lake, and the new shop. */
  const LOTS: readonly Aabb[] = [
    lotBox(13.5, -3.5, 1.4, 1.05), // barber
    lotBox(16.6, -3.5, 1.4, 1.05), // tech
    lotBox(13.5, 3.4, 1.4, 1.05), // tire shop
    lotBox(16.6, 3.4, 1.4, 1.05), // construction
    lotBox(4.2, -8.2, 2.9, 1.9), // park lake
    ...STATION_TOWN_OBSTACLES,
  ];
  /** East River as NeighborhoodMap isWaterBlocked has it, open on the two bridges. */
  const RIVER: readonly Aabb[] = [
    { minX: 9.45, maxX: 11.75, minZ: -8.5, maxZ: -1.4 },
    { minX: 9.45, maxX: 11.75, minZ: 0.4, maxZ: 5.6 },
    { minX: 9.45, maxX: 11.75, minZ: 7.4, maxZ: 12.2 },
  ];
  const isWater = (x: number, z: number) => RIVER.some((r) => inside(x, z, r));
  const OBSTACLES = [...LOTS, ...SUPERMARKET_TOWN_OBSTACLES];
  const NEAR = [...OBSTACLES, ...RIVER];
  const run = (a: Pt, b: Pt) => walk(a, b, OBSTACLES, townBounds, isWater);
  const arrived = (end: Pt) => Math.hypot(end[0] - to[0], end[1] - to[1]) < door.proximityRadius;

  // The avatar reaches the east bank north of the river's head: the shops leave only 0.3 m gaps
  // (north of the plaza) from bridge 1, so the way is the avenue, the riverside lane and round the head of the river.
  const spawn = WORLD_MAP_REGISTRY.town.defaultSpawn;
  const way: Pt[] = [[spawn.x, spawn.z], [8.3, spawn.z], [8.3, -9.3], [12.6, -9.3], [12.6, door.position[2]], to];

  it('puts the shop on free ground east of the river, inside the world, short of the plaza', () => {
    const [shop] = SUPERMARKET_TOWN_OBSTACLES;
    expect(shop.minX).toBeGreaterThan(11.75);
    expect(shop.maxX).toBeLessThan(townBounds.maxX);
    expect(shop.minZ).toBeGreaterThan(townBounds.minZ);
    expect(shop.maxZ).toBeLessThan(-4.8); // the Barber/Tech plaza
    expect(bz).toBeCloseTo(-8.2); // the row of the houses and the lake
    expect(bx).toBeGreaterThan(shop.minX);
    for (const lot of LOTS) expect(shop.maxX <= lot.minX || shop.minX >= lot.maxX || shop.maxZ <= lot.minZ || shop.minZ >= lot.maxZ).toBe(true);
    expect(isWater(bx, bz)).toBe(false);
  });

  it('has the door and the return on open ground in front of the building, apart from every other portal', () => {
    for (const p of [to, ret]) {
      expect(isWater(p[0], p[1])).toBe(false);
      for (const o of OBSTACLES) expect(inside(p[0], p[1], o), `${p}`).toBe(false);
      expect(p[1]).toBeGreaterThan(SUPERMARKET_TOWN_OBSTACLES[0].maxZ);
      expect(p[1]).toBeLessThan(-4.8);
      expect(p[0]).toBeGreaterThan(11.75);
    }
    expect(door.position[2] - door.radius).toBeGreaterThan(SUPERMARKET_TOWN_OBSTACLES[0].maxZ);
    expect(dist(ret, door)).toBeGreaterThan(door.proximityRadius);
    for (const other of [BARBER_TOWN_DOOR, TECH_SHOP_TOWN_DOOR, STATION_TOWN_DOOR]) {
      expect(dist(to, other)).toBeGreaterThan(door.radius + other.radius + 1);
    }
    // the neighbours' return points are not near this door either
    for (const back of [BARBER_TOWN_RETURN, TECH_SHOP_TOWN_RETURN, CONSTRUCTION_TOWN_RETURN, TIRE_SHOP_TOWN_RETURN, BAKERY_TOWN_RETURN]) {
      expect(Math.hypot(back.x - to[0], back.z - to[1])).toBeGreaterThan(door.proximityRadius);
    }
  });

  it('is reached by tapping leg by leg from the town spawn: avenue, riverside lane, round the river head, then the door, 0.6 m clear', () => {
    let at = way[0];
    const all: Pt[] = [at];
    for (const stop of way.slice(1)) {
      const { end, path } = run(at, stop);
      expect(Math.hypot(end[0] - stop[0], end[1] - stop[1]), `to ${stop}`).toBeLessThan(0.1);
      all.push(...path);
      at = end;
    }
    expect(arrived(at)).toBe(true);
    expect(clearanceTo(all, NEAR)).toBeGreaterThanOrEqual(0.6);
  });

  it('is reached with the keys: the same legs, each along one axis', () => {
    for (const [i, stop] of way.slice(1).entries()) {
      const from = way[i];
      const { end, path } = keys(from, stop, OBSTACLES, townBounds, isWater);
      expect(Math.hypot(end[0] - stop[0], end[1] - stop[1]), `to ${stop}`).toBeLessThan(0.1);
      expect(clearanceTo(path, NEAR), `to ${stop}`).toBeGreaterThanOrEqual(0.6);
    }
  });

  it('walks from the arrival point back along the same way, clear of the shop', () => {
    const { end, path } = run(ret, [12.6, door.position[2]]);
    expect(Math.hypot(end[0] - 12.6, end[1] - door.position[2])).toBeLessThan(0.1);
    expect(clearanceTo(path, NEAR)).toBeGreaterThanOrEqual(0.6);
    // and the door is a step east of it, so it does not fire on arrival
    expect(arrived(ret)).toBe(false);
  });
});
