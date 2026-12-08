import type { CivicTarget } from '../domain/civicStationVisit';
import type { TapSpot } from './familyHomeLayout';
import { lotBox, type Aabb, type AvatarPose } from './worldNavigation';

/** Slots follow City Services (already checked against the camera), with each hit box fitted to its object. */
export const CIVIC_TARGETS: Record<CivicTarget, TapSpot> = {
  sam: { at: [-1.8, 0.02, -1.5], hit: [0.75, 1.25, 0.5] },
  rosa: { at: [1.8, 0.02, -1.5], hit: [0.75, 1.25, 0.5] },
  // the town map on the back wall, hung low so the hint arrow stays under the top bars
  address: { at: [0, 0.62, -2.1], hit: [1.2, 0.6, 0.2] },
  // the lost and found box on the table: the backpack and the umbrella side by side
  backpack: { at: [-0.52, 0.3, -0.65], hit: [0.9, 0.62, 0.6] },
  umbrella: { at: [0.52, 0.3, -0.65], hit: [0.9, 0.62, 0.6] },
  // the three arrows on their stands, each where it points
  left: { at: [-0.9, 0.2, 0.35], hit: [0.74, 0.36, 0.6] },
  straight: { at: [0, 0.2, 0.35], hit: [0.74, 0.36, 0.6] },
  right: { at: [0.9, 0.2, 0.35], hit: [0.74, 0.36, 0.6] },
  hydrant: { at: [-2.2, 0.02, -0.3], hit: [0.6, 0.8, 0.55] },
  cone: { at: [-2.2, 0.02, 0.75], hit: [0.66, 0.5, 0.5] },
  // far enough forward and low enough that Rosa's feet show behind it
  truck: { at: [2.15, 0.02, -0.1], hit: [0.9, 0.7, 1.1] },
  // low and in front of the truck, so the truck's nose stays in view
  radio: { at: [2.2, 0.3, 1.25], hit: [0.6, 0.42, 0.5] },
};

export const CIVIC_OBSTACLES: readonly Aabb[] = [
  lotBox(-1.8, -1.5, 0.35, 0.3), // Officer Sam
  lotBox(1.8, -1.5, 0.35, 0.3), // Firefighter Rosa
  lotBox(0, -0.65, 1.1, 0.4), // table with the lost and found box
  lotBox(0, 0.35, 1.35, 0.4), // arrow stands
  lotBox(-2.2, -0.3, 0.3, 0.3), // hydrant
  lotBox(-2.2, 0.75, 0.3, 0.25), // cone
  lotBox(2.15, -0.1, 0.45, 0.55), // fire truck
  lotBox(2.2, 1.25, 0.3, 0.25), // radio stand
];

/** Doormat inside the station. */
export const CIVIC_EXIT = {
  position: [0, 0.04, 2.8] as [number, number, number],
  radius: 0.5,
  proximityRadius: 0.55,
};

/**
 * North row, east of the top of West Street and west of the forest tree at (-3.8, -12.4): the way to the
 * mountain arch (z -10.7) passes in front, 0.75 m clear; the clinic is far enough south not to hide the door.
 */
export const CIVIC_TOWN_BUILDING: [number, number] = [-5.15, -12.0];
export const CIVIC_TOWN_OBSTACLES: readonly Aabb[] = [lotBox(CIVIC_TOWN_BUILDING[0], CIVIC_TOWN_BUILDING[1], 0.8, 0.55)];

export const CIVIC_TOWN_DOOR = {
  position: [-5.15, 0.04, -11.15] as [number, number, number],
  radius: 0.28,
  proximityRadius: 0.3,
};

/** West of the door, at the top of West Street, out of its reach (south of it the clinic would hide the avatar). */
export const CIVIC_TOWN_RETURN: AvatarPose = { x: -6.3, y: 0.06, z: -11.1, yaw: 0 };
