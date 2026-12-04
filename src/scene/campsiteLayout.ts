import type { CampTarget } from '../domain/campsiteVisit';
import type { TapSpot } from './familyHomeLayout';
import { lotBox, type Aabb, type AvatarPose } from './worldNavigation';

export interface CampSpot extends TapSpot {
  /** Where a tap walks the avatar to, as [x, z]. */
  stand: [number, number];
}

/** A ring around an open middle, so every straight walk between stands of the mission is free. */
export const CAMP_TARGETS: Record<CampTarget, CampSpot> = {
  guide: { at: [-1.8, 0, 2.7], hit: [0.9, 1.35, 0.6], stand: [-0.7, 2.9] },
  tent: { at: [-2.0, 0, -0.2], hit: [1.5, 1.25, 1.2], stand: [-0.6, 1.7] },
  // before it is carried to the tent; see CAMP_BAG_PITCHED
  sleeping_bag: { at: [1.6, 0, 2.9], hit: [1.1, 0.4, 0.7], stand: [0.4, 2.7] },
  flashlight: { at: [2.2, 0, 1.5], hit: [0.8, 0.8, 0.6], stand: [1.0, 1.8] },
  campfire: { at: [1.1, 0, -0.1], hit: [1.0, 0.9, 0.9], stand: [0.4, 1.0] },
  lake: { at: [-0.6, 0, -2.6], hit: [2.2, 0.2, 1.0], stand: [-0.5, -0.5] },
  canoe: { at: [2.0, 0, -2.4], hit: [1.9, 0.5, 0.7], stand: [0.0, -1.2] },
  lantern: { at: [-2.5, 0, 4.1], hit: [0.7, 0.9, 0.6], stand: [-1.3, 4.1] },
  backpack: { at: [2.6, 0, 3.8], hit: [0.8, 0.8, 0.6], stand: [1.5, 3.8] },
  sign: { at: [2.2, 0, 5.6], hit: [1.2, 1.5, 0.5], stand: [0.9, 5.0] },
};

/** The sleeping bag half inside the tent door, still in reach of a tap for the last question. */
export const CAMP_BAG_PITCHED: CampSpot = { at: [-1.95, 0, 0.85], hit: [0.7, 0.4, 0.9], stand: [-0.6, 1.4] };

export const campSpot = (target: CampTarget, bagPitched: boolean): CampSpot =>
  target === 'sleeping_bag' && bagPitched ? CAMP_BAG_PITCHED : CAMP_TARGETS[target];

/** North of this line is water. */
export const CAMP_SHORE_Z = -1.95;

/** [x, z, scale]. Kept to the sides and across the lake, so no pine hides a target. */
export const CAMP_PINES: readonly (readonly [number, number, number])[] = [
  [-5.4, -1.2, 1.0], [-5.8, 0.8, 1.15], [-5.5, 2.8, 0.9], [-5.9, 4.8, 1.1], [-5.4, 6.8, 0.95],
  [5.4, -1.2, 1.1], [5.8, 0.9, 0.95], [5.5, 2.9, 1.15], [5.8, 4.8, 0.9], [5.4, 6.8, 1.05],
  [-7.2, 0.0, 1.3], [-7.4, 3.6, 1.2], [7.2, 0.2, 1.25], [7.4, 3.8, 1.3],
  // across the lake
  [-6.2, -6.0, 1.2], [-4.6, -6.5, 1.0], [-3.0, -6.1, 1.3], [-1.4, -6.7, 1.1], [0.2, -6.2, 0.95], [1.8, -6.6, 1.25],
  [3.4, -6.0, 1.05], [5.0, -6.5, 1.3], [6.6, -6.1, 1.1], [-3.8, -7.6, 1.4], [-0.6, -7.8, 1.3], [2.6, -7.7, 1.45],
];

/** [x, z, scale] */
export const CAMP_BUSHES: readonly (readonly [number, number, number])[] = [
  [-4.8, -1.5, 1.0], [-5.0, 1.8, 0.8], [-4.9, 5.8, 0.9], [4.8, -1.5, 0.9], [5.0, 1.9, 1.0], [4.9, 5.8, 0.8],
  [-3.9, -1.6, 0.7], [3.9, -1.6, 0.8], [-2.8, 7.6, 0.9], [2.4, 7.5, 1.0],
];

/** [x, z, scale] */
export const CAMP_ROCKS: readonly (readonly [number, number, number])[] = [
  [-4.3, -1.8, 0.7], [-3.3, -1.9, 0.4], [3.5, -1.9, 0.5], [4.4, -1.8, 0.8], [5.1, 0.0, 0.6], [-5.0, 3.8, 0.55],
];

const at = (id: CampTarget, halfW: number, halfD: number): Aabb => lotBox(CAMP_TARGETS[id].at[0], CAMP_TARGETS[id].at[2], halfW, halfD);

export const CAMP_OBSTACLES: readonly Aabb[] = [
  { minX: -8, maxX: 8, minZ: -8, maxZ: CAMP_SHORE_Z }, // the lake
  // the tent and the sleeping bag at its door
  { minX: -2.75, maxX: -1.25, minZ: -0.85, maxZ: 1.3 },
  // the campfire with its two sitting logs
  { minX: 0.6, maxX: 2.3, minZ: -1.3, maxZ: 0.35 },
  at('guide', 0.35, 0.25),
  at('sleeping_bag', 0.5, 0.3),
  at('flashlight', 0.25, 0.25),
  at('lantern', 0.25, 0.25),
  at('backpack', 0.35, 0.25),
  at('sign', 0.2, 0.15),
];

/** Once the bag is carried into the tent, its old spot is free ground. */
export const CAMP_OBSTACLES_PITCHED: readonly Aabb[] = CAMP_OBSTACLES.filter(
  (o) => !(o.minX < CAMP_TARGETS.sleeping_bag.at[0] && o.maxX > CAMP_TARGETS.sleeping_bag.at[0] && o.minZ < CAMP_TARGETS.sleeping_bag.at[2] && o.maxZ > CAMP_TARGETS.sleeping_bag.at[2]),
);

const blockedBy = (obstacles: readonly Aabb[]) => (x: number, z: number): boolean =>
  obstacles.some((o) => x > o.minX && x < o.maxX && z > o.minZ && z < o.maxZ);

export const campsiteBlocked = blockedBy(CAMP_OBSTACLES);
export const campsiteBlockedPitched = blockedBy(CAMP_OBSTACLES_PITCHED);

/** South end of the trail, back to town. The spawn stays out of its reach. */
export const CAMP_EXIT = {
  position: [-1.7, 0.08, 5.3] as [number, number, number],
  radius: 0.42,
  proximityRadius: 0.42,
};

/** North shore of the town's park lake, east of the clock tower. */
export const CAMPSITE_TOWN_DOOR = {
  position: [3.4, 0.04, -10.85] as [number, number, number],
  radius: 0.5,
  proximityRadius: 0.7,
};

/** West of the door, out of its reach. */
export const CAMPSITE_TOWN_RETURN: AvatarPose = { x: 2.0, y: 0.06, z: -10.75, yaw: 0 };
