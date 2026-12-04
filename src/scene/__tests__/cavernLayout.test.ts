import * as THREE from 'three';
import { MOUNTAIN_CAVE_MOUTH, mountainBlocked } from '../mountainLayout';
import { describe, expect, it } from 'vitest';
import { CAVERN_STEPS } from '../../domain/cavernEcho';
import {
  CAVERN_BOUNDS,
  CAVERN_EXIT,
  CAVERN_OBSTACLES,
  CAVERN_RIVER,
  CAVERN_SPAWN,
  CAVERN_TARGETS,
  type CavernSpot,
} from '../cavernLayout';
import { ACTIVE_WORLD_MAPS, resolveObstacleCollision, WORLD_MAP_REGISTRY, type Aabb } from '../worldNavigation';

type Pt = readonly [number, number];
const gap = (x: number, z: number, o: Aabb) => Math.hypot(Math.max(o.minX - x, 0, x - o.maxX), Math.max(o.minZ - z, 0, z - o.maxZ));
const clearanceTo = (path: readonly Pt[], obstacles: readonly Aabb[]) =>
  Math.min(...path.flatMap(([x, z]) => obstacles.map((o) => gap(x, z, o))));
const hitBox = ({ at, hit }: CavernSpot) =>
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

describe('cavern interior', () => {
  const spots = Object.entries(CAVERN_TARGETS);
  const spawn: Pt = [CAVERN_SPAWN.x, CAVERN_SPAWN.z];
  const exit: Pt = [CAVERN_EXIT.position[0], CAVERN_EXIT.position[2]];
  const north = (z: number) => z < CAVERN_RIVER.z;
  const places: (readonly [string, Pt])[] = [...spots.map(([id, s]) => [id, s.stand] as const), ['spawn', spawn]];
  const exitDistance = ([x, z]: Pt) => Math.hypot(x - exit[0], z - exit[1]);
  const run = (a: Pt, b: Pt) => walk(a, b, CAVERN_OBSTACLES, CAVERN_BOUNDS);
  const near = (end: Pt, to: Pt) => Math.hypot(end[0] - to[0], end[1] - to[1]) < 0.1;
  /** The two ends of the bridge, south then north. */
  const feet: readonly Pt[] = [[0, 0.2], [0, -2.2]];

  it('is a registered map with a spot for the geologist and every step', () => {
    expect(ACTIVE_WORLD_MAPS).toContain('cavern');
    expect(WORLD_MAP_REGISTRY.cavern.bounds).toEqual(CAVERN_BOUNDS);
    expect(WORLD_MAP_REGISTRY.cavern.defaultSpawn).toEqual(CAVERN_SPAWN);
    expect(Object.keys(CAVERN_TARGETS).sort()).toEqual([...CAVERN_STEPS.map((s) => s.target), 'geologist'].sort());
  });

  it('keeps the red crystal and the echo across the river, the rest on this side', () => {
    const across = ['red', 'echo'];
    for (const [id, s] of spots) expect(north(s.stand[1]), id).toBe(across.includes(id));
  });

  it('can only be crossed on the bridge', () => {
    for (let x = CAVERN_BOUNDS.minX; x <= CAVERN_BOUNDS.maxX; x += 0.1) {
      if (Math.abs(x) <= CAVERN_RIVER.gapHalfWidth) continue;
      expect(north(run([x, 0.2], [x, -2.2]).end[1]), `x ${x}`).toBe(false);
    }
    expect(near(run(feet[0], feet[1]).end, feet[1])).toBe(true);
    expect(near(run(feet[1], feet[0]).end, feet[0])).toBe(true);
  });

  it('keeps every hit box inside the cavern and apart from the others', () => {
    const boxes = spots.map(([id, s]) => [id, hitBox(s)] as const);
    for (const [id, box] of boxes) {
      expect(box.min.x, id).toBeGreaterThanOrEqual(CAVERN_BOUNDS.minX);
      expect(box.max.x, id).toBeLessThanOrEqual(CAVERN_BOUNDS.maxX);
      expect(box.min.z, id).toBeGreaterThanOrEqual(CAVERN_BOUNDS.minZ);
      expect(box.max.z, id).toBeLessThanOrEqual(CAVERN_BOUNDS.maxZ);
    }
    for (const [i, [a, ba]] of boxes.entries()) {
      for (const [b, bb] of boxes.slice(i + 1)) expect(ba.intersectsBox(bb), `${a}/${b}`).toBe(false);
    }
  });

  it('keeps every stand and the spawn 0.6 m clear and out of reach of the door mat', () => {
    expect(CAVERN_EXIT.proximityRadius).toBeLessThanOrEqual(0.6);
    for (const [id, [x, z]] of places) {
      for (const o of CAVERN_OBSTACLES) expect(gap(x, z, o), id).toBeGreaterThanOrEqual(0.6);
      expect(exitDistance([x, z]), id).toBeGreaterThan(CAVERN_EXIT.proximityRadius);
    }
    for (const o of CAVERN_OBSTACLES) expect(gap(exit[0], exit[1], o)).toBeGreaterThanOrEqual(0.6);
  });

  it('walks between all stops and the way out, over the bridge when they are on opposite banks', () => {
    for (const [fromId, a] of places) {
      for (const [toId, b] of [...places, ['exit', exit] as const]) {
        const via = north(a[1]) === north(b[1]) ? [] : north(a[1]) ? [feet[1], feet[0]] : [feet[0], feet[1]];
        let at = a;
        for (const stop of [...via, b]) {
          const { end, path } = run(at, stop);
          expect(near(end, stop), `${fromId} -> ${toId}`).toBe(true);
          expect(clearanceTo(path, CAVERN_OBSTACLES), `${fromId} -> ${toId}`).toBeGreaterThanOrEqual(0.6);
          if (toId !== 'exit') for (const p of path) expect(exitDistance(p), `${fromId} -> ${toId}`).toBeGreaterThan(CAVERN_EXIT.proximityRadius);
          at = end;
        }
      }
    }
  });
});

/** Mirrors CameraRig (ExperienceCanvas) with the avatar at the spawn and the interior view offset that frames the HUD. */
function spawnCamera(width: number, height: number) {
  const config = WORLD_MAP_REGISTRY.cavern;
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

describe('cavern on screen', () => {
  const ids = Object.keys(CAVERN_TARGETS) as (keyof typeof CAVERN_TARGETS)[];
  const box = (id: (typeof ids)[number]) => hitBox(CAVERN_TARGETS[id]);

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
      const { at, hit } = CAVERN_TARGETS[id];
      expect(toScreen(new THREE.Vector3(at[0], at[1] + hit[1] + 0.4, at[2])).y, id).toBeGreaterThan(top);
    }

    const [x, y, z] = CAVERN_EXIT.position;
    const r = CAVERN_EXIT.radius;
    for (const [dx, dz] of [[-r, 0], [r, 0], [0, -r], [0, r]]) onScreen(toScreen(new THREE.Vector3(x + dx, y, z + dz)), 'exit');
    onScreen(toScreen(new THREE.Vector3(CAVERN_SPAWN.x, CAVERN_SPAWN.y, CAVERN_SPAWN.z)), 'spawn');
  });
});

describe('way in from Misty Peak', () => {
  it('returns the player beside the cave mouth, out of reach of its portal and of any obstacle', () => {
    const { trigger, returnSpawn } = MOUNTAIN_CAVE_MOUTH;
    expect(Math.hypot(returnSpawn.x - trigger[0], returnSpawn.z - trigger[2])).toBeGreaterThan(1);
    expect(mountainBlocked(returnSpawn.x, returnSpawn.z)).toBe(false);
    expect(mountainBlocked(trigger[0], trigger[2])).toBe(false);
  });
});
