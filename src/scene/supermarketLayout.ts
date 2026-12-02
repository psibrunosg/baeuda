import type { SupermarketTarget } from '../domain/supermarketVisit';
import type { TapSpot } from './familyHomeLayout';
import { lotBox, type Aabb, type AvatarPose } from './worldNavigation';

export interface SupermarketSpot extends TapSpot {
  /**
   * Where a tap walks the avatar to, as [x, z]: a phone only shows a few metres around it.
   * All in the open lane in front of the aisles, so a straight walk never meets a shelf.
   */
  stand: [number, number];
}

/** Interior bounds the scene must register (the shop is wider than the other interiors: four aisles in a row). */
export const SUPERMARKET_BOUNDS = { minX: -5.6, maxX: 5.6, minZ: -3.2, maxZ: 4.2 };
/** Where the avatar enters, on the open floor in front of the aisles and out of reach of the door mat. */
export const SUPERMARKET_SPAWN = { x: 0, y: 0.06, z: 2.4, yaw: Math.PI };

/** Aisles west to east in the order of the list: produce, bakery, dairy and drinks, grocery. The cashier is last. */
const LANE_Z = -0.6;
export const SUPERMARKET_TARGETS: Record<SupermarketTarget, SupermarketSpot> = {
  apple: { at: [-3.6, 0.4, -1.8], hit: [1.6, 1.0, 0.8], stand: [-3.6, LANE_Z] },
  bread: { at: [-1.2, 0.4, -1.8], hit: [1.6, 1.0, 0.8], stand: [-1.2, LANE_Z] },
  // dairy and grocery have two products each, in two rows: milk and cereal on the gondola,
  // water in the lit fridge and rice on the rack, both against the back wall above the gondola
  milk: { at: [1.2, 0.4, -1.8], hit: [1.6, 1.0, 0.8], stand: [1.2, LANE_Z] },
  water: { at: [1.2, 1.1, -2.84], hit: [1.6, 0.85, 0.68], stand: [1.2, LANE_Z] },
  cereal: { at: [3.6, 0.4, -1.8], hit: [1.6, 1.0, 0.8], stand: [3.6, LANE_Z] },
  rice: { at: [3.6, 1.1, -2.84], hit: [1.6, 0.85, 0.68], stand: [3.6, LANE_Z] },
  // the till and the operator behind it, on the east wall; the learner pays from the west side
  cashier: { at: [4.9, 0, 1.6], hit: [1.2, 1.5, 1.8], stand: [3.3, 1.6] },
};

export const SUPERMARKET_OBSTACLES: readonly Aabb[] = [
  lotBox(-3.6, -1.8, 0.85, 0.35), // produce
  lotBox(-1.2, -1.8, 0.85, 0.35), // bakery
  lotBox(1.2, -1.8, 0.85, 0.35), // dairy and drinks
  lotBox(3.6, -1.8, 0.85, 0.35), // grocery
  lotBox(4.9, 1.6, 0.6, 0.9), // checkout counter and operator
];

/** Doormat inside the shop. */
export const SUPERMARKET_EXIT = {
  position: [0, 0.04, 3.0] as [number, number, number],
  radius: 0.5,
  proximityRadius: 0.55,
};

/**
 * East of the river, north of the Tech and Barber plaza (z -4.8): free ground, front on +z like the neighbours.
 * Open ground only to the north of the river's head and to the west of the building (see the layout test).
 */
export const SUPERMARKET_TOWN_BUILDING: [number, number] = [15.0, -8.2];
export const SUPERMARKET_TOWN_OBSTACLES: readonly Aabb[] = [
  lotBox(SUPERMARKET_TOWN_BUILDING[0], SUPERMARKET_TOWN_BUILDING[1], 1.25, 1.0),
];

/** In front of the facade, 0.8 m short of it and 1.6 m north of the plaza. */
export const SUPERMARKET_TOWN_DOOR = {
  position: [15.0, 0.04, -6.4] as [number, number, number],
  radius: 0.26,
  proximityRadius: 0.26,
};

/** West of the door, off the plaza, out of its reach. */
export const SUPERMARKET_TOWN_RETURN: AvatarPose = { x: 14.3, y: 0.06, z: -6.1, yaw: 0 };
