import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { CASTLE_STEPS, INITIAL, tap, type CastleTarget } from '../../domain/castleVisit';
import {
  CASTLE_EXIT,
  CASTLE_FLAGS,
  CASTLE_MERLONS,
  CASTLE_MOAT_Z,
  CASTLE_OBSTACLES,
  CASTLE_ROCKS,
  CASTLE_TARGETS,
  CASTLE_TORCHES,
  CASTLE_TOWN_DOOR,
  CASTLE_TOWN_OBSTACLES,
  CASTLE_TOWN_RETURN,
  castleBlocked,
  type CastleSpot,
} from '../castleLayout';
import { CASTLE_GEOMETRY } from '../castleProps';
import { merge } from '../toyKit';
import { isWaterBlocked, TOWN_OBSTACLES } from '../townObstacles';
import { ACTIVE_WORLD_MAPS, resolveObstacleCollision, WORLD_MAP_REGISTRY, type Aabb } from '../worldNavigation';

const config = WORLD_MAP_REGISTRY.old_castle;
const town = WORLD_MAP_REGISTRY.town;
type Pt = readonly [number, number];
const spawn: Pt = [config.defaultSpawn.x, config.defaultSpawn.z];
const spots = Object.entries(CASTLE_TARGETS) as [CastleTarget, CastleSpot][];
const exit: Pt = [CASTLE_EXIT.position[0], CASTLE_EXIT.position[2]];
const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const distToBox = (x: number, z: number, o: Aabb) => Math.hypot(Math.max(o.minX - x, 0, x - o.maxX), Math.max(o.minZ - z, 0, z - o.maxZ));
const clearance = (path: readonly Pt[], obstacles: readonly Aabb[]) => Math.min(...path.flatMap(([x, z]) => obstacles.map((o) => distToBox(x, z, o))));
const at2 = (p: readonly [number, number, number]): Pt => [p[0], p[2]];

/** Walks as the maps do (3.2 m/s, 60 fps, slide along obstacles). */
function walk(from: Pt, to: Pt, obstacles: readonly Aabb[] = CASTLE_OBSTACLES, bounds = config.bounds, blocker = castleBlocked) {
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

describe('old castle map', () => {
  it('is registered as an active exterior', () => {
    expect(ACTIVE_WORLD_MAPS).toContain('old_castle');
    expect(config.id).toBe('old_castle');
    expect(config.kind).toBe('exterior');
  });

  it('builds every merged geometry', () => {
    for (const [kind, parts] of Object.entries(CASTLE_GEOMETRY)) {
      expect(merge(parts()).getAttribute('position').count, kind).toBeGreaterThan(0);
    }
  });

  it('puts the tower and the bridge across the moat and everything else in the courtyard', () => {
    for (const id of ['tower', 'bridge'] as const) expect(CASTLE_TARGETS[id].at[2], id).toBeLessThan(CASTLE_MOAT_Z);
    for (const [id, { at }] of spots) {
      if (id === 'tower' || id === 'bridge') continue;
      expect(at[2], id).toBeGreaterThan(CASTLE_MOAT_Z);
    }
    // the king stands to the left of the queen, as the guide's questions are asked in that order
    expect(CASTLE_TARGETS.king.at[0]).toBeLessThan(CASTLE_TARGETS.queen.at[0]);
    for (const [x, z] of [...CASTLE_TORCHES, ...CASTLE_ROCKS]) expect(castleBlocked(x, z)).toBe(false);
    // the merlons are on the wall, off the tower and the gate
    for (const [x, z] of CASTLE_MERLONS) {
      expect(z).toBeLessThan(CASTLE_MOAT_Z);
      expect(Math.abs(x - CASTLE_TARGETS.tower.at[0])).toBeGreaterThan(0.9);
      expect(Math.abs(x - CASTLE_TARGETS.bridge.at[0])).toBeGreaterThan(1.1);
    }
    expect(CASTLE_FLAGS.length).toBeGreaterThan(0);
  });

  it('keeps the spawn, every stand and the exit 0.6 m clear, and the exit out of their reach', () => {
    for (const [id, [x, z]] of [...spots.map(([id, s]) => [id, s.stand] as const), ['spawn', spawn] as const, ['exit', exit] as const]) {
      for (const o of CASTLE_OBSTACLES) expect(distToBox(x, z, o), `${id} ${JSON.stringify(o)}`).toBeGreaterThanOrEqual(0.6);
    }
    expect(dist(spawn, exit)).toBeGreaterThan(CASTLE_EXIT.proximityRadius);
    for (const [id, { stand }] of spots) expect(dist(stand, exit), id).toBeGreaterThan(CASTLE_EXIT.proximityRadius);
  });

  it('keeps obstacles apart so none can trap the avatar', () => {
    for (const [i, a] of CASTLE_OBSTACLES.entries()) {
      for (const b of CASTLE_OBSTACLES.slice(i + 1)) {
        const apart = a.maxX < b.minX || b.maxX < a.minX || a.maxZ < b.minZ || b.maxZ < a.minZ;
        expect(apart, `${JSON.stringify(a)} ${JSON.stringify(b)}`).toBe(true);
      }
    }
  });

  it('walks the visit by tapping, to every target (also the wrong ones), clear of everything', () => {
    const moves: { from: Pt; to: CastleTarget }[] = [];
    let state = INITIAL;
    let from = spawn;
    for (const { target } of CASTLE_STEPS) {
      moves.push({ from, to: target });
      state = tap(state, target).state;
      from = CASTLE_TARGETS[target].stand;
    }
    expect(moves.map((m) => m.to)).toEqual(CASTLE_STEPS.map((s) => s.target));
    const extra = (['well', 'queen', 'tower'] as const).map((to) => ({ from: CASTLE_TARGETS.plaque.stand, to }));
    for (const { from, to } of [...moves, ...extra]) {
      const goal = CASTLE_TARGETS[to].stand;
      const { end, path } = walk(from, goal);
      expect(dist(end, goal), `${from} ${to}`).toBeLessThan(0.1);
      expect(clearance(path, CASTLE_OBSTACLES), `${from} ${to}`).toBeGreaterThanOrEqual(0.6);
      for (const p of path) expect(dist(p, exit), to).toBeGreaterThan(CASTLE_EXIT.proximityRadius);
    }
    expect(dist(walk(spawn, exit).end, exit)).toBeLessThan(0.1);
  });

  it.each([
    // width, height, top bars, bottom guidance pill and buttons
    [375, 812, 200, 190],
    [1366, 768, 100, 130],
  ])('keeps every target whole on screen and clear of the HUD at %ix%i', (width, height, top, bottom) => {
    const side = 12;
    const aspect = width / height;
    const fov = aspect < 1 ? Math.min(42, Math.round(27 / Math.pow(aspect, 0.45))) : 27;
    const k = aspect < 1 ? 1 + (1 - aspect) * (config.portraitPullback ?? 0) : 1;
    const cameraAt = ([x, z]: Pt) => {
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
    const box = (camera: THREE.Camera, { at, hit }: CastleSpot) => {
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
    for (const [id, spot] of spots) {
      const { x0, x1, y0, y1 } = box(cameraAt(spot.stand), spot);
      expect(x0, id).toBeGreaterThan(side);
      expect(x1, id).toBeLessThan(width - side);
      expect((y0 + y1) / 2, id).toBeGreaterThan(top);
      expect((y0 + y1) / 2, id).toBeLessThan(height - bottom);
      expect(x1 - x0, id).toBeGreaterThanOrEqual(30);
      expect(y1 - y0, id).toBeGreaterThanOrEqual(30);
    }
    // the next thing to tap is on screen from where the learner stands after the last one
    const stands = [spawn, ...CASTLE_STEPS.map((s) => CASTLE_TARGETS[s.target].stand)];
    CASTLE_STEPS.forEach(({ target }, i) => {
      const { at, hit } = CASTLE_TARGETS[target];
      const p = toScreen(cameraAt(stands[i]!), at[0], at[1] + hit[1] / 2, at[2]);
      expect(p.x, `${target} from step ${i}`).toBeGreaterThan(side);
      expect(p.x, `${target} from step ${i}`).toBeLessThan(width - side);
      expect(p.y, `${target} from step ${i}`).toBeGreaterThan(top);
      expect(p.y, `${target} from step ${i}`).toBeLessThan(height - bottom);
    });
    // no target's centre lands inside another's box, so a tap is never stolen
    for (const eye of [spawn, ...spots.map(([, s]) => s.stand)]) {
      const camera = cameraAt(eye);
      for (const [a, sa] of spots) {
        const p = toScreen(camera, sa.at[0], sa.at[1] + sa.hit[1] / 2, sa.at[2]);
        for (const [b, sb] of spots) {
          if (a === b) continue;
          const r = box(camera, sb);
          expect(p.x > r.x0 && p.x < r.x1 && p.y > r.y0 && p.y < r.y1, `${a} under ${b} from ${eye}`).toBe(false);
        }
      }
    }
    const [ex, ey, ez] = CASTLE_EXIT.position;
    const p = toScreen(cameraAt(spawn), ex, ey, ez);
    expect(p.x).toBeGreaterThan(side);
    expect(p.y).toBeGreaterThan(top);
    expect(p.y).toBeLessThan(height - bottom);
  });
});

describe('old castle door in the town', () => {
  const door: Pt = at2(CASTLE_TOWN_DOOR.position);
  const back: Pt = [CASTLE_TOWN_RETURN.x, CASTLE_TOWN_RETURN.z];
  const start: Pt = [town.defaultSpawn.x, town.defaultSpawn.z];
  type Door = { position: [number, number, number]; proximityRadius: number };
  // every other town door, so a new one cannot slip in unnoticed
  const layouts = import.meta.glob<Record<string, unknown>>('../*Layout.ts', { eager: true });
  const others: Door[] = [
    ...Object.values(layouts).flatMap((m) =>
      Object.entries(m)
        .filter(([name]) => name.endsWith('_TOWN_DOOR') && name !== 'CASTLE_TOWN_DOOR')
        .map(([, d]) => d as Door),
    ),
    { position: [-17.2, 0.04, -0.5], proximityRadius: 0.56 }, // farm, not a named layout constant
  ];
  // Main avenue west past the west street to the door's column, then south onto the pavement.
  const way: Pt[] = [start, [door[0], start[1]], back, door];

  it('stands 3 m or more from every other door in town', () => {
    expect(others.length).toBeGreaterThan(25);
    for (const other of others) expect(dist(door, at2(other.position)), `${other.position}`).toBeGreaterThanOrEqual(3);
  });

  it('keeps its pillar inside the town, off the water and 0.6 m from the other obstacles', () => {
    const [lot] = CASTLE_TOWN_OBSTACLES;
    expect(TOWN_OBSTACLES).toContain(lot);
    for (let x = lot!.minX; x <= lot!.maxX + 1e-9; x += 0.05) {
      for (let z = lot!.minZ; z <= lot!.maxZ + 1e-9; z += 0.05) expect(isWaterBlocked(x, z), `${x} ${z}`).toBe(false);
    }
    for (const o of TOWN_OBSTACLES) {
      if (o === lot) continue;
      const gap = Math.hypot(Math.max(o.minX - lot!.maxX, 0, lot!.minX - o.maxX), Math.max(o.minZ - lot!.maxZ, 0, lot!.minZ - o.maxZ));
      expect(gap, JSON.stringify(o)).toBeGreaterThanOrEqual(0.6);
    }
  });

  it('has the return on open ground and the door on the step, out of reach of the portals around', () => {
    for (const o of TOWN_OBSTACLES) expect(distToBox(back[0], back[1], o), `back ${JSON.stringify(o)}`).toBeGreaterThanOrEqual(0.6);
    for (const o of TOWN_OBSTACLES) expect(distToBox(door[0], door[1], o), `door ${JSON.stringify(o)}`).toBeGreaterThanOrEqual(0.35);
    for (const p of [door, back]) expect(isWaterBlocked(p[0], p[1])).toBe(false);
    expect(dist(back, door)).toBeGreaterThan(CASTLE_TOWN_DOOR.proximityRadius);
    for (const other of others) expect(dist(back, at2(other.position))).toBeGreaterThan(other.proximityRadius);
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
      at = end;
    }
  });
});
