import type { ObservatoryTarget } from '../domain/observatoryVisit';
import type { TapSpot } from './familyHomeLayout';
import { lotBox, type Aabb, type AvatarPose } from './worldNavigation';

export interface ObservatorySpot extends TapSpot {
  /** Open floor in front of it, as [x, z], walked by the layout tests; a tap itself does not move the avatar. */
  stand: [number, number];
}

/** Interior bounds the scene must register (same as the hotel). */
export const OBSERVATORY_BOUNDS = { minX: -5.6, maxX: 5.6, minZ: -3.2, maxZ: 4.2 };
export const OBSERVATORY_SPAWN = { x: 0, y: 0.06, z: 2.4, yaw: Math.PI };

/**
 * Greenhouse west of x = 0 (pot in the garden bed, seed shelf over the watering can, Nova) and
 * observatory east of it (planet, telescope, star over the star chart).
 */
const LANE_Z = -0.5;
export const OBSERVATORY_TARGETS: Record<ObservatoryTarget, ObservatorySpot> = {
  bed: { at: [-4.6, 0, -2.7], hit: [1.5, 0.65, 0.9], stand: [-4.6, LANE_Z] },
  plant: { at: [-4.6, 0.66, -2.8], hit: [1.5, 1.05, 0.6], stand: [-4.6, LANE_Z] },
  seeds: { at: [-2.75, 1.1, -2.84], hit: [1.5, 0.85, 0.68], stand: [-2.75, LANE_Z] },
  can: { at: [-2.75, 0.4, -1.8], hit: [1.5, 1.0, 0.8], stand: [-2.75, LANE_Z] },
  astronomer: { at: [-1.05, 0, -2.2], hit: [1.55, 1.8, 1.0], stand: [-1.05, LANE_Z] },
  planet: { at: [1.35, 1.1, -2.84], hit: [1.55, 0.85, 0.68], stand: [1.35, LANE_Z] },
  telescope: { at: [3.1, 0, -2.5], hit: [1.5, 1.5, 0.9], stand: [3.1, LANE_Z] },
  star: { at: [4.7, 1.1, -2.84], hit: [1.55, 0.85, 0.68], stand: [4.7, LANE_Z] },
  chart: { at: [4.7, 0.4, -1.8], hit: [1.55, 1.0, 0.8], stand: [4.7, LANE_Z] },
};

/** The glass partition between greenhouse and dome: from the back wall to short of the lane. */
export const OBSERVATORY_DIVIDER = { x: 0, minZ: -3.2, maxZ: -1.2, halfX: 0.08 };

export const OBSERVATORY_OBSTACLES: readonly Aabb[] = [
  lotBox(-4.6, -2.8, 0.75, 0.4), // garden bed
  lotBox(-2.75, -1.8, 0.65, 0.4), // potting table
  lotBox(-1.05, -2.2, 0.45, 0.35), // Nova
  lotBox(OBSERVATORY_DIVIDER.x, -2.2, 0.1, 1.0), // divider
  lotBox(3.1, -2.4, 0.7, 0.55), // telescope
  lotBox(4.7, -1.8, 0.55, 0.35), // chart stand
  lotBox(-5.15, 3.4, 0.35, 0.35), // palm
  lotBox(5.15, 3.4, 0.35, 0.35), // globe
];

/** Doormat inside. */
export const OBSERVATORY_EXIT = {
  position: [0, 0.04, 3.0] as [number, number, number],
  radius: 0.5,
  proximityRadius: 0.55,
};

/** The little park west of the bookshop, between the residential lane and the main avenue; front on +z. */
export const OBSERVATORY_TOWN_BUILDING: [number, number] = [-16.85, -3.7];
export const OBSERVATORY_TOWN_OBSTACLES: readonly Aabb[] = [
  lotBox(OBSERVATORY_TOWN_BUILDING[0], OBSERVATORY_TOWN_BUILDING[1], 0.9, 0.75),
];

export const OBSERVATORY_TOWN_DOOR = {
  position: [-16.49, 0.04, -2.25] as [number, number, number],
  radius: 0.26,
  proximityRadius: 0.26,
};

/** East of the door, on the way back to the avenue, out of reach of the door and of the farm gate. */
export const OBSERVATORY_TOWN_RETURN: AvatarPose = { x: -15.85, y: 0.06, z: -2.25, yaw: 0 };
