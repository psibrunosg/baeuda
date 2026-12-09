import type { AmusementTarget } from '../domain/amusementVisit';
import type { TapSpot } from './familyHomeLayout';
import { lotBox, type Aabb, type AvatarPose, type WorldMapConfig } from './worldNavigation';

/** Goes into WORLD_MAP_REGISTRY. */
export const PIER_MAP_CONFIG: Omit<WorldMapConfig, 'id'> & { id: 'amusement_park' } = {
  id: 'amusement_park',
  icon: '🎡',
  label: 'Amusement Pier & Boardwalk',
  kind: 'exterior',
  defaultSpawn: { x: 0, y: 0.06, z: 4.4, yaw: Math.PI },
  bounds: { minX: -4.8, maxX: 4.8, minZ: -3.4, maxZ: 5.6 },
  cameraOffset: [0, 15.4, 12.6],
  cameraTargetOffset: [0, 0.35, -3.1],
  shadowFrustum: { left: -10, right: 10, top: 10, bottom: -10, far: 36 },
  contactShadowScale: 18,
  portraitPullback: 0.7,
};

export interface PierSpot extends TapSpot {
  /** Where a tap walks the avatar to, as [x, z]. */
  stand: [number, number];
}

/** Every stand sits on one east-west walk along the boardwalk, so no walk between two of them is blocked. */
export const PIER_WALK_Z = 1.5;
const stand = (x: number): [number, number] => [x, PIER_WALK_Z];

/**
 * Back row: Ferris wheel, carousel, ring toss. Middle row: ticket booth, Joe, the two answer cards, ice cream cart.
 * Lia stands at the east end of the middle row.
 */
export const PIER_TARGETS: Record<AmusementTarget, PierSpot> = {
  wheel: { at: [-3.2, 0, -1.6], hit: [2.4, 2.75, 0.8], stand: stand(-3.2) },
  carousel: { at: [-0.2, 0, -1.9], hit: [2.7, 2.3, 2.6], stand: stand(-0.2) },
  rings: { at: [2.4, 0, -2.3], hit: [1.8, 1.8, 1.0], stand: stand(2.4) },
  ticket: { at: [-3.7, 0, 0.4], hit: [1.1, 1.7, 0.9], stand: stand(-3.7) },
  operator: { at: [-2.3, 0, 0.4], hit: [0.8, 1.25, 0.45], stand: stand(-2.3) },
  excited: { at: [-1.1, 0, 0.4], hit: [1.05, 1.3, 0.35], stand: stand(-1.1) },
  scared: { at: [0.1, 0, 0.4], hit: [1.05, 1.3, 0.35], stand: stand(0.1) },
  icecream: { at: [1.9, 0, 0.4], hit: [1.1, 1.6, 0.9], stand: stand(1.9) },
  friend: { at: [3.7, 0, 0.4], hit: [0.8, 1.25, 0.45], stand: stand(3.7) },
};

/** The deck, the sea beyond it: [x, z] centre and size. Larger than the walkable bounds. */
export const PIER_DECK = { at: [0, 1.2] as [number, number], size: [11.2, 10.4] as [number, number] };
/** Planks run along x, this thick in z. */
export const PIER_PLANK_D = 0.38;
/** Light posts along both sides and the back, as [x, z]. Strings of bulbs and flags hang between them. */
export const PIER_POSTS: readonly (readonly [number, number])[] = [
  ...[-3.6, -0.6, 2.4, 5.4].flatMap((z) => [[-5.2, z], [5.2, z]] as const),
  [-2.6, -3.6],
  [0.4, -3.6],
  [3.4, -3.6],
];
/** Rail posts on the edge of the deck (sides and back), as [x, z]. */
export const PIER_RAIL_POSTS: readonly (readonly [number, number])[] = [
  ...Array.from({ length: 12 }, (_, i) => [-5.5, -3.9 + i * 0.9] as const),
  ...Array.from({ length: 12 }, (_, i) => [5.5, -3.9 + i * 0.9] as const),
  ...Array.from({ length: 11 }, (_, i) => [-4.5 + i * 0.9, -3.9] as const),
];

const at = (id: AmusementTarget, halfW: number, halfD: number): Aabb => lotBox(PIER_TARGETS[id].at[0], PIER_TARGETS[id].at[2], halfW, halfD);

export const PIER_OBSTACLES: readonly Aabb[] = [
  at('wheel', 1.0, 0.5),
  at('carousel', 1.3, 1.3),
  at('rings', 0.9, 0.5),
  at('ticket', 0.55, 0.4),
  at('operator', 0.3, 0.22),
  at('excited', 0.4, 0.2),
  at('scared', 0.4, 0.2),
  at('icecream', 0.55, 0.3),
  at('friend', 0.3, 0.22),
];

/** Beside the spawn, west of it, back to town. No walk of the day comes near. */
export const PIER_EXIT = {
  position: [-3.0, 0.08, 4.8] as [number, number, number],
  radius: 0.42,
  proximityRadius: 0.42,
};

/**
 * In town: on the south promenade, east of the rainforest gate, between the Post & Bank and the kayak park, short of the
 * street's end (z 9.8) and the sea (z 12.2). A ticket kiosk east of the door is the only collider; the arch over the
 * door is decoration.
 */
export const PIER_TOWN_BUILDING: [number, number] = [3.0, 11.5];
export const PIER_TOWN_OBSTACLES: readonly Aabb[] = [lotBox(PIER_TOWN_BUILDING[0], PIER_TOWN_BUILDING[1], 0.4, 0.2)];

export const PIER_TOWN_DOOR = {
  position: [1.2, 0.04, 11.4] as [number, number, number],
  radius: 0.45,
  proximityRadius: 0.5,
};

/** North-east of the door, out of its reach, on the way back up the promenade. */
export const PIER_TOWN_RETURN: AvatarPose = { x: 1.7, y: 0.06, z: 10.6, yaw: 0 };






