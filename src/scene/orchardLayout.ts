import type { OrchardTarget } from '../domain/orchardVisit';
import type { TapSpot } from './familyHomeLayout';
import { lotBox, type Aabb, type AvatarPose } from './worldNavigation';

export interface OrchardSpot extends TapSpot {
  /** Where a tap walks the avatar to, as [x, z]. */
  stand: [number, number];
}

/** A ring around the open yard, so every straight walk between stands of the mission is free. */
export const ORCHARD_TARGETS: Record<OrchardTarget, OrchardSpot> = {
  guide: { at: [-1.6, 0, 4.4], hit: [0.9, 1.35, 0.6], stand: [-0.5, 4.1] },
  basket: { at: [-2.3, 0, 2.8], hit: [0.9, 0.9, 0.7], stand: [-0.9, 2.8] },
  apple: { at: [-2.3, 0, 1.1], hit: [1.1, 1.8, 0.7], stand: [-0.9, 1.5] },
  blossom: { at: [-1.4, 0, -1.1], hit: [0.9, 1.5, 0.6], stand: [-0.6, 0.9] },
  lemon: { at: [1.8, 0, -0.7], hit: [1.2, 1.5, 0.8], stand: [0.4, 0.3] },
  orange: { at: [2.2, 0, 0.9], hit: [1.1, 1.5, 0.6], stand: [0.8, 1.2] },
  press: { at: [1.9, 0, 2.4], hit: [0.9, 1.1, 0.7], stand: [0.5, 2.4] },
};

/** The yard ends at this rail fence; the windmill and the north rows stand behind it. */
export const ORCHARD_BACK_Z = -1.95;
export const ORCHARD_WINDMILL_AT: [number, number, number] = [0.2, 0, -2.5];
/** Low enough for the sails to show under the top bar from the way in. */
export const ORCHARD_HUB_Y = 1.25;
/** Picnic table under the pergola, where the juice shows up. */
export const ORCHARD_TABLE_AT: [number, number, number] = [2.7, 0, 3.8];

/** [x, z, scale]. Orchard rows: apples west, oranges east, to the sides and behind the windmill. */
export const ORCHARD_APPLE_ROWS: readonly (readonly [number, number, number])[] = [
  ...[-5.8, -7.1].flatMap((x) => [-0.6, 1.2, 3.0, 4.8, 6.6].map((z) => [x, z, 1.1] as const)),
  ...[-5.4, -3.9, -2.4].flatMap((x) => [-4.3, -5.9].map((z) => [x, z, 1.15] as const)),
];
export const ORCHARD_ORANGE_ROWS: readonly (readonly [number, number, number])[] = [
  ...[5.8, 7.1].flatMap((x) => [-0.6, 1.2, 3.0, 4.8, 6.6].map((z) => [x, z, 1.1] as const)),
  ...[2.4, 3.9, 5.4].flatMap((x) => [-4.3, -5.9].map((z) => [x, z, 1.15] as const)),
];

/** [x, z, scale]. Fallen autumn leaves, flat on the ground. */
export const ORCHARD_LEAVES: readonly (readonly [number, number, number])[] = Array.from(
  { length: 90 },
  (_, i) => [((i * 3.77) % 10.4) - 5.2, ((i * 2.31) % 9.4) - 2.4, 0.7 + (i % 4) * 0.18] as const,
);

/** [x, z, yaw] of each 1.2 m rustic fence piece: the east and west edges, past the bounds. */
export const ORCHARD_FENCES: readonly (readonly [number, number, number])[] = [-4.9, 4.9].flatMap((x) =>
  Array.from({ length: 7 }, (_, i) => [x, -1.2 + i * 1.25, Math.PI / 2] as const),
);

/** [x, z, yaw]. The back fence, inside its obstacle. */
export const ORCHARD_RAILS: readonly (readonly [number, number, number])[] = [-4.3, -3.05, -1.8, -0.55, 0.7, 1.95, 3.2, 4.45].map(
  (x) => [x, ORCHARD_BACK_Z - 0.08, 0] as const,
);

const at = (id: OrchardTarget, halfW: number, halfD: number): Aabb =>
  lotBox(ORCHARD_TARGETS[id].at[0], ORCHARD_TARGETS[id].at[2], halfW, halfD);

export const ORCHARD_OBSTACLES: readonly Aabb[] = [
  { minX: -8, maxX: 8, minZ: -8, maxZ: ORCHARD_BACK_Z }, // back fence, windmill and north rows
  at('guide', 0.35, 0.25),
  at('basket', 0.5, 0.35),
  at('apple', 0.55, 0.4),
  at('blossom', 0.5, 0.35),
  at('lemon', 0.6, 0.4),
  at('orange', 0.55, 0.35),
  at('press', 0.55, 0.45),
  lotBox(ORCHARD_TABLE_AT[0], ORCHARD_TABLE_AT[2], 0.7, 0.55), // pergola and picnic table
];

export const orchardBlocked = (x: number, z: number): boolean =>
  ORCHARD_OBSTACLES.some((o) => x > o.minX && x < o.maxX && z > o.minZ && z < o.maxZ);

/** South end of the dirt path, back to town. The spawn stays out of its reach. */
export const ORCHARD_EXIT = {
  position: [-1.7, 0.08, 5.28] as [number, number, number],
  radius: 0.42,
  proximityRadius: 0.42,
};

/** North row of the town, behind the gap between Leo's and Ana's houses, west of the sanctuary. */
export const ORCHARD_TOWN_DOOR = {
  position: [-13.6, 0.04, -11.3] as [number, number, number],
  radius: 0.5,
  proximityRadius: 0.7,
};

/** South of the door, out of its reach: walking back east from here stays below the sanctuary portal. */
export const ORCHARD_TOWN_RETURN: AvatarPose = { x: -13.6, y: 0.06, z: -10.2, yaw: 0 };
