import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { CivicTarget } from '../../domain/civicStationVisit';
import { civicFacadeGeometry } from '../CivicStationFacade';
import {
  CIVIC_EXIT,
  CIVIC_OBSTACLES,
  CIVIC_TARGETS,
  CIVIC_TOWN_BUILDING,
  CIVIC_TOWN_DOOR,
  CIVIC_TOWN_OBSTACLES,
  CIVIC_TOWN_RETURN,
} from '../civicStationLayout';
import { NO_PLANT_RECTS } from '../cityLifeLogic';
import {
  ARROW,
  ARROW_YAW,
  BEACON,
  BEACON_COLORS,
  BEACON_GLOW,
  CIVIC_GEOMETRY,
  CONE,
  PIN,
  RADIO_LED,
} from '../maps/civicStationProps';
import { POIS, TOWN_ROADS } from '../npcTown';
import { merge } from '../toyKit';
import { isWaterBlocked, TOWN_OBSTACLES } from '../townObstacles';
import { ACTIVE_WORLD_MAPS, WORLD_MAP_REGISTRY, type Aabb } from '../worldNavigation';

const config = WORLD_MAP_REGISTRY.civic_station;
const distance = (p: { x: number; z: number }, portal: { position: readonly number[] }) =>
  Math.hypot(p.x - portal.position[0], p.z - portal.position[2]);
const apart = (a: Aabb, b: Aabb) => a.maxX <= b.minX || a.minX >= b.maxX || a.maxZ <= b.minZ || a.minZ >= b.maxZ;
const rect = ([minX, maxX, minZ, maxZ]: readonly number[]): Aabb => ({ minX, maxX, minZ, maxZ });
const inside = (x: number, z: number, o: Aabb) => x > o.minX && x < o.maxX && z > o.minZ && z < o.maxZ;

const targets = Object.keys(CIVIC_TARGETS) as CivicTarget[];
const hitBox = (id: CivicTarget) => {
  const { at, hit } = CIVIC_TARGETS[id];
  return new THREE.Box3(
    new THREE.Vector3(at[0] - hit[0] / 2, at[1], at[2] - hit[2] / 2),
    new THREE.Vector3(at[0] + hit[0] / 2, at[1] + hit[1], at[2] + hit[2] / 2),
  );
};

/** Bounds of a prop after an optional pose, in the pose's coordinates. */
const bounds = (kind: keyof typeof CIVIC_GEOMETRY, pose = new THREE.Matrix4()) => {
  const geometry = merge(CIVIC_GEOMETRY[kind]()).applyMatrix4(pose);
  geometry.computeBoundingBox();
  return geometry.boundingBox!;
};
const move = (x: number, y: number, z: number) => new THREE.Matrix4().makeTranslation(x, y, z);
const sphere = ([x, y, z]: readonly number[], r: number) =>
  new THREE.Box3(new THREE.Vector3(x - r, y - r, z - r), new THREE.Vector3(x + r, y + r, z + r));

/** Mirrors CameraRig (ExperienceCanvas) with the avatar at the spawn, as in the City Services test. */
function spawnCamera(width: number, height: number) {
  const aspect = width / height;
  const fov = aspect < 1 ? Math.min(42, Math.round(27 / Math.pow(aspect, 0.45))) : 27;
  const k = aspect < 1 ? 1 + (1 - aspect) * (config.portraitPullback ?? 0) : 1;
  const camera = new THREE.PerspectiveCamera(fov, aspect, 0.1, 200);
  camera.setViewOffset(width, height, (width - width * 1.2) / 2, height * -0.02, width * 1.2, height * 1.2);
  const { defaultSpawn: p, cameraOffset: o, cameraTargetOffset: t } = config;
  camera.position.set(p.x + o[0] * k, o[1] * k, p.z + o[2] * k);
  camera.lookAt(p.x + t[0], t[1], p.z + t[2]);
  camera.updateMatrixWorld();
  return camera;
}

describe('fire & police station interior layout', () => {
  it('is an active map whose spawn does not bounce through the exit', () => {
    expect(ACTIVE_WORLD_MAPS).toContain('civic_station');
    expect(distance(config.defaultSpawn, CIVIC_EXIT)).toBeGreaterThan(CIVIC_EXIT.proximityRadius);
  });

  it('spawns outside the furniture and keeps every target off the way to the exit', () => {
    const { x, z } = config.defaultSpawn;
    for (const o of CIVIC_OBSTACLES) expect(inside(x, z, o)).toBe(false);
    const way = new THREE.Box3(
      new THREE.Vector3(-CIVIC_EXIT.radius, 0, z - 0.4),
      new THREE.Vector3(CIVIC_EXIT.radius, 2, CIVIC_EXIT.position[2] + CIVIC_EXIT.radius),
    );
    for (const id of targets) expect(hitBox(id).intersectsBox(way), id).toBe(false);
    for (const o of CIVIC_OBSTACLES) {
      expect(o.minX < way.max.x && o.maxX > way.min.x && o.minZ < way.max.z && o.maxZ > way.min.z).toBe(false);
    }
  });

  it('keeps props and their moving parts inside their own hit box', () => {
    const within = (id: CivicTarget, local: THREE.Box3) => {
      const world = local.clone().translate(new THREE.Vector3(...CIVIC_TARGETS[id].at));
      // float32 vertices: a prop resting on its base may sit a hair under it
      expect(hitBox(id).expandByScalar(1e-6).containsBox(world), `${id} ${JSON.stringify(world)}`).toBe(true);
    };
    within('backpack', bounds('backpack'));
    within('backpack', bounds('backpack', move(0, 0.1, 0)));
    within('umbrella', bounds('umbrella'));
    within('address', bounds('mapBoard'));
    within('address', bounds('pin', move(PIN.x, PIN.y, -0.015)));
    for (const dir of Object.keys(ARROW_YAW) as (keyof typeof ARROW_YAW)[]) {
      const pose = move(0, ARROW.y, 0)
        .multiply(new THREE.Matrix4().makeRotationX(ARROW.tilt))
        .multiply(new THREE.Matrix4().makeRotationY(ARROW_YAW[dir]));
      within(dir, bounds('arrow', pose));
    }
    within('hydrant', bounds('hydrant'));
    within('hydrant', bounds('spray'));
    within('cone', bounds('roadPlate'));
    for (const x of [CONE.from, CONE.to]) within('cone', bounds('cone', move(x, 0.02, 0)));
    within('radio', bounds('radio'));
    within('radio', sphere(RADIO_LED, 0.018));
    within('truck', bounds('truck'));
    for (const dx of [-BEACON.dx, BEACON.dx]) within('truck', sphere([dx, BEACON.y, BEACON.z], BEACON.r));
  });

  it('points each arrow its own way', () => {
    const tip = (dir: keyof typeof ARROW_YAW) => {
      const box = bounds('arrow', new THREE.Matrix4().makeRotationY(ARROW_YAW[dir]));
      return box.getCenter(new THREE.Vector3());
    };
    expect(tip('left').x).toBeLessThan(-0.005);
    expect(tip('right').x).toBeGreaterThan(0.005);
    expect(tip('straight').z).toBeLessThan(-0.005);
  });

  it('lights both truck beacons above the Bloom threshold', () => {
    for (const color of BEACON_COLORS) {
      const c = new THREE.Color(color);
      expect((0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b) * BEACON_GLOW, color).toBeGreaterThan(1.08);
    }
  });

  it.each([
    // width, height, top bars, bottom guidance pill and buttons
    [375, 812, 150, 190],
    [1366, 768, 100, 130],
  ])('keeps every tap target big, on screen and unobstructed at %ix%i', (width, height, top, bottom) => {
    const camera = spawnCamera(width, height);
    const toScreen = (v: THREE.Vector3) => {
      const n = v.clone().project(camera);
      return { x: ((n.x + 1) / 2) * width, y: ((1 - n.y) / 2) * height };
    };
    const furniture = new THREE.Mesh(merge(CIVIC_GEOMETRY.furniture()), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));

    for (const id of targets) {
      const box = hitBox(id);
      const corners = [box.min.x, box.max.x].flatMap((x) =>
        [box.min.y, box.max.y].flatMap((y) => [box.min.z, box.max.z].map((z) => toScreen(new THREE.Vector3(x, y, z)))),
      );
      const xs = corners.map((c) => c.x);
      const ys = corners.map((c) => c.y);
      expect(Math.abs(CIVIC_TARGETS[id].at[0]), id).toBeLessThanOrEqual(2.4);
      expect(Math.min(...xs), id).toBeGreaterThan(0);
      expect(Math.max(...xs), id).toBeLessThan(width);
      expect(Math.min(...ys), id).toBeGreaterThan(top);
      expect(Math.max(...ys), id).toBeLessThan(height - bottom);
      expect(Math.max(...xs) - Math.min(...xs), id).toBeGreaterThanOrEqual(44);
      expect(Math.max(...ys) - Math.min(...ys), id).toBeGreaterThanOrEqual(30);

      // The hint arrow stays below the top bars (HintMarker: base at hit + 0.22, bob 0.06, half height 0.12).
      const { at, hit } = CIVIC_TARGETS[id];
      expect(toScreen(new THREE.Vector3(at[0], at[1] + hit[1] + 0.4, at[2])).y, id).toBeGreaterThan(top);

      // Inner points of each target are hit first on the target itself, and no furniture is in the way.
      const centre = box.getCenter(new THREE.Vector3());
      const size = box.getSize(new THREE.Vector3());
      for (const dx of [-0.45, 0, 0.45]) {
        for (const dy of [-0.45, 0, 0.45]) {
          const point = centre.clone().add(new THREE.Vector3(dx * size.x, dy * size.y, size.z / 2));
          const ray = new THREE.Ray(camera.position, point.clone().sub(camera.position).normalize());
          const first = targets
            .map((other) => ({ other, point: ray.intersectBox(hitBox(other), new THREE.Vector3()) }))
            .filter((h) => h.point)
            .sort((a, b) => camera.position.distanceTo(a.point!) - camera.position.distanceTo(b.point!))[0];
          expect(first.other, `${id} at ${dx},${dy}`).toBe(id);
          const blocker = new THREE.Raycaster(ray.origin, ray.direction, 0, camera.position.distanceTo(point));
          expect(blocker.intersectObject(furniture), `furniture over ${id} at ${dx},${dy}`).toHaveLength(0);
        }
      }
    }

    for (const [i, a] of targets.entries()) {
      for (const b of targets.slice(i + 1)) expect(hitBox(a).intersectsBox(hitBox(b)), `${a}/${b}`).toBe(false);
    }

    const [x, y, z] = CIVIC_EXIT.position;
    const r = CIVIC_EXIT.radius;
    for (const [dx, dz] of [[-r, 0], [r, 0], [0, -r], [0, r]]) {
      const p = toScreen(new THREE.Vector3(x + dx, y, z + dz));
      expect(p.x).toBeGreaterThan(0);
      expect(p.x).toBeLessThan(width);
      expect(p.y).toBeGreaterThan(top);
      expect(p.y).toBeLessThan(height - bottom);
    }
  });
});

describe('fire & police station on the street', () => {
  const [lot] = CIVIC_TOWN_OBSTACLES;
  const [x, , z] = CIVIC_TOWN_DOOR.position;
  const ret = CIVIC_TOWN_RETURN;
  const same = (a: Aabb, b: Aabb) => JSON.stringify(a) === JSON.stringify(b);
  // our own no-plant rect is the one that holds the door
  const otherNoPlant = NO_PLANT_RECTS.map(rect).filter((r) => !inside(x, z, r));
  const layouts = import.meta.glob<Record<string, unknown>>('../*Layout.ts', { eager: true });
  const otherDoors = Object.entries(layouts)
    .filter(([path]) => !path.includes('civicStation'))
    .flatMap(([, mod]) => Object.entries(mod).filter(([name]) => name.endsWith('_TOWN_DOOR')))
    .map(([name, door]) => ({ name, ...(door as { position: [number, number, number]; proximityRadius: number }) }));

  it('stands off every road, lot, water and paved or planted rect of the town', () => {
    for (const other of TOWN_OBSTACLES) {
      if (!same(other, lot)) expect(apart(lot, other), JSON.stringify(other)).toBe(true);
    }
    for (const road of TOWN_ROADS.roads) expect(apart(lot, rect(road)), JSON.stringify(road)).toBe(true);
    for (const other of otherNoPlant) expect(apart(lot, other), JSON.stringify(other)).toBe(true);
    for (let px = lot.minX; px <= lot.maxX; px += 0.2) {
      for (let pz = lot.minZ; pz <= lot.maxZ; pz += 0.2) expect(isWaterBlocked(px, pz)).toBe(false);
    }
  });

  it('keeps the facade inside its lot', () => {
    const { solid, glow } = civicFacadeGeometry();
    for (const geometry of [solid, glow]) {
      geometry.computeBoundingBox();
      const { min, max } = geometry.boundingBox!;
      expect(CIVIC_TOWN_BUILDING[0] + min.x).toBeGreaterThanOrEqual(lot.minX);
      expect(CIVIC_TOWN_BUILDING[0] + max.x).toBeLessThanOrEqual(lot.maxX);
      expect(CIVIC_TOWN_BUILDING[1] + min.z).toBeGreaterThanOrEqual(lot.minZ);
      expect(CIVIC_TOWN_BUILDING[1] + max.z).toBeLessThanOrEqual(lot.maxZ);
    }
  });

  it('has the door and the return on open ground in front of the building, apart from other portals and POIs', () => {
    const bounds = WORLD_MAP_REGISTRY.town.bounds;
    for (const [px, pz] of [[x, z], [ret.x, ret.z]]) {
      for (const o of TOWN_OBSTACLES) expect(inside(px, pz, o)).toBe(false);
      for (const road of TOWN_ROADS.roads) expect(inside(px, pz, rect(road)), JSON.stringify(road)).toBe(false);
      for (const other of otherNoPlant) expect(inside(px, pz, other), JSON.stringify(other)).toBe(false);
      expect(isWaterBlocked(px, pz)).toBe(false);
      expect(pz).toBeGreaterThan(lot.maxZ);
      expect(px > bounds.minX && px < bounds.maxX && pz > bounds.minZ && pz < bounds.maxZ).toBe(true);
    }
    expect(z - CIVIC_TOWN_DOOR.radius).toBeGreaterThan(lot.maxZ);
    expect(distance(ret, CIVIC_TOWN_DOOR)).toBeGreaterThan(CIVIC_TOWN_DOOR.proximityRadius);
    expect(otherDoors.length).toBeGreaterThan(20);
    for (const door of otherDoors) {
      expect(Math.hypot(door.position[0] - x, door.position[2] - z), door.name).toBeGreaterThan(1.5);
      expect(distance(ret, door), door.name).toBeGreaterThan(door.proximityRadius);
    }
    for (const poi of POIS) expect(Math.hypot(poi.x - x, poi.z - z), poi.id).toBeGreaterThan(1.5);
  });
});
