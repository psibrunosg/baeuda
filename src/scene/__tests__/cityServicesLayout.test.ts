import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { CityServicesTarget } from '../../domain/cityServicesVisit';
import { cityServicesFacadeGeometry } from '../CityServicesFacade';
import {
  CITY_SERVICES_EXIT,
  CITY_SERVICES_OBSTACLES,
  CITY_SERVICES_TARGETS,
  CITY_SERVICES_TOWN_BUILDING,
  CITY_SERVICES_TOWN_DOOR,
  CITY_SERVICES_TOWN_OBSTACLES,
  CITY_SERVICES_TOWN_RETURN,
} from '../cityServicesLayout';
import {
  CITY_SERVICES_GEOMETRY,
  HANDSET,
  PANEL,
  PANEL_DIGIT,
  PANEL_GLOW,
  RECEIPT,
  stampPose,
} from '../maps/cityServicesProps';
import { POIS, TOWN_ROADS } from '../npcTown';
import { STATION_TOWN_DOOR, STATION_TOWN_OBSTACLES } from '../stationLayout';
import { merge } from '../toyKit';
import { isWaterBlocked, TOWN_OBSTACLES } from '../townObstacles';
import { ACTIVE_WORLD_MAPS, WORLD_MAP_REGISTRY, type Aabb } from '../worldNavigation';

const config = WORLD_MAP_REGISTRY.city_services;
const distance = (p: { x: number; z: number }, portal: { position: [number, number, number] }) =>
  Math.hypot(p.x - portal.position[0], p.z - portal.position[2]);
const apart = (a: Aabb, b: Aabb) => a.maxX <= b.minX || a.minX >= b.maxX || a.maxZ <= b.minZ || a.minZ >= b.maxZ;

const targets = Object.keys(CITY_SERVICES_TARGETS) as CityServicesTarget[];
const cards: CityServicesTarget[] = ['polite', 'rude'];
const objects = targets.filter((id) => !cards.includes(id));
const hitBox = (id: CityServicesTarget) => {
  const { at, hit } = CITY_SERVICES_TARGETS[id];
  return new THREE.Box3(
    new THREE.Vector3(at[0] - hit[0] / 2, at[1], at[2] - hit[2] / 2),
    new THREE.Vector3(at[0] + hit[0] / 2, at[1] + hit[1], at[2] + hit[2] / 2),
  );
};

/** Bounds of a prop after an optional pose, in the pose's coordinates. */
const bounds = (kind: keyof typeof CITY_SERVICES_GEOMETRY, pose = new THREE.Matrix4()) => {
  const geometry = merge(CITY_SERVICES_GEOMETRY[kind]()).applyMatrix4(pose);
  geometry.computeBoundingBox();
  return geometry.boundingBox!;
};
const move = (x: number, y: number, z: number) => new THREE.Matrix4().makeTranslation(x, y, z);

/**
 * Mirrors CameraRig (ExperienceCanvas) with the avatar at the spawn, including the view offset
 * that frames interiors inside the HUD (INTERIOR_ZOOM_OUT 1.2, INTERIOR_VIEW_TOP -0.02).
 */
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

describe('city services interior layout', () => {
  it('is an active map whose spawn does not bounce through the exit', () => {
    expect(ACTIVE_WORLD_MAPS).toContain('city_services');
    expect(distance(config.defaultSpawn, CITY_SERVICES_EXIT)).toBeGreaterThan(CITY_SERVICES_EXIT.proximityRadius);
  });

  it('spawns outside the furniture and keeps every target off the way to the exit', () => {
    const { x, z } = config.defaultSpawn;
    for (const o of CITY_SERVICES_OBSTACLES) {
      expect(x > o.minX && x < o.maxX && z > o.minZ && z < o.maxZ).toBe(false);
    }
    const way = new THREE.Box3(
      new THREE.Vector3(-CITY_SERVICES_EXIT.radius, 0, z - 0.4),
      new THREE.Vector3(CITY_SERVICES_EXIT.radius, 2, CITY_SERVICES_EXIT.position[2] + CITY_SERVICES_EXIT.radius),
    );
    for (const id of targets) expect(hitBox(id).intersectsBox(way), id).toBe(false);
    for (const o of CITY_SERVICES_OBSTACLES) {
      expect(o.minX < way.max.x && o.maxX > way.min.x && o.minZ < way.max.z && o.maxZ > way.min.z).toBe(false);
    }
  });

  it('keeps props and their moving parts inside their own hit box', () => {
    const inside = (id: CityServicesTarget, local: THREE.Box3) => {
      const world = local.clone().translate(new THREE.Vector3(...CITY_SERVICES_TARGETS[id].at));
      // float32 vertices: a prop resting on its base may sit a hair under it
      expect(hitBox(id).expandByScalar(1e-6).containsBox(world), `${id} ${JSON.stringify(world)}`).toBe(true);
    };
    inside('lamp', bounds('lamp'));
    inside('lamp', bounds('lampTag'));
    inside('phone', bounds('phoneBase'));
    for (const up of [0, 1]) {
      const pose = move(0, HANDSET.y + up * HANDSET.lift, -0.07).multiply(new THREE.Matrix4().makeRotationZ(up * HANDSET.tilt));
      inside('phone', bounds('handset', pose));
    }
    for (const up of [0, 1]) {
      const pose = move(0, RECEIPT.y + up * RECEIPT.lift, 0).multiply(new THREE.Matrix4().makeRotationX(up * RECEIPT.tilt));
      inside('receipt', bounds('receipt', pose));
    }
    inside('contract', bounds('clipboard'));
    inside('stamp', bounds('stampDesk'));
    for (let k = 0; k <= 1; k += 0.1) inside('stamp', bounds('rubberStamp', move(...stampPose(k))));
    inside('keys', bounds('keyRack'));
    inside('keys', bounds('keys'));
    inside('ticket', bounds('ticketMachine'));
    inside('flat', bounds('flatModel'));
    inside('house', bounds('houseModel'));
    inside('flat', bounds('chosen', move(0.3, 0.48, -0.08)));
  });

  it('lights the queue panel above the Bloom threshold', () => {
    const c = new THREE.Color(PANEL_DIGIT);
    expect((0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b) * PANEL_GLOW).toBeGreaterThan(1.08);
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
    const furniture = new THREE.Mesh(
      merge(CITY_SERVICES_GEOMETRY.furniture()),
      new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }),
    );

    /** Inner points of `id` must be hit first on `id` itself, among the targets mounted with it. */
    const uncovered = (id: CityServicesTarget, mounted: CityServicesTarget[]) => {
      const box = hitBox(id);
      const centre = box.getCenter(new THREE.Vector3());
      const size = box.getSize(new THREE.Vector3());
      for (const dx of [-0.45, 0, 0.45]) {
        for (const dy of [-0.45, 0, 0.45]) {
          const point = centre.clone().add(new THREE.Vector3(dx * size.x, dy * size.y, size.z / 2));
          const ray = new THREE.Ray(camera.position, point.clone().sub(camera.position).normalize());
          const first = mounted
            .map((other) => ({ other, point: ray.intersectBox(hitBox(other), new THREE.Vector3()) }))
            .filter((hit) => hit.point)
            .sort((a, b) => camera.position.distanceTo(a.point!) - camera.position.distanceTo(b.point!))[0];
          expect(first.other, `${id} at ${dx},${dy}`).toBe(id);
          const blocker = new THREE.Raycaster(ray.origin, ray.direction, 0, camera.position.distanceTo(point));
          expect(blocker.intersectObject(furniture), `furniture over ${id} at ${dx},${dy}`).toHaveLength(0);
        }
      }
    };

    for (const id of targets) {
      const box = hitBox(id);
      const corners = [box.min.x, box.max.x].flatMap((x) =>
        [box.min.y, box.max.y].flatMap((y) =>
          [box.min.z, box.max.z].map((z) => toScreen(new THREE.Vector3(x, y, z))),
        ),
      );
      const xs = corners.map((c) => c.x);
      const ys = corners.map((c) => c.y);
      expect(Math.abs(CITY_SERVICES_TARGETS[id].at[0]), id).toBeLessThanOrEqual(2.4);
      expect(Math.min(...xs), id).toBeGreaterThan(0);
      expect(Math.max(...xs), id).toBeLessThan(width);
      expect(Math.min(...ys), id).toBeGreaterThan(top);
      expect(Math.max(...ys), id).toBeLessThan(height - bottom);
      expect(Math.max(...xs) - Math.min(...xs), id).toBeGreaterThanOrEqual(cards.includes(id) ? 150 : 44);
      expect(Math.max(...ys) - Math.min(...ys), id).toBeGreaterThanOrEqual(30);

      // The hint arrow stays below the top bars (HintMarker: base at hit + 0.22, bob 0.06, half height 0.12).
      const { at, hit } = CITY_SERVICES_TARGETS[id];
      expect(toScreen(new THREE.Vector3(at[0], at[1] + hit[1] + 0.4, at[2])).y, id).toBeGreaterThan(top);
    }

    for (const id of objects) uncovered(id, objects);
    // During the polite step the cards float over the table; they and the attendant stay clear.
    for (const id of [...cards, 'attendant' as const]) uncovered(id, targets);

    for (const [i, a] of targets.entries()) {
      for (const b of targets.slice(i + 1)) expect(hitBox(a).intersectsBox(hitBox(b)), `${a}/${b}`).toBe(false);
    }

    // The queue panel is on screen, under the top bars.
    const panelTop = toScreen(new THREE.Vector3(PANEL.at[0], PANEL.at[1] + PANEL.size[1] / 2, PANEL.at[2]));
    expect(panelTop.y).toBeGreaterThan(top);

    const [x, y, z] = CITY_SERVICES_EXIT.position;
    const r = CITY_SERVICES_EXIT.radius;
    for (const [dx, dz] of [[-r, 0], [r, 0], [0, -r], [0, r]]) {
      const p = toScreen(new THREE.Vector3(x + dx, y, z + dz));
      expect(p.x).toBeGreaterThan(0);
      expect(p.x).toBeLessThan(width);
      expect(p.y).toBeGreaterThan(top);
      expect(p.y).toBeLessThan(height - bottom);
    }
  });
});

describe('city services on the street', () => {
  const [lot] = CITY_SERVICES_TOWN_OBSTACLES;
  const [x, , z] = CITY_SERVICES_TOWN_DOOR.position;

  it('stands off every road, lot and the tree at the east end', () => {
    // an identical box is this lot itself, once it is registered in TOWN_OBSTACLES
    for (const other of [...TOWN_OBSTACLES, ...STATION_TOWN_OBSTACLES]) {
      if (JSON.stringify(other) !== JSON.stringify(lot)) expect(apart(lot, other), JSON.stringify(other)).toBe(true);
    }
    for (const [minX, maxX, minZ, maxZ] of TOWN_ROADS.roads) expect(apart(lot, { minX, maxX, minZ, maxZ })).toBe(true);
    expect(lot.maxX).toBeLessThan(18 - 0.2); // trunk of the tree at (18, 8.8)
  });

  it('keeps the facade inside its lot', () => {
    const { solid, glow } = cityServicesFacadeGeometry();
    for (const geometry of [solid, glow]) {
      geometry.computeBoundingBox();
      const { min, max } = geometry.boundingBox!;
      expect(CITY_SERVICES_TOWN_BUILDING[0] + min.x).toBeGreaterThanOrEqual(lot.minX);
      expect(CITY_SERVICES_TOWN_BUILDING[0] + max.x).toBeLessThanOrEqual(lot.maxX);
      expect(CITY_SERVICES_TOWN_BUILDING[1] + min.z).toBeGreaterThanOrEqual(lot.minZ);
      expect(CITY_SERVICES_TOWN_BUILDING[1] + max.z).toBeLessThanOrEqual(lot.maxZ);
    }
  });

  it('has the door and the return on open ground in front of the building, apart from other portals', () => {
    const ret = CITY_SERVICES_TOWN_RETURN;
    for (const [px, pz] of [[x, z], [ret.x, ret.z]]) {
      for (const o of TOWN_OBSTACLES) expect(px > o.minX && px < o.maxX && pz > o.minZ && pz < o.maxZ).toBe(false);
      for (const [minX, maxX, minZ, maxZ] of TOWN_ROADS.roads) {
        expect(px > minX && px < maxX && pz > minZ && pz < maxZ).toBe(false);
      }
      expect(isWaterBlocked(px, pz)).toBe(false);
      expect(pz).toBeGreaterThan(lot.maxZ);
    }
    expect(z - CITY_SERVICES_TOWN_DOOR.radius).toBeGreaterThan(lot.maxZ);
    expect(distance(ret, CITY_SERVICES_TOWN_DOOR)).toBeGreaterThan(CITY_SERVICES_TOWN_DOOR.proximityRadius);
    expect(distance(ret, STATION_TOWN_DOOR)).toBeGreaterThan(STATION_TOWN_DOOR.proximityRadius);
    for (const poi of POIS.filter((p) => p.id !== 'city_services')) {
      expect(Math.hypot(poi.x - x, poi.z - z), poi.id).toBeGreaterThan(1.5);
    }
  });
});
