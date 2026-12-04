import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { observatoryFacadeGeometry } from '../ObservatoryFacade';
import { OBSERVATORY_TARGETS, OBSERVATORY_TOWN_BUILDING, OBSERVATORY_TOWN_DOOR, OBSERVATORY_TOWN_OBSTACLES } from '../observatoryLayout';
import {
  OBSERVATORY_GEOMETRY,
  SKY_AT,
  SPROUT_AT,
  TUBE_AIMED,
  TUBE_PIVOT,
  TUBE_REST,
  type ObservatoryKind,
} from '../maps/observatoryProps';
import { merge, type Vec3 } from '../toyKit';

type Target = keyof typeof OBSERVATORY_TARGETS;

/** The piece, placed like its group in the scene, stays within its target's box (supports may go below it). */
function expectInside(target: Target, kind: ObservatoryKind, at: Vec3 = [0, 0, 0], rot: Vec3 = [0, 0, 0]) {
  const geometry = merge(OBSERVATORY_GEOMETRY[kind]());
  geometry.applyQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(...(rot as [number, number, number]))));
  geometry.translate(...(at as [number, number, number]));
  geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox!;
  const [w, h, d] = OBSERVATORY_TARGETS[target].hit;
  const what = `${kind} ${JSON.stringify(geometry.boundingBox)}`;
  expect(Math.max(-min.x, max.x), what).toBeLessThanOrEqual(w / 2);
  expect(Math.max(-min.z, max.z), what).toBeLessThanOrEqual(d / 2);
  expect(max.y, what).toBeLessThanOrEqual(h);
}

describe('observatory props', () => {
  it('keeps every piece, moving ones included, inside its own hit box', () => {
    expectInside('seeds', 'seedShelf');
    expectInside('can', 'can', [-0.1, 0, 0]);
    expectInside('bed', 'bed');
    expectInside('plant', 'mound');
    expectInside('plant', 'pot');
    expectInside('plant', 'sprout', SPROUT_AT);
    expectInside('telescope', 'tripod');
    for (const rot of [TUBE_REST, TUBE_AIMED]) expectInside('telescope', 'tube', TUBE_PIVOT, rot);
    expectInside('planet', 'planet', SKY_AT);
    expectInside('star', 'star', SKY_AT);
  });

  it('keeps the town facade on its footprint, with only the path in front, short of the door', () => {
    const { solid, glow, front } = observatoryFacadeGeometry();
    const [bx, bz] = OBSERVATORY_TOWN_BUILDING;
    const [lot] = OBSERVATORY_TOWN_OBSTACLES;
    for (const geometry of [solid, glow]) {
      geometry.computeBoundingBox();
      const { min, max } = geometry.boundingBox!;
      expect(bx + min.x).toBeGreaterThanOrEqual(lot.minX);
      expect(bx + max.x).toBeLessThanOrEqual(lot.maxX);
      expect(bz + min.z).toBeGreaterThanOrEqual(lot.minZ);
      expect(bz + max.z).toBeLessThanOrEqual(lot.maxZ);
    }
    front.computeBoundingBox();
    expect(bz + front.boundingBox!.max.z).toBeLessThan(OBSERVATORY_TOWN_DOOR.position[2]);
  });
});
