import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { FESTIVAL_STEPS, INITIAL, tap, validTargets, type FestivalTarget } from '../../domain/festivalNight';
import { NO_PLANT_RECTS } from '../cityLifeLogic';
import {
  FESTIVAL_BUSHES,
  FESTIVAL_EXIT,
  FESTIVAL_MAP_CONFIG as config,
  FESTIVAL_OBSTACLES,
  FESTIVAL_TARGETS,
  FESTIVAL_TOWN_DOOR,
  FESTIVAL_TOWN_GATE_DZ,
  FESTIVAL_TOWN_RETURN,
  FESTIVAL_TREES,
  festivalBlocked,
  type FestivalSpot,
} from '../festivalLayout';
import { FESTIVAL_GEOMETRY, festivalLights, glowColor, LANTERN_COLOR, LANTERN_GLOW, LIGHT_COLORS, luminance } from '../festivalProps';
import { HOSPITAL_TOWN_RETURN } from '../hospitalLayout';
import { POIS, TOWN_ROADS } from '../npcTown';
import { merge } from '../toyKit';
import { isWaterBlocked, TOWN_OBSTACLES } from '../townObstacles';
import { ACTIVE_WORLD_MAPS, resolveObstacleCollision, WORLD_MAP_REGISTRY, type Aabb } from '../worldNavigation';

const town = WORLD_MAP_REGISTRY.town;
type Pt = readonly [number, number];
const spawn: Pt = [config.defaultSpawn.x, config.defaultSpawn.z];
const spots = Object.entries(FESTIVAL_TARGETS) as [FestivalTarget, FestivalSpot][];
const exit: Pt = [FESTIVAL_EXIT.position[0], FESTIVAL_EXIT.position[2]];
const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const distToBox = (x: number, z: number, o: Aabb) => Math.hypot(Math.max(o.minX - x, 0, x - o.maxX), Math.max(o.minZ - z, 0, z - o.maxZ));
const clearance = (path: readonly Pt[], obstacles: readonly Aabb[]) =>
  Math.min(...path.flatMap(([x, z]) => obstacles.map((o) => distToBox(x, z, o))));
const at2 = (p: readonly [number, number, number]): Pt => [p[0], p[2]];

/** Walks as the maps do (3.2 m/s, 60 fps, slide along obstacles). */
function walk(from: Pt, to: Pt, obstacles = FESTIVAL_OBSTACLES, bounds = config.bounds, blocker = festivalBlocked) {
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

/** Every walk the night asks for: from the last stand to the next target, starting at the spawn. */
function missionMoves() {
  const moves: { from: Pt; to: FestivalTarget }[] = [];
  let state = INITIAL;
  let from = spawn;
  for (;;) {
    const [to] = validTargets(state);
    if (!to) return moves;
    moves.push({ from, to });
    state = tap(state, to).state;
    from = FESTIVAL_TARGETS[to].stand;
  }
}

/** The wrong answers, from where they are offered. */
const extra = [
  { from: FESTIVAL_TARGETS.musician.stand, to: 'popcorn' as const },
  { from: FESTIVAL_TARGETS.musician.stand, to: 'wheel' as const },
  { from: FESTIVAL_TARGETS.lantern.stand, to: 'build' as const },
  { from: FESTIVAL_TARGETS.built.stand, to: 'danced' as const },
];

describe('festival grounds map', () => {
  it('is registered as an active exterior with this config', () => {
    expect(ACTIVE_WORLD_MAPS).toContain('festival');
    expect(WORLD_MAP_REGISTRY.festival).toEqual(config);
  });

  it('has the way back out of reach of the spawn and the stands', () => {
    expect(config.kind).toBe('exterior');
    expect(dist(spawn, exit)).toBeGreaterThan(FESTIVAL_EXIT.proximityRadius);
    for (const [id, { stand }] of spots) expect(dist(stand, exit), id).toBeGreaterThan(FESTIVAL_EXIT.proximityRadius);
  });

  it('builds every merged geometry and lights the strings and the stage arch', () => {
    for (const [kind, parts] of Object.entries(FESTIVAL_GEOMETRY)) {
      expect(merge(parts()).getAttribute('position').count, kind).toBeGreaterThan(0);
    }
    const lights = festivalLights();
    expect(lights.length).toBeGreaterThan(40);
    // all hang above head height, none in the walks
    for (const [x, y, z] of lights) expect(y, `${x} ${z}`).toBeGreaterThan(2);
    // every light colour and the paper lantern pass the Bloom threshold (1.08, ExperienceCanvas)
    for (const hex of LIGHT_COLORS) expect(luminance(glowColor(hex)), hex).toBeGreaterThan(1.08);
    expect(luminance(new THREE.Color(LANTERN_COLOR)) * LANTERN_GLOW).toBeGreaterThan(1.08);
  });

  it('keeps the scenery out of the walks', () => {
    for (const [x, z] of FESTIVAL_TREES) expect(Math.abs(x) > 6 || z < -4, `${x} ${z}`).toBe(true);
    for (const [x, z] of FESTIVAL_BUSHES) {
      for (const { from, to } of [...missionMoves(), ...extra]) {
        for (const p of walk(from, FESTIVAL_TARGETS[to].stand).path) expect(dist(p, [x, z]), `${x} ${z}`).toBeGreaterThan(0.6);
      }
    }
  });

  it('keeps the spawn, every stand and the exit 0.6 m clear', () => {
    for (const [id, [x, z]] of [...spots.map(([id, s]) => [id, s.stand] as const), ['spawn', spawn] as const, ['exit', exit] as const]) {
      for (const o of FESTIVAL_OBSTACLES) expect(distToBox(x, z, o), `${id} ${JSON.stringify(o)}`).toBeGreaterThanOrEqual(0.6);
    }
  });

  it('keeps obstacles apart so none can trap the avatar', () => {
    for (const [i, a] of FESTIVAL_OBSTACLES.entries()) {
      for (const b of FESTIVAL_OBSTACLES.slice(i + 1)) {
        const apart = a.maxX < b.minX || b.maxX < a.minX || a.maxZ < b.minZ || b.maxZ < a.minZ;
        expect(apart, `${JSON.stringify(a)} ${JSON.stringify(b)}`).toBe(true);
      }
    }
  });

  it('walks the night by tapping, and to every target, clear of everything', () => {
    const moves = missionMoves();
    expect(moves.map((m) => m.to)).toEqual(FESTIVAL_STEPS.map((s) => s.target));
    for (const { from, to } of [...moves, ...extra]) {
      const goal = FESTIVAL_TARGETS[to].stand;
      const { end, path } = walk(from, goal);
      expect(dist(end, goal), `${from} ${to}`).toBeLessThan(0.1);
      expect(clearance(path, FESTIVAL_OBSTACLES), `${from} ${to}`).toBeGreaterThanOrEqual(0.5);
      for (const p of path) expect(dist(p, exit), to).toBeGreaterThan(FESTIVAL_EXIT.proximityRadius);
    }
    // back out, from the way in and from the last answer
    expect(dist(walk(FESTIVAL_TARGETS.host.stand, exit).end, exit)).toBeLessThan(0.1);
    expect(dist(walk(FESTIVAL_TARGETS.going.stand, exit).end, exit)).toBeLessThan(0.1);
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
    const rectOf = (camera: THREE.Camera, { at, hit }: FestivalSpot) => {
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
    const centre = (camera: THREE.Camera, { at, hit }: FestivalSpot) => toScreen(camera, at[0], at[1] + hit[1] / 2, at[2]);

    for (const [id, spot] of spots) {
      const rect = rectOf(cameraAt(spot.stand), spot);
      onScreen({ x: (rect.x0 + rect.x1) / 2, y: (rect.y0 + rect.y1) / 2 }, id);
      expect(rect.x1 - rect.x0, id).toBeGreaterThanOrEqual(30);
      expect(rect.y1 - rect.y0, id).toBeGreaterThanOrEqual(30);
    }
    const [ex, ey, ez] = FESTIVAL_EXIT.position;
    onScreen(toScreen(cameraAt(spawn), ex, ey, ez), 'exit');

    // Each next target shows from where the learner already is, and so do the wrong choices beside it.
    for (const { from, to } of [...missionMoves(), ...extra]) onScreen(centre(cameraAt(from), FESTIVAL_TARGETS[to]), `${to} from ${from}`);
    // both cards of a question show whole from where it is asked
    for (const [eye, ids] of [
      [FESTIVAL_TARGETS.lantern.stand, ['built', 'build']],
      [FESTIVAL_TARGETS.built.stand, ['going', 'danced']],
    ] as const) {
      for (const id of ids) {
        const rect = rectOf(cameraAt(eye), FESTIVAL_TARGETS[id]);
        expect(rect.x0, id).toBeGreaterThan(side);
        expect(rect.x1, id).toBeLessThan(width - side);
      }
    }

    // No target's centre lands inside another's box, so a tap is never stolen.
    for (const eye of [spawn, ...spots.map(([, s]) => s.stand)]) {
      const camera = cameraAt(eye);
      for (const [a, sa] of spots) {
        const p = centre(camera, sa);
        for (const [b, sb] of spots) {
          // the two questions share the easels and are never shown together
          if (a === b || sa.at === sb.at || sa.at.join() === sb.at.join()) continue;
          const r = rectOf(camera, sb);
          expect(p.x > r.x0 && p.x < r.x1 && p.y > r.y0 && p.y < r.y1, `${a} under ${b} from ${eye}`).toBe(false);
        }
      }
    }
  });
});

describe('festival gate in the town', () => {
  const door: Pt = at2(FESTIVAL_TOWN_DOOR.position);
  const back: Pt = [FESTIVAL_TOWN_RETURN.x, FESTIVAL_TOWN_RETURN.z];
  const start: Pt = [town.defaultSpawn.x, town.defaultSpawn.z];
  const reach = FESTIVAL_TOWN_DOOR.proximityRadius;
  type Door = { name: string; position: [number, number, number]; proximityRadius: number };
  // every other town door, so a new one cannot slip in unnoticed
  const layouts = import.meta.glob<Record<string, unknown>>('../*Layout.ts', { eager: true });
  const others: Door[] = [
    ...Object.values(layouts).flatMap((m) =>
      Object.entries(m)
        .filter(([name]) => name.endsWith('_TOWN_DOOR') && name !== 'FESTIVAL_TOWN_DOOR')
        .map(([name, d]) => ({ name, ...(d as Omit<Door, 'name'>) })),
    ),
    { name: 'farm', position: [-17.2, 0.04, -0.5], proximityRadius: 0.56 },
  ];
  const inRect = ([x, z]: Pt, [x0, x1, z0, z1]: readonly [number, number, number, number]) => x > x0 && x < x1 && z > z0 && z < z1;
  // our own no-plant rect is the one that holds the door
  const ownNoPlant = NO_PLANT_RECTS.filter((r) => inRect(door, r));
  const otherNoPlant = NO_PLANT_RECTS.filter((r) => !inRect(door, r));

  /** Walks the stops in order and checks no other portal (nor, with `avoidOwn`, this one) is entered on the way. */
  const walkTown = (stops: readonly Pt[], avoidOwn: boolean, minClear = 0.6) => {
    let at = stops[0]!;
    for (const stop of stops.slice(1)) {
      const { end, path } = walk(at, stop, TOWN_OBSTACLES, town.bounds, isWaterBlocked);
      expect(dist(end, stop), `to ${stop}`).toBeLessThan(0.1);
      expect(clearance(path, TOWN_OBSTACLES), `to ${stop}`).toBeGreaterThanOrEqual(minClear);
      for (const p of path) {
        for (const other of others) expect(dist(p, at2(other.position)), `${other.name} on the way to ${stop}`).toBeGreaterThan(other.proximityRadius);
        if (avoidOwn) expect(dist(p, door), `festival on the way to ${stop}`).toBeGreaterThan(reach);
      }
      at = end;
    }
    return at;
  };

  it('has the door and the return on open ground, off the roads, the water and every planted or paved rect', () => {
    expect(others.length).toBeGreaterThan(25);
    for (const p of [door, back]) {
      for (const o of TOWN_OBSTACLES) expect(distToBox(p[0], p[1], o), `${p} ${JSON.stringify(o)}`).toBeGreaterThanOrEqual(0.6);
      for (const [x0, x1, z0, z1] of TOWN_ROADS.roads) {
        expect(distToBox(p[0], p[1], { minX: x0, maxX: x1, minZ: z0, maxZ: z1 }), `${p}`).toBeGreaterThan(0.6);
      }
      for (const rect of otherNoPlant) expect(inRect(p, rect), `${p} ${rect}`).toBe(false);
      expect(isWaterBlocked(p[0], p[1])).toBe(false);
      for (const other of others) expect(dist(p, at2(other.position)), other.name).toBeGreaterThan(other.proximityRadius + reach);
    }
    for (const poi of POIS) expect(dist(door, [poi.x, poi.z]), poi.id).toBeGreaterThan(1);
    for (const other of others) expect(dist(door, at2(other.position)), other.name).toBeGreaterThan(1.5);
    expect(dist(back, door)).toBeGreaterThan(reach);
    // nothing grows on the gate, the door or the return
    expect(ownNoPlant).toHaveLength(1);
    expect(inRect(back, ownNoPlant[0]!)).toBe(true);
    for (const dx of [-0.5, 0.5]) expect(inRect([door[0] + dx, door[1] + FESTIVAL_TOWN_GATE_DZ], ownNoPlant[0]!)).toBe(true);
    // the gate, just north of the door, stays off the clinic and the market block
    for (const o of TOWN_OBSTACLES) expect(distToBox(door[0], door[1] + FESTIVAL_TOWN_GATE_DZ, o)).toBeGreaterThanOrEqual(0.5);
  });

  it('is reached on foot from the town spawn by the west street, 0.6 m clear and without entering another portal', () => {
    const at = walkTown([start, [-6.6, start[1]], [-6.6, door[1]], door], false);
    expect(dist(at, door)).toBeLessThan(reach);
  });

  it('is not entered by accident: out of the clinic to the fountain plaza, or up the lane to it', () => {
    walkTown([[HOSPITAL_TOWN_RETURN.x, HOSPITAL_TOWN_RETURN.z], [-1.6, -6.45]], true);
    // the lane between the market and the shops is narrow: only the portals are checked there
    walkTown([[-1.9, start[1]], [-1.9, -5.0], [-1.6, -6.45]], true, 0.3);
    walkTown([back, [-1.9, -5.0], [-1.9, start[1]]], true, 0.3);
  });
});
