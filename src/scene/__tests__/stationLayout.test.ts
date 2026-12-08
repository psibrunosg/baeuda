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
  STATION_AIRPORT_DOOR,
  STATION_AIRPORT_RETURN,
  STATION_CONCOURSE_TARGETS,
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

/** The east of the town (NeighborhoodMap OBSTACLE_AABBS) and the gatehouse wings. */
const TOWN_LOTS = [
  lotBox(13.5, -3.5, 1.4, 1.05), // barber
  lotBox(16.6, -3.5, 1.4, 1.05), // tech
  lotBox(13.5, 3.4, 1.4, 1.05), // tire shop
  lotBox(16.6, 3.4, 1.4, 1.05), // construction
  lotBox(4.2, -8.2, 2.9, 1.9), // park lake
];
const TOWN_OBSTACLES = [...TOWN_LOTS, ...STATION_TOWN_OBSTACLES];
/** East River (open on the two bridges) and the south sea, as NeighborhoodMap isWaterBlocked has them. */
const isTownWater = (x: number, z: number) =>
  (x > 9.45 && x < 11.75 && z > -8.5 && !(z >= -1.4 && z <= 0.4) && !(z >= 5.6 && z <= 7.4)) || z > 12.2;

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
function walk(
  from: readonly [number, number],
  to: readonly [number, number],
  obstacles = STATION_OBSTACLES,
  bounds = config.bounds,
  blocker?: (x: number, z: number) => boolean,
) {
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
      blocker,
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

  it('puts the door south of Avenida Sul, east of the river, clear of the streets and the neighbours', () => {
    const [x, , z] = STATION_TOWN_DOOR.position;
    const r = STATION_TOWN_DOOR.radius;
    const [west, east] = STATION_TOWN_OBSTACLES;
    expect(x - r).toBeGreaterThan(11.75); // East River
    expect(west.minX).toBeGreaterThan(11.75);
    expect(east.maxX).toBeLessThan(townBounds.maxX);
    expect(west.minZ).toBeGreaterThan(7.5); // Avenida Sul (z 6.5, 2 wide)
    expect(STATION_TOWN_RETURN.z).toBeLessThan(12.2); // the sea
    expect(z + r).toBeLessThan(12.2);
    for (const lot of TOWN_LOTS) {
      for (const wing of STATION_TOWN_OBSTACLES) {
        expect(wing.maxX <= lot.minX || wing.minX >= lot.maxX || wing.maxZ <= lot.minZ || wing.minZ >= lot.maxZ).toBe(true);
      }
      expect(inside(x, z, lot) || inside(STATION_TOWN_RETURN.x, STATION_TOWN_RETURN.z, lot)).toBe(false);
    }
    // the ring and the return stay in front of the building, out of both wings
    expect(z - r).toBeGreaterThan(west.maxZ);
    for (const wing of STATION_TOWN_OBSTACLES) {
      expect(inside(STATION_TOWN_RETURN.x, STATION_TOWN_RETURN.z, wing)).toBe(false);
      expect(inside(x, z, wing)).toBe(false);
    }
  });

  it('draws the gatehouse inside its footprint, short of the door ring, with a passage 1 m wide', () => {
    const [west, east] = STATION_TOWN_OBSTACLES;
    const [cx, cz] = STATION_TOWN_BUILDING;
    expect(east.minX - west.maxX).toBeGreaterThanOrEqual(1);
    expect(STATION_TOWN_DOOR.position[0]).toBeGreaterThan(west.maxX);
    expect(STATION_TOWN_DOOR.position[0]).toBeLessThan(east.minX);
    for (const part of Object.values(stationGateGeometry())) {
      part.computeBoundingBox();
      const { min, max } = part.boundingBox!;
      expect(cx + min.x).toBeGreaterThanOrEqual(west.minX - 1e-6);
      expect(cx + max.x).toBeLessThanOrEqual(east.maxX + 1e-6);
      expect(cz + min.z).toBeGreaterThanOrEqual(west.minZ - 1e-6);
      expect(cz + max.z).toBeLessThan(STATION_TOWN_DOOR.position[2] - STATION_TOWN_DOOR.radius);
    }
  });

  const [doorX, , doorZ] = STATION_TOWN_DOOR.position;
  const arrived = (end: readonly [number, number]) => Math.hypot(end[0] - doorX, end[1] - doorZ) < STATION_TOWN_DOOR.proximityRadius;

  it('is one straight tap away from the common starting points of the east side', () => {
    const starts: Record<string, readonly [number, number]> = {
      'east end of bridge 2': [11.9, 6.5],
      'tire shop return': [TIRE_SHOP_TOWN_RETURN.x, TIRE_SHOP_TOWN_RETURN.z],
      'construction return': [CONSTRUCTION_TOWN_RETURN.x, CONSTRUCTION_TOWN_RETURN.z],
      'Avenida Sul, west': [12.5, 6.5],
      'Avenida Sul, above the passage': [14.6, 6.5],
      'Avenida Sul, above the east wing': [15.6, 6.5],
      'Avenida Sul, east end': [17.5, 6.5],
    };
    for (const [name, from] of Object.entries(starts)) {
      expect(arrived(walk(from, [doorX, doorZ], TOWN_OBSTACLES, townBounds, isTownWater).end), name).toBe(true);
    }
  });

  it('is reached from the town spawn along the streets: avenue, riverside street, bridge 2, then the door', () => {
    // The east district north of Avenida Sul is a dead end (0.3 m gaps between the shops), so the way is round by bridge 2.
    const spawn = WORLD_MAP_REGISTRY.town.defaultSpawn;
    let at: readonly [number, number] = [spawn.x, spawn.z];
    for (const stop of [[7.4, -0.5], [7.4, 6.5], [12.0, 6.5], [doorX, doorZ]] as const) {
      at = walk(at, stop, TOWN_OBSTACLES, townBounds, isTownWater).end;
      expect(Math.hypot(at[0] - stop[0], at[1] - stop[1])).toBeLessThan(0.1);
    }
  });

  it('can be walked to with the keys: straight down the passage, or round either wing', () => {
    // straight south from above the passage
    expect(walk([doorX, 6.5], [doorX, 12.0], TOWN_OBSTACLES, townBounds, isTownWater).end[1]).toBeGreaterThan(doorZ);
    // west of the building: south, then east to the ring
    const [west, east] = STATION_TOWN_OBSTACLES;
    const down = walk([west.minX - 0.5, 6.5], [west.minX - 0.5, doorZ], TOWN_OBSTACLES, townBounds, isTownWater);
    expect(arrived(walk(down.end, [doorX, doorZ], TOWN_OBSTACLES, townBounds, isTownWater).end)).toBe(true);
    // east of the building
    const downEast = walk([east.maxX + 0.5, 6.5], [east.maxX + 0.5, doorZ], TOWN_OBSTACLES, townBounds, isTownWater);
    expect(arrived(walk(downEast.end, [doorX, doorZ], TOWN_OBSTACLES, townBounds, isTownWater).end)).toBe(true);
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

describe('station airport portal', () => {
  const door = STATION_AIRPORT_DOOR;
  const to = [door.position[0], door.position[2]] as const;
  const spawn = [config.defaultSpawn.x, config.defaultSpawn.z] as const;
  const gap = (x: number, z: number, o: { minX: number; maxX: number; minZ: number; maxZ: number }) =>
    Math.hypot(Math.max(o.minX - x, 0, x - o.maxX), Math.max(o.minZ - z, 0, z - o.maxZ));
  const clearance = (path: readonly (readonly [number, number])[]) =>
    Math.min(...path.flatMap(([x, z]) => STATION_OBSTACLES.map((o) => gap(x, z, o))));
  const arrived = (end: readonly [number, number]) => Math.hypot(end[0] - to[0], end[1] - to[1]) < door.proximityRadius;
  const ret = [STATION_AIRPORT_RETURN.x, STATION_AIRPORT_RETURN.z] as const;

  it('is open ground inside the bounds, clear of every stand and of the way out', () => {
    expect(door.position[0] + door.radius).toBeLessThan(config.bounds.maxX);
    expect(door.position[2] + door.radius).toBeLessThan(config.bounds.maxZ);
    expect(door.proximityRadius).toBeLessThanOrEqual(0.5);
    for (const o of STATION_OBSTACLES) expect(gap(to[0], to[1], o)).toBeGreaterThanOrEqual(0.6);
    for (const [id, { stand }] of spots) {
      expect(Math.hypot(stand[0] - to[0], stand[1] - to[1]), id).toBeGreaterThan(1.5);
    }
    expect(Math.hypot(spawn[0] - to[0], spawn[1] - to[1])).toBeGreaterThan(door.proximityRadius);
  });

  it('is one straight tap or a few keys from the spawn, 0.6 m clear of the furniture', () => {
    const tapped = walk(spawn, to);
    expect(arrived(tapped.end)).toBe(true);
    expect(clearance(tapped.path), 'tap').toBeGreaterThanOrEqual(0.6);
    const along = walk(spawn, [to[0], spawn[1]]);
    const keyed = walk(along.end, to);
    expect(arrived(keyed.end)).toBe(true);
    expect(clearance([...along.path, ...keyed.path]), 'keys').toBeGreaterThanOrEqual(0.6);
  });

  it('is not crossed on the way between stands, nor on the way out', () => {
    const places = [...spots.map(([, s]) => s.stand), [...spawn] as [number, number]];
    for (const a of places) {
      for (const b of places) {
        for (const [x, z] of walk(a, b).path) expect(Math.hypot(x - to[0], z - to[1])).toBeGreaterThan(door.proximityRadius);
      }
      expect(arrived(walk(a, [STATION_EXIT.position[0], STATION_EXIT.position[2]]).end)).toBe(false);
    }
  });

  it('has a free arrival point out of reach of the portal, walkable to the stands', () => {
    expect(Math.hypot(ret[0] - to[0], ret[1] - to[1])).toBeGreaterThan(door.proximityRadius);
    for (const o of STATION_OBSTACLES) expect(gap(ret[0], ret[1], o)).toBeGreaterThanOrEqual(0.6);
    expect(distance(STATION_AIRPORT_RETURN, STATION_EXIT)).toBeGreaterThan(STATION_EXIT.proximityRadius);
    for (const [id, { stand }] of spots) {
      const { end, path } = walk(ret, stand);
      expect(Math.hypot(end[0] - stand[0], end[1] - stand[1]), id).toBeLessThan(0.1);
      // the plate stands (z -1.15) were already 0.5 m from the boards: only the way there is checked
      if (!id.startsWith('platform')) expect(clearance(path), id).toBeGreaterThanOrEqual(0.6);
    }
  });

  it.each([
    [375, 812, 200, 190],
    [1366, 768, 100, 130],
  ])('shows the portal on screen from the arrival point, away from the targets, at %ix%i', (width, height, top, bottom) => {
    const camera = cameraAt(ret[0], ret[1], width, height);
    const [px, py, pz] = door.position;
    const ring = [[-1, 0], [1, 0], [0, -1], [0, 1]].map(([dx, dz]) =>
      toScreen(camera, width, height, new THREE.Vector3(px + dx * door.radius, py, pz + dz * door.radius)),
    );
    for (const p of ring) {
      expect(p.x).toBeGreaterThan(0);
      expect(p.x).toBeLessThan(width);
      expect(p.y).toBeGreaterThan(top);
      expect(p.y).toBeLessThan(height - bottom);
    }
    const ringBox = new THREE.Box3(
      new THREE.Vector3(px - door.radius, py, pz - door.radius),
      new THREE.Vector3(px + door.radius, py + 0.1, pz + door.radius),
    );
    for (const [id, spot] of spots) {
      expect(overlapOnScreen(screenCorners(camera, width, height, ringBox), screenCorners(camera, width, height, hitBox(spot))), id).toBe(false);
    }
  });
});

describe('station concourse amenities', () => {
  const concourseSpots: ReadonlyArray<readonly [string, StationSpot]> = Object.entries(STATION_CONCOURSE_TARGETS);
  const allSpots: ReadonlyArray<readonly [string, StationSpot]> = [...spots, ...concourseSpots];

  it('fits every new interactive prop inside its hit box', () => {
    const c = STATION_CONCOURSE_TARGETS;
    fitsHitBox(c.turnstile, propBox('turnstile', c.turnstile), 'turnstile');
    fitsHitBox(c.kiosk, propBox('kiosk', c.kiosk), 'kiosk');
    fitsHitBox(c.locker, propBox('locker', c.locker), 'locker');
    fitsHitBox(c.trolley, propBox('trolley', c.trolley), 'trolley');
    fitsHitBox(c.map, propBox('railMap', c.map), 'railMap');
    fitsHitBox(c.vending, propBox('vending', c.vending), 'vending');
    fitsHitBox(c.newsstand, propBox('newsstand', c.newsstand), 'newsstand');
    fitsHitBox(c.cafe_cart, propBox('cafeCart', c.cafe_cart), 'cafeCart');
    fitsHitBox(c.cafe_cart, propBox('cafeCup', c.cafe_cart), 'cafeCup');
  });

  it('keeps every concourse stand walkable from spawn, airport return, and each other without hitting portals', () => {
    const spawn = [config.defaultSpawn.x, config.defaultSpawn.z] as const;
    const ret = [STATION_AIRPORT_RETURN.x, STATION_AIRPORT_RETURN.z] as const;
    const places = [
      ...concourseSpots.map(([id, s]) => [id, s.stand] as const),
      ['spawn', spawn] as const,
      ['airport_return', ret] as const,
    ];
    for (const [id, [x, z]] of concourseSpots.map(([k, s]) => [k, s.stand] as const)) {
      for (const o of STATION_OBSTACLES) expect(inside(x, z, o), id).toBe(false);
    }
    for (const [fromId, a] of places) {
      for (const [toId, b] of concourseSpots.map(([k, s]) => [k, s.stand] as const)) {
        const { end, path } = walk(a, b);
        expect(Math.hypot(end[0] - b[0], end[1] - b[1]), `${fromId} -> ${toId}`).toBeLessThan(0.1);
        for (const [x, z] of path) {
          expect(Math.hypot(x - STATION_EXIT.position[0], z - STATION_EXIT.position[2])).toBeGreaterThan(STATION_EXIT.proximityRadius);
          expect(Math.hypot(x - STATION_AIRPORT_DOOR.position[0], z - STATION_AIRPORT_DOOR.position[2])).toBeGreaterThan(
            STATION_AIRPORT_DOOR.proximityRadius,
          );
        }
      }
    }
  });

  it.each([
    [375, 812, 200, 190],
    [1366, 768, 100, 130],
  ])('keeps all 19 targets framed, unobstructed and non-overlapping on screen at %ix%i', (width, height, top, bottom) => {
    const material = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
    const scenery = new THREE.Mesh(merge(STATION_GEOMETRY.scenery()), material);
    const arch = new THREE.Mesh(merge(STATION_GEOMETRY.arch()), material);
    arch.position.set(0, 0, -6.2);
    arch.updateMatrixWorld();

    for (const [id, spot] of concourseSpots) {
      const camera = cameraAt(spot.stand[0], spot.stand[1], width, height);
      const rect = screenRect(camera, width, height, hitBox(spot));
      expect(rect.x0, id).toBeGreaterThan(0);
      expect(rect.x1, id).toBeLessThan(width);
      expect(rect.y0, id).toBeGreaterThan(top);
      expect(rect.y1, id).toBeLessThan(height - bottom);
      expect(rect.x1 - rect.x0, id).toBeGreaterThanOrEqual(44);
      expect(rect.y1 - rect.y0, id).toBeGreaterThanOrEqual(30);

      const { at, hit } = spot;
      expect(toScreen(camera, width, height, new THREE.Vector3(at[0], at[1] + hit[1] + 0.4, at[2])).y, id).toBeGreaterThan(top);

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

    const viewpoints = [[config.defaultSpawn.x, config.defaultSpawn.z], ...allSpots.map(([, s]) => s.stand)];
    for (const [cx, cz] of viewpoints) {
      const camera = cameraAt(cx, cz, width, height);
      const rects = allSpots.map(([id, s]) => [id, screenRect(camera, width, height, hitBox(s)), screenCorners(camera, width, height, hitBox(s))] as const);
      for (const [i, [a, ra, ca]] of rects.entries()) {
        for (const [b, rb, cb] of rects.slice(i + 1)) {
          if (a.startsWith('train') && b.startsWith('train')) continue;
          const seen = (r: typeof ra) => r.x0 > 0 && r.x1 < width && r.y1 > 0 && r.y0 < height;
          if (!seen(ra) || !seen(rb)) continue;
          expect(overlapOnScreen(ca, cb), `${a}/${b} from ${cx},${cz}`).toBe(false);
        }
      }
    }
  });
});
