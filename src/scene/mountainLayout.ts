import type { MountainTarget } from '../domain/mountainVisit';
import type { TapSpot } from './familyHomeLayout';
import { lotBox, type Aabb, type AvatarPose } from './worldNavigation';

export interface MountainSpot extends TapSpot {
  /** Where a tap walks the avatar to, as [x, z]. */
  stand: [number, number];
}

/** South to north up the trail. Each next target is already on screen from the previous stand. */
export const MOUNTAIN_TARGETS: Record<MountainTarget, MountainSpot> = {
  ranger: { at: [-1.9, 0, 5.2], hit: [0.9, 1.35, 0.6], stand: [-1.9, 6.1] },
  sign: { at: [1.8, 0, 4.9], hit: [1.2, 1.5, 0.5], stand: [1.0, 3.8] },
  // the compass rose on the deck floor
  viewpoint: { at: [0.6, 0.05, -0.7], hit: [1.5, 0.35, 0.8], stand: [0.5, -0.9] },
  binoculars: { at: [-0.7, 0.05, -2.4], hit: [0.8, 1.35, 0.6], stand: [-0.7, -1.4] },
  fire: { at: [-3.1, 0, 0.1], hit: [1.1, 0.9, 1.0], stand: [-2.2, 1.1] },
  cabin: { at: [4.6, 0, 1.0], hit: [2.4, 1.9, 1.7], stand: [4.2, 2.55] },
  backpack: { at: [-4.1, 0, 3.0], hit: [1.0, 0.8, 0.7], stand: [-3.3, 3.9] },
};

/** North of this line the ground drops into the misty valley. */
export const MOUNTAIN_CLIFF_Z = -3.0;

export const MOUNTAIN_DECK = { minX: -2, maxX: 2, minZ: -2.85, maxZ: -0.2 };

/** Guard rail: the whole north side and the northern half of both sides; the south is the way in. */
export const MOUNTAIN_RAILS: readonly Aabb[] = [
  { minX: -2.1, maxX: 2.1, minZ: -2.95, maxZ: -2.75 },
  { minX: -2.1, maxX: -1.9, minZ: -2.95, maxZ: -1.4 },
  { minX: 1.9, maxX: 2.1, minZ: -2.95, maxZ: -1.4 },
];

/** [x, z, scale]. Kept to the sides: a pine south of a target would hide it from the camera. */
export const MOUNTAIN_PINES: readonly (readonly [number, number, number])[] = [
  [-10.4, 8.2, 1.1], [-8.2, 6.6, 0.9], [-10.0, 4.4, 1.2], [-7.4, 2.6, 1.0], [-9.4, 1.0, 1.15], [-6.6, -1.8, 0.95],
  [-10.5, -1.4, 1.05], [-8.4, -2.4, 0.85], [-4.9, -2.3, 0.8], [-3.5, -2.4, 0.7], [3.4, -2.4, 0.75], [4.9, -2.2, 0.9],
  [6.4, -2.3, 0.8], [10.6, 0.2, 1.1], [8.4, 2.6, 0.9], [10.4, 3.6, 1.2], [9.2, 6.2, 1.0], [6.8, 7.8, 0.9],
  // outside the walkable bounds
  [-12.4, 6.8, 1.2], [-13.2, 3.0, 1.35], [-12.6, -1.0, 1.1], [-15.0, 1.0, 1.3], [12.4, 7.6, 1.15], [13.4, 4.2, 1.35],
  [12.6, 0.6, 1.2], [12.2, -2.0, 1.0], [15.2, 2.0, 1.3],
];

/** [x, z, scale] */
export const MOUNTAIN_ROCKS: readonly (readonly [number, number, number])[] = [
  [-5.8, 5.4, 0.8], [-6.2, 4.9, 0.45], [5.8, 5.6, 0.7], [-9.0, -0.8, 0.9], [7.6, 0.6, 0.6], [10.2, -2.4, 1.1],
  // along the edge of the cliff
  [-10.2, -2.9, 0.7], [-7.4, -2.9, 0.5], [-5.8, -2.95, 0.6], [-2.6, -2.95, 0.45], [2.6, -2.95, 0.5], [5.8, -2.95, 0.55],
];

/** Decorative cave in the north-east corner. Issue #4 puts a PortalTrigger on `trigger`. */
export const MOUNTAIN_CAVE_MOUTH = {
  position: [8.6, 0, -2.5] as [number, number, number],
  trigger: [8.6, 0.08, -1.4] as [number, number, number],
  returnSpawn: { x: 8.6, y: 0.06, z: -0.2, yaw: 0 } as AvatarPose,
};

const trunk = ([x, z, s]: readonly [number, number, number]) => lotBox(x, z, 0.28 * s, 0.28 * s);

export const MOUNTAIN_OBSTACLES: readonly Aabb[] = [
  { minX: -12, maxX: 12, minZ: -10, maxZ: MOUNTAIN_CLIFF_Z }, // the valley
  ...MOUNTAIN_RAILS,
  lotBox(-1.9, 5.2, 0.35, 0.25), // ranger
  lotBox(1.8, 4.9, 0.2, 0.15), // trail sign
  lotBox(-0.7, -2.4, 0.2, 0.2), // binoculars
  lotBox(-3.1, 0.1, 0.45, 0.45), // campfire
  lotBox(4.6, 1.0, 1.15, 0.85), // cabin
  lotBox(-4.1, 3.0, 0.4, 0.3), // backpack
  lotBox(MOUNTAIN_CAVE_MOUTH.position[0], MOUNTAIN_CAVE_MOUTH.position[2], 1.4, 0.5),
  ...[...MOUNTAIN_PINES, ...MOUNTAIN_ROCKS].filter(([x]) => Math.abs(x) <= 11).map(trunk),
];

/**
 * Passed as the map's customBlocker: the cliff, rail, cave and rocks touch each other, and the shared
 * AABB slide only checks the first box hit, so a diagonal could end inside the next one and stick.
 */
export const mountainBlocked = (x: number, z: number): boolean =>
  MOUNTAIN_OBSTACLES.some((o) => x > o.minX && x < o.maxX && z > o.minZ && z < o.maxZ);

/** Foot of the trail, back to town. The spawn stays out of its reach. */
export const MOUNTAIN_EXIT = {
  position: [-1.9, 0.08, 8.1] as [number, number, number],
  radius: 0.42,
  proximityRadius: 0.42,
};

/** North park, east of the clinic and west of the clock tower: the foot of the trail in town. */
export const MOUNTAIN_TOWN_DOOR = {
  position: [-2.2, 0.04, -10.7] as [number, number, number],
  radius: 0.5,
  proximityRadius: 0.78,
};

/** South-west of the door. Further west the clinic hides the avatar; further south the locked plaza's fog does. */
export const MOUNTAIN_TOWN_RETURN: AvatarPose = { x: -2.4, y: 0.06, z: -9.8, yaw: 0 };
