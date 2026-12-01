import type { ConstructionTarget } from '../domain/constructionVisit';
import type { TapSpot } from './familyHomeLayout';
import { lotBox, type Aabb, type AvatarPose } from './worldNavigation';

/** Back: foreman, wall being built, helmet on its rack and the bench. Front: stones, bricks, saw and wood. */
export const CONSTRUCTION_TARGETS: Record<ConstructionTarget, TapSpot> = {
  foreman: { at: [-1.95, 0.02, -1.6], hit: [0.75, 1.25, 0.5] },
  // holds everything the visit adds to the wall: stone, course, tape, board and the swinging hammer
  wall: { at: [-0.3, 0, -1.2], hit: [1.5, 1.15, 0.8] },
  // on the rack of the back wall
  helmet: { at: [1.9, 0.92, -1.98], hit: [0.76, 0.5, 0.48] },
  // on the bench
  tape: { at: [0.95, 0.6, -1.3], hit: [0.76, 0.42, 0.55] },
  hammer: { at: [1.8, 0.6, -1.3], hit: [0.76, 0.42, 0.55] },
  stone: { at: [-1.9, 0, -0.2], hit: [0.8, 0.55, 0.55] },
  bricks: { at: [-1.0, 0, 0.45], hit: [0.78, 0.75, 0.5] },
  wood: { at: [1.9, 0, -0.15], hit: [0.8, 0.55, 0.55] },
  saw: { at: [1.0, 0, 0.55], hit: [0.8, 0.75, 0.48] },
};

export const CONSTRUCTION_OBSTACLES: readonly Aabb[] = [
  lotBox(-1.95, -1.6, 0.4, 0.3), // foreman
  lotBox(-0.3, -1.2, 0.75, 0.4), // wall
  lotBox(1.4, -1.3, 0.97, 0.32), // bench
  lotBox(-1.9, -0.2, 0.42, 0.3), // stones
  lotBox(-1.0, 0.45, 0.42, 0.28), // bricks
  lotBox(1.9, -0.15, 0.42, 0.3), // wood
  lotBox(1.0, 0.55, 0.42, 0.26), // saw on its sawhorse
  lotBox(2.15, 1.5, 0.45, 0.4), // spare sawhorse
];

/** Doormat inside the work site. */
export const CONSTRUCTION_EXIT = {
  position: [0, 0.04, 2.8] as [number, number, number],
  radius: 0.5,
  proximityRadius: 0.55,
};

/** South of the site, between the barrel's cone and the east cone, short of South Avenue (z 5.5). */
export const CONSTRUCTION_TOWN_DOOR = {
  position: [16.95, 0.04, 5.0] as [number, number, number],
  radius: 0.26,
  proximityRadius: 0.26,
};

/** West of the door, off the road. */
export const CONSTRUCTION_TOWN_RETURN: AvatarPose = { x: 16.45, y: 0.06, z: 5.2, yaw: 0 };
