import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { hotelFacadeGeometry } from '../HotelFacade';
import { HOTEL_TARGETS, HOTEL_TOWN_BUILDING, HOTEL_TOWN_DOOR, HOTEL_TOWN_OBSTACLES, type HotelSpot } from '../hotelLayout';
import {
  DOOR_EDGE,
  DOOR_OPEN_SCALE,
  HANDSET_AT,
  HANDSET_LIFT,
  HOTEL_GEOMETRY,
  LAMP_SHADE,
  LID_HINGE,
  LID_OPEN,
  PILLOW_ASKEW,
  PILLOW_AT,
  PILLOW_X,
  type HotelKind,
} from '../maps/hotelProps';
import { merge } from '../toyKit';

const hitBox = ({ at, hit }: HotelSpot) =>
  new THREE.Box3(new THREE.Vector3(-hit[0] / 2, 0, -hit[2] / 2), new THREE.Vector3(hit[0] / 2, hit[1], hit[2] / 2)).translate(
    new THREE.Vector3(...at),
  );

/** Box of a piece placed like its group in the scene, in its target's coordinates, then in the world. */
function placed(target: keyof typeof HOTEL_TARGETS, kind: HotelKind, at: readonly number[] = [0, 0, 0], rot = [0, 0, 0], sx = 1) {
  const geometry = merge(HOTEL_GEOMETRY[kind]());
  geometry.applyMatrix4(
    new THREE.Matrix4().compose(
      new THREE.Vector3(...(at as [number, number, number])),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...(rot as [number, number, number]))),
      new THREE.Vector3(sx, 1, 1),
    ),
  );
  geometry.computeBoundingBox();
  return geometry.boundingBox!.clone().translate(new THREE.Vector3(...HOTEL_TARGETS[target].at));
}
const expectInside = (target: keyof typeof HOTEL_TARGETS, piece: THREE.Box3, what: string) =>
  expect(hitBox(HOTEL_TARGETS[target]).expandByScalar(1e-6).containsBox(piece), `${what} ${JSON.stringify(piece)}`).toBe(true);

describe('hotel props', () => {
  it('keeps the elevator and its doors, shut and open, inside the hit box', () => {
    expectInside('elevator', placed('elevator', 'elevator'), 'frame');
    for (const scale of [1, DOOR_OPEN_SCALE]) {
      for (const side of [-1, 1]) expectInside('elevator', placed('elevator', 'elevatorDoor', [side * DOOR_EDGE, 0, 0], [0, 0, 0], side * scale), 'door');
    }
  });

  it('keeps everything that moves or appears inside its own hit box', () => {
    expectInside('key', placed('key', 'roomKey'), 'room key');
    for (const [y, tilt] of [[HANDSET_AT[1], 0], [HANDSET_AT[1] + HANDSET_LIFT, 0.35]]) {
      expectInside('phone', placed('phone', 'handset', [HANDSET_AT[0], y, HANDSET_AT[2]], [0, 0, tilt]), 'handset');
    }
    for (const angle of [0, LID_OPEN]) expectInside('suitcase', placed('suitcase', 'suitcaseLid', LID_HINGE, [angle, 0, 0]), 'lid');
    expectInside('suitcase', placed('suitcase', 'suitcase'), 'suitcase');
    for (const s of [-1, 1]) {
      expectInside('pillow', placed('pillow', 'pillow', [s * PILLOW_X, PILLOW_AT[1], PILLOW_AT[2]]), 'pillow set');
      expectInside(
        'pillow',
        placed('pillow', 'pillow', [s * PILLOW_X, PILLOW_AT[1], PILLOW_AT[2] + PILLOW_ASKEW.z], [0, s * PILLOW_ASKEW.yaw, 0]),
        'pillow askew',
      );
    }
    expectInside('pillow', placed('pillow', 'chocolate'), 'chocolate');
    expectInside('towel', placed('towel', 'towel'), 'towel');
    expectInside('lamp', placed('lamp', 'lamp'), 'lamp');
    const [x, y, z] = HOTEL_TARGETS.lamp.at;
    const shade = new THREE.Box3().setFromCenterAndSize(
      new THREE.Vector3(x, y + LAMP_SHADE.y, z),
      new THREE.Vector3(LAMP_SHADE.bottom * 2, LAMP_SHADE.height, LAMP_SHADE.bottom * 2),
    );
    expectInside('lamp', shade, 'shade');
  });

  it('keeps the town facade on its footprint, with only the mat in front, short of the door', () => {
    const { solid, glow, front } = hotelFacadeGeometry();
    const [bx, bz] = HOTEL_TOWN_BUILDING;
    const [lot] = HOTEL_TOWN_OBSTACLES;
    for (const geometry of [solid, glow]) {
      geometry.computeBoundingBox();
      const { min, max } = geometry.boundingBox!;
      expect(bx + min.x).toBeGreaterThanOrEqual(lot.minX);
      expect(bx + max.x).toBeLessThanOrEqual(lot.maxX);
      expect(bz + min.z).toBeGreaterThanOrEqual(lot.minZ);
      expect(bz + max.z).toBeLessThanOrEqual(lot.maxZ);
    }
    front.computeBoundingBox();
    expect(bz + front.boundingBox!.max.z).toBeLessThan(HOTEL_TOWN_DOOR.position[2]);
  });
});
