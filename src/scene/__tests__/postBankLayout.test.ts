import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { PostBankTarget } from '../../domain/postBankVisit';
import { CITY_QUESTS } from '../../domain/inventoryAndQuests';
import { BAKERY_TOWN_DOOR } from '../bakeryLayout';
import { BARBER_TOWN_DOOR } from '../barberLayout';
import { BOOKSHOP_TOWN_DOOR } from '../bookshopLayout';
import { HOUSE_TOWN_DOOR } from '../familyHomeLayout';
import { COIN, LETTER, MAILBOX, PARCEL, POST_BANK_GEOMETRY, SCALE, STAMP, stampPose } from '../maps/postBankProps';
import { PET_SHOP_TOWN_DOOR } from '../petShopLayout';
import {
  POST_BANK_EXIT,
  POST_BANK_OBSTACLES,
  POST_BANK_TARGETS,
  POST_BANK_TOWN_DOOR,
  POST_BANK_TOWN_RETURN,
} from '../postBankLayout';
import { SCHOOL_TOWN_DOOR } from '../schoolLayout';
import { merge } from '../toyKit';
import { ACTIVE_WORLD_MAPS, WORLD_MAP_REGISTRY } from '../worldNavigation';

const config = WORLD_MAP_REGISTRY.interior_post_bank;
const distance = (p: { x: number; z: number }, portal: { position: [number, number, number] }) =>
  Math.hypot(p.x - portal.position[0], p.z - portal.position[2]);

const targets = Object.keys(POST_BANK_TARGETS) as PostBankTarget[];
const hitBox = (id: PostBankTarget) => {
  const { at, hit } = POST_BANK_TARGETS[id];
  return new THREE.Box3(
    new THREE.Vector3(at[0] - hit[0] / 2, at[1], at[2] - hit[2] / 2),
    new THREE.Vector3(at[0] + hit[0] / 2, at[1] + hit[1], at[2] + hit[2] / 2),
  );
};

/** Bounds of a prop after an optional pose, in the pose's coordinates. */
const bounds = (kind: keyof typeof POST_BANK_GEOMETRY, pose = new THREE.Matrix4()) => {
  const geometry = merge(POST_BANK_GEOMETRY[kind]()).applyMatrix4(pose);
  geometry.computeBoundingBox();
  return geometry.boundingBox!;
};
const move = (x: number, y: number, z: number) => new THREE.Matrix4().makeTranslation(x, y, z);
const rotX = (a: number) => new THREE.Matrix4().makeRotationX(a);
const rotY = (a: number) => new THREE.Matrix4().makeRotationY(a);
const rotZ = (a: number) => new THREE.Matrix4().makeRotationZ(a);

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

describe('post office interior layout', () => {
  it('is an active map whose spawn and street return do not bounce through a portal', () => {
    expect(ACTIVE_WORLD_MAPS).toContain('interior_post_bank');
    expect(distance(config.defaultSpawn, POST_BANK_EXIT)).toBeGreaterThan(POST_BANK_EXIT.proximityRadius);
    const doors = [
      POST_BANK_TOWN_DOOR,
      PET_SHOP_TOWN_DOOR,
      BAKERY_TOWN_DOOR,
      BARBER_TOWN_DOOR,
      BOOKSHOP_TOWN_DOOR,
      SCHOOL_TOWN_DOOR,
      HOUSE_TOWN_DOOR,
    ];
    for (const door of doors) {
      expect(distance(POST_BANK_TOWN_RETURN, door)).toBeGreaterThan(door.proximityRadius);
    }
    const npc = CITY_QUESTS.find((q) => q.id === 'quest_postal_package')!.npcPosition!;
    expect(distance(npc, POST_BANK_TOWN_DOOR)).toBeGreaterThan(1);
  });

  it('puts the town door east of the post office, short of the bench and parked car', () => {
    const [x, , z] = POST_BANK_TOWN_DOOR.position;
    const r = POST_BANK_TOWN_DOOR.radius;
    expect(x - r).toBeGreaterThan(1.45); // Post & Bank lot (NeighborhoodMap obstacle)
    expect(x + r).toBeLessThan(3.35); // parked car lot
    expect(z).toBeGreaterThan(7.8);
    expect(z).toBeLessThan(9.8);
    expect(POST_BANK_TOWN_RETURN.x).toBeLessThan(3.35);
    expect(POST_BANK_TOWN_RETURN.z).toBeGreaterThan(9.8); // promenade in front of the facade
    expect(POST_BANK_TOWN_RETURN.z).toBeLessThan(12.6); // beach and sea
  });

  it('spawns outside the furniture and keeps every target off the way to the exit', () => {
    const { x, z } = config.defaultSpawn;
    for (const o of POST_BANK_OBSTACLES) {
      expect(x > o.minX && x < o.maxX && z > o.minZ && z < o.maxZ).toBe(false);
    }
    // a corridor as wide as the doormat ring, from just behind the spawn to the exit
    const way = new THREE.Box3(
      new THREE.Vector3(-POST_BANK_EXIT.radius, 0, z - 0.4),
      new THREE.Vector3(POST_BANK_EXIT.radius, 2, POST_BANK_EXIT.position[2] + POST_BANK_EXIT.radius),
    );
    for (const id of targets) expect(hitBox(id).intersectsBox(way), id).toBe(false);
    for (const o of POST_BANK_OBSTACLES) {
      expect(o.minX < way.max.x && o.maxX > way.min.x && o.minZ < way.max.z && o.maxZ > way.min.z).toBe(false);
    }
  });

  it('keeps props and their moving parts inside their own hit box', () => {
    const inside = (id: PostBankTarget, local: THREE.Box3) => {
      const world = local.clone().translate(new THREE.Vector3(...POST_BANK_TARGETS[id].at));
      // float32 vertices: a prop resting on its base may sit a hair under it
      expect(hitBox(id).expandByScalar(1e-6).containsBox(world), `${id} ${JSON.stringify(world)}`).toBe(true);
    };
    inside('letter', bounds('envelopeStack'));
    for (const taken of [0, 1]) {
      const pose = move(0, LETTER.y + taken * LETTER.lift, 0).multiply(rotX(taken * LETTER.tilt));
      inside('letter', bounds('envelope', pose));
    }

    inside('stamp', bounds('stampDesk'));
    inside('stamp', bounds('postmark', move(STAMP.markX, 0.022, 0)));
    for (let k = 0; k <= 1; k += 0.1) inside('stamp', bounds('rubberStamp', move(...stampPose(k))));

    inside('mailbox', bounds('mailbox'));
    for (const p of [0, 0.5, 1]) {
      const flag = move(...MAILBOX.flagAt).multiply(rotX(MAILBOX.flagDown * p));
      inside('mailbox', bounds('flag', flag));
      const at = (i: 0 | 1) => THREE.MathUtils.lerp(MAILBOX.from[i], MAILBOX.to[i], p);
      inside('mailbox', bounds('postedEnvelope', move(0, at(0), at(1))));
    }

    for (const hop of [0, PARCEL.hop]) inside('package', bounds('parcel', move(0, hop, 0).multiply(rotY(PARCEL.yaw))));

    inside('scale', bounds('scale'));
    const onPan = move(0, PARCEL.panY, 0).multiply(rotY(PARCEL.yaw));
    inside('scale', bounds('parcel', onPan.scale(new THREE.Vector3().setScalar(PARCEL.panScale))));
    const dial = move(...SCALE.dialAt).multiply(rotX(SCALE.dialTilt));
    inside('scale', bounds('dial', dial));
    for (const angle of [SCALE.empty, 0, SCALE.loaded]) {
      inside('scale', bounds('needle', dial.clone().multiply(move(0, 0, SCALE.needleZ)).multiply(rotZ(angle))));
    }

    inside('coin', bounds('coinSlot'));
    for (let spin = 0; spin < Math.PI; spin += Math.PI / 8) {
      for (const hop of [0, COIN.hop]) {
        inside('coin', bounds('coin', move(0, COIN.y + hop, 0).multiply(rotX(COIN.tilt)).multiply(rotY(spin))));
      }
    }

    inside('change', bounds('tray'));
    inside('change', bounds('changeCoins'));
    inside('atm', bounds('atm'));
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
      merge(POST_BANK_GEOMETRY.furniture()),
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
      expect(Math.abs(POST_BANK_TARGETS[id].at[0]), id).toBeLessThanOrEqual(2.4);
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
      const { at, hit } = POST_BANK_TARGETS[id];
      expect(toScreen(new THREE.Vector3(at[0], at[1] + hit[1] + 0.4, at[2])).y, id).toBeGreaterThan(top);
    }

    for (const [i, a] of targets.entries()) {
      for (const b of targets.slice(i + 1)) expect(hitBox(a).intersectsBox(hitBox(b)), `${a}/${b}`).toBe(false);
    }

    const [x, y, z] = POST_BANK_EXIT.position;
    const r = POST_BANK_EXIT.radius;
    for (const [dx, dz] of [[-r, 0], [r, 0], [0, -r], [0, r]]) {
      const p = toScreen(new THREE.Vector3(x + dx, y, z + dz));
      expect(p.x).toBeGreaterThan(0);
      expect(p.x).toBeLessThan(width);
      expect(p.y).toBeGreaterThan(top);
      expect(p.y).toBeLessThan(height - bottom);
    }
  });
});
