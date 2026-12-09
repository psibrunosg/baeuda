import type { FleaTarget } from '../domain/fleaMarket';
import type { TapSpot } from './familyHomeLayout';
import { lotBox, type Aabb, type AvatarPose } from './worldNavigation';

// The map's config (id 'flea_market') lives only in WORLD_MAP_REGISTRY (worldNavigation.ts); the tests read it from there.

export interface FleaSpot extends TapSpot {
  /** Where a tap walks the avatar to, as [x, z]. */
  stand: [number, number];
}

/** Every stand sits on one east-west lane in front of the stalls, so no walk between two of them is blocked. */
export const FLEA_WALK_Z = 1.5;
const stand = (x: number): [number, number] => [x, FLEA_WALK_Z];

/**
 * Back row: clock stall, pottery stall, record player stall (tents). Middle row: Gus, the camera table, the two answer
 * cards and Mia, who sells her vases. The vintage bicycle leans on the east side, out of every walk.
 */
export const FLEA_TARGETS: Record<FleaTarget, FleaSpot> = {
  clock: { at: [-3.0, 0, -1.7], hit: [1.9, 2.2, 1.0], stand: stand(-3.0) },
  vase: { at: [-0.5, 0, -1.9], hit: [1.9, 1.8, 1.0], stand: stand(-0.5) },
  record: { at: [2.1, 0, -1.8], hit: [1.9, 2.0, 1.0], stand: stand(2.1) },
  seller: { at: [-3.9, 0, 0.4], hit: [0.8, 1.25, 0.45], stand: stand(-3.9) },
  camera: { at: [-2.5, 0, 0.4], hit: [1.1, 1.5, 0.8], stand: stand(-2.5) },
  discount: { at: [-1.1, 0, 0.4], hit: [1.05, 1.3, 0.35], stand: stand(-1.1) },
  pay: { at: [0.1, 0, 0.4], hit: [1.05, 1.3, 0.35], stand: stand(0.1) },
  artisan: { at: [3.7, 0, 0.4], hit: [0.8, 1.25, 0.45], stand: stand(3.7) },
};

/** The leaning bicycle: decoration with a collider. */
export const FLEA_BIKE = { at: [1.9, 0, 0.4] as [number, number, number], half: [0.7, 0.25] as const };

/** The square, the lanes round it: [x, z] centre and size. Larger than the walkable bounds. */
export const FLEA_GROUND = { at: [0, 1.0] as [number, number], size: [11.6, 10.6] as [number, number] };

/** Poles holding the bunting: back corners and the sides, as [x, z]. Outside the walkable bounds. */
export const FLEA_POLES: readonly (readonly [number, number])[] = [
  ...[-3.6, 0.2, 4.0].flatMap((z) => [[-5.3, z], [5.3, z]] as const),
  [-1.8, -3.5],
  [1.6, -3.5],
  [-5.3, -3.5],
  [5.3, -3.5],
];

const at = (id: FleaTarget, halfW: number, halfD: number): Aabb => lotBox(FLEA_TARGETS[id].at[0], FLEA_TARGETS[id].at[2], halfW, halfD);

export const FLEA_OBSTACLES: readonly Aabb[] = [
  at('clock', 0.95, 0.5),
  at('vase', 0.95, 0.5),
  at('record', 0.95, 0.5),
  at('seller', 0.3, 0.22),
  at('camera', 0.55, 0.3),
  at('discount', 0.4, 0.2),
  at('pay', 0.4, 0.2),
  at('artisan', 0.3, 0.22),
  lotBox(FLEA_BIKE.at[0], FLEA_BIKE.at[2], FLEA_BIKE.half[0], FLEA_BIKE.half[1]),
];

/** Beside the spawn, west of it, back to town. No walk of the day comes near. */
export const FLEA_EXIT = {
  position: [-3.0, 0.08, 4.8] as [number, number, number],
  radius: 0.42,
  proximityRadius: 0.42,
};

/**
 * In town: the north-east alley, east of the office block and at the head of the east-centre street (which ends at
 * z -5.4). A decorative arch over the door; nothing here is a collider, so the way in stays open.
 */
export const FLEA_TOWN_DOOR = {
  position: [8.5, 0.04, -6.8] as [number, number, number],
  radius: 0.45,
  proximityRadius: 0.5,
};

/** South-east of the door, out of its reach, on the way back down to the street. */
export const FLEA_TOWN_RETURN: AvatarPose = { x: 9.2, y: 0.06, z: -5.8, yaw: Math.PI };
