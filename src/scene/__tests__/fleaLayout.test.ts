import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { FLEA_STEPS, INITIAL, tap, validTargets, type FleaTarget } from '../../domain/fleaMarket';
import {
  FLEA_BIKE,
  FLEA_EXIT,
  FLEA_GROUND,
  FLEA_OBSTACLES,
  FLEA_POLES,
  FLEA_TARGETS,
  FLEA_TOWN_DOOR,
  FLEA_TOWN_RETURN,
  type FleaSpot,
} from '../fleaLayout';
import { FLEA_GEOMETRY } from '../fleaProps';
import { TOWN_ROADS } from '../npcTown';
import { merge } from '../toyKit';
import { isWaterBlocked, TOWN_OBSTACLES } from '../townObstacles';
import { ACTIVE_WORLD_MAPS, resolveObstacleCollision, WORLD_MAP_REGISTRY, type Aabb } from '../worldNavigation';

const config = WORLD_MAP_REGISTRY.flea_market;
const town = WORLD_MAP_REGISTRY.town;
type Pt = readonly [number, number];
const spawn: Pt = [config.defaultSpawn.x, config.defaultSpawn.z];
const spots = Object.entries(FLEA_TARGETS) as [FleaTarget, FleaSpot][];
const exit: Pt = [FLEA_EXIT.position[0], FLEA_EXIT.position[2]];
const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const distToBox = (x: number, z: number, o: Aabb) => Math.hypot(Math.max(o.minX - x, 0, x - o.maxX), Math.max(o.minZ - z, 0, z - o.maxZ));
const clearance = (path: readonly Pt[], obstacles: readonly Aabb[]) =>
  Math.min(...path.flatMap(([x, z]) => obstacles.map((o) => distToBox(x, z, o))));
const at2 = (p: readonly [number, number, number]): Pt => [p[0], p[2]];

/** Every other portal in town, found by the `*_TOWN_DOOR` exports of the layout files (this map's own excluded). */
const OTHER_DOORS = Object.values(import.meta.glob('../*Layout.ts', { eager: true }) as Record<string, Record<string, unknown>>)
  .flatMap((m) => Object.entries(m).filter(([k]) => k.endsWith('_TOWN_DOOR') && k !== 'FLEA_TOWN_DOOR'))
  .map(([, v]) => v as { position: [number, number, number]; proximityRadius: number });

/** Walks as the maps do (3.2 m/s, 60 fps, slide along obstacles). */
function walk(from: Pt, to: Pt, obstacles = FLEA_OBSTACLES, bounds = config.bounds, blocker?: (x: number, z: number) => boolean) {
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
  const moves: { from: Pt; to: FleaTarget }[] = [];
  let state = INITIAL;
  let from = spawn;
  for (;;) {
    const [to] = validTargets(state);
    if (!to) return moves;
    moves.push({ from, to });
    state = tap(state, to).state;
    from = FLEA_TARGETS[to].stand;
  }
}

describe('flea market map', () => {
  it('is registered as an active exterior', () => {
    expect(ACTIVE_WORLD_MAPS).toContain('flea_market');
    expect(config.id).toBe('flea_market');
    expect(config.kind).toBe('exterior');
  });

  it('builds every merged geometry', () => {
    for (const [kind, parts] of Object.entries(FLEA_GEOMETRY)) {
      expect(merge(parts()).getAttribute('position').count, kind).toBeGreaterThan(0);
    }
  });

  it('keeps the walkable area, every stall and the poles on the ground', () => {
    const [w, d] = FLEA_GROUND.size;
    const [cx, cz] = FLEA_GROUND.at;
    const inside = (x: number, z: number, m = 0) => Math.abs(x - cx) <= w / 2 - m && Math.abs(z - cz) <= d / 2 - m;
    for (const corner of [[config.bounds.minX, config.bounds.minZ], [config.bounds.maxX, config.bounds.maxZ]] as const) expect(inside(...corner)).toBe(true);
    for (const [id, { at }] of spots) expect(inside(at[0], at[2]), id).toBe(true);
    for (const [x, z] of FLEA_POLES) {
      expect(inside(x, z, 0.1), `${x} ${z}`).toBe(true);
      // the poles stand outside the walkable bounds
      expect(x < config.bounds.minX || x > config.bounds.maxX || z < config.bounds.minZ, `${x} ${z}`).toBe(true);
    }
  });

  it('has the way back out of reach of the spawn and the stands', () => {
    expect(dist(spawn, exit)).toBeGreaterThan(FLEA_EXIT.proximityRadius);
    for (const [id, { stand }] of spots) expect(dist(stand, exit), id).toBeGreaterThan(FLEA_EXIT.proximityRadius);
  });

  it('keeps the spawn, every stand and the exit 0.6 m clear', () => {
    for (const [id, [x, z]] of [...spots.map(([id, s]) => [id, s.stand] as const), ['spawn', spawn] as const, ['exit', exit] as const]) {
      for (const o of FLEA_OBSTACLES) expect(distToBox(x, z, o), `${id} ${JSON.stringify(o)}`).toBeGreaterThanOrEqual(0.6);
    }
  });

  it('keeps obstacles apart so none can trap the avatar, and the bicycle off every walk lane', () => {
    for (const [i, a] of FLEA_OBSTACLES.entries()) {
      for (const b of FLEA_OBSTACLES.slice(i + 1)) {
        const apart = a.maxX < b.minX || b.maxX < a.minX || a.maxZ < b.minZ || b.maxZ < a.minZ;
        expect(apart, `${JSON.stringify(a)} ${JSON.stringify(b)}`).toBe(true);
      }
    }
    expect(FLEA_BIKE.at[2] + FLEA_BIKE.half[1]).toBeLessThan(1.5 - 0.6);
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
    expect(moves.map((m) => m.to)).toEqual(FLEA_STEPS.map((s) => s.target));
    // and the wrong card, from where the cards are offered
    const extra = [{ from: FLEA_TARGETS.discount.stand, to: 'pay' as const }];
    for (const { from, to } of [...moves, ...extra]) {
      const goal = FLEA_TARGETS[to].stand;
      const { end, path } = walk(from, goal);
      expect(dist(end, goal), `${from} ${to}`).toBeLessThan(0.1);
      expect(clearance(path, FLEA_OBSTACLES), `${from} ${to}`).toBeGreaterThanOrEqual(0.5);
      for (const p of path) expect(dist(p, exit), to).toBeGreaterThan(FLEA_EXIT.proximityRadius);
    }
    expect(dist(walk(spawn, exit).end, exit)).toBeLessThan(0.1);
    expect(dist(walk(FLEA_TARGETS.artisan.stand, exit).end, exit)).toBeLessThan(0.1);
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
    const rectOf = (camera: THREE.Camera, { at, hit }: FleaSpot) => {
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
    const centre = (camera: THREE.Camera, { at, hit }: FleaSpot) => toScreen(camera, at[0], at[1] + hit[1] / 2, at[2]);

    for (const [id, spot] of spots) {
      const rect = rectOf(cameraAt(spot.stand), spot);
      onScreen({ x: (rect.x0 + rect.x1) / 2, y: (rect.y0 + rect.y1) / 2 }, id);
      expect(rect.x0, id).toBeGreaterThan(side);
      expect(rect.x1, id).toBeLessThan(width - side);
      expect(rect.x1 - rect.x0, id).toBeGreaterThanOrEqual(30);
      expect(rect.y1 - rect.y0, id).toBeGreaterThanOrEqual(30);
    }
    const [ex, ey, ez] = FLEA_EXIT.position;
    onScreen(toScreen(cameraAt(spawn), ex, ey, ez), 'exit');
    // each next target shows from where the learner already is, and the card beside the right one too
    for (const { from, to } of missionMoves()) onScreen(centre(cameraAt(from), FLEA_TARGETS[to]), `${to} from ${from}`);
    onScreen(centre(cameraAt(FLEA_TARGETS.discount.stand), FLEA_TARGETS.pay), 'pay');
    // the signs over the tents show whole from the spawn and from their own stand
    for (const id of ['clock', 'vase', 'record'] as const) {
      const [sx, , sz] = FLEA_TARGETS[id].at;
      for (const eye of [spawn, FLEA_TARGETS[id].stand]) onScreen(toScreen(cameraAt(eye), sx, 2.7, sz), `${id} sign`);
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

describe('flea market gate in the town', () => {
  const door: Pt = at2(FLEA_TOWN_DOOR.position);
  const back: Pt = [FLEA_TOWN_RETURN.x, FLEA_TOWN_RETURN.z];
  const start: Pt = [town.defaultSpawn.x, town.defaultSpawn.z];
  // Main avenue east to the east-centre street, up it to its end, the return and the door.
  const way: Pt[] = [start, [7.4, start[1]], [7.4, -4.6], back, door];

  it('stands 3 m or more from every other door in town', () => {
    expect(OTHER_DOORS.length).toBeGreaterThan(25);
    for (const other of OTHER_DOORS) expect(dist(door, at2(other.position)), `${other.position}`).toBeGreaterThanOrEqual(3);
  });

  it('has the door and the return on open ground, off the roads, the water and out of reach of other portals', () => {
    for (const p of [door, back]) {
      expect(p[1]).toBeLessThanOrEqual(town.bounds.maxZ);
      for (const o of TOWN_OBSTACLES) expect(distToBox(p[0], p[1], o), `${p}`).toBeGreaterThanOrEqual(0.6);
      for (const [x0, x1, z0, z1] of TOWN_ROADS.roads) {
        expect(distToBox(p[0], p[1], { minX: x0, maxX: x1, minZ: z0, maxZ: z1 }), `${p}`).toBeGreaterThan(0.6);
      }
      expect(isWaterBlocked(p[0], p[1])).toBe(false);
      for (const other of OTHER_DOORS) expect(dist(p, at2(other.position))).toBeGreaterThan(other.proximityRadius + FLEA_TOWN_DOOR.proximityRadius);
    }
    for (const [dx, dz] of [[0, 1], [0, -1], [1, 0], [-1, 0]] as const) {
      const r = FLEA_TOWN_DOOR.proximityRadius;
      expect(isWaterBlocked(door[0] + dx * r, door[1] + dz * r)).toBe(false);
    }
    expect(dist(back, door)).toBeGreaterThan(FLEA_TOWN_DOOR.proximityRadius);
  });

  it('is reached on foot from the town spawn, 0.6 m clear and without entering another portal', () => {
    let at = way[0]!;
    for (const stop of way.slice(1)) {
      const { end, path } = walk(at, stop, TOWN_OBSTACLES, town.bounds, isWaterBlocked);
      expect(dist(end, stop), `to ${stop}`).toBeLessThan(0.1);
      expect(clearance(path, TOWN_OBSTACLES), `to ${stop}`).toBeGreaterThanOrEqual(0.6);
      for (const other of OTHER_DOORS) {
        for (const p of path) expect(dist(p, at2(other.position)), `to ${stop}`).toBeGreaterThan(other.proximityRadius);
      }
      at = end;
    }
    expect(dist(at, door)).toBeLessThan(FLEA_TOWN_DOOR.proximityRadius);
  });

  it('is not entered by accident on the way along the east-centre street', () => {
    for (const [from, to] of [[[7.4, 4], [7.4, -5.2]], [[7.4, -5.2], [7.4, 4]]] as [Pt, Pt][]) {
      const { path } = walk(from, to, TOWN_OBSTACLES, town.bounds, isWaterBlocked);
      for (const p of path) expect(dist(p, door)).toBeGreaterThan(FLEA_TOWN_DOOR.proximityRadius);
    }
  });
});
