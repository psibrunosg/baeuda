import type { WellnessTarget } from '../domain/wellnessVisit';
import type { TapSpot } from './familyHomeLayout';
import { lotBox, type Aabb, type AvatarPose, type WorldMapConfig } from './worldNavigation';

/** Goes into WORLD_MAP_REGISTRY. */
export const WELLNESS_MAP_CONFIG: Omit<WorldMapConfig, 'id'> & { id: 'wellness_garden' } = {
  id: 'wellness_garden',
  icon: '🌿',
  label: 'Wellness Garden',
  kind: 'exterior',
  defaultSpawn: { x: 0, y: 0.06, z: 4.4, yaw: Math.PI },
  bounds: { minX: -4.6, maxX: 4.6, minZ: -3.2, maxZ: 7 },
  cameraOffset: [0, 14, 11.5],
  cameraTargetOffset: [0, 0.35, -2.3],
  shadowFrustum: { left: -10, right: 10, top: 10, bottom: -10, far: 36 },
  contactShadowScale: 18,
  portraitPullback: 0.7,
};

export interface WellnessSpot extends TapSpot {
  /** Where a tap walks the avatar to, as [x, z]. */
  stand: [number, number];
}

/** A ring around the open garden, so every straight walk between stands of the mission is free. */
export const WELLNESS_TARGETS: Record<WellnessTarget, WellnessSpot> = {
  guide: { at: [-1.6, 0, 4.4], hit: [0.9, 1.35, 0.6], stand: [-0.5, 4.1] },
  mat: { at: [-1.4, 0.05, -0.9], hit: [1.2, 0.6, 1.05], stand: [-0.6, 0.9] },
  teapot: { at: [1.8, 0.05, -0.7], hit: [1.0, 1.0, 0.7], stand: [0.4, 0.3] },
  bench: { at: [2.2, 0, 0.9], hit: [1.2, 1.0, 0.6], stand: [0.8, 1.2] },
  chimes: { at: [-2.3, 0, 1.1], hit: [0.9, 1.7, 0.6], stand: [-0.9, 1.5] },
  pond: { at: [2.0, 0, 2.7], hit: [1.3, 0.6, 1.0], stand: [0.5, 2.5] },
  herbs: { at: [-2.1, 0, 2.4], hit: [1.1, 0.7, 0.8], stand: [-0.8, 2.4] },
};

/** The garden ends here; the reflecting pool and the pergola are behind. No fish in this water. */
export const WELLNESS_BACK_Z = -1.95;
/** [x, y, z] of the open pavilion, standing over the pool. */
export const WELLNESS_PAVILION_AT: [number, number, number] = [0.2, 0, -2.5];
/** Pergola beams: low enough to show under the top bar from the way in. */
export const WELLNESS_ROOF_Y = 1.25;
/** Flat walkable deck under the mat and the teapot; its top stays at the mat's and teapot's `at` height. */
export const WELLNESS_DECK = { at: [0.2, -0.85] as [number, number], size: [5.2, 2.2] as [number, number] };
export const WELLNESS_POOL = { at: [0.2, -2.7] as [number, number], size: [7.6, 2.4] as [number, number] };
/** Width of the stone rim around the pool. */
export const WELLNESS_RIM = 0.16;

const rimMinX = WELLNESS_POOL.at[0] - (WELLNESS_POOL.size[0] + WELLNESS_RIM) / 2;
const rimMaxX = WELLNESS_POOL.at[0] + (WELLNESS_POOL.size[0] + WELLNESS_RIM) / 2;
/** [minX, maxX] of the two stretches of the pool front that the deck does not cover. */
export const WELLNESS_BANKS: readonly (readonly [number, number])[] = [
  [rimMinX, WELLNESS_DECK.at[0] - WELLNESS_DECK.size[0] / 2],
  [WELLNESS_DECK.at[0] + WELLNESS_DECK.size[0] / 2, rimMaxX],
];
/** Where the cup of mint tea shows up once the visit is done, beside the teapot. */
export const WELLNESS_TEA_AT: [number, number, number] = [1.45, 0.55, -0.55];

/** [x, z, scale]. Stepping stones from the exit (east of the spawn) into the middle and up to the deck. */
export const WELLNESS_STONES: readonly (readonly [number, number, number])[] = [
  [1.15, 4.1, 1],
  [0.72, 3.8, 0.9],
  [0.32, 3.45, 1.1],
  ...Array.from({ length: 6 }, (_, i) => [i % 2 ? 0.12 : -0.12, 3 - i * 0.54, 0.9 + (i % 3) * 0.1] as const),
];

/** [x, z, scale]. Garden trees past the side bounds and behind the pool. */
export const WELLNESS_TREES: readonly (readonly [number, number, number])[] = [
  ...[-5.8, 5.8].flatMap((x) => [-0.6, 1.4, 3.4, 5.4].map((z) => [x, z, 1.1] as const)),
  ...[-5.2, -3.4, -1.6, 2.0, 3.8, 5.6].map((x) => [x, -4.6, 1.15] as const),
];

const at = (id: WellnessTarget, halfW: number, halfD: number): Aabb =>
  lotBox(WELLNESS_TARGETS[id].at[0], WELLNESS_TARGETS[id].at[2], halfW, halfD);

/** Reflecting pool and pergola. The boxes overlap, so no seam between them is walkable. */
export const WELLNESS_WATER: readonly Aabb[] = [
  { minX: -8, maxX: 8, minZ: -8, maxZ: WELLNESS_BACK_Z },
  // beside the deck the water and its rim come further forward
  ...WELLNESS_BANKS.map(([minX, maxX]) => ({
    minX,
    maxX,
    minZ: -8,
    maxZ: WELLNESS_POOL.at[1] + (WELLNESS_POOL.size[1] + WELLNESS_RIM) / 2,
  })),
];

export const WELLNESS_OBSTACLES: readonly Aabb[] = [
  ...WELLNESS_WATER,
  at('guide', 0.35, 0.25),
  at('mat', 0.6, 0.53),
  at('teapot', 0.55, 0.4),
  at('bench', 0.6, 0.35),
  at('chimes', 0.45, 0.35),
  at('pond', 0.65, 0.5),
  at('herbs', 0.55, 0.4),
];

export const wellnessBlocked = (x: number, z: number): boolean =>
  WELLNESS_OBSTACLES.some((o) => x > o.minX && x < o.maxX && z > o.minZ && z < o.maxZ);

/**
 * Start of the stone path, back to town. Beside the spawn, not south of it, so the whole ring shows above
 * the guidance pill; east of every stand, so no walk of the mission reaches it.
 */
export const WELLNESS_EXIT = {
  position: [1.6, 0.08, 4.25] as [number, number, number],
  radius: 0.42,
  proximityRadius: 0.42,
};

/** On the sand of the south promenade, below the end of West Street, short of the sea (z 12.2). */
export const WELLNESS_TOWN_DOOR = {
  position: [-5.6, 0.04, 11.2] as [number, number, number],
  radius: 0.5,
  proximityRadius: 0.7,
};

/** West of the door, out of its reach, on the way back up West Street. */
export const WELLNESS_TOWN_RETURN: AvatarPose = { x: -6.7, y: 0.06, z: 11.2, yaw: 0 };
