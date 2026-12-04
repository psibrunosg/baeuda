import type { WildTarget } from '../domain/wildlifeVisit';
import type { TapSpot } from './familyHomeLayout';
import { lotBox, type Aabb, type AvatarPose } from './worldNavigation';

export interface WildSpot extends TapSpot {
  /** Where a tap walks the avatar to, as [x, z]. */
  stand: [number, number];
}

/** A ring around the open boardwalk, so every straight walk between stands of the mission is free. */
export const WILD_TARGETS: Record<WildTarget, WildSpot> = {
  guide: { at: [-1.6, 0, 4.4], hit: [0.9, 1.35, 0.6], stand: [-0.5, 4.1] },
  panda: { at: [-2.3, 0, 2.8], hit: [0.9, 0.9, 0.7], stand: [-0.9, 2.8] },
  bamboo: { at: [-1.4, 0, -1.1], hit: [0.9, 1.5, 0.6], stand: [-0.6, 0.9] },
  giraffe: { at: [-2.3, 0, 1.1], hit: [1.1, 2.0, 0.7], stand: [-0.9, 1.5] },
  // wading, so it lives north of the shore
  flamingo: { at: [-0.2, 0, -2.5], hit: [1.5, 1.1, 0.7], stand: [-0.1, -0.7] },
  elephant: { at: [1.8, 0, -0.7], hit: [1.5, 1.3, 0.8], stand: [0.4, 0.3] },
  zebra: { at: [2.2, 0, 0.9], hit: [1.2, 1.1, 0.6], stand: [0.8, 1.2] },
  turtle: { at: [1.9, 0, 2.4], hit: [0.9, 0.6, 0.7], stand: [0.5, 2.4] },
};

/** North of this line is water. */
export const WILD_SHORE_Z = -1.95;

/** [x, z, scale]. Savanna trees: to the sides and across the lake, so none hides a target. */
export const WILD_ACACIAS: readonly (readonly [number, number, number])[] = [
  [-6.8, 0.2, 1.1], [-7.0, 4.4, 1.0], [6.0, -0.4, 1.2], [6.3, 3.2, 1.0], [5.9, 6.6, 1.1],
  [-5.6, -6.2, 1.2], [-2.6, -6.8, 1.0], [1.0, -6.3, 1.3], [4.4, -6.7, 1.1],
];

/** [x, z, scale]. Dry grass tufts, outside the walkable ground. */
export const WILD_GRASS: readonly (readonly [number, number, number])[] = [
  [-5.4, 5.0, 1.0], [-5.2, 6.4, 0.8], [5.3, -1.3, 0.9], [5.2, 0.8, 1.1], [5.5, 2.0, 0.8],
  [5.3, 4.6, 1.0], [5.2, 5.9, 0.9], [-3.8, -5.6, 1.2], [0.0, -5.5, 1.0], [3.0, -5.6, 1.1],
];

/** [x, z, scale]. The bamboo forest behind the west fence. */
export const WILD_BAMBOO: readonly (readonly [number, number, number])[] = Array.from(
  { length: 14 },
  (_, i) => [-5.3 - (i % 3) * 0.32, -0.6 + i * 0.36, 0.85 + (i % 4) * 0.1] as const,
);

/** [x, z, yaw] of each 1.2 m rustic fence piece: the east and west edges, past the bounds. */
export const WILD_FENCES: readonly (readonly [number, number, number])[] = [-4.9, 4.9].flatMap((x) =>
  Array.from({ length: 7 }, (_, i) => [x, -1.2 + i * 1.25, Math.PI / 2] as const),
);

/** [x, z, yaw]. Guard rail pieces along the lake, inside the water obstacle. */
export const WILD_RAILS: readonly (readonly [number, number, number])[] = [-4.3, -3.05, -1.8, 1.4, 2.65, 3.9].map(
  (x) => [x, WILD_SHORE_Z - 0.08, 0] as const,
);

const at = (id: WildTarget, halfW: number, halfD: number): Aabb => lotBox(WILD_TARGETS[id].at[0], WILD_TARGETS[id].at[2], halfW, halfD);

export const WILD_OBSTACLES: readonly Aabb[] = [
  { minX: -8, maxX: 8, minZ: -8, maxZ: WILD_SHORE_Z }, // the lake, its flamingos and the guard rail
  at('guide', 0.35, 0.25),
  at('panda', 0.5, 0.35),
  at('bamboo', 0.5, 0.35),
  at('giraffe', 0.55, 0.4),
  at('elephant', 0.75, 0.45),
  at('zebra', 0.6, 0.35),
  at('turtle', 0.55, 0.45),
];

export const wildlifeBlocked = (x: number, z: number): boolean =>
  WILD_OBSTACLES.some((o) => x > o.minX && x < o.maxX && z > o.minZ && z < o.maxZ);

/** South end of the boardwalk, back to town. The spawn stays out of its reach. */
export const WILD_EXIT = {
  position: [-1.7, 0.08, 5.6] as [number, number, number],
  radius: 0.42,
  proximityRadius: 0.42,
};

/** North row of the town, west of the top of West Street (the mountain trail turns east there). */
export const WILDLIFE_TOWN_DOOR = {
  position: [-9.7, 0.04, -11.3] as [number, number, number],
  radius: 0.5,
  proximityRadius: 0.7,
};

/** East of the door, out of its reach. */
export const WILDLIFE_TOWN_RETURN: AvatarPose = { x: -8.4, y: 0.06, z: -11.3, yaw: 0 };
