import type { TechShopTarget } from '../domain/techShopVisit';
import type { TapSpot } from './familyHomeLayout';
import { lotBox, type Aabb, type AvatarPose } from './worldNavigation';

/** Back row: technician, and charger, phone and router on the counter. Front: the technical bench and headphones. */
export const TECH_SHOP_TARGETS: Record<TechShopTarget, TapSpot> = {
  technician: { at: [-1.75, 0.02, -1.5], hit: [0.75, 1.25, 0.5] },
  charger: { at: [0, 0.6, -1.65], hit: [0.76, 0.45, 0.45] },
  phone: { at: [0.8, 0.6, -1.65], hit: [0.76, 0.7, 0.45] },
  router: { at: [1.85, 0.6, -1.65], hit: [0.76, 0.75, 0.45] },
  // On the antistatic mat
  laptop: { at: [-0.45, 0.57, -0.2], hit: [0.94, 0.6, 0.62] },
  screwdriver: { at: [0.55, 0.57, -0.15], hit: [0.78, 0.4, 0.55] },
  headphones: { at: [2.1, 0.02, 0.2], hit: [0.76, 1.05, 0.5] },
};

export const TECH_SHOP_OBSTACLES: readonly Aabb[] = [
  lotBox(-1.75, -1.5, 0.4, 0.3), // technician
  lotBox(0.92, -1.7, 1.45, 0.3), // back counter
  lotBox(0.05, -0.2, 1.1, 0.4), // technical bench
  lotBox(2.1, 0.2, 0.4, 0.3), // headphones stand
  lotBox(-2.15, 1.5, 0.45, 0.4), // product boxes
  lotBox(2.15, 1.5, 0.4, 0.4), // potted plant
];

/** Doormat inside the shop. */
export const TECH_SHOP_EXIT = {
  position: [0, 0.04, 2.8] as [number, number, number],
  radius: 0.5,
  proximityRadius: 0.55,
};

/** North-east end of the sidewalk, in front of the facade technician and router, short of the avenue (z -1.5). */
export const TECH_SHOP_TOWN_DOOR = {
  position: [17.54, 0.04, -1.82] as [number, number, number],
  radius: 0.26,
  proximityRadius: 0.26,
};

/** West of the door, in front of the demo counter, off the road. */
export const TECH_SHOP_TOWN_RETURN: AvatarPose = { x: 16.9, y: 0.06, z: -1.72, yaw: 0 };
