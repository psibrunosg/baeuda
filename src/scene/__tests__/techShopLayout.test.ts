import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { TechShopTarget } from '../../domain/techShopVisit';
import { CITY_QUESTS } from '../../domain/inventoryAndQuests';
import { BAKERY_TOWN_DOOR } from '../bakeryLayout';
import { BARBER_TOWN_DOOR } from '../barberLayout';
import { BOOKSHOP_TOWN_DOOR } from '../bookshopLayout';
import { BOUTIQUE_TOWN_DOOR } from '../boutiqueLayout';
import { HOUSE_TOWN_DOOR } from '../familyHomeLayout';
import {
  CHARGER,
  CYAN,
  glowMaterial,
  LAPTOP,
  PHONE,
  ROUTER,
  TECH_SHOP_GEOMETRY,
} from '../maps/techShopProps';
import { PET_SHOP_TOWN_DOOR } from '../petShopLayout';
import { POST_BANK_TOWN_DOOR } from '../postBankLayout';
import { SCHOOL_TOWN_DOOR } from '../schoolLayout';
import {
  TECH_SHOP_EXIT,
  TECH_SHOP_OBSTACLES,
  TECH_SHOP_TARGETS,
  TECH_SHOP_TOWN_DOOR,
  TECH_SHOP_TOWN_RETURN,
} from '../techShopLayout';
import { merge } from '../toyKit';
import { ACTIVE_WORLD_MAPS, WORLD_MAP_REGISTRY } from '../worldNavigation';

const config = WORLD_MAP_REGISTRY.interior_tech_shop;
const distance = (p: { x: number; z: number }, portal: { position: [number, number, number] }) =>
  Math.hypot(p.x - portal.position[0], p.z - portal.position[2]);

const targets = Object.keys(TECH_SHOP_TARGETS) as TechShopTarget[];
const hitBox = (id: TechShopTarget) => {
  const { at, hit } = TECH_SHOP_TARGETS[id];
  return new THREE.Box3(
    new THREE.Vector3(at[0] - hit[0] / 2, at[1], at[2] - hit[2] / 2),
    new THREE.Vector3(at[0] + hit[0] / 2, at[1] + hit[1], at[2] + hit[2] / 2),
  );
};

/** Bounds of a prop after an optional pose, in the pose's coordinates. */
const bounds = (kind: keyof typeof TECH_SHOP_GEOMETRY, pose = new THREE.Matrix4()) => {
  const geometry = merge(TECH_SHOP_GEOMETRY[kind]()).applyMatrix4(pose);
  geometry.computeBoundingBox();
  return geometry.boundingBox!;
};
const move = (x: number, y: number, z: number) => new THREE.Matrix4().makeTranslation(x, y, z);
const world = (id: TechShopTarget, local: THREE.Box3) =>
  local.clone().translate(new THREE.Vector3(...TECH_SHOP_TARGETS[id].at));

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

describe('tech shop interior layout', () => {
  it('is an active map whose spawn and street return do not bounce through a portal', () => {
    expect(ACTIVE_WORLD_MAPS).toContain('interior_tech_shop');
    expect(distance(config.defaultSpawn, TECH_SHOP_EXIT)).toBeGreaterThan(TECH_SHOP_EXIT.proximityRadius);
    const doors = [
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
      expect(distance(TECH_SHOP_TOWN_RETURN, door)).toBeGreaterThan(door.proximityRadius);
    }
    for (const { npcPosition } of CITY_QUESTS) {
      if (npcPosition) expect(distance(npcPosition, TECH_SHOP_TOWN_DOOR)).toBeGreaterThan(1);
    }
  });

  it('puts the town door inside the map, off the avenue and clear of the facade props', () => {
    const [x, , z] = TECH_SHOP_TOWN_DOOR.position;
    const r = TECH_SHOP_TOWN_DOOR.radius;
    const town = WORLD_MAP_REGISTRY.town.bounds;
    expect(x + r).toBeLessThanOrEqual(town.maxX + 1e-9);
    expect(z + r).toBeLessThan(-1.5); // main avenue
    expect(z - r).toBeGreaterThan(-2.45); // tech shop lot (NeighborhoodMap obstacle)
    // CityShops InteractiveTechShop at (16.6, -3.5): [minX, maxX, minZ, maxZ] of what stands outside
    const props = {
      demoCounter: [15.76, 17.28, -2.52, -2.0],
      routerPedestal: [17.13, 17.43, -2.37, -2.11],
      technician: [17.48, 17.92, -2.5, -2.1],
    };
    const gap = (px: number, pz: number, [minX, maxX, minZ, maxZ]: number[]) =>
      Math.hypot(Math.max(minX - px, 0, px - maxX), Math.max(minZ - pz, 0, pz - maxZ));
    for (const [name, rect] of Object.entries(props)) {
      expect(gap(x, z, rect), name).toBeGreaterThan(r);
      expect(gap(TECH_SHOP_TOWN_RETURN.x, TECH_SHOP_TOWN_RETURN.z, rect), name).toBeGreaterThan(0.2);
    }
    expect(TECH_SHOP_TOWN_RETURN.x).toBeLessThan(town.maxX);
    expect(TECH_SHOP_TOWN_RETURN.z).toBeLessThan(-1.5);
  });

  it('spawns outside the furniture and keeps every target off the way to the exit', () => {
    const { x, z } = config.defaultSpawn;
    for (const o of TECH_SHOP_OBSTACLES) {
      expect(x > o.minX && x < o.maxX && z > o.minZ && z < o.maxZ).toBe(false);
    }
    // a corridor as wide as the doormat ring, from just behind the spawn to the exit
    const way = new THREE.Box3(
      new THREE.Vector3(-TECH_SHOP_EXIT.radius, 0, z - 0.4),
      new THREE.Vector3(TECH_SHOP_EXIT.radius, 2, TECH_SHOP_EXIT.position[2] + TECH_SHOP_EXIT.radius),
    );
    for (const id of targets) expect(hitBox(id).intersectsBox(way), id).toBe(false);
    for (const o of TECH_SHOP_OBSTACLES) {
      expect(o.minX < way.max.x && o.maxX > way.min.x && o.minZ < way.max.z && o.maxZ > way.min.z).toBe(false);
    }
  });

  it('keeps props and their moving parts inside their own hit box', () => {
    const inside = (id: TechShopTarget, local: THREE.Box3) => {
      const placed = world(id, local);
      // float32 vertices: a prop resting on its base may sit a hair under it
      expect(hitBox(id).expandByScalar(1e-6).containsBox(placed), `${id} ${JSON.stringify(placed)}`).toBe(true);
    };
    for (const id of ['screwdriver', 'headphones', 'phone', 'router'] as const) inside(id, bounds(id));
    inside('router', bounds('routerLeds'));

    inside('laptop', bounds('laptopBase'));
    // closed, upright on the way, and open
    for (const angle of [0, -Math.PI / 2, LAPTOP.open]) {
      const pose = move(...LAPTOP.hinge).multiply(new THREE.Matrix4().makeRotationX(angle));
      for (const kind of ['laptopLid', 'laptopScreen', 'crack'] as const) inside('laptop', bounds(kind, pose));
    }

    inside('charger', bounds('coil'));
    for (const slid of [0, CHARGER.travel]) inside('charger', bounds('chargerBrick', move(CHARGER.brickX + slid, 0, 0)));

    for (const level of [PHONE.low, 1]) {
      const pose = move(...PHONE.pivot)
        .multiply(new THREE.Matrix4().makeRotationX(PHONE.tilt))
        .multiply(move(...PHONE.battery))
        .multiply(new THREE.Matrix4().makeScale(1, level, 1));
      inside('phone', bounds('battery', pose));
    }

    for (const scale of [1 - ROUTER.pulse, 1 + ROUTER.pulse]) {
      inside('router', bounds('wifi', move(...ROUTER.waves).multiply(new THREE.Matrix4().makeScale(scale, scale, scale))));
    }
  });

  it('runs the cable from the plugged-in adapter to the phone dock', () => {
    const cable = world('charger', bounds('cable'));
    const both = hitBox('charger').union(hitBox('phone'));
    expect(both.containsBox(cable)).toBe(true);
    const adapter = world('charger', bounds('chargerBrick', move(CHARGER.brickX + CHARGER.travel, 0, 0)));
    expect(cable.intersectsBox(adapter)).toBe(true);
    expect(cable.intersectsBox(world('phone', bounds('phone')))).toBe(true);
  });

  it('draws the crack over the screen, within its edges', () => {
    const screen = bounds('laptopScreen');
    const crack = bounds('crack');
    // the closed lid faces down, so the side the learner sees is the lower one
    expect(crack.max.y).toBeLessThan(screen.min.y);
    expect(crack.min.x).toBeGreaterThan(screen.min.x - 0.005);
    expect(crack.max.x).toBeLessThan(screen.max.x + 0.005);
    expect(crack.min.z).toBeGreaterThan(screen.min.z - 0.005);
    expect(crack.max.z).toBeLessThan(screen.max.z + 0.005);
    expect(crack.getSize(new THREE.Vector3()).x).toBeGreaterThan(screen.getSize(new THREE.Vector3()).x * 0.8);
  });

  it('pushes the lights past the Bloom threshold', () => {
    for (const color of [CYAN, '#ef4444']) {
      const { r, g, b } = glowMaterial(color).color;
      expect(0.2126 * r + 0.7152 * g + 0.0722 * b).toBeGreaterThan(1.08);
    }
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
    const furniture = new THREE.Mesh(
      merge(TECH_SHOP_GEOMETRY.furniture()),
      new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }),
    );

    for (const id of targets) {
      const box = hitBox(id);
      const corners = [box.min.x, box.max.x].flatMap((x) =>
        [box.min.y, box.max.y].flatMap((y) =>
          [box.min.z, box.max.z].map((z) => toScreen(new THREE.Vector3(x, y, z))),
        ),
      );
      const xs = corners.map((c) => c.x);
      const ys = corners.map((c) => c.y);
      expect(Math.abs(TECH_SHOP_TARGETS[id].at[0]), id).toBeLessThanOrEqual(2.4);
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
          // nor does the static furniture and decoration
          const blocker = new THREE.Raycaster(ray.origin, ray.direction, 0, camera.position.distanceTo(point));
          expect(blocker.intersectObject(furniture), `furniture over ${id} at ${dx},${dy}`).toHaveLength(0);
        }
      }

      // The hint arrow stays below the top bars (HintMarker: base at hit + 0.22, bob 0.06, half height 0.12).
      const { at, hit } = TECH_SHOP_TARGETS[id];
      expect(toScreen(new THREE.Vector3(at[0], at[1] + hit[1] + 0.4, at[2])).y, id).toBeGreaterThan(top);
    }

    for (const [i, a] of targets.entries()) {
      for (const b of targets.slice(i + 1)) expect(hitBox(a).intersectsBox(hitBox(b)), `${a}/${b}`).toBe(false);
    }

    const [x, y, z] = TECH_SHOP_EXIT.position;
    const r = TECH_SHOP_EXIT.radius;
    for (const [dx, dz] of [[-r, 0], [r, 0], [0, -r], [0, r]]) {
      const p = toScreen(new THREE.Vector3(x + dx, y, z + dz));
      expect(p.x).toBeGreaterThan(0);
      expect(p.x).toBeLessThan(width);
      expect(p.y).toBeGreaterThan(top);
      expect(p.y).toBeLessThan(height - bottom);
    }
  });
});
