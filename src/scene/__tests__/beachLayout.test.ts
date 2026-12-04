import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { VISIT_STEPS, voyage } from '../../domain/lighthouseVisit';
import {
  BEACH_EXIT,
  BEACH_TARGETS,
  BEACH_TOWN_DOOR,
  BEACH_TOWN_RETURN,
  beachBlocked,
  SAILBOAT_SPOTS,
  type BeachSpot,
} from '../beachLayout';
import { BEACH_GEOMETRY, KEEPER } from '../maps/beachProps';
import { POST_BANK_TOWN_DOOR, POST_BANK_TOWN_RETURN } from '../postBankLayout';
import { rowboatParts } from '../rowboat';
import { merge } from '../toyKit';
import { isWaterBlocked, TOWN_OBSTACLES } from '../townObstacles';
import { ACTIVE_WORLD_MAPS, resolveObstacleCollision, WORLD_MAP_REGISTRY, type Aabb, type WorldBounds } from '../worldNavigation';

const config = WORLD_MAP_REGISTRY.beach_island;
const spawn = [config.defaultSpawn.x, config.defaultSpawn.z] as const;
type Point = readonly [number, number];

/** Walks as WorldMapBase does (3.2 m/s, 60 fps, slide along the blocker) and returns where it ends. */
function walk(from: Point, to: Point, obstacles: readonly Aabb[] = [], bounds: WorldBounds = config.bounds, blocker = beachBlocked) {
  let [x, z] = from;
  const step = 3.2 / 60;
  const path: [number, number][] = [[x, z]];
  for (let i = 0; i < 60 * 40; i++) {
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
  return { end: [x, z] as const, path };
}
const gap = ([x, z]: Point, [px, , pz]: readonly [number, number, number]) => Math.hypot(x - px, z - pz);

const spots: ReadonlyArray<readonly [string, BeachSpot]> = [
  ...Object.entries(BEACH_TARGETS),
  ...Object.entries(SAILBOAT_SPOTS).map(([id, s]) => [`boat ${id}`, s] as const),
];

describe('beach island walking', () => {
  it('is an active map; the spawn is a metre from the exit and out of its reach', () => {
    expect(ACTIVE_WORLD_MAPS).toContain('beach_island');
    expect(beachBlocked(...spawn)).toBe(false);
    const away = gap(spawn, BEACH_EXIT.position);
    expect(away).toBeGreaterThan(BEACH_EXIT.proximityRadius);
    expect(away).toBeLessThan(1.3);
    const exit = [BEACH_EXIT.position[0], BEACH_EXIT.position[2]] as const;
    expect(gap(walk(spawn, exit).end, BEACH_EXIT.position)).toBeLessThan(BEACH_EXIT.proximityRadius);
  });

  it('keeps the sea closed', () => {
    for (const [x, z] of [[0, -4], [-9, 2], [9, 2], [4, 7.5]]) expect(beachBlocked(x, z), `${x},${z}`).toBe(true);
    expect(walk(spawn, [9, 2]).end[0]).toBeLessThan(7.6);
  });

  it('reaches every stand from the spawn and from each other, never through the exit', () => {
    const places: [string, Point][] = [['spawn', spawn], ...spots.map(([id, s]) => [id, s.stand] as [string, Point])];
    for (const [fromId, a] of places) {
      expect(beachBlocked(...a), fromId).toBe(false);
      for (const [toId, b] of places) {
        const { end, path } = walk(a, b);
        expect(Math.hypot(end[0] - b[0], end[1] - b[1]), `${fromId} -> ${toId}`).toBeLessThan(0.1);
        if (fromId !== 'spawn' && toId !== 'spawn') {
          for (const p of path) expect(gap(p, BEACH_EXIT.position)).toBeGreaterThan(BEACH_EXIT.proximityRadius);
        }
      }
    }
  });
});

describe('beach island town pier', () => {
  const door = [BEACH_TOWN_DOOR.position[0], BEACH_TOWN_DOOR.position[2]] as const;
  const back = [BEACH_TOWN_RETURN.x, BEACH_TOWN_RETURN.z] as const;
  const town = (from: Point, to: Point) => walk(from, to, TOWN_OBSTACLES, WORLD_MAP_REGISTRY.town.bounds, isWaterBlocked);

  it('has the door at the end of the pier and a return that does not bounce into it', () => {
    expect(isWaterBlocked(...door)).toBe(false);
    expect(isWaterBlocked(...back)).toBe(false);
    expect(gap(back, BEACH_TOWN_DOOR.position)).toBeGreaterThan(BEACH_TOWN_DOOR.proximityRadius);
    expect(gap(back, POST_BANK_TOWN_DOOR.position)).toBeGreaterThan(POST_BANK_TOWN_DOOR.proximityRadius);
    expect(gap([POST_BANK_TOWN_RETURN.x, POST_BANK_TOWN_RETURN.z], BEACH_TOWN_DOOR.position)).toBeGreaterThan(1);
  });

  it('is one straight walk down the pier from the return, and back', () => {
    expect(gap(town(back, door).end, BEACH_TOWN_DOOR.position)).toBeLessThan(BEACH_TOWN_DOOR.proximityRadius);
    expect(town(door, back).end[1]).toBeCloseTo(back[1], 1);
  });
});

/** Mirrors CameraRig (ExperienceCanvas) for an exterior map: no HUD view offset, portrait pullback. */
function cameraAt([x, z]: Point, width: number, height: number) {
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
const hitBox = ({ at, hit }: BeachSpot) =>
  new THREE.Box3(
    new THREE.Vector3(at[0] - hit[0] / 2, at[1], at[2] - hit[2] / 2),
    new THREE.Vector3(at[0] + hit[0] / 2, at[1] + hit[1], at[2] + hit[2] / 2),
  );

describe('beach island on screen', () => {
  it.each([
    // width, height, top bars, bottom guidance pill and buttons
    [375, 812, 200, 190],
    [1366, 768, 100, 130],
  ])('shows each next target, big and unobstructed, from where the learner stands at %ix%i', (width, height, top, bottom) => {
    let from: Point = spawn;
    VISIT_STEPS.forEach(({ target }, step) => {
      const spot = target === 'boat' ? SAILBOAT_SPOTS[voyage({ step }).boat] : BEACH_TARGETS[target];
      const camera = cameraAt(from, width, height);
      const box = hitBox(spot);
      const centre = box.getCenter(new THREE.Vector3());
      const p = centre.clone().project(camera);
      const [x, y] = [((p.x + 1) / 2) * width, ((1 - p.y) / 2) * height];
      const label = `step ${step} ${target}`;
      expect(x, label).toBeGreaterThan(0);
      expect(x, label).toBeLessThan(width);
      expect(y, label).toBeGreaterThan(top);
      expect(y, label).toBeLessThan(height - bottom);
      // the ray to its centre meets no other hit box first
      const ray = new THREE.Raycaster(camera.position, centre.clone().sub(camera.position).normalize());
      const own = camera.position.distanceTo(centre);
      const others = [...Object.entries(BEACH_TARGETS), ['boat', SAILBOAT_SPOTS[voyage({ step }).boat]] as const];
      for (const [id, other] of others) {
        if (id === target) continue;
        const entry = ray.ray.intersectBox(hitBox(other), new THREE.Vector3());
        if (entry) expect(camera.position.distanceTo(entry), `${label} behind ${id}`).toBeGreaterThan(own);
      }
      from = spot.stand;
    });
    // after the lamp comes on, and after the last tap, the boat that moved is in view
    for (const [stand, at] of [
      [BEACH_TARGETS.lighthouse.stand, SAILBOAT_SPOTS.near.at],
      [SAILBOAT_SPOTS.docked.stand, SAILBOAT_SPOTS.docked.at],
    ] as const) {
      const p = new THREE.Vector3(at[0], 0.5, at[2]).project(cameraAt(stand, width, height));
      expect(Math.abs(p.x)).toBeLessThan(1);
      expect(((1 - p.y) / 2) * height).toBeGreaterThan(top);
    }
  });

  it.each([
    [375, 812],
    [1366, 768],
  ])('shows both boats when asked which one is far, at %ix%i', (width, height) => {
    // the learner has just walked to the wave
    const camera = cameraAt(BEACH_TARGETS.wave.stand, width, height);
    for (const { at } of [SAILBOAT_SPOTS.far, BEACH_TARGETS.rowboat]) {
      const p = new THREE.Vector3(at[0], 0.2, at[2]).project(camera);
      expect(Math.abs(p.x)).toBeLessThan(0.95);
      expect(Math.abs(p.y)).toBeLessThan(0.7);
    }
  });

  it('brings the boat visibly closer, then beside the pier', () => {
    expect(SAILBOAT_SPOTS.near.at[2] - SAILBOAT_SPOTS.far.at[2]).toBeGreaterThan(2.8);
    expect(SAILBOAT_SPOTS.docked.at[2] - SAILBOAT_SPOTS.near.at[2]).toBeGreaterThan(1.5);
  });
});

describe('beach island props', () => {
  const fits = (spot: BeachSpot, kind: keyof typeof BEACH_GEOMETRY) => {
    const geometry = merge(BEACH_GEOMETRY[kind]());
    geometry.computeBoundingBox();
    const placed = geometry.boundingBox!.clone().translate(new THREE.Vector3(...spot.at));
    expect(hitBox(spot).expandByScalar(0.1).containsBox(placed), `${kind} ${JSON.stringify(geometry.boundingBox)}`).toBe(true);
  };

  it('builds every merged geometry', () => {
    for (const [kind, parts] of Object.entries(BEACH_GEOMETRY)) {
      expect(merge(parts()).getAttribute('position').count, kind).toBeGreaterThan(0);
    }
    expect(merge(rowboatParts()).getAttribute('position').count).toBeGreaterThan(0);
  });

  it('keeps props inside (or within 10 cm of) their hit box', () => {
    fits(BEACH_TARGETS.island, 'map');
    fits(BEACH_TARGETS.sand, 'sand');
    fits(BEACH_TARGETS.ring, 'ring');
    fits(BEACH_TARGETS.shells, 'shells');
    fits(BEACH_TARGETS.chair, 'chair');
    fits(BEACH_TARGETS.chair, 'umbrella');
    fits(BEACH_TARGETS.lighthouse, 'tower');
    fits(BEACH_TARGETS.lighthouse, 'lampFrame');
    fits(SAILBOAT_SPOTS.far, 'sailboat');
    expect(KEEPER.at).toBe(BEACH_TARGETS.keeper.at);
  });
});
