import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { expectedTarget, VISIT_STEPS } from '../../domain/mountainVisit';
import { HOSPITAL_TOWN_DOOR, HOSPITAL_TOWN_RETURN } from '../hospitalLayout';
import {
  MOUNTAIN_CAVE_MOUTH,
  MOUNTAIN_CLIFF_Z,
  MOUNTAIN_EXIT,
  MOUNTAIN_OBSTACLES,
  MOUNTAIN_TARGETS,
  MOUNTAIN_TOWN_DOOR,
  MOUNTAIN_TOWN_RETURN,
  mountainBlocked,
  type MountainSpot,
} from '../mountainLayout';
import { MOUNTAIN_GEOMETRY } from '../mountainProps';
import { merge } from '../toyKit';
import { TOWN_OBSTACLES, isWaterBlocked } from '../townObstacles';
import { ACTIVE_WORLD_MAPS, resolveObstacleCollision, WORLD_MAP_REGISTRY, type Aabb } from '../worldNavigation';

const config = WORLD_MAP_REGISTRY.mountain;
const town = WORLD_MAP_REGISTRY.town;
type Pt = readonly [number, number];
const spawn: Pt = [config.defaultSpawn.x, config.defaultSpawn.z];
const spots = Object.entries(MOUNTAIN_TARGETS);
const places: (readonly [string, Pt])[] = [...spots.map(([id, s]) => [id, s.stand] as const), ['spawn', spawn]];
const exit: Pt = [MOUNTAIN_EXIT.position[0], MOUNTAIN_EXIT.position[2]];
const cave: Pt = [MOUNTAIN_CAVE_MOUTH.trigger[0], MOUNTAIN_CAVE_MOUTH.trigger[2]];
const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const distToBox = (x: number, z: number, o: Aabb) => Math.hypot(Math.max(o.minX - x, 0, x - o.maxX), Math.max(o.minZ - z, 0, z - o.maxZ));
const clearance = (path: readonly Pt[], obstacles: readonly Aabb[]) =>
  Math.min(...path.flatMap(([x, z]) => obstacles.map((o) => distToBox(x, z, o))));

/** Walks as the maps do (3.2 m/s, 60 fps, slide along obstacles). */
function walk(from: Pt, to: Pt, obstacles = MOUNTAIN_OBSTACLES, bounds = config.bounds, blocker: (x: number, z: number) => boolean = mountainBlocked) {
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

/** Keyboard: hold left/right until the column is right, then up/down. */
function keys(from: Pt, to: Pt, obstacles = MOUNTAIN_OBSTACLES, bounds = config.bounds, blocker: (x: number, z: number) => boolean = mountainBlocked) {
  const a = walk(from, [to[0], from[1]], obstacles, bounds, blocker);
  const b = walk(a.end, to, obstacles, bounds, blocker);
  return { end: b.end, path: [...a.path, ...b.path] };
}

describe('mountain map', () => {
  it('is an active exterior that spawns south, with the way back beside the spawn but out of reach', () => {
    expect(ACTIVE_WORLD_MAPS).toContain('mountain');
    expect(config.kind).toBe('exterior');
    expect(dist(spawn, exit)).toBeGreaterThan(MOUNTAIN_EXIT.proximityRadius);
    expect(dist(spawn, exit)).toBeLessThan(2.5);
    for (const [id, { stand }] of spots) expect(dist(stand, exit), id).toBeGreaterThan(MOUNTAIN_EXIT.proximityRadius);
  });

  it('builds every merged geometry', () => {
    for (const [kind, parts] of Object.entries(MOUNTAIN_GEOMETRY)) {
      expect(merge(parts()).getAttribute('position').count, kind).toBeGreaterThan(0);
    }
  });

  it('keeps the spawn, every stand and the exit 0.6 m clear', () => {
    for (const [id, [x, z]] of [...places, ['exit', exit] as const]) {
      for (const o of MOUNTAIN_OBSTACLES) expect(distToBox(x, z, o), `${id} ${JSON.stringify(o)}`).toBeGreaterThanOrEqual(0.6);
    }
  });

  it('walks the visit from the spawn, step by step, by tapping, clear of everything', () => {
    let from = spawn;
    for (const { target } of VISIT_STEPS) {
      const to = MOUNTAIN_TARGETS[target].stand;
      const { end, path } = walk(from, to);
      expect(dist(end, to), target).toBeLessThan(0.1);
      expect(clearance(path, MOUNTAIN_OBSTACLES), target).toBeGreaterThanOrEqual(0.6);
      for (const p of path) expect(dist(p, exit), target).toBeGreaterThan(MOUNTAIN_EXIT.proximityRadius);
      from = to;
    }
    const out = walk(spawn, exit);
    expect(dist(out.end, exit)).toBeLessThan(0.1);
  });

  it('walks the visit with the keyboard too', () => {
    let from = spawn;
    for (const { target } of VISIT_STEPS) {
      const to = MOUNTAIN_TARGETS[target].stand;
      const { end } = keys(from, to);
      expect(dist(end, to), target).toBeLessThan(0.1);
      from = to;
    }
  });

  it('cannot be walked off the cliff, not even through the rail of the deck', () => {
    for (const x of [-9, -2, 0, 2, 9]) {
      expect(walk([x, -1], [x, -8]).end[1], `${x}`).toBeGreaterThanOrEqual(MOUNTAIN_CLIFF_Z);
    }
    // sideways into the rail from outside the deck
    expect(walk([-2.8, -2.2], [0, -2.2]).end[0]).toBeLessThanOrEqual(-2.1);
  });

  it('never ends up inside an obstacle when a diagonal slides along the cliff, rail or cave', () => {
    const step = 3.2 / 60 / Math.SQRT2;
    for (let start = -10.5; start <= 10.5; start += 0.1) {
      for (const side of [-1, 1]) {
        let [x, z] = [start, -1];
        if (mountainBlocked(x, z)) continue;
        // up to the edge, then diagonally along it
        for (let i = 0; i < 150; i++) {
          const dx = i < 50 ? 0 : side * step;
          [x, z] = resolveObstacleCollision(x + dx, z - step, x, z, MOUNTAIN_OBSTACLES, mountainBlocked);
          expect(mountainBlocked(x, z), `${start.toFixed(1)} ${side}`).toBe(false);
        }
      }
    }
  });

  it('leaves room for the cave portal of the next issue', () => {
    const back: Pt = [MOUNTAIN_CAVE_MOUTH.returnSpawn.x, MOUNTAIN_CAVE_MOUTH.returnSpawn.z];
    for (const p of [cave, back]) for (const o of MOUNTAIN_OBSTACLES) expect(distToBox(p[0], p[1], o), `${p}`).toBeGreaterThanOrEqual(0.6);
    expect(dist(cave, back)).toBeGreaterThan(0.8);
    const { end } = walk(spawn, back);
    expect(dist(end, back)).toBeLessThan(0.1);
    expect(dist(walk(back, cave).end, cave)).toBeLessThan(0.1);
  });

  it.each([
    // width, height, top bars, bottom guidance pill and buttons
    [375, 812, 200, 190],
    [1366, 768, 100, 130],
  ])('keeps targets and the way back on screen and clear of the HUD at %ix%i', (width, height, top, bottom) => {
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
    const rectOf = (camera: THREE.Camera, { at, hit }: MountainSpot) => {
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

    for (const [id, spot] of spots) {
      const rect = rectOf(cameraAt(spot.stand), spot);
      onScreen({ x: rect.x0, y: rect.y0 }, id);
      onScreen({ x: rect.x1, y: rect.y1 }, id);
      expect(rect.x1 - rect.x0, id).toBeGreaterThanOrEqual(40);
      expect(rect.y1 - rect.y0, id).toBeGreaterThanOrEqual(30);
    }

    const [ex, ey, ez] = MOUNTAIN_EXIT.position;
    const r = MOUNTAIN_EXIT.radius;
    for (const [dx, dz] of [[-r, 0], [r, 0], [0, -r], [0, r]]) onScreen(toScreen(cameraAt(spawn), ex + dx, ey, ez + dz), 'exit');

    // The ranger and the first target show from the spawn; each next target shows from the previous stand.
    let from = spawn;
    for (const id of ['ranger', 'sign'] as const) {
      const { at, hit } = MOUNTAIN_TARGETS[id];
      onScreen(toScreen(cameraAt(spawn), at[0], at[1] + hit[1] / 2, at[2]), `${id} from spawn`);
    }
    VISIT_STEPS.forEach(({ target }, i) => {
      const { at, hit } = MOUNTAIN_TARGETS[target];
      onScreen(toScreen(cameraAt(from), at[0], at[1] + hit[1] / 2, at[2]), `${target} at step ${i}`);
      from = MOUNTAIN_TARGETS[target].stand;
    });
    expect(expectedTarget({ step: VISIT_STEPS.length })).toBeNull();

    // No two hit boxes share a place on the screen.
    for (const eye of places.map(([, p]) => p)) {
      const camera = cameraAt(eye);
      for (const [i, [a, sa]] of spots.entries()) {
        for (const [b, sb] of spots.slice(i + 1)) {
          const [ra, rb] = [rectOf(camera, sa), rectOf(camera, sb)];
          const apart = ra.x1 <= rb.x0 || rb.x1 <= ra.x0 || ra.y1 <= rb.y0 || rb.y1 <= ra.y0;
          expect(apart, `${a}/${b} from ${eye}`).toBe(true);
        }
      }
    }
  });
});

describe('mountain trail in the town', () => {
  const door: Pt = [MOUNTAIN_TOWN_DOOR.position[0], MOUNTAIN_TOWN_DOOR.position[2]];
  const back: Pt = [MOUNTAIN_TOWN_RETURN.x, MOUNTAIN_TOWN_RETURN.z];
  const start: Pt = [town.defaultSpawn.x, town.defaultSpawn.z];
  // Main avenue to West Street, north past the clinic, then east to the arch.
  const way: Pt[] = [start, [-6.6, start[1]], [-6.6, door[1]], door];
  const moves = [walk, keys];

  it('has the door and the return on open ground, out of reach of the portals around', () => {
    for (const p of [door, back]) {
      expect(p[1]).toBeGreaterThanOrEqual(town.bounds.minZ);
      for (const o of TOWN_OBSTACLES) expect(distToBox(p[0], p[1], o), `${p}`).toBeGreaterThanOrEqual(0.6);
      expect(isWaterBlocked(p[0], p[1])).toBe(false);
    }
    expect(dist(back, door)).toBeGreaterThan(MOUNTAIN_TOWN_DOOR.proximityRadius);
    // facing away from the door (south)
    expect(MOUNTAIN_TOWN_RETURN.yaw).toBe(0);
    expect(back[1]).toBeGreaterThan(door[1]);
    const hospital: Pt = [HOSPITAL_TOWN_DOOR.position[0], HOSPITAL_TOWN_DOOR.position[2]];
    expect(dist(back, hospital)).toBeGreaterThan(HOSPITAL_TOWN_DOOR.proximityRadius);
    expect(dist([HOSPITAL_TOWN_RETURN.x, HOSPITAL_TOWN_RETURN.z], door)).toBeGreaterThan(MOUNTAIN_TOWN_DOOR.proximityRadius);
    // the arch posts stand beside and behind the ring, on ground no building uses
    for (const x of [door[0] - 0.72, door[0] + 0.72]) {
      for (const o of TOWN_OBSTACLES) expect(distToBox(x, door[1] - 0.55, o), `post ${x}`).toBeGreaterThan(0);
    }
  });

  it('is reached by tapping and by the keys, leg by leg from the town spawn, 0.6 m clear', () => {
    for (const move of moves) {
      let at = way[0];
      for (const stop of way.slice(1)) {
        const { end, path } = move(at, stop, TOWN_OBSTACLES, town.bounds, isWaterBlocked);
        expect(dist(end, stop), `to ${stop}`).toBeLessThan(0.1);
        expect(clearance(path, TOWN_OBSTACLES), `to ${stop}`).toBeGreaterThanOrEqual(0.6);
        at = end;
      }
      expect(dist(at, door)).toBeLessThan(MOUNTAIN_TOWN_DOOR.proximityRadius);
    }
  });
});
