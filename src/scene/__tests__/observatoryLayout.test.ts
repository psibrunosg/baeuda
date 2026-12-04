import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { VISIT_STEPS } from '../../domain/observatoryVisit';
import { isPlantable } from '../cityLifeLogic';
import {
  OBSERVATORY_BOUNDS,
  OBSERVATORY_DIVIDER,
  OBSERVATORY_EXIT,
  OBSERVATORY_OBSTACLES,
  OBSERVATORY_SPAWN,
  OBSERVATORY_TARGETS,
  OBSERVATORY_TOWN_DOOR,
  OBSERVATORY_TOWN_OBSTACLES,
  OBSERVATORY_TOWN_RETURN,
  type ObservatorySpot,
} from '../observatoryLayout';
import { DOME } from '../maps/observatoryProps';
import { POIS, TOWN_ROADS } from '../npcTown';
import { isWaterBlocked, TOWN_OBSTACLES } from '../townObstacles';
import { resolveObstacleCollision, WORLD_MAP_REGISTRY, type Aabb } from '../worldNavigation';

type Pt = readonly [number, number];
const townBounds = WORLD_MAP_REGISTRY.town.bounds;
const inside = (x: number, z: number, o: Aabb) => x > o.minX && x < o.maxX && z > o.minZ && z < o.maxZ;
const gap = (x: number, z: number, o: Aabb) => Math.hypot(Math.max(o.minX - x, 0, x - o.maxX), Math.max(o.minZ - z, 0, z - o.maxZ));
const clearanceTo = (path: readonly Pt[], obstacles: readonly Aabb[]) =>
  Math.min(...path.flatMap(([x, z]) => obstacles.map((o) => gap(x, z, o))));
const hitBox = ({ at, hit }: ObservatorySpot) =>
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

describe('observatory interior', () => {
  const spots = Object.entries(OBSERVATORY_TARGETS);
  const spawn: Pt = [OBSERVATORY_SPAWN.x, OBSERVATORY_SPAWN.z];
  const exit: Pt = [OBSERVATORY_EXIT.position[0], OBSERVATORY_EXIT.position[2]];
  const places: (readonly [string, Pt])[] = [...spots.map(([id, s]) => [id, s.stand] as const), ['spawn', spawn]];
  const exitDistance = ([x, z]: Pt) => Math.hypot(x - exit[0], z - exit[1]);
  const run = (a: Pt, b: Pt) => walk(a, b, OBSERVATORY_OBSTACLES, OBSERVATORY_BOUNDS);
  const near = (end: Pt, to: Pt) => Math.hypot(end[0] - to[0], end[1] - to[1]) < 0.1;

  it('splits the greenhouse (west) from the dome (east), with a wide way through in front of the wall', () => {
    for (const id of ['seeds', 'bed', 'can', 'plant', 'astronomer'] as const) expect(hitBox(OBSERVATORY_TARGETS[id]).max.x, id).toBeLessThan(-OBSERVATORY_DIVIDER.halfX);
    for (const id of ['telescope', 'planet', 'star', 'chart'] as const) expect(hitBox(OBSERVATORY_TARGETS[id]).min.x, id).toBeGreaterThan(OBSERVATORY_DIVIDER.halfX);
    expect(OBSERVATORY_BOUNDS.maxZ - OBSERVATORY_DIVIDER.maxZ).toBeGreaterThanOrEqual(1.5);
    expect(Object.keys(OBSERVATORY_TARGETS).sort()).toEqual([...new Set(VISIT_STEPS.map((s) => s.target))].sort());
  });

  it('registers the bounds and spawn these tests walk', () => {
    expect(WORLD_MAP_REGISTRY.observatory.bounds).toEqual(OBSERVATORY_BOUNDS);
    expect(WORLD_MAP_REGISTRY.observatory.defaultSpawn).toEqual(OBSERVATORY_SPAWN);
  });

  it('keeps every hit box inside the room and apart from the others', () => {
    const boxes = spots.map(([id, s]) => [id, hitBox(s)] as const);
    for (const [id, box] of boxes) {
      expect(box.min.x, id).toBeGreaterThanOrEqual(OBSERVATORY_BOUNDS.minX);
      expect(box.max.x, id).toBeLessThanOrEqual(OBSERVATORY_BOUNDS.maxX);
      expect(box.min.z, id).toBeGreaterThanOrEqual(OBSERVATORY_BOUNDS.minZ);
      expect(box.max.z, id).toBeLessThanOrEqual(OBSERVATORY_BOUNDS.maxZ);
    }
    for (const [i, [a, ba]] of boxes.entries()) {
      for (const [b, bb] of boxes.slice(i + 1)) expect(ba.intersectsBox(bb), `${a}/${b}`).toBe(false);
    }
  });

  it('keeps every stand and the spawn 0.6 m clear of the furniture and out of reach of the door mat', () => {
    expect(OBSERVATORY_EXIT.proximityRadius).toBeLessThanOrEqual(0.6);
    for (const [id, [x, z]] of places) {
      for (const o of OBSERVATORY_OBSTACLES) expect(gap(x, z, o), id).toBeGreaterThanOrEqual(0.6);
      expect(exitDistance([x, z]), id).toBeGreaterThan(OBSERVATORY_EXIT.proximityRadius);
    }
    for (const o of OBSERVATORY_OBSTACLES) expect(gap(exit[0], exit[1], o)).toBeGreaterThanOrEqual(0.6);
  });

  it('is reached by tapping, straight, from the spawn and from every stop, never through the way out', () => {
    for (const [fromId, a] of places) {
      for (const [toId, b] of places) {
        const { end, path } = run(a, b);
        expect(near(end, b), `${fromId} -> ${toId}`).toBe(true);
        expect(clearanceTo(path, OBSERVATORY_OBSTACLES), `${fromId} -> ${toId}`).toBeGreaterThanOrEqual(0.6);
        for (const p of path) expect(exitDistance(p), `${fromId} -> ${toId}`).toBeGreaterThan(OBSERVATORY_EXIT.proximityRadius);
      }
      const out = run(a, exit);
      expect(near(out.end, exit), `${fromId} -> exit`).toBe(true);
      expect(clearanceTo(out.path, OBSERVATORY_OBSTACLES), `${fromId} -> exit`).toBeGreaterThanOrEqual(0.6);
    }
  });

  it('is reached with the keyboard: along the row, then up or down', () => {
    for (const [fromId, a] of places) {
      for (const [toId, b] of [...places, ['exit', exit] as const]) {
        const { end, path } = keys(a, b, OBSERVATORY_OBSTACLES, OBSERVATORY_BOUNDS);
        expect(near(end, b), `${fromId} -> ${toId}`).toBe(true);
        expect(clearanceTo(path, OBSERVATORY_OBSTACLES), `${fromId} -> ${toId}`).toBeGreaterThanOrEqual(0.6);
        if (toId !== 'exit') for (const p of path) expect(exitDistance(p), `${fromId} -> ${toId}`).toBeGreaterThan(OBSERVATORY_EXIT.proximityRadius);
      }
    }
  });
});

/** Mirrors CameraRig (ExperienceCanvas) with the avatar at the spawn and the interior view offset that frames the HUD. */
function spawnCamera(width: number, height: number) {
  const config = WORLD_MAP_REGISTRY.observatory;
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

describe('observatory on screen', () => {
  const ids = Object.keys(OBSERVATORY_TARGETS) as (keyof typeof OBSERVATORY_TARGETS)[];
  const box = (id: (typeof ids)[number]) => hitBox(OBSERVATORY_TARGETS[id]);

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
      const { at, hit } = OBSERVATORY_TARGETS[id];
      expect(toScreen(new THREE.Vector3(at[0], at[1] + hit[1] + 0.4, at[2])).y, id).toBeGreaterThan(top);
    }

    const [x, y, z] = OBSERVATORY_EXIT.position;
    const r = OBSERVATORY_EXIT.radius;
    for (const [dx, dz] of [[-r, 0], [r, 0], [0, -r], [0, r]]) onScreen(toScreen(new THREE.Vector3(x + dx, y, z + dz)), 'exit');
    onScreen(toScreen(new THREE.Vector3(OBSERVATORY_SPAWN.x, OBSERVATORY_SPAWN.y, OBSERVATORY_SPAWN.z)), 'spawn');

    // The whole dome, swayed to both ends, shows below the top bars and behind the back wall.
    const half = new THREE.SphereGeometry(DOME.radius, 36, 18, Math.PI, Math.PI, 0, Math.PI / 2).getAttribute('position');
    for (const sway of [-DOME.sway, 0, DOME.sway]) {
      for (let i = 0; i < half.count; i++) {
        const v = new THREE.Vector3().fromBufferAttribute(half, i).applyAxisAngle(new THREE.Vector3(0, 1, 0), sway);
        v.add(new THREE.Vector3(...(DOME.at as [number, number, number])));
        expect(v.z, 'dome behind the targets').toBeLessThan(OBSERVATORY_BOUNDS.minZ - 0.2);
        onScreen(toScreen(v), 'dome');
      }
    }
  });
});

describe('observatory in the town', () => {
  const door = OBSERVATORY_TOWN_DOOR;
  const to: Pt = [door.position[0], door.position[2]];
  const ret: Pt = [OBSERVATORY_TOWN_RETURN.x, OBSERVATORY_TOWN_RETURN.z];
  const [lot] = OBSERVATORY_TOWN_OBSTACLES;
  const run = (a: Pt, b: Pt) => walk(a, b, TOWN_OBSTACLES, townBounds, isWaterBlocked);
  const arrived = (end: Pt) => Math.hypot(end[0] - to[0], end[1] - to[1]) < door.proximityRadius;
  const apart = (a: Aabb, b: Aabb) => a.maxX <= b.minX || a.minX >= b.maxX || a.maxZ <= b.minZ || a.minZ >= b.maxZ;

  // From the town spawn: west along the main avenue, short of the farm gate, north, then west to the door.
  const spawn = WORLD_MAP_REGISTRY.town.defaultSpawn;
  const way: Pt[] = [[spawn.x, spawn.z], [ret[0], spawn.z], ret, to];

  it('stands on free ground in the park west of the bookshop, off every road and lot', () => {
    expect(TOWN_OBSTACLES).toContain(lot);
    for (const other of TOWN_OBSTACLES) if (other !== lot) expect(apart(lot, other), JSON.stringify(other)).toBe(true);
    for (const [minX, maxX, minZ, maxZ] of TOWN_ROADS.roads) expect(apart(lot, { minX, maxX, minZ, maxZ })).toBe(true);
    expect(isWaterBlocked(to[0], to[1])).toBe(false);
  });

  it('has the door and the return on open ground in front of the building, apart from every other portal', () => {
    for (const p of [to, ret]) {
      for (const o of TOWN_OBSTACLES) expect(inside(p[0], p[1], o), `${p}`).toBe(false);
      expect(p[1]).toBeGreaterThan(lot.maxZ);
    }
    expect(door.position[2] - door.radius).toBeGreaterThan(lot.maxZ);
    expect(arrived(ret)).toBe(false);
    for (const poi of POIS.filter((p) => p.id !== 'observatory')) {
      expect(Math.hypot(poi.x - to[0], poi.z - to[1]), poi.id).toBeGreaterThan(1.5);
      expect(Math.hypot(poi.x - ret[0], poi.z - ret[1]), poi.id).toBeGreaterThan(1.5);
    }
  });

  it('keeps flowers and bushes off the forecourt', () => {
    for (const p of [to, ret]) expect(isPlantable(p[0], p[1], [])).toBe(false);
  });

  it('is reached by tapping leg by leg from the town spawn', () => {
    let at = way[0];
    for (const stop of way.slice(1)) {
      const { end, path } = run(at, stop);
      expect(Math.hypot(end[0] - stop[0], end[1] - stop[1]), `to ${stop}`).toBeLessThan(0.1);
      expect(clearanceTo(path, TOWN_OBSTACLES), `to ${stop}`).toBeGreaterThanOrEqual(0.6);
      at = end;
    }
    expect(arrived(at)).toBe(true);
  });

  it('is reached with the keys: the same legs, each along one axis', () => {
    for (const [i, stop] of way.slice(1).entries()) {
      const { end, path } = keys(way[i], stop, TOWN_OBSTACLES, townBounds, isWaterBlocked);
      expect(Math.hypot(end[0] - stop[0], end[1] - stop[1]), `to ${stop}`).toBeLessThan(0.1);
      expect(clearanceTo(path, TOWN_OBSTACLES), `to ${stop}`).toBeGreaterThanOrEqual(0.6);
    }
  });

  it('walks from the arrival point back to the avenue, never into the farm gate', () => {
    const { end, path } = run(ret, [ret[0], spawn.z]);
    expect(Math.hypot(end[0] - ret[0], end[1] - spawn.z)).toBeLessThan(0.1);
    expect(clearanceTo(path, TOWN_OBSTACLES)).toBeGreaterThanOrEqual(0.6);
    // the farm gate on the avenue (NeighborhoodMap) fires within 0.78 m
    for (const [x, z] of [...path, ...run(way[0], way[1]).path]) expect(Math.hypot(x + 17.2, z + 0.5)).toBeGreaterThan(0.78);
  });

  it('stays clear of the locked plaza mist', () => {
    expect(gap(-1.7, -7.55, lot)).toBeGreaterThan(1.22);
  });
});
