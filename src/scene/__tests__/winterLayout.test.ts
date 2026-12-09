import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { INITIAL, tap, validTargets, WINTER_STEPS, type WinterTarget } from '../../domain/winterVillage';
import { MOUNTAIN_CAVE_MOUTH, MOUNTAIN_EXIT, MOUNTAIN_OBSTACLES, MOUNTAIN_TARGETS, mountainBlocked } from '../mountainLayout';
import {
  WINTER_EXIT,
  WINTER_MAP_CONFIG as config,
  WINTER_MOUNDS,
  WINTER_MOUNTAIN_DOOR,
  WINTER_MOUNTAIN_GATE_DZ,
  WINTER_MOUNTAIN_RETURN,
  WINTER_OBSTACLES,
  WINTER_PINES,
  WINTER_TARGETS,
  winterBlocked,
  type WinterSpot,
} from '../winterLayout';
import { WINTER_GEOMETRY } from '../winterProps';
import { merge } from '../toyKit';
import { ACTIVE_WORLD_MAPS, resolveObstacleCollision, WORLD_MAP_REGISTRY, type Aabb, type WorldMapConfig } from '../worldNavigation';

type Pt = readonly [number, number];
const mountain = WORLD_MAP_REGISTRY.mountain;
const spawn: Pt = [config.defaultSpawn.x, config.defaultSpawn.z];
const spots = Object.entries(WINTER_TARGETS) as [WinterTarget, WinterSpot][];
const exit: Pt = [WINTER_EXIT.position[0], WINTER_EXIT.position[2]];
const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const distToBox = (x: number, z: number, o: Aabb) => Math.hypot(Math.max(o.minX - x, 0, x - o.maxX), Math.max(o.minZ - z, 0, z - o.maxZ));
const clearance = (path: readonly Pt[], obstacles: readonly Aabb[]) =>
  Math.min(...path.flatMap(([x, z]) => obstacles.map((o) => distToBox(x, z, o))));

/** Walks as the maps do (3.2 m/s, 60 fps, slide along obstacles). */
function walk(from: Pt, to: Pt, obstacles: readonly Aabb[], bounds: WorldMapConfig['bounds'], blocker: (x: number, z: number) => boolean) {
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
const walkVillage = (from: Pt, to: Pt) => walk(from, to, WINTER_OBSTACLES, config.bounds, winterBlocked);
const walkMountain = (from: Pt, to: Pt) => walk(from, to, MOUNTAIN_OBSTACLES, mountain.bounds, mountainBlocked);

/** Every walk the visit asks for: from the last stand to the next target, starting at the spawn. */
function missionMoves() {
  const moves: { from: Pt; to: WinterTarget }[] = [];
  let state = INITIAL;
  let from = spawn;
  for (;;) {
    const [to] = validTargets(state);
    if (!to) return moves;
    moves.push({ from, to });
    state = tap(state, to).state;
    from = WINTER_TARGETS[to].stand;
  }
}

/** The wrong choices, from where they are offered: the sled and the lake are looked at on the way. */
const extra = [
  { from: WINTER_TARGETS.gloves.stand, to: 'sled' as const },
  { from: WINTER_TARGETS.skates.stand, to: 'lake' as const },
];

/** The follow camera of WorldMapBase, as ExperienceCanvas frames a map for a given screen. */
const cameraFor = (cfg: WorldMapConfig, width: number, height: number) => ([x, z]: Pt) => {
  const aspect = width / height;
  const fov = aspect < 1 ? Math.min(42, Math.round(27 / Math.pow(aspect, 0.45))) : 27;
  const k = aspect < 1 ? 1 + (1 - aspect) * (cfg.portraitPullback ?? 0) : 1;
  const camera = new THREE.PerspectiveCamera(fov, aspect, 0.1, 200);
  const { cameraOffset: o, cameraTargetOffset: t } = cfg;
  camera.position.set(x + o[0] * k, o[1] * k, z + o[2] * k);
  camera.lookAt(x + t[0], t[1], z + t[2]);
  camera.updateMatrixWorld();
  return camera;
};
const toScreen = (camera: THREE.Camera, width: number, height: number, x: number, y: number, z: number) => {
  const n = new THREE.Vector3(x, y, z).project(camera);
  return { x: ((n.x + 1) / 2) * width, y: ((1 - n.y) / 2) * height };
};

describe('snowy alpine village map', () => {
  it('is registered as an active exterior with this config', () => {
    expect(ACTIVE_WORLD_MAPS).toContain('winter_village');
    expect(WORLD_MAP_REGISTRY.winter_village).toEqual(config);
    expect(config.kind).toBe('exterior');
  });

  it('has the way back out of reach of the spawn and the stands', () => {
    expect(dist(spawn, exit)).toBeGreaterThan(WINTER_EXIT.proximityRadius);
    for (const [id, { stand }] of spots) expect(dist(stand, exit), id).toBeGreaterThan(WINTER_EXIT.proximityRadius);
  });

  it('builds every merged geometry', () => {
    for (const [kind, parts] of Object.entries(WINTER_GEOMETRY)) {
      expect(merge(parts()).getAttribute('position').count, kind).toBeGreaterThan(0);
    }
  });

  it('keeps the scenery out of the walks', () => {
    for (const [x, z] of WINTER_MOUNDS) {
      for (const { from, to } of [...missionMoves(), ...extra]) {
        for (const p of walkVillage(from, WINTER_TARGETS[to].stand).path) expect(dist(p, [x, z]), `${x} ${z}`).toBeGreaterThan(0.6);
      }
    }
    // pines inside the bounds stay at the sides and the back
    for (const [x, z] of WINTER_PINES.filter(([px, pz]) => Math.abs(px) <= 10 && Math.abs(pz) <= 8)) expect(Math.abs(x) > 6 || z < -6.5, `${x} ${z}`).toBe(true);
  });

  it('keeps the spawn, every stand and the exit 0.6 m clear', () => {
    for (const [id, [x, z]] of [...spots.map(([id, s]) => [id, s.stand] as const), ['spawn', spawn] as const, ['exit', exit] as const]) {
      for (const o of WINTER_OBSTACLES) expect(distToBox(x, z, o), `${id} ${JSON.stringify(o)}`).toBeGreaterThanOrEqual(0.6);
    }
  });

  it('keeps obstacles apart so none can trap the avatar', () => {
    for (const [i, a] of WINTER_OBSTACLES.entries()) {
      for (const b of WINTER_OBSTACLES.slice(i + 1)) {
        const apart = a.maxX < b.minX || b.maxX < a.minX || a.maxZ < b.minZ || b.maxZ < a.minZ;
        expect(apart, `${JSON.stringify(a)} ${JSON.stringify(b)}`).toBe(true);
      }
    }
  });

  it('walks the visit by tapping, and to every target, clear of everything', () => {
    const moves = missionMoves();
    expect(moves.map((m) => m.to)).toEqual(WINTER_STEPS.map((s) => s.target));
    for (const { from, to } of [...moves, ...extra]) {
      const goal = WINTER_TARGETS[to].stand;
      const { end, path } = walkVillage(from, goal);
      expect(dist(end, goal), `${from} ${to}`).toBeLessThan(0.1);
      expect(clearance(path, WINTER_OBSTACLES), `${from} ${to}`).toBeGreaterThanOrEqual(0.5);
      for (const p of path) expect(dist(p, exit), to).toBeGreaterThan(WINTER_EXIT.proximityRadius);
    }
    // back out, from the way in and from the last stop
    expect(dist(walkVillage(WINTER_TARGETS.host.stand, exit).end, exit)).toBeLessThan(0.1);
    expect(dist(walkVillage(WINTER_TARGETS.cocoa.stand, exit).end, exit)).toBeLessThan(0.1);
  });

  it.each([
    // width, height, top bars, bottom guidance pill and buttons
    [375, 812, 200, 190],
    [1366, 768, 100, 130],
    [1024, 768, 100, 130],
  ])('keeps targets on screen and clear of the HUD at %ix%i', (width, height, top, bottom) => {
    const side = 12;
    const cameraAt = cameraFor(config, width, height);
    const project = (camera: THREE.Camera, x: number, y: number, z: number) => toScreen(camera, width, height, x, y, z);
    const rectOf = (camera: THREE.Camera, { at, hit }: WinterSpot) => {
      const corners = [-0.5, 0.5].flatMap((dx) =>
        [0, 1].flatMap((dy) => [-0.5, 0.5].map((dz) => project(camera, at[0] + dx * hit[0], at[1] + dy * hit[1], at[2] + dz * hit[2]))),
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
    const centre = (camera: THREE.Camera, { at, hit }: WinterSpot) => project(camera, at[0], at[1] + hit[1] / 2, at[2]);

    for (const [id, spot] of spots) {
      const rect = rectOf(cameraAt(spot.stand), spot);
      onScreen({ x: (rect.x0 + rect.x1) / 2, y: (rect.y0 + rect.y1) / 2 }, id);
      expect(rect.x1 - rect.x0, id).toBeGreaterThanOrEqual(30);
      expect(rect.y1 - rect.y0, id).toBeGreaterThanOrEqual(30);
    }
    const [ex, ey, ez] = WINTER_EXIT.position;
    onScreen(project(cameraAt(spawn), ex, ey, ez), 'exit');

    // Each next target shows from where the learner already is, and so do the wrong choices beside it.
    for (const { from, to } of [...missionMoves(), ...extra]) onScreen(centre(cameraAt(from), WINTER_TARGETS[to]), `${to} from ${from}`);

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

describe('winter village gate on Misty Peak', () => {
  const door: Pt = [WINTER_MOUNTAIN_DOOR.position[0], WINTER_MOUNTAIN_DOOR.position[2]];
  const back: Pt = [WINTER_MOUNTAIN_RETURN.x, WINTER_MOUNTAIN_RETURN.z];
  const mountainSpawn: Pt = [mountain.defaultSpawn.x, mountain.defaultSpawn.z];
  const reach = WINTER_MOUNTAIN_DOOR.proximityRadius;
  const caveTrigger: Pt = [MOUNTAIN_CAVE_MOUTH.trigger[0], MOUNTAIN_CAVE_MOUTH.trigger[2]];
  const mountainExit: Pt = [MOUNTAIN_EXIT.position[0], MOUNTAIN_EXIT.position[2]];
  const stands = Object.values(MOUNTAIN_TARGETS).map((t) => t.stand as Pt);

  it('has the door and the return on open ground, 0.6 m from every obstacle, and apart from the other portals', () => {
    for (const p of [door, back, [door[0], door[1] + WINTER_MOUNTAIN_GATE_DZ] as Pt]) {
      for (const o of MOUNTAIN_OBSTACLES) expect(distToBox(p[0], p[1], o), `${p} ${JSON.stringify(o)}`).toBeGreaterThanOrEqual(0.6);
    }
    expect(dist(door, mountainExit)).toBeGreaterThan(reach + MOUNTAIN_EXIT.proximityRadius + 0.6);
    expect(dist(door, caveTrigger)).toBeGreaterThan(reach + 0.5 + 0.6);
    expect(dist(back, door)).toBeGreaterThan(reach + 0.6);
    for (const stand of stands) expect(dist(stand, door), `${stand}`).toBeGreaterThan(reach + 0.6);
    expect(dist(mountainSpawn, door)).toBeGreaterThan(reach + 0.6);
    // inside the walkable bounds
    expect(door[0]).toBeLessThan(mountain.bounds.maxX);
    expect(door[1]).toBeLessThan(mountain.bounds.maxZ);
  });

  it('is reached on foot from the Misty Peak spawn without entering another portal', () => {
    const { end, path } = walkMountain(mountainSpawn, door);
    expect(dist(end, door)).toBeLessThan(reach);
    expect(clearance(path, MOUNTAIN_OBSTACLES)).toBeGreaterThanOrEqual(0.5);
    for (const p of path) {
      expect(dist(p, mountainExit), 'town exit').toBeGreaterThan(MOUNTAIN_EXIT.proximityRadius);
      expect(dist(p, caveTrigger), 'cave').toBeGreaterThan(0.5);
    }
  });

  it('is not entered by accident: not from the ranger, the cabin or the way to the cave', () => {
    for (const [from, to] of [
      [mountainSpawn, mountainExit],
      [mountainSpawn, stands[0]!],
      [stands[5]!, stands[6]!],
      [stands[5]!, [8.6, -0.2] as Pt],
      [back, stands[5]!],
    ] as const) {
      const { path } = walkMountain(from, to);
      for (const p of path) expect(dist(p, door), `${from} to ${to}`).toBeGreaterThan(reach);
    }
  });

  it('shows the door from the spawn, clear of the HUD, at phone and desktop sizes', () => {
    for (const [width, height, top, bottom] of [
      [375, 812, 200, 190],
      [1366, 768, 100, 130],
    ] as const) {
      const [x, y, z] = WINTER_MOUNTAIN_DOOR.position;
      for (const eye of [mountainSpawn, back, [door[0], door[1] - 1.5] as Pt]) {
        const p = toScreen(cameraFor(mountain, width, height)(eye), width, height, x, y, z);
        expect(p.x, `${eye} ${width}`).toBeGreaterThan(12);
        expect(p.x, `${eye} ${width}`).toBeLessThan(width - 12);
        expect(p.y, `${eye} ${width}`).toBeGreaterThan(top);
        expect(p.y, `${eye} ${width}`).toBeLessThan(height - bottom);
      }
    }
  });
});
