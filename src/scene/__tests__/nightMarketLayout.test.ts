import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { INITIAL, NIGHT_STEPS, tap, validTargets, type NightMarketTarget } from '../../domain/nightMarketVisit';
import {
  NIGHT_DECK,
  NIGHT_EXIT,
  NIGHT_OBSTACLES,
  NIGHT_POSTS,
  NIGHT_TABLES,
  NIGHT_TARGETS,
  NIGHT_TOWN_DOOR,
  NIGHT_TOWN_RETURN,
  type NightSpot,
} from '../nightMarketLayout';
import { BENCHES, BOWLS, LANTERNS, LANTERN_SPANS, NIGHT_GEOMETRY, PAVERS, WINDOWS } from '../nightMarketProps';
import { TOWN_ROADS } from '../npcTown';
import { merge } from '../toyKit';
import { isWaterBlocked, TOWN_OBSTACLES } from '../townObstacles';
import { ACTIVE_WORLD_MAPS, resolveObstacleCollision, WORLD_MAP_REGISTRY, type Aabb } from '../worldNavigation';

const town = WORLD_MAP_REGISTRY.town;
const config = WORLD_MAP_REGISTRY.night_market;
type Pt = readonly [number, number];
const spawn: Pt = [config.defaultSpawn.x, config.defaultSpawn.z];
const spots = Object.entries(NIGHT_TARGETS) as [NightMarketTarget, NightSpot][];
const exit: Pt = [NIGHT_EXIT.position[0], NIGHT_EXIT.position[2]];
const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const distToBox = (x: number, z: number, o: Aabb) => Math.hypot(Math.max(o.minX - x, 0, x - o.maxX), Math.max(o.minZ - z, 0, z - o.maxZ));
const clearance = (path: readonly Pt[], obstacles: readonly Aabb[]) =>
  Math.min(...path.flatMap(([x, z]) => obstacles.map((o) => distToBox(x, z, o))));
const at2 = (p: readonly [number, number, number]): Pt => [p[0], p[2]];

/** Walks as the maps do (3.2 m/s, 60 fps, slide along obstacles). */
function walk(from: Pt, to: Pt, obstacles = NIGHT_OBSTACLES, bounds = config.bounds, blocker?: (x: number, z: number) => boolean) {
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

/** Every walk the evening asks for: from the last stand to the next target, starting at the spawn. */
function missionMoves() {
  const moves: { from: Pt; to: NightMarketTarget }[] = [];
  let state = INITIAL;
  let from = spawn;
  for (;;) {
    const [to] = validTargets(state);
    if (!to) return moves;
    moves.push({ from, to });
    state = tap(state, to).state;
    from = NIGHT_TARGETS[to].stand;
  }
}

describe('night market map', () => {
  it('is registered as an active exterior', () => {
    expect(ACTIVE_WORLD_MAPS).toContain('night_market');
    expect(config.id).toBe('night_market');
    expect(config.kind).toBe('exterior');
  });

  it('builds every merged geometry', () => {
    for (const [kind, parts] of Object.entries(NIGHT_GEOMETRY)) {
      expect(merge(parts()).getAttribute('position').count, kind).toBeGreaterThan(0);
    }
  });

  it('keeps the walkable area, every target, the tables and the decor on the plaza', () => {
    const [w, d] = NIGHT_DECK.size;
    const [cx, cz] = NIGHT_DECK.at;
    const inside = (x: number, z: number, m = 0) => Math.abs(x - cx) <= w / 2 - m && Math.abs(z - cz) <= d / 2 - m;
    for (const corner of [[config.bounds.minX, config.bounds.minZ], [config.bounds.maxX, config.bounds.maxZ]] as const) expect(inside(...corner)).toBe(true);
    for (const [id, { at }] of spots) expect(inside(at[0], at[2]), id).toBe(true);
    for (const [x, z] of [...NIGHT_POSTS, ...NIGHT_TABLES]) expect(inside(x, z), `${x} ${z}`).toBe(true);
    for (const { p } of [...PAVERS, ...LANTERNS, ...BENCHES, ...BOWLS, ...WINDOWS]) expect(inside(p[0], p[2], -0.1), p.join()).toBe(true);
    // the posts stand outside the walkable bounds, and the lanterns hang over them at a height nobody reaches
    for (const [x, z] of NIGHT_POSTS) expect(x < config.bounds.minX || x > config.bounds.maxX, `${x} ${z}`).toBe(true);
    for (const { p } of LANTERNS) expect(p[1], p.join()).toBeGreaterThan(2.2);
  });

  it('hangs lanterns on every string, more on the longer ones', () => {
    expect(LANTERN_SPANS.length).toBeGreaterThanOrEqual(7);
    expect(LANTERNS.length).toBeGreaterThan(60);
    expect(LANTERNS.length).toBeLessThan(400);
  });

  it('has the way back out of reach of the spawn and the stands', () => {
    expect(dist(spawn, exit)).toBeGreaterThan(NIGHT_EXIT.proximityRadius);
    for (const [id, { stand }] of spots) expect(dist(stand, exit), id).toBeGreaterThan(NIGHT_EXIT.proximityRadius);
  });

  it('keeps the spawn, every stand and the exit 0.6 m clear', () => {
    for (const [id, [x, z]] of [...spots.map(([id, s]) => [id, s.stand] as const), ['spawn', spawn] as const, ['exit', exit] as const]) {
      for (const o of NIGHT_OBSTACLES) expect(distToBox(x, z, o), `${id} ${JSON.stringify(o)}`).toBeGreaterThanOrEqual(0.6);
    }
  });

  it('keeps obstacles apart so none can trap the avatar', () => {
    for (const [i, a] of NIGHT_OBSTACLES.entries()) {
      for (const b of NIGHT_OBSTACLES.slice(i + 1)) {
        const apart = a.maxX < b.minX || b.maxX < a.minX || a.maxZ < b.minZ || b.maxZ < a.minZ;
        expect(apart, `${JSON.stringify(a)} ${JSON.stringify(b)}`).toBe(true);
      }
    }
  });

  it('keeps the tables and benches inside the one obstacle that blocks them', () => {
    const lot = NIGHT_OBSTACLES.at(-1)!;
    for (const { p } of BENCHES) {
      expect(p[0] - 0.65 >= lot.minX && p[0] + 0.65 <= lot.maxX && p[2] - 0.14 >= lot.minZ && p[2] + 0.14 <= lot.maxZ, p.join()).toBe(true);
    }
    for (const [x, z] of NIGHT_TABLES) expect(x - 0.65 >= lot.minX && x + 0.65 <= lot.maxX && z >= lot.minZ && z <= lot.maxZ, `${x} ${z}`).toBe(true);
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

  it('walks the evening by tapping, and to every target, clear of everything', () => {
    const moves = missionMoves();
    expect(moves.map((m) => m.to)).toEqual(NIGHT_STEPS.map((s) => s.target));
    // and the wrong sauce, from where the cards are offered
    const extra = [{ from: NIGHT_TARGETS.mild.stand, to: 'spicy' as const }];
    for (const { from, to } of [...moves, ...extra]) {
      const goal = NIGHT_TARGETS[to].stand;
      const { end, path } = walk(from, goal);
      expect(dist(end, goal), `${from} ${to}`).toBeLessThan(0.1);
      expect(clearance(path, NIGHT_OBSTACLES), `${from} ${to}`).toBeGreaterThanOrEqual(0.5);
      for (const p of path) expect(dist(p, exit), to).toBeGreaterThan(NIGHT_EXIT.proximityRadius);
    }
    expect(dist(walk(spawn, exit).end, exit)).toBeLessThan(0.1);
    expect(dist(walk(NIGHT_TARGETS.mia.stand, exit).end, exit)).toBeLessThan(0.1);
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
    const rectOf = (camera: THREE.Camera, { at, hit }: NightSpot) => {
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
    const centre = (camera: THREE.Camera, { at, hit }: NightSpot) => toScreen(camera, at[0], at[1] + hit[1] / 2, at[2]);

    for (const [id, spot] of spots) {
      const rect = rectOf(cameraAt(spot.stand), spot);
      onScreen({ x: (rect.x0 + rect.x1) / 2, y: (rect.y0 + rect.y1) / 2 }, id);
      expect(rect.x0, id).toBeGreaterThan(side);
      expect(rect.x1, id).toBeLessThan(width - side);
      expect(rect.x1 - rect.x0, id).toBeGreaterThanOrEqual(30);
      expect(rect.y1 - rect.y0, id).toBeGreaterThanOrEqual(30);
    }
    const [ex, ey, ez] = NIGHT_EXIT.position;
    onScreen(toScreen(cameraAt(spawn), ex, ey, ez), 'exit');
    // each next target shows from where the learner already is, and the wrong sauce beside the right one too
    for (const { from, to } of missionMoves()) onScreen(centre(cameraAt(from), NIGHT_TARGETS[to]), `${to} from ${from}`);
    onScreen(centre(cameraAt(NIGHT_TARGETS.mild.stand), NIGHT_TARGETS.spicy), 'spicy');
    // the roof signs of the trucks show whole from the spawn and from their own stand
    for (const id of ['taco', 'noodles', 'waffle'] as const) {
      const [tx, , tz] = NIGHT_TARGETS[id].at;
      for (const eye of [spawn, NIGHT_TARGETS[id].stand]) onScreen(toScreen(cameraAt(eye), tx, 2.75, tz), `${id} roof`);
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

describe('night market door in the town', () => {
  const door: Pt = at2(NIGHT_TOWN_DOOR.position);
  const back: Pt = [NIGHT_TOWN_RETURN.x, NIGHT_TOWN_RETURN.z];
  const start: Pt = [town.defaultSpawn.x, town.defaultSpawn.z];
  type Door = { position: [number, number, number]; proximityRadius: number };
  // every other town door, so a new one cannot slip in unnoticed
  const layouts = import.meta.glob<Record<string, unknown>>('../*Layout.ts', { eager: true });
  const others: Door[] = [
    ...Object.values(layouts).flatMap((m) =>
      Object.entries(m)
        .filter(([name]) => name.endsWith('_TOWN_DOOR') && name !== 'NIGHT_TOWN_DOOR')
        .map(([, d]) => d as Door),
    ),
    { position: [-17.2, 0.04, -0.5], proximityRadius: 0.56 }, // farm, not a named layout constant
  ];
  // Main avenue east over the first bridge, then to the return east of the door, and back west to it.
  const way: Pt[] = [start, [13.7, start[1]], back, door];

  it('stands 3 m or more from every other door in town', () => {
    expect(others.length).toBeGreaterThan(25);
    for (const other of others) expect(dist(door, at2(other.position)), `${other.position}`).toBeGreaterThanOrEqual(3);
  });

  it('has the door and the return on open ground, off the roads and the water', () => {
    for (const p of [door, back]) {
      expect(p[1]).toBeLessThanOrEqual(town.bounds.maxZ);
      for (const o of TOWN_OBSTACLES) expect(distToBox(p[0], p[1], o), `${p}`).toBeGreaterThanOrEqual(0.6);
      for (const [x0, x1, z0, z1] of TOWN_ROADS.roads) {
        expect(distToBox(p[0], p[1], { minX: x0, maxX: x1, minZ: z0, maxZ: z1 }), `${p}`).toBeGreaterThan(0.6);
      }
      expect(isWaterBlocked(p[0], p[1])).toBe(false);
      for (const other of others) expect(dist(p, at2(other.position)), `${p} ${other.position}`).toBeGreaterThan(other.proximityRadius + NIGHT_TOWN_DOOR.proximityRadius);
    }
    for (const [dx, dz] of [[0, 1], [0, -1], [1, 0], [-1, 0]] as const) {
      const r = NIGHT_TOWN_DOOR.proximityRadius;
      expect(isWaterBlocked(door[0] + dx * r, door[1] + dz * r)).toBe(false);
    }
    expect(dist(back, door)).toBeGreaterThan(NIGHT_TOWN_DOOR.proximityRadius);
  });

  it('is reached on foot from the town spawn, 0.6 m clear and without entering another portal', () => {
    let at = way[0]!;
    for (const stop of way.slice(1)) {
      const { end, path } = walk(at, stop, TOWN_OBSTACLES, town.bounds, isWaterBlocked);
      expect(dist(end, stop), `to ${stop}`).toBeLessThan(0.1);
      expect(clearance(path, TOWN_OBSTACLES), `to ${stop}`).toBeGreaterThanOrEqual(0.6);
      for (const other of others) {
        for (const p of path) expect(dist(p, at2(other.position)), `to ${stop}`).toBeGreaterThan(other.proximityRadius);
      }
      // the way to the return passes the door only at a distance
      if (stop === back) for (const p of path) expect(dist(p, door), `to ${stop}`).toBeGreaterThan(NIGHT_TOWN_DOOR.proximityRadius);
      at = end;
    }
    expect(dist(at, door)).toBeLessThan(NIGHT_TOWN_DOOR.proximityRadius);
  });

  it('is not entered by accident on the walk along the main avenue, nor from the shops or the bridge', () => {
    for (const [from, to] of [[[11.9, -0.5], [17, -0.5]], [[13.7, 0.2], [14.5, 1.0]], [[12.3, -1.0], [12.3, 0.2]]] as [Pt, Pt][]) {
      const { path } = walk(from, to, TOWN_OBSTACLES, town.bounds, isWaterBlocked);
      for (const p of path) expect(dist(p, door)).toBeGreaterThan(NIGHT_TOWN_DOOR.proximityRadius);
    }
  });
});
