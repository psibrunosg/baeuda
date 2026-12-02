import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { expectedTarget, VISIT_STEPS } from '../../domain/airportVisit';
import {
  AIRPORT_EXIT,
  AIRPORT_OBSTACLES,
  AIRPORT_TARGETS,
  type AirportSpot,
} from '../airportLayout';
import { AIRPORT_GEOMETRY, BELT, CHAIRS, SCALE_BAG } from '../maps/airportProps';
import { merge } from '../toyKit';
import { resolveObstacleCollision, WORLD_MAP_REGISTRY, type Aabb } from '../worldNavigation';

const config = WORLD_MAP_REGISTRY.airport;
const spawn = config.defaultSpawn;
const spots = Object.entries(AIRPORT_TARGETS);
const inside = (x: number, z: number, o: Aabb) => x > o.minX && x < o.maxX && z > o.minZ && z < o.maxZ;
const distToBox = (x: number, z: number, o: Aabb) => Math.hypot(Math.max(o.minX - x, 0, x - o.maxX), Math.max(o.minZ - z, 0, z - o.maxZ));
const hitBox = ({ at, hit }: AirportSpot) =>
  new THREE.Box3(
    new THREE.Vector3(at[0] - hit[0] / 2, at[1], at[2] - hit[2] / 2),
    new THREE.Vector3(at[0] + hit[0] / 2, at[1] + hit[1], at[2] + hit[2] / 2),
  );

/** Walks as WorldMapBase does (3.2 m/s, 60 fps, slide along obstacles). */
function walk(from: readonly [number, number], to: readonly [number, number]) {
  const { minX, maxX, minZ, maxZ } = config.bounds;
  let [x, z] = from;
  const step = 3.2 / 60;
  const path: [number, number][] = [[x, z]];
  for (let i = 0; i < 60 * 40; i++) {
    const dist = Math.hypot(to[0] - x, to[1] - z);
    if (dist < 0.08) break;
    const s = Math.min(dist, step);
    const [nx, nz] = resolveObstacleCollision(
      THREE.MathUtils.clamp(x + ((to[0] - x) / dist) * s, minX, maxX),
      THREE.MathUtils.clamp(z + ((to[1] - z) / dist) * s, minZ, maxZ),
      x,
      z,
      AIRPORT_OBSTACLES,
    );
    if (Math.hypot(nx - x, nz - z) < s * 0.15) break;
    [x, z] = [nx, nz];
    path.push([x, z]);
  }
  return { end: [x, z] as const, path };
}

/** Keyboard: hold left/right until the column is right, then up/down. */
function keys(from: readonly [number, number], to: readonly [number, number]) {
  const a = walk(from, [to[0], from[1]]);
  const b = walk(a.end, to);
  return { end: b.end, path: [...a.path, ...b.path] };
}

const near = (end: readonly [number, number], to: readonly [number, number]) => Math.hypot(end[0] - to[0], end[1] - to[1]) < 0.1;
const clearance = (path: readonly (readonly [number, number])[]) =>
  Math.min(...path.flatMap(([x, z]) => AIRPORT_OBSTACLES.map((o) => distToBox(x, z, o))));
const exitDistance = (x: number, z: number) => Math.hypot(x - AIRPORT_EXIT.position[0], z - AIRPORT_EXIT.position[2]);

function cameraAt(x: number, z: number, width: number, height: number) {
  const aspect = width / height;
  const fov = aspect < 1 ? Math.min(42, Math.round(27 / Math.pow(aspect, 0.45))) : 27;
  const k = aspect < 1 ? 1 + (1 - aspect) * (config.portraitPullback ?? 0) : 1;
  const camera = new THREE.PerspectiveCamera(fov, aspect, 0.1, 200);
  const { cameraOffset: o, cameraTargetOffset: t } = config;
  camera.position.set(x + o[0] * k, o[1] * k, z + o[2] * k);
  camera.lookAt(x + t[0], t[1], z + t[2]);
  camera.updateMatrixWorld();
  return camera;
}

const toScreen = (camera: THREE.Camera, width: number, height: number, v: THREE.Vector3) => {
  const n = v.clone().project(camera);
  return { x: ((n.x + 1) / 2) * width, y: ((1 - n.y) / 2) * height };
};
type P = { x: number; y: number };
const screenCorners = (camera: THREE.Camera, width: number, height: number, box: THREE.Box3): P[] =>
  [box.min.x, box.max.x].flatMap((x) =>
    [box.min.y, box.max.y].flatMap((y) => [box.min.z, box.max.z].map((z) => toScreen(camera, width, height, new THREE.Vector3(x, y, z)))),
  );
const rectOf = (corners: P[]) => ({
  x0: Math.min(...corners.map((c) => c.x)),
  x1: Math.max(...corners.map((c) => c.x)),
  y0: Math.min(...corners.map((c) => c.y)),
  y1: Math.max(...corners.map((c) => c.y)),
});

/** True when two convex outlines cover a common piece of the screen (separating axis over their hulls). */
function overlapOnScreen(a: P[], b: P[]) {
  const cross = (o: P, p: P, q: P) => (p.x - o.x) * (q.y - o.y) - (p.y - o.y) * (q.x - o.x);
  const half = (list: P[]) => {
    const out: P[] = [];
    for (const p of list) {
      while (out.length > 1 && cross(out[out.length - 2], out[out.length - 1], p) <= 0) out.pop();
      out.push(p);
    }
    return out.slice(0, -1);
  };
  const hull = (points: P[]) => {
    const sorted = [...points].sort((p, q) => p.x - q.x || p.y - q.y);
    return [...half(sorted), ...half([...sorted].reverse())];
  };
  const [ha, hb] = [hull(a), hull(b)];
  for (const poly of [ha, hb]) {
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i];
      const q = poly[(i + 1) % poly.length];
      const axis = { x: p.y - q.y, y: q.x - p.x };
      const range = (h: P[]) => h.map((v) => v.x * axis.x + v.y * axis.y);
      const [ra, rb] = [range(ha), range(hb)];
      if (Math.max(...ra) <= Math.min(...rb) || Math.max(...rb) <= Math.min(...ra)) return false;
    }
  }
  return true;
}

const propBox = (kind: keyof typeof AIRPORT_GEOMETRY, spot: AirportSpot, offset: readonly [number, number, number] = [0, 0, 0]) => {
  const geometry = merge(AIRPORT_GEOMETRY[kind]());
  geometry.computeBoundingBox();
  return geometry.boundingBox!.clone().translate(new THREE.Vector3(...spot.at)).translate(new THREE.Vector3(...offset));
};
const fitsHitBox = (spot: AirportSpot, placed: THREE.Box3, what: string) =>
  // float32 vertices: a prop resting on its base may sit a hair under it
  expect(hitBox(spot).expandByScalar(1e-6).containsBox(placed), `${what} ${JSON.stringify(placed)}`).toBe(true);

describe('airport map', () => {
  it('is an exterior hall of the size of the station, spawning west with the exit on open ground beside it', () => {
    expect(config.kind).toBe('exterior');
    expect(config.bounds).toEqual({ minX: -10, maxX: 10, minZ: -7, maxZ: 7 });
    expect(AIRPORT_EXIT.position[0]).toBeLessThan(spawn.x);
    expect(AIRPORT_EXIT.position[0]).toBeGreaterThan(config.bounds.minX);
    expect(exitDistance(spawn.x, spawn.z)).toBeGreaterThan(AIRPORT_EXIT.proximityRadius);
    expect(exitDistance(spawn.x, spawn.z)).toBeLessThan(2);
    expect(AIRPORT_EXIT.proximityRadius).toBeLessThanOrEqual(0.5);
    for (const o of AIRPORT_OBSTACLES) {
      expect(inside(spawn.x, spawn.z, o)).toBe(false);
      expect(distToBox(AIRPORT_EXIT.position[0], AIRPORT_EXIT.position[2], o)).toBeGreaterThanOrEqual(0.6);
    }
    for (const [id, { stand }] of spots) expect(exitDistance(stand[0], stand[1]), id).toBeGreaterThan(AIRPORT_EXIT.proximityRadius);
  });

  it('builds every merged geometry', () => {
    for (const [kind, parts] of Object.entries(AIRPORT_GEOMETRY)) {
      expect(merge(parts()).getAttribute('position').count, kind).toBeGreaterThan(0);
    }
  });

  it('puts the stops in the order of the visit, west to east', () => {
    const xs = VISIT_STEPS.map(({ target }) => AIRPORT_TARGETS[target].at[0]);
    expect([...xs].sort((a, b) => a - b)).toEqual(xs);
    for (const [id, { at }] of spots) {
      expect(at[0], id).toBeGreaterThanOrEqual(-7.4);
      expect(at[0], id).toBeLessThanOrEqual(5.8);
    }
  });

  it('keeps every stand and the spawn free, 0.6 m clear of the furniture', () => {
    for (const [id, { stand: [x, z] }] of [...spots, ['spawn', { stand: [spawn.x, spawn.z] }] as const]) {
      for (const o of AIRPORT_OBSTACLES) expect(distToBox(x, z, o), id).toBeGreaterThanOrEqual(0.6);
    }
  });

  const places = [...spots.map(([id, s]) => [id, s.stand] as const), ['spawn', [spawn.x, spawn.z]] as const];
  const toExit = [AIRPORT_EXIT.position[0], AIRPORT_EXIT.position[2]] as const;

  it('is reached by tapping, straight, from the spawn and from every other stop', () => {
    for (const [fromId, a] of places) {
      for (const [toId, b] of places) {
        const { end, path } = walk(a, b);
        expect(near(end, b), `${fromId} -> ${toId}`).toBe(true);
        expect(clearance(path), `${fromId} -> ${toId}`).toBeGreaterThanOrEqual(0.6);
        // never through the way out
        for (const [x, z] of path) expect(exitDistance(x, z), `${fromId} -> ${toId}`).toBeGreaterThan(AIRPORT_EXIT.proximityRadius);
      }
    }
  });

  it('reaches the exit by tapping it from the spawn and from every stop, clear of the furniture', () => {
    for (const [id, from] of places) {
      const { end, path } = walk(from, toExit);
      expect(near(end, toExit), id).toBe(true);
      expect(clearance(path), id).toBeGreaterThanOrEqual(0.6);
    }
  });

  it('is reached with the keyboard: along the row, then up or down', () => {
    for (const [fromId, a] of places) {
      for (const [toId, b] of [...places, ['exit', toExit] as const]) {
        const { end, path } = keys(a, b);
        expect(near(end, b), `${fromId} -> ${toId}`).toBe(true);
        expect(clearance(path), `${fromId} -> ${toId}`).toBeGreaterThanOrEqual(0.6);
        if (toId !== 'exit') for (const [x, z] of path) expect(exitDistance(x, z), `${fromId} -> ${toId}`).toBeGreaterThan(AIRPORT_EXIT.proximityRadius);
      }
    }
  });

  it('keeps props and their moving parts inside their own hit box', () => {
    const t = AIRPORT_TARGETS;
    fitsHitBox(t.checkin, propBox('desk', t.checkin), 'desk');
    fitsHitBox(t.scale, propBox('belt', t.scale), 'belt');
    // bags at both ends of the belt, and the learner's on the scale
    for (const kind of ['bagBrown', 'bagGreen', 'bagUser'] as const) {
      for (const x of [BELT.from + 0.15, BELT.to - 0.15]) fitsHitBox(t.scale, propBox(kind, t.scale, [x, BELT.y, 0]), `${kind} at ${x}`);
    }
    fitsHitBox(t.scale, propBox('bagUser', t.scale, SCALE_BAG), 'bag on the scale');
    for (const seat of ['window', 'aisle'] as const) fitsHitBox(t[seat], propBox('panel', t[seat]), seat);
    fitsHitBox(t.security, propBox('arch', t.security), 'arch');
    fitsHitBox(t.gate, propBox('gate', t.gate), 'gate');
    fitsHitBox(t.chairs, propBox('chairBeam', t.chairs), 'chair beam');
    for (const c of CHAIRS) fitsHitBox(t.chairs, propBox('chair', t.chairs, c), `chair at ${c[0]}`);
  });

  it('keeps every prop out of the way of the walk: inside its own obstacle box, wall side only', () => {
    // what the avatar bumps into is what the learner sees: a prop never sticks out of its obstacle by more than a hand
    const obstacles: [keyof typeof AIRPORT_TARGETS, keyof typeof AIRPORT_GEOMETRY][] = [
      ['checkin', 'desk'],
      ['scale', 'belt'],
      ['security', 'arch'],
      ['gate', 'gate'],
    ];
    for (const [id, kind] of obstacles) {
      const box = propBox(kind, AIRPORT_TARGETS[id]);
      const [cx, cz] = [AIRPORT_TARGETS[id].at[0], AIRPORT_TARGETS[id].at[2]];
      const o = AIRPORT_OBSTACLES.find((b) => inside(cx, cz, b) && b.maxX - b.minX < 3)!;
      expect(box.min.x, id).toBeGreaterThanOrEqual(o.minX - 0.1);
      expect(box.max.x, id).toBeLessThanOrEqual(o.maxX + 0.1);
      expect(box.max.z, id).toBeLessThanOrEqual(o.maxZ + 0.1);
    }
  });

  it.each([
    // width, height, top bars, bottom guidance pill and buttons
    [375, 812, 200, 190],
    [1366, 768, 100, 130],
  ])('keeps every tap target big, on screen and unobstructed at %ix%i', (width, height, top, bottom) => {
    const scenery = new THREE.Mesh(merge(AIRPORT_GEOMETRY.scenery()), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
    for (const [id, spot] of spots) {
      const camera = cameraAt(spot.stand[0], spot.stand[1], width, height);
      const rect = rectOf(screenCorners(camera, width, height, hitBox(spot)));
      expect(rect.x0, id).toBeGreaterThan(0);
      expect(rect.x1, id).toBeLessThan(width);
      expect(rect.y0, id).toBeGreaterThan(top);
      expect(rect.y1, id).toBeLessThan(height - bottom);
      expect(rect.x1 - rect.x0, id).toBeGreaterThanOrEqual(44);
      expect(rect.y1 - rect.y0, id).toBeGreaterThanOrEqual(30);
      const { at, hit } = spot;
      expect(toScreen(camera, width, height, new THREE.Vector3(at[0], at[1] + hit[1] + 0.4, at[2])).y, id).toBeGreaterThan(top);

      // No scenery stands between the camera and the inner part of the hit box.
      const box = hitBox(spot);
      const centre = box.getCenter(new THREE.Vector3());
      const size = box.getSize(new THREE.Vector3());
      for (const dx of [-0.4, 0, 0.4]) {
        for (const dy of [-0.4, 0, 0.4]) {
          const point = centre.clone().add(new THREE.Vector3(dx * size.x, dy * size.y, size.z / 2));
          const ray = new THREE.Raycaster(camera.position, point.clone().sub(camera.position).normalize(), 0, camera.position.distanceTo(point));
          expect(ray.intersectObject(scenery), `${id} at ${dx},${dy}`).toHaveLength(0);
        }
      }
    }

    // Seen from anywhere the avatar can stand to tap, no two hit boxes share a place on the screen.
    for (const [cx, cz] of [[spawn.x, spawn.z], ...spots.map(([, s]) => s.stand)]) {
      const camera = cameraAt(cx, cz, width, height);
      const all = spots.map(([id, s]) => [id, screenCorners(camera, width, height, hitBox(s))] as const);
      for (const [i, [a, ca]] of all.entries()) {
        for (const [b, cb] of all.slice(i + 1)) {
          const seen = (c: P[]) => { const r = rectOf(c); return r.x0 > 0 && r.x1 < width && r.y1 > 0 && r.y0 < height; };
          if (!seen(ca) || !seen(cb)) continue;
          expect(overlapOnScreen(ca, cb), `${a}/${b} from ${cx},${cz}`).toBe(false);
        }
      }
    }

    // From the spawn the learner sees the way out and the first stops.
    const spawnCamera = cameraAt(spawn.x, spawn.z, width, height);
    const [ex, ey, ez] = AIRPORT_EXIT.position;
    for (const [dx, dz] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      const p = toScreen(spawnCamera, width, height, new THREE.Vector3(ex + dx * AIRPORT_EXIT.radius, ey, ez + dz * AIRPORT_EXIT.radius));
      expect(p.x).toBeGreaterThan(0);
      expect(p.x).toBeLessThan(width);
      expect(p.y).toBeGreaterThan(top);
      expect(p.y).toBeLessThan(height - bottom);
    }
    for (const id of ['attendant', 'checkin'] as const) {
      const rect = rectOf(screenCorners(spawnCamera, width, height, hitBox(AIRPORT_TARGETS[id])));
      expect(rect.x1, id).toBeLessThan(width);
      expect(rect.y0, id).toBeGreaterThan(top);
    }

    // After each tap the avatar is at that stop, and the next one is already in view.
    VISIT_STEPS.forEach(({ target }, i) => {
      const from = i === 0 ? ([spawn.x, spawn.z] as const) : AIRPORT_TARGETS[VISIT_STEPS[i - 1].target].stand;
      const camera = cameraAt(from[0], from[1], width, height);
      const p = toScreen(camera, width, height, hitBox(AIRPORT_TARGETS[target]).getCenter(new THREE.Vector3()));
      expect(p.x, `${target} after step ${i}`).toBeGreaterThan(0);
      expect(p.x, `${target} after step ${i}`).toBeLessThan(width);
      expect(p.y, `${target} after step ${i}`).toBeGreaterThan(top);
      expect(p.y, `${target} after step ${i}`).toBeLessThan(height - bottom);
    });
    expect(expectedTarget({ step: VISIT_STEPS.length })).toBeNull();
  });
});
