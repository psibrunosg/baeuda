import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { expectedTarget, VISIT_STEPS } from '../../domain/stationVisit';
import { CITY_QUESTS } from '../../domain/inventoryAndQuests';
import { BAKERY_TOWN_DOOR, BAKERY_TOWN_RETURN } from '../bakeryLayout';
import { BARBER_TOWN_DOOR, BARBER_TOWN_RETURN } from '../barberLayout';
import { BOOKSHOP_TOWN_DOOR } from '../bookshopLayout';
import { BOUTIQUE_TOWN_DOOR } from '../boutiqueLayout';
import { CONSTRUCTION_TOWN_DOOR, CONSTRUCTION_TOWN_RETURN } from '../constructionLayout';
import { HOUSE_TOWN_DOOR } from '../familyHomeLayout';
import { PET_SHOP_TOWN_DOOR } from '../petShopLayout';
import { POST_BANK_TOWN_DOOR } from '../postBankLayout';
import { SCHOOL_TOWN_DOOR } from '../schoolLayout';
import { TECH_SHOP_TOWN_DOOR, TECH_SHOP_TOWN_RETURN } from '../techShopLayout';
import { TIRE_SHOP_TOWN_DOOR, TIRE_SHOP_TOWN_RETURN } from '../tireShopLayout';
import { CLOCK_TIME, STATION_BOARDS, STATION_GEOMETRY } from '../maps/stationProps';
import {
  STATION_EXIT,
  STATION_OBSTACLES,
  STATION_TARGETS,
  STATION_TOWN_BUILDING,
  STATION_TOWN_DOOR,
  STATION_TOWN_OBSTACLES,
  STATION_TOWN_RETURN,
  STATION_TRAIN_WAITING,
  type StationSpot,
} from '../stationLayout';
import { stationGateGeometry } from '../StationTownGate';
import { merge } from '../toyKit';
import { ACTIVE_WORLD_MAPS, lotBox, resolveObstacleCollision, WORLD_MAP_REGISTRY } from '../worldNavigation';

const config = WORLD_MAP_REGISTRY.station;
const townBounds = WORLD_MAP_REGISTRY.town.bounds;
const distance = (p: { x: number; z: number }, portal: { position: [number, number, number] }) =>
  Math.hypot(p.x - portal.position[0], p.z - portal.position[2]);
const inside = (x: number, z: number, o: { minX: number; maxX: number; minZ: number; maxZ: number }) =>
  x > o.minX && x < o.maxX && z > o.minZ && z < o.maxZ;

/** Every place a tap can land: the train has two. */
const spots: ReadonlyArray<readonly [string, StationSpot]> = [
  ...Object.entries(STATION_TARGETS),
  ['train (waiting)', STATION_TRAIN_WAITING],
];
const hitBox = ({ at, hit }: StationSpot) =>
  new THREE.Box3(
    new THREE.Vector3(at[0] - hit[0] / 2, at[1], at[2] - hit[2] / 2),
    new THREE.Vector3(at[0] + hit[0] / 2, at[1] + hit[1], at[2] + hit[2] / 2),
  );

/** Walks as WorldMapBase does (3.2 m/s, 60 fps, slide along obstacles) and returns where it ends. */
function walk(from: readonly [number, number], to: readonly [number, number], obstacles = STATION_OBSTACLES, bounds = config.bounds) {
  const { minX, maxX, minZ, maxZ } = bounds;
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
      obstacles,
    );
    if (Math.hypot(nx - x, nz - z) < s * 0.15) break;
    [x, z] = [nx, nz];
    path.push([x, z]);
  }
  return { end: [x, z] as const, path };
}

/** Mirrors CameraRig (ExperienceCanvas) for an exterior map: no HUD view offset, portrait pullback. */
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

/** The eight corners of a box, on the screen. */
const screenCorners = (camera: THREE.Camera, width: number, height: number, box: THREE.Box3) =>
  [box.min.x, box.max.x].flatMap((x) =>
    [box.min.y, box.max.y].flatMap((y) => [box.min.z, box.max.z].map((z) => toScreen(camera, width, height, new THREE.Vector3(x, y, z)))),
  );

/** True when two boxes cover a common piece of the screen (separating axis over the outlines of their corners). */
function overlapOnScreen(a: { x: number; y: number }[], b: { x: number; y: number }[]) {
  const hull = (points: { x: number; y: number }[]) => {
    const sorted = [...points].sort((p, q) => p.x - q.x || p.y - q.y);
    const cross = (o: { x: number; y: number }, p: { x: number; y: number }, q: { x: number; y: number }) =>
      (p.x - o.x) * (q.y - o.y) - (p.y - o.y) * (q.x - o.x);
    const half = (list: typeof sorted) => {
      const out: typeof sorted = [];
      for (const p of list) {
        while (out.length > 1 && cross(out[out.length - 2], out[out.length - 1], p) <= 0) out.pop();
        out.push(p);
      }
      return out.slice(0, -1);
    };
    return [...half(sorted), ...half([...sorted].reverse())];
  };
  const [ha, hb] = [hull(a), hull(b)];
  for (const poly of [ha, hb]) {
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i];
      const q = poly[(i + 1) % poly.length];
      const axis = { x: p.y - q.y, y: q.x - p.x };
      const range = (h: typeof ha) => h.map((v) => v.x * axis.x + v.y * axis.y);
      const [ra, rb] = [range(ha), range(hb)];
      if (Math.max(...ra) <= Math.min(...rb) || Math.max(...rb) <= Math.min(...ra)) return false;
    }
  }
  return true;
}

function screenRect(camera: THREE.Camera, width: number, height: number, box: THREE.Box3) {
  const corners = screenCorners(camera, width, height, box);
  const xs = corners.map((c) => c.x);
  const ys = corners.map((c) => c.y);
  return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
}

/** Bounds of a prop of the station, placed at a spot. */
const propBox = (kind: keyof typeof STATION_GEOMETRY, spot: StationSpot) => {
  const geometry = merge(STATION_GEOMETRY[kind]());
  geometry.computeBoundingBox();
  return geometry.boundingBox!.clone().translate(new THREE.Vector3(...spot.at));
};
const fitsHitBox = (spot: StationSpot, placed: THREE.Box3, what: string) =>
  // float32 vertices: a prop resting on its base may sit a hair under it
  expect(hitBox(spot).expandByScalar(1e-6).containsBox(placed), `${what} ${JSON.stringify(placed)}`).toBe(true);

describe('station town gate', () => {
  const doors = [
    CONSTRUCTION_TOWN_DOOR,
    TIRE_SHOP_TOWN_DOOR,
    TECH_SHOP_TOWN_DOOR,
    BOUTIQUE_TOWN_DOOR,
    POST_BANK_TOWN_DOOR,
    PET_SHOP_TOWN_DOOR,
    BAKERY_TOWN_DOOR,
    BARBER_TOWN_DOOR,
    BOOKSHOP_TOWN_DOOR,
    SCHOOL_TOWN_DOOR,
    HOUSE_TOWN_DOOR,
  ];

  it('is an active map whose exit and town return do not bounce through a portal', () => {
    expect(ACTIVE_WORLD_MAPS).toContain('station');
    expect(config.kind).toBe('exterior');
    expect(distance(STATION_TOWN_RETURN, STATION_TOWN_DOOR)).toBeGreaterThan(STATION_TOWN_DOOR.proximityRadius);
    for (const door of doors) {
      expect(distance(STATION_TOWN_RETURN, door)).toBeGreaterThan(door.proximityRadius);
    }
    // nor does coming back from the neighbouring doors, or from the default spawn of the station, walk into another door
    for (const back of [TECH_SHOP_TOWN_RETURN, BARBER_TOWN_RETURN, CONSTRUCTION_TOWN_RETURN, TIRE_SHOP_TOWN_RETURN, BAKERY_TOWN_RETURN]) {
      expect(distance(back, STATION_TOWN_DOOR)).toBeGreaterThan(STATION_TOWN_DOOR.proximityRadius);
    }
    for (const { npcPosition } of CITY_QUESTS) {
      if (!npcPosition) continue;
      expect(distance(npcPosition, STATION_TOWN_DOOR)).toBeGreaterThan(1);
      expect(Math.hypot(npcPosition.x - STATION_TOWN_RETURN.x, npcPosition.z - STATION_TOWN_RETURN.z)).toBeGreaterThan(1);
    }
  });

  it('puts the door in the north-east corner, off the streets, the river and the neighbours', () => {
    const [x, , z] = STATION_TOWN_DOOR.position;
    const r = STATION_TOWN_DOOR.radius;
    const [building] = STATION_TOWN_OBSTACLES;
    expect(x + r).toBeLessThan(townBounds.maxX);
    expect(z - r).toBeGreaterThan(townBounds.minZ);
    expect(z + r).toBeLessThan(-1.5); // Main Avenue (z -0.5, 2 wide) and its sidewalk
    expect(STATION_TOWN_RETURN.z).toBeLessThan(-1.5);
    expect(building.minX).toBeGreaterThan(11.75); // East River
    // the lots of the barber and the tech shop (NeighborhoodMap OBSTACLE_AABBS), the park lake, the forest trees
    for (const lot of [lotBox(13.5, -3.5, 1.4, 1.05), lotBox(16.6, -3.5, 1.4, 1.05), lotBox(4.2, -8.2, 2.9, 1.9)]) {
      expect(building.maxX <= lot.minX || building.minX >= lot.maxX || building.maxZ <= lot.minZ || building.minZ >= lot.maxZ).toBe(true);
      expect(inside(x, z, lot) || inside(STATION_TOWN_RETURN.x, STATION_TOWN_RETURN.z, lot)).toBe(false);
    }
    expect(building.minZ - -11.2).toBeGreaterThan(1.5); // trees at z -12.6 and -11.2
    // the door ring and the return stay in front of the building, outside it
    expect(z - r).toBeGreaterThan(building.maxZ);
    expect(inside(STATION_TOWN_RETURN.x, STATION_TOWN_RETURN.z, building)).toBe(false);
    expect(STATION_TOWN_DOOR.position[0]).toBeGreaterThan(building.minX);
    expect(STATION_TOWN_DOOR.position[0]).toBeLessThan(building.maxX);
  });

  it('draws the building inside its lot, with its steps short of the door ring', () => {
    const [building] = STATION_TOWN_OBSTACLES;
    const [cx, cz] = STATION_TOWN_BUILDING;
    for (const part of Object.values(stationGateGeometry())) {
      part.computeBoundingBox();
      const { min, max } = part.boundingBox!;
      expect(cx + min.x).toBeGreaterThanOrEqual(building.minX - 1e-6);
      expect(cx + max.x).toBeLessThanOrEqual(building.maxX + 1e-6);
      expect(cz + min.z).toBeGreaterThanOrEqual(building.minZ - 1e-6);
      expect(cz + max.z).toBeLessThan(STATION_TOWN_DOOR.position[2] - STATION_TOWN_DOOR.radius);
    }
  });

  it('can be reached on foot from the barber, through the gap between the two shops', () => {
    const lots = [lotBox(13.5, -3.5, 1.4, 1.05), lotBox(16.6, -3.5, 1.4, 1.05), ...STATION_TOWN_OBSTACLES];
    expect(lotBox(16.6, -3.5, 1.4, 1.05).minX - lotBox(13.5, -3.5, 1.4, 1.05).maxX).toBeGreaterThan(0.2);
    // two straight walks: up the gap, then to the door (one straight line would slide away along the tech shop)
    const gap = lotBox(13.5, -3.5, 1.4, 1.05).maxX + 0.15;
    const up = walk([BARBER_TOWN_RETURN.x, BARBER_TOWN_RETURN.z], [gap, -5.2], lots, townBounds);
    const door = walk(up.end, [STATION_TOWN_DOOR.position[0], STATION_TOWN_DOOR.position[2]], lots, townBounds);
    expect(Math.hypot(up.end[0] - gap, up.end[1] + 5.2)).toBeLessThan(0.1);
    expect(Math.hypot(door.end[0] - STATION_TOWN_DOOR.position[0], door.end[1] - STATION_TOWN_DOOR.position[2])).toBeLessThan(0.1);
  });
});

describe('station map', () => {
  it('spawns west, outside the exit and the furniture, with the exit on the west edge', () => {
    const { x, z } = config.defaultSpawn;
    expect(x).toBeLessThan(STATION_TARGETS.stationmaster.at[0]);
    expect(distance(config.defaultSpawn, STATION_EXIT)).toBeGreaterThan(STATION_EXIT.proximityRadius);
    expect(STATION_EXIT.position[0]).toBeLessThan(x);
    expect(STATION_EXIT.position[0]).toBeGreaterThan(config.bounds.minX);
    expect(STATION_EXIT.proximityRadius).toBeLessThanOrEqual(0.5);
    for (const o of STATION_OBSTACLES) expect(inside(x, z, o)).toBe(false);
    // nothing else in the map sends the avatar back to town
    for (const [id, { stand }] of spots) {
      expect(Math.hypot(stand[0] - STATION_EXIT.position[0], stand[1] - STATION_EXIT.position[2]), id).toBeGreaterThan(STATION_EXIT.proximityRadius);
    }
    // the town return is a pose of the town, not the station
    expect(STATION_TOWN_RETURN.x).toBeGreaterThan(config.bounds.maxX);
  });

  it('builds every merged geometry', () => {
    for (const [kind, parts] of Object.entries(STATION_GEOMETRY)) {
      expect(merge(parts()).getAttribute('position').count, kind).toBeGreaterThan(0);
    }
  });

  it('puts the stops in the order of the visit, west to east, around x -7 to 5', () => {
    const xs = VISIT_STEPS.map(({ target }) => STATION_TARGETS[target].at[0]);
    expect([...xs].sort((a, b) => a - b)).toEqual(xs);
    for (const [id, { at }] of Object.entries(STATION_TARGETS)) {
      expect(at[0], id).toBeGreaterThanOrEqual(-7.4);
      expect(at[0], id).toBeLessThanOrEqual(5.8);
    }
    expect(STATION_TRAIN_WAITING.at[0]).toBeGreaterThan(STATION_TARGETS.train.at[0] + 3);
    expect(STATION_TRAIN_WAITING.at[0]).toBeLessThan(config.bounds.maxX + 1); // its middle is a step beyond the bounds
  });

  it('keeps every stand free, and every target reachable by walking from the spawn and from each other', () => {
    const from = config.defaultSpawn;
    const places = [...spots.map(([id, s]) => [id, s.stand] as const), ['spawn', [from.x, from.z]] as const];
    for (const [id, [x, z]] of places) {
      for (const o of STATION_OBSTACLES) expect(inside(x, z, o), id).toBe(false);
    }
    for (const [fromId, a] of places) {
      for (const [toId, b] of places) {
        const { end, path } = walk(a, b);
        expect(Math.hypot(end[0] - b[0], end[1] - b[1]), `${fromId} -> ${toId}`).toBeLessThan(0.1);
        // and never through the way out
        for (const [x, z] of path) expect(Math.hypot(x - STATION_EXIT.position[0], z - STATION_EXIT.position[2])).toBeGreaterThan(STATION_EXIT.proximityRadius);
      }
    }
  });

  it('shows the timetable the stationmaster talks about, and the clock at five to nine', () => {
    expect(STATION_BOARDS.departures.rows[0]).toEqual({ time: '09:00', platform: 2, status: 'ON TIME' });
    expect(STATION_BOARDS.arrivals.rows[0]).toEqual({ time: '08:45', platform: 1, status: 'LATE' });
    expect(STATION_BOARDS.departures.rows.length).toBeLessThanOrEqual(3);
    expect(STATION_BOARDS.arrivals.rows.length).toBeLessThanOrEqual(3);
    expect(CLOCK_TIME).toEqual({ hour: 8, minute: 55 });
  });

  it('keeps props and their moving parts inside their own hit box', () => {
    const t = STATION_TARGETS;
    fitsHitBox(t.tickets, propBox('booth', t.tickets), 'booth');
    fitsHitBox(t.tickets, propBox('ticket', t.tickets), 'ticket');
    fitsHitBox(t.suitcase, propBox('suitcase', t.suitcase), 'suitcase');
    fitsHitBox(t.departures, propBox('board', t.departures), 'departures board');
    fitsHitBox(t.arrivals, propBox('board', t.arrivals), 'arrivals board');
    fitsHitBox(t.clock, propBox('clock', t.clock), 'clock');
    for (const id of ['platform1', 'platform2'] as const) fitsHitBox(t[id], propBox('plate', t[id]), id);
    fitsHitBox(t.bench, propBox('bench', t.bench), 'bench');
    // the train in both places, and sliding between them
    for (const spot of [t.train, STATION_TRAIN_WAITING]) fitsHitBox(spot, propBox('train', spot), 'train');
  });

  it('rests the train on the rails and stops it at platform two, beside its sign', () => {
    const train = propBox('train', { ...STATION_TARGETS.train, at: [0, 0, 0] });
    expect(train.min.y).toBeCloseTo(0.07, 2); // rail top
    const sign = STATION_TARGETS.platform2.at[0];
    expect(STATION_TARGETS.train.at[0] - STATION_TARGETS.train.hit[0] / 2).toBeGreaterThan(sign);
    expect(STATION_TARGETS.train.at[0] - STATION_TARGETS.train.hit[0] / 2 - sign).toBeLessThan(1.5);
    // behind the platform edge, on the track
    expect(STATION_TARGETS.train.at[2] + STATION_TARGETS.train.hit[2] / 2).toBeLessThan(-3.6);
  });

  it.each([
    // width, height, top bars, bottom guidance pill and buttons
    [375, 812, 200, 190],
    [1366, 768, 100, 130],
  ])('keeps every tap target big, on screen and unobstructed at %ix%i', (width, height, top, bottom) => {
    const material = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
    const scenery = new THREE.Mesh(merge(STATION_GEOMETRY.scenery()), material);
    const arch = new THREE.Mesh(merge(STATION_GEOMETRY.arch()), material);
    arch.position.set(0, 0, -6.2);
    arch.updateMatrixWorld();

    for (const [id, spot] of spots) {
      const camera = cameraAt(spot.stand[0], spot.stand[1], width, height);
      const rect = screenRect(camera, width, height, hitBox(spot));
      expect(rect.x0, id).toBeGreaterThan(0);
      expect(rect.x1, id).toBeLessThan(width);
      expect(rect.y0, id).toBeGreaterThan(top);
      expect(rect.y1, id).toBeLessThan(height - bottom);
      expect(rect.x1 - rect.x0, id).toBeGreaterThanOrEqual(44);
      expect(rect.y1 - rect.y0, id).toBeGreaterThanOrEqual(30);

      // The hint arrow stays below the top bars (HintMarker: base at hit + 0.22, bob 0.06, half height 0.12).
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
          expect(ray.intersectObjects([scenery, arch]), `${id} at ${dx},${dy}`).toHaveLength(0);
        }
      }
    }

    // Seen from anywhere the avatar can stand to tap, no two hit boxes share a place on the screen.
    const viewpoints = [[config.defaultSpawn.x, config.defaultSpawn.z], ...spots.map(([, s]) => s.stand)];
    for (const [cx, cz] of viewpoints) {
      const camera = cameraAt(cx, cz, width, height);
      const rects = spots.map(([id, s]) => [id, screenRect(camera, width, height, hitBox(s)), screenCorners(camera, width, height, hitBox(s))] as const);
      for (const [i, [a, ra, ca]] of rects.entries()) {
        for (const [b, rb, cb] of rects.slice(i + 1)) {
          // the train waits where it is not, and the two spots of one train never exist together
          if (a.startsWith('train') && b.startsWith('train')) continue;
          // only partly on screen from here: the edge of the picture, not a place to tap
          const seen = (r: typeof ra) => r.x0 > 0 && r.x1 < width && r.y1 > 0 && r.y0 < height;
          if (!seen(ra) || !seen(rb)) continue;
          expect(overlapOnScreen(ca, cb), `${a}/${b} from ${cx},${cz}`).toBe(false);
        }
      }
    }

    // From the spawn the learner sees the way out, the stationmaster and the first stop.
    const spawnCamera = cameraAt(config.defaultSpawn.x, config.defaultSpawn.z, width, height);
    const [ex, ey, ez] = STATION_EXIT.position;
    for (const [dx, dz] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      const p = toScreen(spawnCamera, width, height, new THREE.Vector3(ex + dx * STATION_EXIT.radius, ey, ez + dz * STATION_EXIT.radius));
      expect(p.x).toBeGreaterThan(0);
      expect(p.x).toBeLessThan(width);
      expect(p.y).toBeGreaterThan(top);
      expect(p.y).toBeLessThan(height - bottom);
    }
    for (const id of ['stationmaster', 'tickets'] as const) {
      const rect = screenRect(spawnCamera, width, height, hitBox(STATION_TARGETS[id]));
      expect(rect.x1, id).toBeLessThan(width);
      expect(rect.y0, id).toBeGreaterThan(top);
    }

    // After each tap the avatar is at that stop, and the next one is already in view.
    VISIT_STEPS.forEach(({ target }, i) => {
      const from = i === 0 ? ([config.defaultSpawn.x, config.defaultSpawn.z] as const) : STATION_TARGETS[VISIT_STEPS[i - 1].target].stand;
      const camera = cameraAt(from[0], from[1], width, height);
      const centre = hitBox(STATION_TARGETS[target]).getCenter(new THREE.Vector3());
      const p = toScreen(camera, width, height, centre);
      expect(p.x, `${target} after step ${i}`).toBeGreaterThan(0);
      expect(p.x, `${target} after step ${i}`).toBeLessThan(width);
      expect(p.y, `${target} after step ${i}`).toBeGreaterThan(top);
      expect(p.y, `${target} after step ${i}`).toBeLessThan(height - bottom);
    });
    expect(expectedTarget({ step: VISIT_STEPS.length })).toBeNull();
  });
});
