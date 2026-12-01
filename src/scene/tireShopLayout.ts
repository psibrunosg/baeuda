import type { TireShopTarget } from '../domain/tireShopVisit';
import type { TapSpot } from './familyHomeLayout';
import { lotBox, type Aabb, type AvatarPose } from './worldNavigation';

/** Back row: mechanic, car on the lift, tool panel. Front: jack, toolbox, oil can and compressor. */
export const TIRE_SHOP_TARGETS: Record<TireShopTarget, TapSpot> = {
  mechanic: { at: [-1.95, 0.02, -1.6], hit: [0.75, 1.25, 0.5] },
  // rear and cabin only: the front end belongs to the wheel, so the two boxes never overlap
  car: { at: [-0.66, 0, -0.875], hit: [1.08, 1.15, 1.15] },
  // front wheel of the car, tall enough for both heights of the lift
  wheel: { at: [0.29, 0, -0.42], hit: [0.76, 1, 0.32] },
  // on the tool panel of the back wall
  wrench: { at: [1.4, 0.7, -2.05], hit: [0.8, 0.55, 0.25] },
  pump: { at: [1.75, 0, -0.75], hit: [0.8, 0.95, 0.5] },
  jack: { at: [-1.9, 0, -0.2], hit: [0.8, 0.6, 0.55] },
  toolbox: { at: [-0.9, 0, 0.55], hit: [0.78, 0.55, 0.5] },
  oil: { at: [1.9, 0, 0.4], hit: [0.78, 0.7, 0.5] },
};

export const TIRE_SHOP_OBSTACLES: readonly Aabb[] = [
  lotBox(-1.95, -1.6, 0.4, 0.3), // mechanic
  lotBox(-0.25, -1.05, 1.15, 0.85), // car, lift and posts
  lotBox(1.75, -0.75, 0.45, 0.3), // compressor
  lotBox(-1.9, -0.2, 0.42, 0.3), // jack
  lotBox(-0.9, 0.55, 0.42, 0.28), // toolbox
  lotBox(1.9, 0.4, 0.4, 0.3), // oil can
  lotBox(-2.15, 1.5, 0.45, 0.4), // spare tires
  lotBox(2.15, 1.5, 0.4, 0.4), // oil drum
];

/** Doormat inside the garage. */
export const TIRE_SHOP_EXIT = {
  position: [0, 0.04, 2.8] as [number, number, number],
  radius: 0.5,
  proximityRadius: 0.55,
};

/** East front corner of the garage, between its stacked tires and the construction site, short of South Avenue (z 5.5). */
export const TIRE_SHOP_TOWN_DOOR = {
  position: [15.08, 0.04, 5.05] as [number, number, number],
  radius: 0.26,
  proximityRadius: 0.26,
};

/** East of the door, in front of the construction site, off the road. */
export const TIRE_SHOP_TOWN_RETURN: AvatarPose = { x: 15.75, y: 0.06, z: 5.2, yaw: 0 };
