import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { ConstructionTarget } from '../../domain/constructionVisit';
import { CITY_QUESTS } from '../../domain/inventoryAndQuests';
import { BAKERY_TOWN_DOOR } from '../bakeryLayout';
import { BARBER_TOWN_DOOR } from '../barberLayout';
import { BOOKSHOP_TOWN_DOOR } from '../bookshopLayout';
import { BOUTIQUE_TOWN_DOOR } from '../boutiqueLayout';
import {
  CONSTRUCTION_EXIT,
  CONSTRUCTION_OBSTACLES,
  CONSTRUCTION_TARGETS,
  CONSTRUCTION_TOWN_DOOR,
  CONSTRUCTION_TOWN_RETURN,
} from '../constructionLayout';
import { HOUSE_TOWN_DOOR } from '../familyHomeLayout';
import { BOARD, BUILT, CONSTRUCTION_GEOMETRY, DROP, HAMMER, LOOSE, TAPE, WALL } from '../maps/constructionProps';
import { PET_SHOP_TOWN_DOOR } from '../petShopLayout';
import { POST_BANK_TOWN_DOOR } from '../postBankLayout';
import { SCHOOL_TOWN_DOOR } from '../schoolLayout';
import { TECH_SHOP_TOWN_DOOR } from '../techShopLayout';
import { TIRE_SHOP_TOWN_DOOR, TIRE_SHOP_TOWN_RETURN } from '../tireShopLayout';
import { merge } from '../toyKit';
import { ACTIVE_WORLD_MAPS, WORLD_MAP_REGISTRY } from '../worldNavigation';

const config = WORLD_MAP_REGISTRY.interior_construction;
const distance = (p: { x: number; z: number }, portal: { position: [number, number, number] }) =>
  Math.hypot(p.x - portal.position[0], p.z - portal.position[2]);

const targets = Object.keys(CONSTRUCTION_TARGETS) as ConstructionTarget[];
const hitBox = (id: ConstructionTarget) => {
  const { at, hit } = CONSTRUCTION_TARGETS[id];
  return new THREE.Box3(
    new THREE.Vector3(at[0] - hit[0] / 2, at[1], at[2] - hit[2] / 2),
    new THREE.Vector3(at[0] + hit[0] / 2, at[1] + hit[1], at[2] + hit[2] / 2),
  );
};

/** Bounds of a prop after an optional pose, in the pose's coordinates. */
const bounds = (kind: keyof typeof CONSTRUCTION_GEOMETRY, pose = new THREE.Matrix4()) => {
  const geometry = merge(CONSTRUCTION_GEOMETRY[kind]()).applyMatrix4(pose);
  geometry.computeBoundingBox();
  return geometry.boundingBox!;
};
const move = ([x, y, z]: readonly [number, number, number], dy = 0) => new THREE.Matrix4().makeTranslation(x, y + dy, z);
const turnZ = (angle: number) => new THREE.Matrix4().makeRotationZ(angle);
const scaled = (x: number, y = x, z = x) => new THREE.Matrix4().makeScale(x, y, z);
const inside = (id: ConstructionTarget, local: THREE.Box3, what: string = id) => {
  const placed = local.clone().translate(new THREE.Vector3(...CONSTRUCTION_TARGETS[id].at));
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

describe('construction interior layout', () => {
  it('is an active map whose spawn and street return do not bounce through a portal', () => {
    expect(ACTIVE_WORLD_MAPS).toContain('interior_construction');
    expect(distance(config.defaultSpawn, CONSTRUCTION_EXIT)).toBeGreaterThan(CONSTRUCTION_EXIT.proximityRadius);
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
    for (const door of doors) {
      expect(distance(CONSTRUCTION_TOWN_RETURN, door)).toBeGreaterThan(door.proximityRadius);
    }
    // nor does leaving the tire shop next door
    expect(distance(TIRE_SHOP_TOWN_RETURN, CONSTRUCTION_TOWN_DOOR)).toBeGreaterThan(
      CONSTRUCTION_TOWN_DOOR.proximityRadius,
    );
    for (const { npcPosition } of CITY_QUESTS) {
      if (!npcPosition) continue;
      expect(distance(npcPosition, CONSTRUCTION_TOWN_DOOR)).toBeGreaterThan(1);
      expect(Math.hypot(npcPosition.x - CONSTRUCTION_TOWN_RETURN.x, npcPosition.z - CONSTRUCTION_TOWN_RETURN.z)).toBeGreaterThan(1);
    }
  });

  it('puts the town door inside the map, off the road and clear of the lot and its props', () => {
    const [x, , z] = CONSTRUCTION_TOWN_DOOR.position;
    const r = CONSTRUCTION_TOWN_DOOR.radius;
    const town = WORLD_MAP_REGISTRY.town.bounds;
    const { x: rx, z: rz } = CONSTRUCTION_TOWN_RETURN;
    expect(x + r).toBeLessThan(town.maxX);
    expect(rx).toBeLessThan(town.maxX);
    expect(z + r).toBeLessThan(5.5); // South Avenue
    expect(rz).toBeLessThan(5.5);
    // CityShops InteractiveConstructionSite (16.6, 3.4), turned around:
    // [minX, maxX, minZ, maxZ] of the lot (NeighborhoodMap obstacles) and what stands in front of it
    const props = {
      siteLot: [15.2, 18.0, 2.35, 4.45],
      worker: [15.2, 15.68, 4.42, 4.78],
      barrel: [15.67, 16.01, 4.39, 4.73],
      cone: [15.92, 16.16, 4.54, 4.78],
      eastCone: [17.66, 17.9, 4.54, 4.78],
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
    for (const o of CONSTRUCTION_OBSTACLES) {
      expect(x > o.minX && x < o.maxX && z > o.minZ && z < o.maxZ).toBe(false);
    }
    // a corridor as wide as the doormat ring, from just behind the spawn to the exit
    const way = new THREE.Box3(
      new THREE.Vector3(-CONSTRUCTION_EXIT.radius, 0, z - 0.4),
      new THREE.Vector3(CONSTRUCTION_EXIT.radius, 2, CONSTRUCTION_EXIT.position[2] + CONSTRUCTION_EXIT.radius),
    );
    for (const id of targets) expect(hitBox(id).intersectsBox(way), id).toBe(false);
    for (const o of CONSTRUCTION_OBSTACLES) {
      expect(o.minX < way.max.x && o.maxX > way.min.x && o.minZ < way.max.z && o.maxZ > way.min.z).toBe(false);
    }
  });

  it('keeps props and their moving parts inside their own hit box', () => {
    const helmet = move(LOOSE.helmet.at).multiply(new THREE.Matrix4().makeRotationX(LOOSE.helmet.tilt));
    inside('helmet', bounds('helmet', helmet));
    inside('stone', bounds('stonePile'));
    inside('stone', bounds('stone', move(LOOSE.stone)), 'loose stone');
    inside('bricks', bounds('brickPile'));
    for (const lift of [0, LOOSE.brickLift]) inside('bricks', bounds('brick', move(LOOSE.brick, lift)), 'loose brick');
    inside('wood', bounds('lumber'));
    inside('wood', bounds('board', move(LOOSE.board)), 'loose board');
    inside('tape', bounds('tape', move(LOOSE.tape).multiply(scaled(TAPE.restScale))));
    const lying = move(LOOSE.hammer)
      .multiply(new THREE.Matrix4().makeRotationX(-Math.PI / 2))
      .multiply(scaled(HAMMER.restScale));
    inside('hammer', bounds('hammer', lying), 'hammer on the bench');
    inside('saw', bounds('saw', move([0, 0.4, 0])));

    // everything the visit adds to the wall, from where it appears to where it settles
    const wallHeight = WALL.course * (WALL.courses + 1);
    inside(
      'wall',
      new THREE.Box3(
        new THREE.Vector3(-WALL.width / 2, 0, -WALL.depth / 2),
        new THREE.Vector3(WALL.width / 2, wallHeight + DROP, WALL.depth / 2),
      ),
      'bricks',
    );
    for (const drop of [0, DROP]) {
      inside('wall', bounds('stone', move(BUILT.stone, drop)), 'stone at the wall');
      inside('wall', bounds('board', move(BUILT.board, drop)), 'board on the wall');
    }
    inside('wall', bounds('tapeCase', move(BUILT.tape).multiply(scaled(TAPE.caseScale))), 'tape case');
    inside('wall', bounds('blade', move(BUILT.tape, TAPE.bladeBase)), 'blade');
    for (const angle of [0, HAMMER.swing / 2, HAMMER.swing]) {
      inside('wall', bounds('hammer', move(HAMMER.pivot).multiply(turnZ(angle))), `hammer at ${angle}`);
    }
  });

  it('lays the board on the new course, taller than before, with the tape reaching past it', () => {
    const wallHeight = WALL.course * (WALL.courses + 1);
    expect(BUILT.board[1]).toBeCloseTo(wallHeight);
    expect(BOARD.length).toBeLessThan(WALL.width);
    expect(TAPE.bladeBase + TAPE.blade).toBeGreaterThan(wallHeight);
    // at rest the head of the hammer sits on the board
    const blow = bounds('hammer', move(HAMMER.pivot));
    expect(blow.min.y).toBeCloseTo(BUILT.board[1] + BOARD.height, 5);
    expect(Math.abs(HAMMER.pivot[0] + HAMMER.length)).toBeLessThan(BOARD.length / 2);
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
    const furniture = new THREE.Mesh(merge(CONSTRUCTION_GEOMETRY.furniture()), material);

    for (const id of targets) {
      const box = hitBox(id);
      const corners = [box.min.x, box.max.x].flatMap((x) =>
        [box.min.y, box.max.y].flatMap((y) =>
          [box.min.z, box.max.z].map((z) => toScreen(new THREE.Vector3(x, y, z))),
        ),
      );
      const xs = corners.map((c) => c.x);
      const ys = corners.map((c) => c.y);
      expect(Math.abs(CONSTRUCTION_TARGETS[id].at[0]), id).toBeLessThanOrEqual(2.4);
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
          // nor does the static furniture
          const blocker = new THREE.Raycaster(ray.origin, ray.direction, 0, camera.position.distanceTo(point));
          expect(blocker.intersectObject(furniture), `furniture over ${id} at ${dx},${dy}`).toHaveLength(0);
        }
      }

      // The hint arrow stays below the top bars (HintMarker: base at hit + 0.22, bob 0.06, half height 0.12).
      const { at, hit } = CONSTRUCTION_TARGETS[id];
      expect(toScreen(new THREE.Vector3(at[0], at[1] + hit[1] + 0.4, at[2])).y, id).toBeGreaterThan(top);
    }

    for (const [i, a] of targets.entries()) {
      for (const b of targets.slice(i + 1)) expect(hitBox(a).intersectsBox(hitBox(b)), `${a}/${b}`).toBe(false);
    }

    const [x, y, z] = CONSTRUCTION_EXIT.position;
    const r = CONSTRUCTION_EXIT.radius;
    for (const [dx, dz] of [[-r, 0], [r, 0], [0, -r], [0, r]]) {
      const p = toScreen(new THREE.Vector3(x + dx, y, z + dz));
      expect(p.x).toBeGreaterThan(0);
      expect(p.x).toBeLessThan(width);
      expect(p.y).toBeGreaterThan(top);
      expect(p.y).toBeLessThan(height - bottom);
    }
  });
});
