import type { CastleTarget } from '../domain/castleVisit';
import type { TapSpot } from './familyHomeLayout';
import { lotBox, type Aabb, type AvatarPose } from './worldNavigation';

// The map's own config (id 'old_castle') lives in WORLD_MAP_REGISTRY: this file is imported by the town.

export interface CastleSpot extends TapSpot {
  /** Where a tap walks the avatar to, as [x, z]. */
  stand: [number, number];
}

/** Every stand sits on one east-west path in the courtyard, so no walk between two of them is blocked. */
export const CASTLE_PATH_Z = 1.2;
const stand = (x: number): [number, number] => [x, CASTLE_PATH_Z];

/** The tower and the drawbridge are across the moat at the back; the courtyard row holds the rest. */
export const CASTLE_TARGETS: Record<CastleTarget, CastleSpot> = {
  tower: { at: [-3.0, 0, -3.0], hit: [1.8, 3.4, 1.8], stand: stand(-3.0) },
  bridge: { at: [0.2, 0, -2.0], hit: [1.6, 1.7, 1.5], stand: stand(0.2) },
  guide: { at: [-0.2, 0, 0.3], hit: [0.8, 1.25, 0.45], stand: stand(-0.2) },
  king: { at: [-3.4, 0, -0.1], hit: [0.8, 1.7, 0.7], stand: stand(-3.4) },
  queen: { at: [-2.4, 0, -0.1], hit: [0.8, 1.6, 0.7], stand: stand(-2.4) },
  well: { at: [2.6, 0, -0.3], hit: [1.1, 1.3, 1.1], stand: stand(2.6) },
  stone: { at: [-1.3, 0, 0.0], hit: [0.9, 0.8, 0.7], stand: stand(-1.3) },
  plaque: { at: [1.1, 0, -0.1], hit: [1.2, 1.3, 0.4], stand: stand(1.1) },
};

/** North of this line is the moat. */
export const CASTLE_MOAT_Z = -1.35;
/** Where the curtain wall stands, beyond the moat (z). */
export const CASTLE_WALL_Z = -3.0;
/** The gate in the wall, at the end of the bridge (x). */
export const CASTLE_GATE_X = 0.2;

/** Merlons along the top of the wall, [x, z, scale]; the gap is the gatehouse. */
export const CASTLE_MERLONS: readonly (readonly [number, number, number])[] = Array.from({ length: 19 }, (_, i) => [-8.1 + i * 0.9, CASTLE_WALL_Z, 1] as const).filter(
  ([x]) => Math.abs(x - CASTLE_GATE_X) > 1.3 && Math.abs(x + 3.0) > 1.0,
);

/** Torches on posts, [x, z, scale]: two by the bridge, two at the ends of the row. All off every walk. */
export const CASTLE_TORCHES: readonly (readonly [number, number, number])[] = [
  [-0.9, -1.1, 1],
  [1.3, -1.1, 1],
  [-4.1, 2.4, 1],
  [4.1, 2.4, 1],
];

/** Loose stones decorating the courtyard, [x, z, scale], off every walk. */
export const CASTLE_ROCKS: readonly (readonly [number, number, number])[] = [
  [-4.2, 4.3, 1.1],
  [4.0, 4.4, 0.9],
  [3.6, 3.4, 0.7],
  [-1.6, 4.6, 0.8],
];

/** Flags: [x, y, z] of the pole's foot. One tops the tower and rises when the tower is found. */
export const CASTLE_FLAGS: readonly (readonly [number, number, number])[] = [
  [-6.2, 1.3, CASTLE_WALL_Z],
  [-1.6, 1.3, CASTLE_WALL_Z],
  [2.0, 1.3, CASTLE_WALL_Z],
  [6.2, 1.3, CASTLE_WALL_Z],
];

const at = (id: CastleTarget, halfW: number, halfD: number): Aabb => lotBox(CASTLE_TARGETS[id].at[0], CASTLE_TARGETS[id].at[2], halfW, halfD);

export const CASTLE_OBSTACLES: readonly Aabb[] = [
  { minX: -8, maxX: 8, minZ: -12, maxZ: CASTLE_MOAT_Z }, // the moat, the wall and the tower
  at('guide', 0.3, 0.22),
  at('king', 0.38, 0.32),
  at('queen', 0.38, 0.32),
  at('well', 0.5, 0.5),
  at('stone', 0.45, 0.3),
  at('plaque', 0.6, 0.15),
];

export const castleBlocked = (x: number, z: number): boolean =>
  CASTLE_OBSTACLES.some((o) => x > o.minX && x < o.maxX && z > o.minZ && z < o.maxZ);

/** Beside the spawn, west of it, back to town. No walk of the visit comes near. */
export const CASTLE_EXIT = {
  position: [-3.4, 0.08, 3.5] as [number, number, number],
  radius: 0.42,
  proximityRadius: 0.42,
};

/**
 * In town: on the pavement south of the main avenue, west of the west street, between the bookshop and
 * the restaurant. A stone pillar with a banner is the only collider.
 */
export const CASTLE_TOWN_BUILDING: [number, number] = [-14.0, 1.2];
export const CASTLE_TOWN_OBSTACLES: readonly Aabb[] = [lotBox(CASTLE_TOWN_BUILDING[0], CASTLE_TOWN_BUILDING[1], 0.25, 0.25)];

export const CASTLE_TOWN_DOOR = {
  position: [-13.0, 0.04, 1.2] as [number, number, number],
  radius: 0.3,
  proximityRadius: 0.3,
};

/** North of the door, towards the avenue, out of its reach. */
export const CASTLE_TOWN_RETURN: AvatarPose = { x: -13.0, y: 0.06, z: 0.1, yaw: 0 };
