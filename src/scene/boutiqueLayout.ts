import type { BoutiqueTarget } from '../domain/boutiqueVisit';
import type { TapSpot } from './familyHomeLayout';
import { lotBox, type Aabb, type AvatarPose } from './worldNavigation';

/** Back row: owner, coat rack and fitting room. Middle: mirror, hats and counter. Front: scarf. */
export const BOUTIQUE_TARGETS: Record<BoutiqueTarget, TapSpot> = {
  owner: { at: [-1.75, 0.02, -1.5], hit: [0.75, 1.25, 0.5] },
  redCoat: { at: [-0.8, 0.35, -1.7], hit: [0.74, 0.95, 0.4] },
  bigCoat: { at: [0, 0.35, -1.7], hit: [0.78, 0.95, 0.4] },
  smallCoat: { at: [0.8, 0.55, -1.7], hit: [0.74, 0.75, 0.4] },
  curtain: { at: [1.8, 0.02, -1.6], hit: [0.75, 1.5, 0.5] },
  mirror: { at: [-2.2, 0.02, 0], hit: [0.75, 1.15, 0.4] },
  hat: { at: [0, 0.02, -0.55], hit: [1.2, 0.78, 0.5] },
  register: { at: [2.15, 0.55, -0.1], hit: [0.75, 0.5, 0.6] },
  scarf: { at: [0.9, 0.02, 0.35], hit: [0.74, 0.68, 0.55] },
};

export const BOUTIQUE_OBSTACLES: readonly Aabb[] = [
  lotBox(0, -1.7, 2.2, 0.4), // owner, coat rack and fitting room
  lotBox(0, -0.55, 0.6, 0.3), // hat stand
  lotBox(-2.2, 0, 0.4, 0.3), // mirror
  lotBox(2.15, -0.1, 0.45, 0.4), // counter
  lotBox(0.9, 0.35, 0.35, 0.3), // scarf stand
  lotBox(-2.15, 1.5, 0.45, 0.4), // mannequin
  lotBox(2.15, 1.5, 0.45, 0.4), // shopping bags
];

/** Doormat inside the boutique. */
export const BOUTIQUE_EXIT = {
  position: [0, 0.04, 2.8] as [number, number, number],
  radius: 0.5,
  proximityRadius: 0.55,
};

/** East of the facade: clear of the owner outside, short of the West Street (x -7.5) and the avenue (z -1.5). */
export const BOUTIQUE_TOWN_DOOR = {
  position: [-8.05, 0.04, -2.15] as [number, number, number],
  radius: 0.34,
  proximityRadius: 0.35,
};

/** On the kerb below the door, off the road. */
export const BOUTIQUE_TOWN_RETURN: AvatarPose = { x: -8.05, y: 0.06, z: -1.65, yaw: 0 };
