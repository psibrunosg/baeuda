import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { CITY_QUESTS } from '../../domain/inventoryAndQuests';
import type { TireShopTarget } from '../../domain/tireShopVisit';
import { BAKERY_TOWN_DOOR } from '../bakeryLayout';
import { BARBER_TOWN_DOOR } from '../barberLayout';
import { BOOKSHOP_TOWN_DOOR } from '../bookshopLayout';
import { BOUTIQUE_TOWN_DOOR } from '../boutiqueLayout';
import { HOUSE_TOWN_DOOR } from '../familyHomeLayout';
import { CAR, COMPRESSOR_SHAKE, GAUGE, TIRE_SHOP_GEOMETRY, WHEEL, WRENCH } from '../maps/tireShopProps';
import { PET_SHOP_TOWN_DOOR } from '../petShopLayout';
import { POST_BANK_TOWN_DOOR } from '../postBankLayout';
import { SCHOOL_TOWN_DOOR } from '../schoolLayout';
import { TECH_SHOP_TOWN_DOOR } from '../techShopLayout';
import {
  TIRE_SHOP_EXIT,
  TIRE_SHOP_OBSTACLES,
  TIRE_SHOP_TARGETS,
  TIRE_SHOP_TOWN_DOOR,
  TIRE_SHOP_TOWN_RETURN,
} from '../tireShopLayout';
import { merge } from '../toyKit';
import { carGeometry } from '../toyProps';
import { ACTIVE_WORLD_MAPS, WORLD_MAP_REGISTRY } from '../worldNavigation';

const config = WORLD_MAP_REGISTRY.interior_tire_shop;
const distance = (p: { x: number; z: number }, portal: { position: [number, number, number] }) =>
  Math.hypot(p.x - portal.position[0], p.z - portal.position[2]);

const targets = Object.keys(TIRE_SHOP_TARGETS) as TireShopTarget[];
const hitBox = (id: TireShopTarget) => {
  const { at, hit } = TIRE_SHOP_TARGETS[id];
  return new THREE.Box3(
    new THREE.Vector3(at[0] - hit[0] / 2, at[1], at[2] - hit[2] / 2),
    new THREE.Vector3(at[0] + hit[0] / 2, at[1] + hit[1], at[2] + hit[2] / 2),
  );
};

/** Bounds of a prop after an optional pose, in the pose's coordinates. */
const bounds = (kind: keyof typeof TIRE_SHOP_GEOMETRY, pose = new THREE.Matrix4()) => {
  const geometry = merge(TIRE_SHOP_GEOMETRY[kind]()).applyMatrix4(pose);
  geometry.computeBoundingBox();
  return geometry.boundingBox!;
};
const move = (x: number, y: number, z: number) => new THREE.Matrix4().makeTranslation(x, y, z);
const turnZ = (angle: number) => new THREE.Matrix4().makeRotationZ(angle);
const inside = (id: TireShopTarget, local: THREE.Box3, what: string = id) => {
  const placed = local.clone().translate(new THREE.Vector3(...TIRE_SHOP_TARGETS[id].at));
  // float32 vertices: a prop resting on its base may sit a hair under it
  expect(hitBox(id).expandByScalar(1e-6).containsBox(placed), `${what} ${JSON.stringify(placed)}`).toBe(true);
};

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

describe('tire shop interior layout', () => {
  it('is an active map whose spawn and street return do not bounce through a portal', () => {
    expect(ACTIVE_WORLD_MAPS).toContain('interior_tire_shop');
    expect(distance(config.defaultSpawn, TIRE_SHOP_EXIT)).toBeGreaterThan(TIRE_SHOP_EXIT.proximityRadius);
    const doors = [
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
    for (const door of doors) {
      expect(distance(TIRE_SHOP_TOWN_RETURN, door)).toBeGreaterThan(door.proximityRadius);
    }
    for (const { npcPosition } of CITY_QUESTS) {
      if (npcPosition) expect(distance(npcPosition, TIRE_SHOP_TOWN_DOOR)).toBeGreaterThan(1);
    }
  });

  it('puts the town door inside the map, off the road and clear of both lots and their props', () => {
    const [x, , z] = TIRE_SHOP_TOWN_DOOR.position;
    const r = TIRE_SHOP_TOWN_DOOR.radius;
    const town = WORLD_MAP_REGISTRY.town.bounds;
    const { x: rx, z: rz } = TIRE_SHOP_TOWN_RETURN;
    expect(x + r).toBeLessThan(town.maxX);
    expect(rx).toBeLessThan(town.maxX);
    expect(z + r).toBeLessThan(5.5); // South Avenue
    expect(rz).toBeLessThan(5.5);
    // CityShops InteractiveTireShop (13.5, 3.4) and InteractiveConstructionSite (16.6, 3.4), both turned
    // around: [minX, maxX, minZ, maxZ] of the lots (NeighborhoodMap obstacles) and what stands outside
    const props = {
      tireLot: [12.1, 14.9, 2.35, 4.45],
      siteLot: [15.2, 18.0, 2.35, 4.45],
      stackedTires: [14.31, 14.85, 4.19, 4.73],
      compressor: [14.04, 14.6, 4.58, 4.86],
      serviceTire: [13.55, 14.21, 4.43, 5.09],
      worker: [15.2, 15.68, 4.42, 4.78],
      barrel: [15.67, 16.01, 4.39, 4.73],
      cone: [15.92, 16.16, 4.54, 4.78],
    };
    const gap = (px: number, pz: number, [minX, maxX, minZ, maxZ]: number[]) =>
      Math.hypot(Math.max(minX - px, 0, px - maxX), Math.max(minZ - pz, 0, pz - maxZ));
    for (const [name, rect] of Object.entries(props)) {
      expect(gap(x, z, rect), name).toBeGreaterThan(r);
      expect(gap(rx, rz, rect), name).toBeGreaterThan(0.2);
    }
  });

  it('spawns outside the furniture and keeps every target off the way to the exit', () => {
    const { x, z } = config.defaultSpawn;
    for (const o of TIRE_SHOP_OBSTACLES) {
      expect(x > o.minX && x < o.maxX && z > o.minZ && z < o.maxZ).toBe(false);
    }
    // a corridor as wide as the doormat ring, from just behind the spawn to the exit
    const way = new THREE.Box3(
      new THREE.Vector3(-TIRE_SHOP_EXIT.radius, 0, z - 0.4),
      new THREE.Vector3(TIRE_SHOP_EXIT.radius, 2, TIRE_SHOP_EXIT.position[2] + TIRE_SHOP_EXIT.radius),
    );
    for (const id of targets) expect(hitBox(id).intersectsBox(way), id).toBe(false);
    for (const o of TIRE_SHOP_OBSTACLES) {
      expect(o.minX < way.max.x && o.maxX > way.min.x && o.minZ < way.max.z && o.maxZ > way.min.z).toBe(false);
    }
  });

  it('keeps props and their moving parts inside their own hit box', () => {
    for (const id of ['jack', 'toolbox', 'oil'] as const) inside(id, bounds(id));
    inside('wrench', bounds('wrench', move(...WRENCH.at).multiply(turnZ(WRENCH.angle))), 'wrench on the panel');

    for (const x of [-COMPRESSOR_SHAKE, COMPRESSOR_SHAKE]) {
      inside('pump', bounds('compressor', move(x, 0, 0)), 'compressor');
      const dial = move(x + GAUGE.at[0], GAUGE.at[1], GAUGE.at[2]).multiply(
        new THREE.Matrix4().makeRotationX(GAUGE.tilt),
      );
      inside('pump', bounds('gauge', dial), 'gauge');
      for (const angle of [GAUGE.low, 0, GAUGE.high]) {
        inside('pump', bounds('needle', dial.clone().multiply(turnZ(angle))), 'needle');
      }
    }

    // the wheel, up on the lift and down, askew and straight
    for (const lift of [0, CAR.lift]) {
      for (const tilt of [0, WHEEL.tilt]) {
        const hub = move(WHEEL.centre[0], WHEEL.centre[1] + lift, WHEEL.centre[2]).multiply(
          new THREE.Matrix4().makeRotationY(tilt),
        );
        for (const kind of ['tireFull', 'tireFlat', 'rim'] as const) inside('wheel', bounds(kind, hub), kind);
        for (const z of [WHEEL.nutTight, WHEEL.nutLoose]) {
          for (const turn of [0, 0.4, 1]) {
            inside('wheel', bounds('nuts', hub.clone().multiply(move(0, 0, z)).multiply(turnZ(turn))), 'nuts');
          }
        }
        const { z, scale, angle } = WHEEL.wrench;
        const onNut = hub
          .clone()
          .multiply(move(0, WHEEL.nutRadius, z))
          .multiply(turnZ(angle))
          .multiply(new THREE.Matrix4().makeScale(scale, scale, scale));
        inside('wheel', bounds('wrench', onNut), 'wrench on the wheel');
      }
    }
  });

  it('puts the big wheel over the front wheel of the car', () => {
    const [x, , z] = TIRE_SHOP_TARGETS.wheel.at;
    expect(x + WHEEL.centre[0]).toBeCloseTo(CAR.x + 0.27 * CAR.scale);
    expect(z + WHEEL.centre[2]).toBeGreaterThan(CAR.z + 0.2 * CAR.scale);
    expect(WHEEL.centre[1]).toBeCloseTo(WHEEL.radius);
  });

  it('draws the flat tire squashed against the ground and the full one round', () => {
    const full = bounds('tireFull').getSize(new THREE.Vector3());
    const flat = bounds('tireFlat');
    const size = flat.getSize(new THREE.Vector3());
    expect(full.x).toBeCloseTo(full.y, 2);
    expect(size.y).toBeLessThan(full.y * 0.87);
    expect(size.x).toBeGreaterThan(full.x * 1.07);
    expect(flat.min.y).toBeCloseTo(-WHEEL.radius * WHEEL.squash, 5);
  });

  it('leaves a gap under the loose nuts and none under the tight ones', () => {
    const rim = bounds('rim');
    const depth = bounds('nuts').getSize(new THREE.Vector3()).z;
    expect(WHEEL.nutTight + depth / 2).toBeGreaterThanOrEqual(rim.max.z - 0.01);
    // backed off by about their own thickness, so the bare bolts show
    expect(WHEEL.nutLoose - WHEEL.nutTight).toBeGreaterThan(depth * 0.9);
  });

  it.each([
    // width, height, top bars, bottom guidance pill and buttons
    [375, 812, 200, 190], // top: bars and the spoken-line caption
    [1366, 768, 100, 130],
  ])('keeps every tap target big, on screen and unobstructed at %ix%i', (width, height, top, bottom) => {
    const camera = spawnCamera(width, height);
    const toScreen = (v: THREE.Vector3) => {
      const n = v.clone().project(camera);
      return { x: ((n.x + 1) / 2) * width, y: ((1 - n.y) / 2) * height };
    };
    const material = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
    const solid = (geometry: THREE.BufferGeometry) => new THREE.Mesh(geometry, material);
    const furniture = solid(merge(TIRE_SHOP_GEOMETRY.furniture()));
    // the car and its platform reach past their hit box, at both heights of the lift
    const car = carGeometry('#60a5fa', 1);
    const lifted = [0, CAR.lift].flatMap((y) => {
      const pose = move(CAR.x, y, CAR.z);
      const body = car.body.clone().applyMatrix4(pose.clone().multiply(new THREE.Matrix4().makeScale(2, 2, 2)));
      return [solid(body), solid(merge(TIRE_SHOP_GEOMETRY.platform()).applyMatrix4(pose))];
    });

    for (const id of targets) {
      const box = hitBox(id);
      const corners = [box.min.x, box.max.x].flatMap((x) =>
        [box.min.y, box.max.y].flatMap((y) =>
          [box.min.z, box.max.z].map((z) => toScreen(new THREE.Vector3(x, y, z))),
        ),
      );
      const xs = corners.map((c) => c.x);
      const ys = corners.map((c) => c.y);
      expect(Math.abs(TIRE_SHOP_TARGETS[id].at[0]), id).toBeLessThanOrEqual(2.4);
      expect(Math.min(...xs), id).toBeGreaterThan(0);
      expect(Math.max(...xs), id).toBeLessThan(width);
      expect(Math.min(...ys), id).toBeGreaterThan(top);
      expect(Math.max(...ys), id).toBeLessThan(height - bottom);
      expect(Math.max(...xs) - Math.min(...xs), id).toBeGreaterThanOrEqual(44);
      expect(Math.max(...ys) - Math.min(...ys), id).toBeGreaterThanOrEqual(30);

      // No other hit box covers the inner part of this one, seen from the camera.
      const centre = box.getCenter(new THREE.Vector3());
      const size = box.getSize(new THREE.Vector3());
      for (const dx of [-0.45, 0, 0.45]) {
        for (const dy of [-0.45, 0, 0.45]) {
          const point = centre.clone().add(new THREE.Vector3(dx * size.x, dy * size.y, size.z / 2));
          const ray = new THREE.Ray(camera.position, point.clone().sub(camera.position).normalize());
          const first = targets
            .map((other) => ({ other, point: ray.intersectBox(hitBox(other), new THREE.Vector3()) }))
            .filter((hit) => hit.point)
            .sort((a, b) => camera.position.distanceTo(a.point!) - camera.position.distanceTo(b.point!))[0];
          expect(first.other, `${id} at ${dx},${dy}`).toBe(id);
          // nor does the static furniture, nor the car in front of another object
          const blocker = new THREE.Raycaster(ray.origin, ray.direction, 0, camera.position.distanceTo(point));
          expect(blocker.intersectObject(furniture), `furniture over ${id} at ${dx},${dy}`).toHaveLength(0);
          if (id !== 'car') {
            expect(blocker.intersectObjects(lifted), `car over ${id} at ${dx},${dy}`).toHaveLength(0);
          }
        }
      }

      // The hint arrow stays below the top bars (HintMarker: base at hit + 0.22, bob 0.06, half height 0.12).
      const { at, hit } = TIRE_SHOP_TARGETS[id];
      expect(toScreen(new THREE.Vector3(at[0], at[1] + hit[1] + 0.4, at[2])).y, id).toBeGreaterThan(top);
    }

    for (const [i, a] of targets.entries()) {
      for (const b of targets.slice(i + 1)) expect(hitBox(a).intersectsBox(hitBox(b)), `${a}/${b}`).toBe(false);
    }

    const [x, y, z] = TIRE_SHOP_EXIT.position;
    const r = TIRE_SHOP_EXIT.radius;
    for (const [dx, dz] of [[-r, 0], [r, 0], [0, -r], [0, r]]) {
      const p = toScreen(new THREE.Vector3(x + dx, y, z + dz));
      expect(p.x).toBeGreaterThan(0);
      expect(p.x).toBeLessThan(width);
      expect(p.y).toBeGreaterThan(top);
      expect(p.y).toBeLessThan(height - bottom);
    }
  });
});
