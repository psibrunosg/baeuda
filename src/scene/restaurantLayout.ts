import type { RestaurantTarget } from '../domain/restaurantVisit';
import type { TapSpot } from './familyHomeLayout';
import { lotBox, type Aabb, type AvatarPose } from './worldNavigation';

export interface RestaurantSpot extends TapSpot {
  /** Open floor in front of it, as [x, z], walked by the layout tests; a tap itself does not move the avatar. */
  stand: [number, number];
}

/** Interior bounds the scene must register (same as the hotel). */
export const RESTAURANT_BOUNDS = { minX: -5.6, maxX: 5.6, minZ: -3.2, maxZ: 4.2 };
export const RESTAURANT_SPAWN = { x: 0, y: 0.06, z: 2.4, yaw: Math.PI };

/**
 * Dining room west of x = 0 (table with the menu on it, the maître's podium, Marco) and the
 * open kitchen east of it: dishes on the pass (top row), nuts, bill and tip jar on the counter.
 */
const LANE_Z = -0.5;
const PASS = { y: 1.1, z: -2.84, hit: [1.55, 0.85, 0.68] as [number, number, number] };
const COUNTER = { y: 0.4, z: -1.8, hit: [1.55, 1.0, 0.8] as [number, number, number] };
export const KITCHEN_X = [1.35, 3.0, 4.65] as const;
export const RESTAURANT_TARGETS: Record<RestaurantTarget, RestaurantSpot> = {
  table: { at: [-4.6, 0, -2.7], hit: [1.5, 0.8, 0.9], stand: [-4.6, LANE_Z] },
  menu: { at: [-4.6, 0.81, -2.8], hit: [1.5, 1.05, 0.6], stand: [-4.6, LANE_Z] },
  book: { at: [-2.75, 0.4, -1.8], hit: [1.5, 1.0, 0.8], stand: [-2.75, LANE_Z] },
  waiter: { at: [-1.05, 0, -2.2], hit: [1.55, 1.8, 1.0], stand: [-1.05, LANE_Z] },
  starter: { at: [KITCHEN_X[0], PASS.y, PASS.z], hit: PASS.hit, stand: [KITCHEN_X[0], LANE_Z] },
  main: { at: [KITCHEN_X[1], PASS.y, PASS.z], hit: PASS.hit, stand: [KITCHEN_X[1], LANE_Z] },
  dessert: { at: [KITCHEN_X[2], PASS.y, PASS.z], hit: PASS.hit, stand: [KITCHEN_X[2], LANE_Z] },
  nuts: { at: [KITCHEN_X[0], COUNTER.y, COUNTER.z], hit: COUNTER.hit, stand: [KITCHEN_X[0], LANE_Z] },
  bill: { at: [KITCHEN_X[1], COUNTER.y, COUNTER.z], hit: COUNTER.hit, stand: [KITCHEN_X[1], LANE_Z] },
  tip: { at: [KITCHEN_X[2], COUNTER.y, COUNTER.z], hit: COUNTER.hit, stand: [KITCHEN_X[2], LANE_Z] },
};

/** Low wooden screen between the dining room and the kitchen: from the back wall to short of the lane. */
export const RESTAURANT_DIVIDER = { x: 0, minZ: -3.2, maxZ: -1.2, halfX: 0.08 };

export const RESTAURANT_OBSTACLES: readonly Aabb[] = [
  lotBox(-4.6, -2.8, 0.95, 0.4), // table and its two chairs
  lotBox(-2.75, -1.8, 0.45, 0.35), // maître's podium
  lotBox(-1.05, -2.2, 0.45, 0.35), // Marco
  lotBox(RESTAURANT_DIVIDER.x, -2.2, 0.1, 1.0), // screen
  lotBox(3.0, -1.8, 2.45, 0.4), // kitchen counter
  lotBox(-5.15, 3.4, 0.35, 0.35), // potted plant
  lotBox(5.15, 3.4, 0.35, 0.35), // candle stand
];

/** Doormat inside. */
export const RESTAURANT_EXIT = {
  position: [0, 0.04, 3.0] as [number, number, number],
  radius: 0.5,
  proximityRadius: 0.55,
};

/**
 * The free 1.5 m gap between the musician's house and the family house on the south row
 * (x -12.55..-11.05), short of the south avenue (z 5.3). Front on +z.
 */
export const RESTAURANT_TOWN_BUILDING: [number, number] = [-11.8, 3.35];
export const RESTAURANT_TOWN_OBSTACLES: readonly Aabb[] = [
  lotBox(RESTAURANT_TOWN_BUILDING[0], RESTAURANT_TOWN_BUILDING[1], 0.6, 0.75),
];

export const RESTAURANT_TOWN_DOOR = {
  position: [-11.8, 0.04, 4.8] as [number, number, number],
  radius: 0.26,
  proximityRadius: 0.26,
};

/** South of the door, at the kerb of the south avenue, out of its reach. */
export const RESTAURANT_TOWN_RETURN: AvatarPose = { x: -11.8, y: 0.06, z: 5.2, yaw: 0 };
