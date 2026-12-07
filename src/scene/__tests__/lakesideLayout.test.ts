import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { INITIAL, LAKE_STEPS, tap, validTargets, type LakeTarget } from '../../domain/lakesideOuting';
import { BEACH_TOWN_DOOR } from '../beachLayout';
import { CITY_SERVICES_TOWN_DOOR } from '../cityServicesLayout';
import {
  LAKE_BLANKET,
  LAKE_BUSHES,
  LAKE_EXIT,
  LAKE_FALL_TIERS,
  LAKE_MAP_CONFIG as config,
  LAKE_OBSTACLES,
  LAKE_ROCKS,
  LAKE_SHORE_Z,
  LAKE_TARGETS,
  LAKE_TOWN_DOOR,
  LAKE_TOWN_OBSTACLES,
  LAKE_TOWN_RETURN,
  LAKE_TREES,
  lakeBlocked,
  type LakeSpot,
} from '../lakesideLayout';
import { LAKE_GEOMETRY } from '../lakesideProps';
import { TOWN_ROADS } from '../npcTown';
import { PET_SHOP_TOWN_DOOR } from '../petShopLayout';
import { POST_BANK_TOWN_DOOR, POST_BANK_TOWN_RETURN } from '../postBankLayout';
import { merge } from '../toyKit';
import { isWaterBlocked, TOWN_OBSTACLES } from '../townObstacles';
import { WELLNESS_TOWN_DOOR } from '../wellnessLayout';
import { ACTIVE_WORLD_MAPS, resolveObstacleCollision, WORLD_MAP_REGISTRY, type Aabb } from '../worldNavigation';

const town = WORLD_MAP_REGISTRY.town;
type Pt = readonly [number, number];
const spawn: Pt = [config.defaultSpawn.x, config.defaultSpawn.z];
const spots = Object.entries(LAKE_TARGETS) as [LakeTarget, LakeSpot][];
const exit: Pt = [LAKE_EXIT.position[0], LAKE_EXIT.position[2]];
const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const distToBox = (x: number, z: number, o: Aabb) => Math.hypot(Math.max(o.minX - x, 0, x - o.maxX), Math.max(o.minZ - z, 0, z - o.maxZ));
const clearance = (path: readonly Pt[], obstacles: readonly Aabb[]) =>
  Math.min(...path.flatMap(([x, z]) => obstacles.map((o) => distToBox(x, z, o))));
const at2 = (p: readonly [number, number, number]): Pt => [p[0], p[2]];

/** Walks as the maps do (3.2 m/s, 60 fps, slide along obstacles). */
function walk(from: Pt, to: Pt, obstacles = LAKE_OBSTACLES, bounds = config.bounds, blocker = lakeBlocked) {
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

/** Every walk the outing asks for: from the last stand to the next target, starting at the spawn. */
function missionMoves() {
  const moves: { from: Pt; to: LakeTarget }[] = [];
  let state = INITIAL;
  let from = spawn;
  for (;;) {
    const [to] = validTargets(state);
    if (!to) return moves;
    moves.push({ from, to });
    state = tap(state, to).state;
    from = LAKE_TARGETS[to].stand;
  }
}

describe('lakeside park map', () => {
  it('is registered as an active exterior with this config', () => {
    expect(ACTIVE_WORLD_MAPS).toContain('lakeside_park');
    expect(WORLD_MAP_REGISTRY.lakeside_park).toEqual(config);
  });

  it('has the way back out of reach of the spawn and the stands', () => {
    expect(config.kind).toBe('exterior');
    expect(dist(spawn, exit)).toBeGreaterThan(LAKE_EXIT.proximityRadius);
    for (const [id, { stand }] of spots) expect(dist(stand, exit), id).toBeGreaterThan(LAKE_EXIT.proximityRadius);
  });

  it('builds every merged geometry', () => {
    for (const [kind, parts] of Object.entries(LAKE_GEOMETRY)) {
      expect(merge(parts()).getAttribute('position').count, kind).toBeGreaterThan(0);
    }
  });

  it('keeps the lake targets on the water and the scenery out of the walks', () => {
    for (const id of ['waterfall', 'kayak', 'bridge'] as const) expect(LAKE_TARGETS[id].at[2], id).toBeLessThan(LAKE_SHORE_Z);
    for (const [id, { at }] of spots) expect(Math.abs(at[0]), id).toBeLessThanOrEqual(3);
    for (const [x, z] of LAKE_TREES) expect(Math.abs(x) > config.bounds.maxX || z < LAKE_SHORE_Z, `${x} ${z}`).toBe(true);
    for (const [x, z] of LAKE_ROCKS) expect(lakeBlocked(x, z), `${x} ${z}`).toBe(true);
    // bushes stand on the grass, 0.6 m from every walk the outing asks for
    for (const [x, z] of LAKE_BUSHES) {
      for (const { from, to } of missionMoves()) {
        for (const p of walk(from, LAKE_TARGETS[to].stand).path) expect(dist(p, [x, z]), `${x} ${z}`).toBeGreaterThan(0.6);
      }
    }
  });

  it('keeps the spawn, every stand and the exit 0.6 m clear', () => {
    for (const [id, [x, z]] of [...spots.map(([id, s]) => [id, s.stand] as const), ['spawn', spawn] as const, ['exit', exit] as const]) {
      for (const o of LAKE_OBSTACLES) expect(distToBox(x, z, o), `${id} ${JSON.stringify(o)}`).toBeGreaterThanOrEqual(0.6);
    }
  });

  it('keeps obstacles apart so none can trap the avatar', () => {
    for (const [i, a] of LAKE_OBSTACLES.entries()) {
      for (const b of LAKE_OBSTACLES.slice(i + 1)) {
        const apart = a.maxX < b.minX || b.maxX < a.minX || a.maxZ < b.minZ || b.maxZ < a.minZ;
        expect(apart, `${JSON.stringify(a)} ${JSON.stringify(b)}`).toBe(true);
      }
    }
  });

  it('walks the outing by tapping, and to every target, clear of everything', () => {
    const moves = missionMoves();
    expect(moves.map((m) => m.to)).toEqual(LAKE_STEPS.map((s) => s.target));
    // and the wrong answers, from where they are offered
    const extra = [
      { from: LAKE_TARGETS.coach.stand, to: 'sunglasses' as const },
      { from: LAKE_TARGETS.coach.stand, to: 'sandwich' as const },
      { from: LAKE_TARGETS.friend.stand, to: 'want' as const },
    ];
    for (const { from, to } of [...moves, ...extra]) {
      const goal = LAKE_TARGETS[to].stand;
      const { end, path } = walk(from, goal);
      expect(dist(end, goal), `${from} ${to}`).toBeLessThan(0.1);
      expect(clearance(path, LAKE_OBSTACLES), `${from} ${to}`).toBeGreaterThanOrEqual(0.5);
      for (const p of path) expect(dist(p, exit), to).toBeGreaterThan(LAKE_EXIT.proximityRadius);
    }
    expect(dist(walk(spawn, exit).end, exit)).toBeLessThan(0.1);
    expect(dist(walk(LAKE_TARGETS.love.stand, exit).end, exit)).toBeLessThan(0.1);
  });

  it.each([
    // width, height, top bars, bottom guidance pill and buttons
    [375, 812, 200, 190],
    [1366, 768, 100, 130],
    // a narrower desktop: the map name pill (bottom ~62 px) sits right over the waterfall
    [1024, 768, 100, 130],
  ])('keeps targets on screen and clear of the HUD at %ix%i', (width, height, top, bottom) => {
    const side = 12;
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
    const rectOf = (camera: THREE.Camera, { at, hit }: LakeSpot) => {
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
      expect(p.x, what).toBeGreaterThan(side);
      expect(p.x, what).toBeLessThan(width - side);
      expect(p.y, what).toBeGreaterThan(top);
      expect(p.y, what).toBeLessThan(height - bottom);
    };
    const centre = (camera: THREE.Camera, { at, hit }: LakeSpot) => toScreen(camera, at[0], at[1] + hit[1] / 2, at[2]);

    for (const [id, spot] of spots) {
      const rect = rectOf(cameraAt(spot.stand), spot);
      onScreen({ x: (rect.x0 + rect.x1) / 2, y: (rect.y0 + rect.y1) / 2 }, id);
      // whole, not cut by a side of the screen
      expect(rect.x0, id).toBeGreaterThan(side);
      expect(rect.x1, id).toBeLessThan(width - side);
      expect(rect.x1 - rect.x0, id).toBeGreaterThanOrEqual(30);
      expect(rect.y1 - rect.y0, id).toBeGreaterThanOrEqual(30);
    }
    const [ex, ey, ez] = LAKE_EXIT.position;
    onScreen(toScreen(cameraAt(spawn), ex, ey, ez), 'exit');
    // the picnic shows whole from the spawn: Max, his cards and the blanket's far corners
    for (const id of ['friend', 'love', 'want'] as const) {
      const rect = rectOf(cameraAt(spawn), LAKE_TARGETS[id]);
      expect(rect.x0, id).toBeGreaterThan(side);
      expect(rect.x1, id).toBeLessThan(width - side);
    }
    const [bx, bz] = LAKE_BLANKET.at;
    const [bw, bd] = LAKE_BLANKET.size;
    for (const sx of [-1, 1]) onScreen(toScreen(cameraAt(spawn), bx + (sx * bw) / 2, 0, bz + bd / 2), 'blanket');

    // Each next target shows from where the learner already is, and so do the wrong choices beside it.
    for (const { from, to } of missionMoves()) onScreen(centre(cameraAt(from), LAKE_TARGETS[to]), `${to} from ${from}`);
    for (const item of ['sunglasses', 'sandwich'] as const) onScreen(centre(cameraAt(LAKE_TARGETS.coach.stand), LAKE_TARGETS[item]), item);
    onScreen(centre(cameraAt(LAKE_TARGETS.friend.stand), LAKE_TARGETS.want), 'want');
    // the top of the waterfall (its highest step, at the back of the cliff) shows whole on arrival and from where it is asked for
    const [wx, , wz] = LAKE_TARGETS.waterfall.at;
    for (const eye of [spawn, LAKE_TARGETS.paddle.stand, LAKE_TARGETS.waterfall.stand]) {
      const [{ z, top: y, d }] = LAKE_FALL_TIERS;
      const p = toScreen(cameraAt(eye), wx, y, wz + z - d / 2);
      onScreen(p, 'falls top');
      // and a tap on it is a tap on the waterfall
      const r = rectOf(cameraAt(eye), LAKE_TARGETS.waterfall);
      expect(p.y > r.y0 && p.y < r.y1 && p.x > r.x0 && p.x < r.x1, 'falls top in its box').toBe(true);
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

describe('lakeside park gate in the town', () => {
  const door: Pt = at2(LAKE_TOWN_DOOR.position);
  const back: Pt = [LAKE_TOWN_RETURN.x, LAKE_TOWN_RETURN.z];
  const start: Pt = [town.defaultSpawn.x, town.defaultSpawn.z];
  const others = [POST_BANK_TOWN_DOOR, BEACH_TOWN_DOOR, PET_SHOP_TOWN_DOOR, WELLNESS_TOWN_DOOR, CITY_SERVICES_TOWN_DOOR];
  // Main avenue east, down the east-centre street to its end, then the promenade to the return and the door.
  const street = 7.4;
  const way: Pt[] = [start, [street, start[1]], [street, 9.6], back, door];

  const walkTown = (stops: readonly Pt[], avoid: readonly { position: [number, number, number]; proximityRadius: number }[]) => {
    let at = stops[0]!;
    for (const stop of stops.slice(1)) {
      const { end, path } = walk(at, stop, TOWN_OBSTACLES, town.bounds, isWaterBlocked);
      expect(dist(end, stop), `to ${stop}`).toBeLessThan(0.1);
      expect(clearance(path, TOWN_OBSTACLES), `to ${stop}`).toBeGreaterThanOrEqual(0.6);
      for (const other of avoid) {
        for (const p of path) expect(dist(p, at2(other.position)), `to ${stop}`).toBeGreaterThan(other.proximityRadius);
      }
      at = end;
    }
    return at;
  };

  it('has the door and the return on open ground, off the roads, the water and out of reach of other portals', () => {
    for (const p of [door, back]) {
      expect(p[1]).toBeLessThanOrEqual(town.bounds.maxZ);
      for (const o of TOWN_OBSTACLES) expect(distToBox(p[0], p[1], o), `${p}`).toBeGreaterThanOrEqual(0.6);
      for (const o of LAKE_TOWN_OBSTACLES) expect(distToBox(p[0], p[1], o), `${p}`).toBeGreaterThanOrEqual(0.6);
      for (const [x0, x1, z0, z1] of TOWN_ROADS.roads) {
        expect(distToBox(p[0], p[1], { minX: x0, maxX: x1, minZ: z0, maxZ: z1 }), `${p}`).toBeGreaterThan(0.6);
      }
      expect(isWaterBlocked(p[0], p[1])).toBe(false);
      for (const other of others) expect(dist(p, at2(other.position))).toBeGreaterThan(other.proximityRadius + LAKE_TOWN_DOOR.proximityRadius);
    }
    // the whole reach of the door is on the sand, short of the sea and the river
    for (const [dx, dz] of [[0, 1], [0, -1], [1, 0], [-1, 0]] as const) {
      const r = LAKE_TOWN_DOOR.proximityRadius;
      expect(isWaterBlocked(door[0] + dx * r, door[1] + dz * r)).toBe(false);
    }
    expect(dist(back, door)).toBeGreaterThan(LAKE_TOWN_DOOR.proximityRadius);
  });

  it('keeps its kayak stand off the street, the water and the other buildings', () => {
    const [lot] = LAKE_TOWN_OBSTACLES;
    for (const [x0, x1, z0, z1] of TOWN_ROADS.roads) {
      const apart = lot!.maxX < x0 || x1 < lot!.minX || lot!.maxZ < z0 || z1 < lot!.minZ;
      expect(apart, `${x0} ${z0}`).toBe(true);
    }
    for (const [x, z] of [[lot!.minX, lot!.minZ], [lot!.maxX, lot!.maxZ], [lot!.minX, lot!.maxZ], [lot!.maxX, lot!.minZ]] as const) {
      expect(isWaterBlocked(x, z)).toBe(false);
    }
    for (const o of TOWN_OBSTACLES) {
      if (o === lot) continue;
      expect(distToBox((lot!.minX + lot!.maxX) / 2, (lot!.minZ + lot!.maxZ) / 2, o), JSON.stringify(o)).toBeGreaterThan(1);
    }
  });

  it('is reached on foot from the town spawn, 0.6 m clear and without entering another portal', () => {
    const obstacles = [...TOWN_OBSTACLES, ...LAKE_TOWN_OBSTACLES];
    let at = way[0]!;
    for (const stop of way.slice(1)) {
      const { end, path } = walk(at, stop, obstacles, town.bounds, isWaterBlocked);
      expect(dist(end, stop), `to ${stop}`).toBeLessThan(0.1);
      expect(clearance(path, obstacles), `to ${stop}`).toBeGreaterThanOrEqual(0.6);
      for (const other of others) {
        for (const p of path) expect(dist(p, at2(other.position)), `to ${stop}`).toBeGreaterThan(other.proximityRadius);
      }
      at = end;
    }
    expect(dist(at, door)).toBeLessThan(LAKE_TOWN_DOOR.proximityRadius);
  });

  it('is not entered by accident on the way out of the Post & Bank and down the street', () => {
    const post: Pt[] = [[POST_BANK_TOWN_RETURN.x, POST_BANK_TOWN_RETURN.z], [5.6, 10.7], [5.6, 9.9], [street, 9.6], [street, 5.0]];
    walkTown(post, [LAKE_TOWN_DOOR]);
  });
});
