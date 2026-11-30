import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { BoutiqueTarget } from '../../domain/boutiqueVisit';
import { CITY_QUESTS } from '../../domain/inventoryAndQuests';
import { BAKERY_TOWN_DOOR } from '../bakeryLayout';
import { BARBER_TOWN_DOOR } from '../barberLayout';
import { BOOKSHOP_TOWN_DOOR } from '../bookshopLayout';
import {
  BOUTIQUE_EXIT,
  BOUTIQUE_OBSTACLES,
  BOUTIQUE_TARGETS,
  BOUTIQUE_TOWN_DOOR,
  BOUTIQUE_TOWN_RETURN,
} from '../boutiqueLayout';
import { HOUSE_TOWN_DOOR } from '../familyHomeLayout';
import { BOUTIQUE_GEOMETRY, CURTAIN, curtainParts, DRAWER, STRAW_AT } from '../maps/boutiqueProps';
import { PET_SHOP_TOWN_DOOR } from '../petShopLayout';
import { POST_BANK_TOWN_DOOR } from '../postBankLayout';
import { SCHOOL_TOWN_DOOR } from '../schoolLayout';
import { merge } from '../toyKit';
import { ACTIVE_WORLD_MAPS, WORLD_MAP_REGISTRY } from '../worldNavigation';

const config = WORLD_MAP_REGISTRY.interior_boutique;
const distance = (p: { x: number; z: number }, portal: { position: [number, number, number] }) =>
  Math.hypot(p.x - portal.position[0], p.z - portal.position[2]);

const targets = Object.keys(BOUTIQUE_TARGETS) as BoutiqueTarget[];
const hitBox = (id: BoutiqueTarget) => {
  const { at, hit } = BOUTIQUE_TARGETS[id];
  return new THREE.Box3(
    new THREE.Vector3(at[0] - hit[0] / 2, at[1], at[2] - hit[2] / 2),
    new THREE.Vector3(at[0] + hit[0] / 2, at[1] + hit[1], at[2] + hit[2] / 2),
  );
};

/** Bounds of a prop after an optional pose, in the pose's coordinates. */
const bounds = (kind: keyof typeof BOUTIQUE_GEOMETRY, pose = new THREE.Matrix4()) => {
  const geometry = merge(BOUTIQUE_GEOMETRY[kind]()).applyMatrix4(pose);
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

describe('boutique interior layout', () => {
  it('is an active map whose spawn and street return do not bounce through a portal', () => {
    expect(ACTIVE_WORLD_MAPS).toContain('interior_boutique');
    expect(distance(config.defaultSpawn, BOUTIQUE_EXIT)).toBeGreaterThan(BOUTIQUE_EXIT.proximityRadius);
    const doors = [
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
      expect(distance(BOUTIQUE_TOWN_RETURN, door)).toBeGreaterThan(door.proximityRadius);
    }
    for (const { npcPosition } of CITY_QUESTS) {
      if (npcPosition) expect(distance(npcPosition, BOUTIQUE_TOWN_DOOR)).toBeGreaterThan(1);
    }
  });

  it('puts the town door east of the boutique, off both roads and clear of the facade props', () => {
    const [x, , z] = BOUTIQUE_TOWN_DOOR.position;
    const r = BOUTIQUE_TOWN_DOOR.radius;
    expect(x - r).toBeGreaterThan(-8.4); // clothing store lot (NeighborhoodMap obstacle)
    expect(x - r).toBeGreaterThan(-8.5); // owner standing outside (CityShops, x -8.7)
    expect(x + r).toBeLessThan(-7.5); // West Street
    expect(z + r).toBeLessThan(-1.5); // main avenue
    expect(BOUTIQUE_TOWN_RETURN.x).toBeLessThan(-7.5);
    expect(BOUTIQUE_TOWN_RETURN.z).toBeLessThan(-1.5);
    expect(BOUTIQUE_TOWN_RETURN.x).toBeGreaterThan(-8.4);
  });

  it('spawns outside the furniture and keeps every target off the way to the exit', () => {
    const { x, z } = config.defaultSpawn;
    for (const o of BOUTIQUE_OBSTACLES) {
      expect(x > o.minX && x < o.maxX && z > o.minZ && z < o.maxZ).toBe(false);
    }
    // a corridor as wide as the doormat ring, from just behind the spawn to the exit
    const way = new THREE.Box3(
      new THREE.Vector3(-BOUTIQUE_EXIT.radius, 0, z - 0.4),
      new THREE.Vector3(BOUTIQUE_EXIT.radius, 2, BOUTIQUE_EXIT.position[2] + BOUTIQUE_EXIT.radius),
    );
    for (const id of targets) expect(hitBox(id).intersectsBox(way), id).toBe(false);
    for (const o of BOUTIQUE_OBSTACLES) {
      expect(o.minX < way.max.x && o.maxX > way.min.x && o.minZ < way.max.z && o.maxZ > way.min.z).toBe(false);
    }
  });

  it('keeps props and their moving parts inside their own hit box', () => {
    const inside = (id: BoutiqueTarget, local: THREE.Box3) => {
      const world = local.clone().translate(new THREE.Vector3(...BOUTIQUE_TARGETS[id].at));
      // float32 vertices: a prop resting on its base may sit a hair under it
      expect(hitBox(id).expandByScalar(1e-6).containsBox(world), `${id} ${JSON.stringify(world)}`).toBe(true);
    };
    for (const id of ['bigCoat', 'smallCoat', 'redCoat', 'scarf'] as const) inside(id, bounds(id));

    inside('hat', bounds('hatStand'));
    inside('hat', bounds('strawHat', move(...STRAW_AT)));

    inside('mirror', bounds('mirrorFrame'));
    for (const kind of ['reflectionBig', 'reflectionSmall'] as const) inside('mirror', bounds(kind, move(0, 0, 0.032)));

    for (const open of [1, CURTAIN.open]) {
      const cloth = merge(curtainParts()).scale(open, 1, 1).translate(...CURTAIN.anchor);
      cloth.computeBoundingBox();
      inside('curtain', cloth.boundingBox!);
    }

    inside('register', bounds('register'));
    inside('register', bounds('receipt', move(-0.24, 0.14, -0.11)));
    for (const slid of [0, DRAWER.travel]) inside('register', bounds('drawer', move(-0.08, 0.055, DRAWER.z + slid)));
  });

  it('makes the big coat clearly bigger than the small one', () => {
    const size = (kind: 'bigCoat' | 'smallCoat') => bounds(kind).getSize(new THREE.Vector3());
    expect(size('bigCoat').x).toBeGreaterThan(size('smallCoat').x * 1.4);
    expect(size('bigCoat').y).toBeGreaterThan(size('smallCoat').y * 1.3);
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
      merge(BOUTIQUE_GEOMETRY.furniture()),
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
      expect(Math.abs(BOUTIQUE_TARGETS[id].at[0]), id).toBeLessThanOrEqual(2.4);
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
      const { at, hit } = BOUTIQUE_TARGETS[id];
      expect(toScreen(new THREE.Vector3(at[0], at[1] + hit[1] + 0.4, at[2])).y, id).toBeGreaterThan(top);
    }

    for (const [i, a] of targets.entries()) {
      for (const b of targets.slice(i + 1)) expect(hitBox(a).intersectsBox(hitBox(b)), `${a}/${b}`).toBe(false);
    }

    const [x, y, z] = BOUTIQUE_EXIT.position;
    const r = BOUTIQUE_EXIT.radius;
    for (const [dx, dz] of [[-r, 0], [r, 0], [0, -r], [0, r]]) {
      const p = toScreen(new THREE.Vector3(x + dx, y, z + dz));
      expect(p.x).toBeGreaterThan(0);
      expect(p.x).toBeLessThan(width);
      expect(p.y).toBeGreaterThan(top);
      expect(p.y).toBeLessThan(height - bottom);
    }
  });
});
