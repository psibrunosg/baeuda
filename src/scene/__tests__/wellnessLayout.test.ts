import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { WELLNESS_STEPS, type WellnessTarget } from '../../domain/wellnessVisit';
import { BEACH_TOWN_DOOR } from '../beachLayout';
import { HOTEL_TOWN_DOOR } from '../hotelLayout';
import { TOWN_ROADS } from '../npcTown';
import { SCHOOL_TOWN_DOOR } from '../schoolLayout';
import { isWaterBlocked, TOWN_OBSTACLES } from '../townObstacles';
import {
  WELLNESS_BACK_Z,
  WELLNESS_BANKS,
  WELLNESS_DECK,
  WELLNESS_EXIT,
  WELLNESS_MAP_CONFIG as config,
  WELLNESS_OBSTACLES,
  WELLNESS_PAVILION_AT,
  WELLNESS_POOL,
  WELLNESS_ROOF_Y,
  WELLNESS_TARGETS,
  WELLNESS_TEA_AT,
  WELLNESS_TOWN_DOOR,
  WELLNESS_TOWN_RETURN,
  WELLNESS_TREES,
  WELLNESS_WATER,
  wellnessBlocked,
  type WellnessSpot,
} from '../wellnessLayout';
import { resolveObstacleCollision, WORLD_MAP_REGISTRY, type Aabb } from '../worldNavigation';

const town = WORLD_MAP_REGISTRY.town;
type Pt = readonly [number, number];
const spawn: Pt = [config.defaultSpawn.x, config.defaultSpawn.z];
const spots = Object.entries(WELLNESS_TARGETS) as [WellnessTarget, WellnessSpot][];
const exit: Pt = [WELLNESS_EXIT.position[0], WELLNESS_EXIT.position[2]];
const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const distToBox = (x: number, z: number, o: Aabb) => Math.hypot(Math.max(o.minX - x, 0, x - o.maxX), Math.max(o.minZ - z, 0, z - o.maxZ));
const clearance = (path: readonly Pt[], obstacles: readonly Aabb[]) =>
  Math.min(...path.flatMap(([x, z]) => obstacles.map((o) => distToBox(x, z, o))));

/** Walks as the maps do (3.2 m/s, 60 fps, slide along obstacles). */
function walk(from: Pt, to: Pt, obstacles = WELLNESS_OBSTACLES, bounds = config.bounds, blocker = wellnessBlocked) {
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

const ROUTE = WELLNESS_STEPS.map((s) => s.target);

/** The follow camera of ExperienceCanvas for a fixed 2.5D map, with the avatar at [x, z]. */
function cameraAt(width: number, height: number, [x, z]: Pt) {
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
const project = (camera: THREE.Camera, width: number, height: number, x: number, y: number, z: number) => {
  const n = new THREE.Vector3(x, y, z).project(camera);
  return { x: ((n.x + 1) / 2) * width, y: ((1 - n.y) / 2) * height };
};

describe('wellness garden map', () => {
  it('has the way back out of reach of the spawn and the stands', () => {
    expect(config.kind).toBe('exterior');
    expect(dist(spawn, exit)).toBeGreaterThan(WELLNESS_EXIT.proximityRadius);
    for (const [id, { stand }] of spots) expect(dist(stand, exit), id).toBeGreaterThan(WELLNESS_EXIT.proximityRadius);
  });

  it('never crosses the way back on a straight walk between the spawn and any stands', () => {
    const stops = [spawn, ...spots.map(([, s]) => s.stand)];
    for (const from of stops) {
      for (const to of stops) {
        for (const p of walk(from, to).path) expect(dist(p, exit), `${from} to ${to}`).toBeGreaterThan(WELLNESS_EXIT.proximityRadius);
      }
    }
  });

  it.each([
    // width, height, top of the guidance pill as seen in the browser
    [375, 812, 593],
    [800, 600, 450],
  ])('shows the whole exit ring above the guidance pill at the spawn, %ix%i', (width, height, pillTop) => {
    const camera = cameraAt(width, height, spawn);
    const reach = WELLNESS_EXIT.radius * 1.12; // the ring pulses
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2;
      const [x, y, z] = WELLNESS_EXIT.position;
      const p = project(camera, width, height, x + Math.cos(a) * reach, y + 0.04, z + Math.sin(a) * reach);
      expect(p.x).toBeGreaterThan(0);
      expect(p.x).toBeLessThan(width);
      expect(p.y).toBeGreaterThan(height / 3);
      expect(p.y).toBeLessThan(pillTop);
    }
  });

  it('keeps the herb bed above the guidance pill when it is the next request, at 800x600', () => {
    const camera = cameraAt(800, 600, WELLNESS_TARGETS.pond.stand);
    const { at, hit } = WELLNESS_TARGETS.herbs;
    for (const dx of [-0.5, 0.5]) {
      for (const dz of [-0.5, 0.5]) {
        expect(project(camera, 800, 600, at[0] + dx * hit[0], at[1], at[2] + dz * hit[2]).y).toBeLessThan(450);
      }
    }
  });

  it('keeps the targets near the middle and the scenery out of reach', () => {
    for (const [id, { at }] of spots) expect(Math.abs(at[0]), id).toBeLessThanOrEqual(3);
    expect(WELLNESS_PAVILION_AT[2]).toBeLessThan(WELLNESS_BACK_Z);
    for (const [x, z] of WELLNESS_TREES) {
      expect(Math.abs(x) > config.bounds.maxX || z < WELLNESS_BACK_Z, `${x} ${z}`).toBe(true);
    }
  });

  it('keeps the spawn, every stand and the exit 0.6 m clear', () => {
    for (const [id, [x, z]] of [...spots.map(([id, s]) => [id, s.stand] as const), ['spawn', spawn] as const, ['exit', exit] as const]) {
      for (const o of WELLNESS_OBSTACLES) expect(distToBox(x, z, o), `${id} ${JSON.stringify(o)}`).toBeGreaterThanOrEqual(0.6);
    }
  });

  it('keeps obstacles apart so none can trap the avatar', () => {
    for (const [i, a] of WELLNESS_OBSTACLES.entries()) {
      for (const b of WELLNESS_OBSTACLES.slice(i + 1)) {
        // the water boxes are one area and overlap on purpose
        if (WELLNESS_WATER.includes(a) && WELLNESS_WATER.includes(b)) continue;
        const apart = a.maxX < b.minX || b.maxX < a.minX || a.maxZ < b.minZ || b.maxZ < a.minZ;
        expect(apart, `${JSON.stringify(a)} ${JSON.stringify(b)}`).toBe(true);
      }
    }
  });

  it('keeps the avatar out of all the water the deck does not cover', () => {
    const [px, pz] = WELLNESS_POOL.at;
    const [pw, pd] = WELLNESS_POOL.size;
    const [dx] = WELLNESS_DECK.at;
    const [dw] = WELLNESS_DECK.size;
    const inWater = ([x, z]: Pt) => Math.abs(x - px) < pw / 2 && Math.abs(z - pz) < pd / 2 && Math.abs(x - dx) > dw / 2;
    for (let x = px - pw / 2 + 0.01; x < px + pw / 2; x += 0.05) {
      for (let z = pz - pd / 2 + 0.01; z < pz + pd / 2; z += 0.05) {
        if (inWater([x, z])) expect(wellnessBlocked(x, z), `${x} ${z}`).toBe(true);
      }
    }
    for (const tapped of [[-3.2, -1.7], [3.5, -1.7]] as const) {
      expect(inWater(tapped)).toBe(true);
      for (const from of [spawn, ...spots.map(([, s]) => s.stand)]) {
        for (const p of walk(from, tapped).path) expect(inWater(p), `${from} to ${tapped}`).toBe(false);
      }
    }
    // the front rim leaves the whole deck clear
    const [[, west], [east]] = WELLNESS_BANKS as [[number, number], [number, number]];
    expect(west).toBeCloseTo(dx - dw / 2);
    expect(east).toBeCloseTo(dx + dw / 2);
  });

  it('walks the mission by tapping, clear of everything', () => {
    let from = spawn;
    for (const id of ROUTE) {
      const to = WELLNESS_TARGETS[id].stand;
      const { end, path } = walk(from, to);
      expect(dist(end, to), id).toBeLessThan(0.1);
      expect(clearance(path, WELLNESS_OBSTACLES), id).toBeGreaterThanOrEqual(0.5);
      for (const p of path) expect(dist(p, exit), id).toBeGreaterThan(WELLNESS_EXIT.proximityRadius);
      from = to;
    }
    expect(dist(walk(spawn, exit).end, exit)).toBeLessThan(0.1);
  });

  it.each([
    // width, height, top bars, bottom guidance pill and buttons
    [375, 812, 200, 190],
    [1366, 768, 100, 130],
  ])('keeps targets on screen and clear of the HUD at %ix%i', (width, height, top, bottom) => {
    const eye = (at: Pt) => cameraAt(width, height, at);
    const toScreen = (camera: THREE.Camera, x: number, y: number, z: number) => project(camera, width, height, x, y, z);
    const rectOf = (camera: THREE.Camera, { at, hit }: WellnessSpot) => {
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
    const centre = (camera: THREE.Camera, { at, hit }: WellnessSpot) => toScreen(camera, at[0], at[1] + hit[1] / 2, at[2]);

    for (const [id, spot] of spots) {
      const rect = rectOf(eye(spot.stand), spot);
      onScreen({ x: (rect.x0 + rect.x1) / 2, y: (rect.y0 + rect.y1) / 2 }, id);
      expect(rect.x1 - rect.x0, id).toBeGreaterThanOrEqual(30);
      expect(rect.y1 - rect.y0, id).toBeGreaterThanOrEqual(30);
    }
    const [ex, ey, ez] = WELLNESS_EXIT.position;
    onScreen(toScreen(eye(spawn), ex, ey, ez), 'exit');

    // The pergola shows from the way in, and the tea from where the visit ends.
    onScreen(toScreen(eye(spawn), WELLNESS_PAVILION_AT[0], WELLNESS_ROOF_Y, WELLNESS_PAVILION_AT[2]), 'pergola');
    onScreen(toScreen(eye(WELLNESS_TARGETS.herbs.stand), ...WELLNESS_TEA_AT), 'tea');

    // Each next target shows from where the learner already is.
    let from = spawn;
    for (const id of ROUTE) {
      onScreen(centre(eye(from), WELLNESS_TARGETS[id]), `${id} from ${from}`);
      from = WELLNESS_TARGETS[id].stand;
    }
    // No target's centre lands inside another's box, so a tap is never stolen.
    for (const stop of [spawn, ...spots.map(([, s]) => s.stand)]) {
      const camera = eye(stop);
      for (const [a, sa] of spots) {
        const p = centre(camera, sa);
        for (const [b, sb] of spots) {
          if (a === b) continue;
          const r = rectOf(camera, sb);
          expect(p.x > r.x0 && p.x < r.x1 && p.y > r.y0 && p.y < r.y1, `${a} under ${b} from ${stop}`).toBe(false);
        }
      }
    }
  });
});

describe('wellness garden gate in the town', () => {
  const door: Pt = [WELLNESS_TOWN_DOOR.position[0], WELLNESS_TOWN_DOOR.position[2]];
  const back: Pt = [WELLNESS_TOWN_RETURN.x, WELLNESS_TOWN_RETURN.z];
  const start: Pt = [town.defaultSpawn.x, town.defaultSpawn.z];
  const others = [SCHOOL_TOWN_DOOR, HOTEL_TOWN_DOOR, BEACH_TOWN_DOOR];
  // Main avenue to West Street, south to the promenade, then the gate.
  const way: Pt[] = [start, [-6.6, start[1]], [-6.6, back[1]], door, back];

  it('has the door and the return on open sand, off the roads and out of reach of other portals', () => {
    for (const p of [door, back]) {
      for (const o of TOWN_OBSTACLES) expect(distToBox(p[0], p[1], o), `${p}`).toBeGreaterThanOrEqual(0.6);
      for (const [x0, x1, z0, z1] of TOWN_ROADS.roads) {
        expect(distToBox(p[0], p[1], { minX: x0, maxX: x1, minZ: z0, maxZ: z1 }), `${p}`).toBeGreaterThan(0.6);
      }
      expect(isWaterBlocked(p[0], p[1])).toBe(false);
    }
    expect(isWaterBlocked(door[0], door[1] + WELLNESS_TOWN_DOOR.proximityRadius)).toBe(false);
    expect(dist(back, door)).toBeGreaterThan(WELLNESS_TOWN_DOOR.proximityRadius);
    for (const other of others) {
      expect(dist(back, [other.position[0], other.position[2]])).toBeGreaterThan(other.proximityRadius);
    }
  });

  it('is reached on foot from the town spawn, 0.6 m clear and without entering another portal', () => {
    let at = way[0]!;
    for (const stop of way.slice(1)) {
      const { end, path } = walk(at, stop, TOWN_OBSTACLES, town.bounds, isWaterBlocked);
      expect(dist(end, stop), `to ${stop}`).toBeLessThan(0.1);
      expect(clearance(path, TOWN_OBSTACLES), `to ${stop}`).toBeGreaterThanOrEqual(0.6);
      for (const other of others) {
        for (const p of path) expect(dist(p, [other.position[0], other.position[2]]), `to ${stop}`).toBeGreaterThan(other.proximityRadius);
      }
      at = end;
    }
  });
});
