import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { VISIT_STEPS } from '../../domain/museumVisit';
import { isPlantable } from '../cityLifeLogic';
import { HOUSE_TOWN_DOOR, HOUSE_TOWN_RETURN } from '../familyHomeLayout';
import { HOSPITAL_TOWN_DOOR, HOSPITAL_TOWN_RETURN } from '../hospitalLayout';
import {
  MUSEUM_BOUNDS,
  MUSEUM_EXIT,
  MUSEUM_OBSTACLES,
  MUSEUM_SPAWN,
  MUSEUM_TARGETS,
  MUSEUM_TOWN_BUILDING,
  MUSEUM_TOWN_DOOR,
  MUSEUM_TOWN_OBSTACLES,
  MUSEUM_TOWN_RETURN,
  type MuseumSpot,
} from '../museumLayout';
import { TOWN_OBSTACLES } from '../townObstacles';
import { ACTIVE_WORLD_MAPS, resolveObstacleCollision, WORLD_MAP_REGISTRY, type Aabb } from '../worldNavigation';

type Pt = readonly [number, number];
const townBounds = WORLD_MAP_REGISTRY.town.bounds;
const inside = (x: number, z: number, o: Aabb) => x > o.minX && x < o.maxX && z > o.minZ && z < o.maxZ;
const gap = (x: number, z: number, o: Aabb) => Math.hypot(Math.max(o.minX - x, 0, x - o.maxX), Math.max(o.minZ - z, 0, z - o.maxZ));
const clearanceTo = (path: readonly Pt[], obstacles: readonly Aabb[]) =>
  Math.min(...path.flatMap(([x, z]) => obstacles.map((o) => gap(x, z, o))));
const hitBox = ({ at, hit }: MuseumSpot) =>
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

const dist = (a: Pt, p: { position: readonly number[] }) => Math.hypot(a[0] - p.position[0], a[1] - p.position[2]);

describe('museum interior', () => {
  const spots = Object.entries(MUSEUM_TARGETS);
  const spawn: Pt = [MUSEUM_SPAWN.x, MUSEUM_SPAWN.z];
  const exit: Pt = [MUSEUM_EXIT.position[0], MUSEUM_EXIT.position[2]];
  const places: (readonly [string, Pt])[] = [...spots.map(([id, s]) => [id, s.stand] as const), ['spawn', spawn]];
  const exitDistance = ([x, z]: Pt) => Math.hypot(x - exit[0], z - exit[1]);
  const run = (a: Pt, b: Pt) => walk(a, b, MUSEUM_OBSTACLES, MUSEUM_BOUNDS);
  const near = (end: Pt, to: Pt) => Math.hypot(end[0] - to[0], end[1] - to[1]) < 0.1;

  it('is a registered map with a spot for the curator and every piece of the visit', () => {
    expect(ACTIVE_WORLD_MAPS).toContain('museum');
    expect(WORLD_MAP_REGISTRY.museum.bounds).toEqual(MUSEUM_BOUNDS);
    const asked = new Set(VISIT_STEPS.flatMap((s) => s.targets));
    expect(Object.keys(MUSEUM_TARGETS).sort()).toEqual([...asked, 'curator'].sort());
  });

  it('keeps every hit box inside the museum and apart from the others', () => {
    const boxes = spots.map(([id, s]) => [id, hitBox(s)] as const);
    for (const [id, box] of boxes) {
      expect(box.min.x, id).toBeGreaterThanOrEqual(MUSEUM_BOUNDS.minX);
      expect(box.max.x, id).toBeLessThanOrEqual(MUSEUM_BOUNDS.maxX);
      expect(box.min.z, id).toBeGreaterThanOrEqual(MUSEUM_BOUNDS.minZ);
      expect(box.max.z, id).toBeLessThanOrEqual(MUSEUM_BOUNDS.maxZ);
    }
    for (const [i, [a, ba]] of boxes.entries()) {
      for (const [b, bb] of boxes.slice(i + 1)) expect(ba.intersectsBox(bb), `${a}/${b}`).toBe(false);
    }
  });

  it('keeps every stand and the spawn 0.6 m clear of the furniture and out of reach of the door mat', () => {
    expect(MUSEUM_EXIT.proximityRadius).toBeLessThanOrEqual(0.6);
    for (const [id, [x, z]] of places) {
      for (const o of MUSEUM_OBSTACLES) expect(gap(x, z, o), id).toBeGreaterThanOrEqual(0.6);
      expect(exitDistance([x, z]), id).toBeGreaterThan(MUSEUM_EXIT.proximityRadius);
    }
    for (const o of MUSEUM_OBSTACLES) expect(gap(exit[0], exit[1], o)).toBeGreaterThanOrEqual(0.6);
  });

  it('is reached by tapping, straight, from the spawn and from every stop, never through the way out', () => {
    for (const [fromId, a] of places) {
      for (const [toId, b] of places) {
        const { end, path } = run(a, b);
        expect(near(end, b), `${fromId} -> ${toId}`).toBe(true);
        expect(clearanceTo(path, MUSEUM_OBSTACLES), `${fromId} -> ${toId}`).toBeGreaterThanOrEqual(0.6);
        for (const p of path) expect(exitDistance(p), `${fromId} -> ${toId}`).toBeGreaterThan(MUSEUM_EXIT.proximityRadius);
      }
      const out = run(a, exit);
      expect(near(out.end, exit), `${fromId} -> exit`).toBe(true);
      expect(clearanceTo(out.path, MUSEUM_OBSTACLES), `${fromId} -> exit`).toBeGreaterThanOrEqual(0.6);
    }
  });

  it('is reached with the keyboard: along the row, then up or down', () => {
    for (const [fromId, a] of places) {
      for (const [toId, b] of [...places, ['exit', exit] as const]) {
        const { end, path } = keys(a, b, MUSEUM_OBSTACLES, MUSEUM_BOUNDS);
        expect(near(end, b), `${fromId} -> ${toId}`).toBe(true);
        expect(clearanceTo(path, MUSEUM_OBSTACLES), `${fromId} -> ${toId}`).toBeGreaterThanOrEqual(0.6);
        if (toId !== 'exit') for (const p of path) expect(exitDistance(p), `${fromId} -> ${toId}`).toBeGreaterThan(MUSEUM_EXIT.proximityRadius);
      }
    }
  });
});

/** Mirrors CameraRig (ExperienceCanvas) with the avatar at the spawn and the interior view offset that frames the HUD. */
function spawnCamera(width: number, height: number) {
  const config = WORLD_MAP_REGISTRY.museum;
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

describe('museum on screen', () => {
  const ids = Object.keys(MUSEUM_TARGETS) as (keyof typeof MUSEUM_TARGETS)[];
  const box = (id: (typeof ids)[number]) => hitBox(MUSEUM_TARGETS[id]);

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
      const { at, hit } = MUSEUM_TARGETS[id];
      expect(toScreen(new THREE.Vector3(at[0], at[1] + hit[1] + 0.4, at[2])).y, id).toBeGreaterThan(top);
    }

    const [x, y, z] = MUSEUM_EXIT.position;
    const r = MUSEUM_EXIT.radius;
    for (const [dx, dz] of [[-r, 0], [r, 0], [0, -r], [0, r]]) onScreen(toScreen(new THREE.Vector3(x + dx, y, z + dz)), 'exit');
    onScreen(toScreen(new THREE.Vector3(MUSEUM_SPAWN.x, MUSEUM_SPAWN.y, MUSEUM_SPAWN.z)), 'spawn');
  });
});

describe('museum in the town', () => {
  const [lot] = MUSEUM_TOWN_OBSTACLES;
  const door = MUSEUM_TOWN_DOOR;
  const to: Pt = [door.position[0], door.position[2]];
  const ret: Pt = [MUSEUM_TOWN_RETURN.x, MUSEUM_TOWN_RETURN.z];
  const run = (a: Pt, b: Pt) => walk(a, b, TOWN_OBSTACLES, townBounds);
  // From the town spawn: main avenue to West Street, south to the south avenue, west along it, then up to the door.
  const spawn = WORLD_MAP_REGISTRY.town.defaultSpawn;
  const way: Pt[] = [[spawn.x, spawn.z], [-6.6, spawn.z], [-6.6, 6.5], [to[0], 6.5], to];

  it('stands on a free lot: off the streets and apart from every other building', () => {
    expect(lot.minX).toBeLessThan(MUSEUM_TOWN_BUILDING[0]);
    expect(lot.minX).toBeGreaterThan(townBounds.minX);
    expect(lot.minZ).toBeGreaterThan(0.7); // main avenue
    expect(lot.maxZ).toBeLessThan(5.3); // south avenue
    expect(door.position[2] + door.radius).toBeLessThan(5.3);
    expect(TOWN_OBSTACLES.filter((o) => o.minX === lot.minX && o.minZ === lot.minZ)).toHaveLength(1);
    for (const o of TOWN_OBSTACLES) {
      if (o.minX === lot.minX && o.minZ === lot.minZ) continue;
      expect(lot.maxX <= o.minX || lot.minX >= o.maxX || lot.maxZ <= o.minZ || lot.minZ >= o.maxZ, JSON.stringify(o)).toBe(true);
    }
  });

  it('has the door and the return on open, unplanted ground, out of reach of every portal around', () => {
    for (const p of [to, ret]) {
      for (const o of TOWN_OBSTACLES) expect(inside(p[0], p[1], o), `${p}`).toBe(false);
      expect(p[1]).toBeGreaterThan(lot.maxZ);
      expect(isPlantable(p[0], p[1], TOWN_OBSTACLES)).toBe(false);
    }
    expect(door.position[2] - door.radius).toBeGreaterThan(lot.maxZ);
    for (const other of [door, HOUSE_TOWN_DOOR, HOSPITAL_TOWN_DOOR]) {
      expect(dist(ret, other)).toBeGreaterThan(other.proximityRadius);
    }
    for (const back of [HOUSE_TOWN_RETURN, HOSPITAL_TOWN_RETURN]) {
      expect(dist([back.x, back.z], door)).toBeGreaterThan(door.proximityRadius);
    }
  });

  it('is reached by tapping and by the keys, leg by leg from the town spawn, 0.6 m clear', () => {
    for (const move of [run, (a: Pt, b: Pt) => keys(a, b, TOWN_OBSTACLES, townBounds)]) {
      let at = way[0];
      for (const stop of way.slice(1)) {
        const { end, path } = move(at, stop);
        expect(Math.hypot(end[0] - stop[0], end[1] - stop[1]), `to ${stop}`).toBeLessThan(0.1);
        expect(clearanceTo(path, TOWN_OBSTACLES), `to ${stop}`).toBeGreaterThanOrEqual(0.6);
        at = end;
      }
      expect(dist(at, door)).toBeLessThan(door.proximityRadius);
    }
  });

  it('walks from the arrival point down to the south avenue, clear of the museum', () => {
    const { end, path } = run(ret, [ret[0], 6.5]);
    expect(Math.hypot(end[0] - ret[0], end[1] - 6.5)).toBeLessThan(0.1);
    expect(clearanceTo(path, TOWN_OBSTACLES)).toBeGreaterThanOrEqual(0.6);
  });
});
