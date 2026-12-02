import type { HospitalTarget } from '../domain/hospitalVisit';
import type { TapSpot } from './familyHomeLayout';
import { lotBox, type Aabb, type AvatarPose } from './worldNavigation';

export interface HospitalSpot extends TapSpot {
  /**
   * Where a tap walks the avatar to, as [x, z]: a phone only shows a few metres around it.
   * All in the open lane in front of the furniture, so a straight walk never meets any.
   */
  stand: [number, number];
}

/** Interior bounds the scene must register (as wide as the supermarket: four stations in a row). */
export const HOSPITAL_BOUNDS = { minX: -5.6, maxX: 5.6, minZ: -3.2, maxZ: 4.2 };
/** Where the avatar enters, on the open floor in front of the stations and out of reach of the door mat. */
export const HOSPITAL_SPAWN = { x: 0, y: 0.06, z: 2.4, yaw: Math.PI };

/**
 * Four stations west to east, each a piece of furniture on the floor with a model on the wall shelf above it:
 * desk (thermometer, head), exam cart (stethoscope, stomach), water table (water, arm) and couch (bed).
 * The doctor is on the east wall and repeats what she asked for.
 */
const LANE_Z = -0.6;
export const HOSPITAL_TARGETS: Record<HospitalTarget, HospitalSpot> = {
  thermometer: { at: [-3.6, 0.4, -1.8], hit: [1.6, 1.0, 0.8], stand: [-3.6, LANE_Z] },
  head: { at: [-3.6, 1.1, -2.84], hit: [1.6, 0.85, 0.68], stand: [-3.6, LANE_Z] },
  stethoscope: { at: [-1.2, 0.4, -1.8], hit: [1.6, 1.0, 0.8], stand: [-1.2, LANE_Z] },
  stomach: { at: [-1.2, 1.1, -2.84], hit: [1.6, 0.85, 0.68], stand: [-1.2, LANE_Z] },
  water: { at: [1.2, 0.4, -1.8], hit: [1.6, 1.0, 0.8], stand: [1.2, LANE_Z] },
  arm: { at: [1.2, 1.1, -2.84], hit: [1.6, 0.85, 0.68], stand: [1.2, LANE_Z] },
  bed: { at: [3.6, 0.4, -1.8], hit: [1.6, 1.0, 0.8], stand: [3.6, LANE_Z] },
  doctor: { at: [4.9, 0, 1.6], hit: [1.2, 1.5, 1.8], stand: [3.3, 1.6] },
};

export const HOSPITAL_OBSTACLES: readonly Aabb[] = [
  lotBox(-3.6, -1.8, 0.85, 0.35), // desk
  lotBox(-1.2, -1.8, 0.85, 0.35), // exam cart
  lotBox(1.2, -1.8, 0.85, 0.35), // water table
  lotBox(3.6, -1.8, 0.85, 0.35), // couch
  lotBox(4.9, 1.6, 0.6, 0.9), // doctor and her desk
  lotBox(-5.0, 1.7, 0.4, 1.1), // waiting chairs
  lotBox(4.75, -1.8, 0.25, 0.25), // stool by the couch
  lotBox(5.0, -2.5, 0.5, 0.5), // curtain screen
];

/** Doormat inside the clinic. */
export const HOSPITAL_EXIT = {
  position: [0, 0.04, 3.0] as [number, number, number],
  radius: 0.5,
  proximityRadius: 0.55,
};

/**
 * North park, west of the fountain and east of West Street (x -7.5..-5.7), north of the Fruit Market plaza (z -4.8):
 * free ground, front on +z like the neighbours.
 */
export const HOSPITAL_TOWN_BUILDING: [number, number] = [-4.3, -8.2];
export const HOSPITAL_TOWN_OBSTACLES: readonly Aabb[] = [
  lotBox(HOSPITAL_TOWN_BUILDING[0], HOSPITAL_TOWN_BUILDING[1], 1.25, 1.0),
];

/** In front of the facade, 0.8 m short of it and 1.4 m north of the plaza. */
export const HOSPITAL_TOWN_DOOR = {
  position: [-4.3, 0.04, -6.4] as [number, number, number],
  radius: 0.26,
  proximityRadius: 0.26,
};

/** East of the door on the same row (walking west reaches it), off the plaza, out of its reach. */
export const HOSPITAL_TOWN_RETURN: AvatarPose = { x: -3.5, y: 0.06, z: -6.4, yaw: 0 };
