import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { INITIAL, PIER_STEPS, tap, validTargets, type AmusementTarget } from '../../domain/amusementVisit';
import {
  PIER_DECK,
  PIER_EXIT,
  PIER_MAP_CONFIG as config,
  PIER_OBSTACLES,
  PIER_POSTS,
  PIER_RAIL_POSTS,
  PIER_TARGETS,
  PIER_TOWN_DOOR,
  PIER_TOWN_OBSTACLES,
  PIER_TOWN_RETURN,
  type PierSpot,
} from '../amusementLayout';
import { PIER_GEOMETRY } from '../amusementProps';
import { BEACH_TOWN_DOOR } from '../beachLayout';
import { LAKE_TOWN_DOOR } from '../lakesideLayout';
import { TOWN_ROADS } from '../npcTown';
import { POST_BANK_TOWN_DOOR } from '../postBankLayout';
import { merge } from '../toyKit';
import { isWaterBlocked, TOWN_OBSTACLES } from '../townObstacles';
import { ACTIVE_WORLD_MAPS, resolveObstacleCollision, WORLD_MAP_REGISTRY, type Aabb } from '../worldNavigation';

const town = WORLD_MAP_REGISTRY.town;
type Pt = readonly [number, number];
const spawn: Pt = [config.defaultSpawn.x, config.defaultSpawn.z];
const spots = Object.entries(PIER_TARGETS) as [AmusementTarget, PierSpot][];
const exit: Pt = [PIER_EXIT.position[0], PIER_EXIT.position[2]];
const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const distToBox = (x: number, z: number, o: Aabb) => Math.hypot(Math.max(o.minX - x, 0, x - o.maxX), Math.max(o.minZ - z, 0, z - o.maxZ));
const clearance = (path: readonly Pt[], obstacles: readonly Aabb[]) =>
  Math.min(...path.flatMap(([x, z]) => obstacles.map((o) => distToBox(x, z, o))));
const at2 = (p: readonly [number, number, number]): Pt => [p[0], p[2]];

/** Walks as the maps do (3.2 m/s, 60 fps, slide along obstacles). */
function walk(from: Pt, to: Pt, obstacles = PIER_OBSTACLES, bounds = config.bounds, blocker?: (x: number, z: number) => boolean) {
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

/** Every walk the day asks for: from the last stand to the next target, starting at the spawn. */
function missionMoves() {
  const moves: { from: Pt; to: AmusementTarget }[] = [];
  let state = INITIAL;
  let from = spawn;
  for (;;) {
    const [to] = validTargets(state);
    if (!to) return moves;
    moves.push({ from, to });
    state = tap(state, to).state;
    from = PIER_TARGETS[to].stand;
  }
}

describe('amusement pier map', () => {
  it('is registered as an active exterior with this config', () => {
    expect(ACTIVE_WORLD_MAPS).toContain('amusement_park');
    expect(WORLD_MAP_REGISTRY.amusement_park).toEqual(config);
    expect(config.kind).toBe('exterior');
  });

  it('builds every merged geometry', () => {
    for (const [kind, parts] of Object.entries(PIER_GEOMETRY)) {
      expect(merge(parts()).getAttribute('position').count, kind).toBeGreaterThan(0);
    }
  });

  it('keeps the walkable area, every stand and the decor on the deck', () => {
    const [w, d] = PIER_DECK.size;
    const [cx, cz] = PIER_DECK.at;
    const inside = (x: number, z: number, m = 0) => Math.abs(x - cx) <= w / 2 - m && Math.abs(z - cz) <= d / 2 - m;
    for (const corner of [[config.bounds.minX, config.bounds.minZ], [config.bounds.maxX, config.bounds.maxZ]] as const) expect(inside(...corner)).toBe(true);
    for (const [id, { at }] of spots) expect(inside(at[0], at[2]), id).toBe(true);
    for (const [x, z] of [...PIER_POSTS, ...PIER_RAIL_POSTS]) expect(inside(x, z, -0.2), `${x} ${z}`).toBe(true);
    // the posts and rails stand outside the walkable bounds
    for (const [x, z] of PIER_POSTS) expect(x < config.bounds.minX || x > config.bounds.maxX || z < config.bounds.minZ, `${x} ${z}`).toBe(true);
  });

  it('has the way back out of reach of the spawn and the stands', () => {
    expect(dist(spawn, exit)).toBeGreaterThan(PIER_EXIT.proximityRadius);
    for (const [id, { stand }] of spots) expect(dist(stand, exit), id).toBeGreaterThan(PIER_EXIT.proximityRadius);
  });

  it('keeps the spawn, every stand and the exit 0.6 m clear', () => {
    for (const [id, [x, z]] of [...spots.map(([id, s]) => [id, s.stand] as const), ['spawn', spawn] as const, ['exit', exit] as const]) {
      for (const o of PIER_OBSTACLES) expect(distToBox(x, z, o), `${id} ${JSON.stringify(o)}`).toBeGreaterThanOrEqual(0.6);
    }
  });

  it('keeps obstacles apart so none can trap the avatar', () => {
    for (const [i, a] of PIER_OBSTACLES.entries()) {
      for (const b of PIER_OBSTACLES.slice(i + 1)) {
        const apart = a.maxX < b.minX || b.maxX < a.minX || a.maxZ < b.minZ || b.maxZ < a.minZ;
        expect(apart, `${JSON.stringify(a)} ${JSON.stringify(b)}`).toBe(true);
      }
    }
  });

  it('keeps the hit boxes apart, so a tap is never stolen', () => {
    for (const [i, [a, sa]] of spots.entries()) {
      for (const [b, sb] of spots.slice(i + 1)) {
        const apart =
          Math.abs(sa.at[0] - sb.at[0]) >= (sa.hit[0] + sb.hit[0]) / 2 || Math.abs(sa.at[2] - sb.at[2]) >= (sa.hit[2] + sb.hit[2]) / 2;
        expect(apart, `${a} ${b}`).toBe(true);
      }
    }
  });

  it('walks the day by tapping, and to every target, clear of everything', () => {
    const moves = missionMoves();
    expect(moves.map((m) => m.to)).toEqual(PIER_STEPS.map((s) => s.target));
    // and the wrong card, from where the cards are offered
    const extra = [{ from: PIER_TARGETS.excited.stand, to: 'scared' as const }];
    for (const { from, to } of [...moves, ...extra]) {
      const goal = PIER_TARGETS[to].stand;
      const { end, path } = walk(from, goal);
      expect(dist(end, goal), `${from} ${to}`).toBeLessThan(0.1);
      expect(clearance(path, PIER_OBSTACLES), `${from} ${to}`).toBeGreaterThanOrEqual(0.5);
      for (const p of path) expect(dist(p, exit), to).toBeGreaterThan(PIER_EXIT.proximityRadius);
    }
    expect(dist(walk(spawn, exit).end, exit)).toBeLessThan(0.1);
    expect(dist(walk(PIER_TARGETS.friend.stand, exit).end, exit)).toBeLessThan(0.1);
  });

  it.each([
    // width, height, top bars, bottom guidance pill and buttons
    [375, 812, 200, 190],
    [1366, 768, 100, 130],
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
    const rectOf = (camera: THREE.Camera, { at, hit }: PierSpot) => {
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
    const centre = (camera: THREE.Camera, { at, hit }: PierSpot) => toScreen(camera, at[0], at[1] + hit[1] / 2, at[2]);

    for (const [id, spot] of spots) {
      const rect = rectOf(cameraAt(spot.stand), spot);
      onScreen({ x: (rect.x0 + rect.x1) / 2, y: (rect.y0 + rect.y1) / 2 }, id);
      expect(rect.x0, id).toBeGreaterThan(side);
      expect(rect.x1, id).toBeLessThan(width - side);
      expect(rect.x1 - rect.x0, id).toBeGreaterThanOrEqual(30);
      expect(rect.y1 - rect.y0, id).toBeGreaterThanOrEqual(30);
    }
    const [ex, ey, ez] = PIER_EXIT.position;
    onScreen(toScreen(cameraAt(spawn), ex, ey, ez), 'exit');
    // each next target shows from where the learner already is, and the card beside the right one too
    for (const { from, to } of missionMoves()) onScreen(centre(cameraAt(from), PIER_TARGETS[to]), `${to} from ${from}`);
    onScreen(centre(cameraAt(PIER_TARGETS.excited.stand), PIER_TARGETS.scared), 'scared');
    // the top of the Ferris wheel shows whole from the spawn and from its own stand
    const [wx, , wz] = PIER_TARGETS.wheel.at;
    for (const eye of [spawn, PIER_TARGETS.wheel.stand]) onScreen(toScreen(cameraAt(eye), wx, 2.7, wz), 'wheel top');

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

describe('amusement pier gate in the town', () => {
  const door: Pt = at2(PIER_TOWN_DOOR.position);
  const back: Pt = [PIER_TOWN_RETURN.x, PIER_TOWN_RETURN.z];
  const start: Pt = [town.defaultSpawn.x, town.defaultSpawn.z];
  const others = [POST_BANK_TOWN_DOOR, BEACH_TOWN_DOOR, LAKE_TOWN_DOOR];
  // Main avenue east, down the east side, back west along the south avenue and down to the promenade, the return and the door.
  const way: Pt[] = [start, [6.4, start[1]], [6.4, 3.8], [5.8, 5], [5.8, 9.2], [5.4, 10.2], [5, 10.6], back, door];
  const obstacles = [...TOWN_OBSTACLES, ...PIER_TOWN_OBSTACLES];

  it('has the door and the return on open ground, off the roads, the water and out of reach of other portals', () => {
    for (const p of [door, back]) {
      expect(p[1]).toBeLessThanOrEqual(town.bounds.maxZ);
      for (const o of obstacles) expect(distToBox(p[0], p[1], o), `${p}`).toBeGreaterThanOrEqual(0.6);
      for (const [x0, x1, z0, z1] of TOWN_ROADS.roads) {
        expect(distToBox(p[0], p[1], { minX: x0, maxX: x1, minZ: z0, maxZ: z1 }), `${p}`).toBeGreaterThan(0.6);
      }
      expect(isWaterBlocked(p[0], p[1])).toBe(false);
      for (const other of others) expect(dist(p, at2(other.position))).toBeGreaterThan(other.proximityRadius + PIER_TOWN_DOOR.proximityRadius);
    }
    for (const [dx, dz] of [[0, 1], [0, -1], [1, 0], [-1, 0]] as const) {
      const r = PIER_TOWN_DOOR.proximityRadius;
      expect(isWaterBlocked(door[0] + dx * r, door[1] + dz * r)).toBe(false);
    }
    expect(dist(back, door)).toBeGreaterThan(PIER_TOWN_DOOR.proximityRadius);
  });

  it('keeps its kiosk off the street, the water and the other buildings', () => {
    const [lot] = PIER_TOWN_OBSTACLES;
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
    expect(dist(at, door)).toBeLessThan(PIER_TOWN_DOOR.proximityRadius);
  });

  it('is not entered by accident on the way back from the kayak park along the promenade', () => {
    const lakeBack = at2([5.85, 0, 10.4]);
    let at: Pt = lakeBack;
    for (const stop of [[5.6, 10.7], [4.2, 10.7]] as Pt[]) {
      const { path } = walk(at, stop, obstacles, town.bounds, isWaterBlocked);
      for (const p of path) expect(dist(p, door)).toBeGreaterThan(PIER_TOWN_DOOR.proximityRadius);
      at = stop;
    }
  });
});




