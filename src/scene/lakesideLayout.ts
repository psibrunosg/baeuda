import type { LakeTarget } from '../domain/lakesideOuting';
import type { TapSpot } from './familyHomeLayout';
import { lotBox, type Aabb, type AvatarPose, type WorldMapConfig } from './worldNavigation';

/** Goes into WORLD_MAP_REGISTRY. */
export const LAKE_MAP_CONFIG: Omit<WorldMapConfig, 'id'> & { id: 'lakeside_park' } = {
  id: 'lakeside_park',
  icon: '🛶',
  label: 'Waterfall & Kayak Park',
  kind: 'exterior',
  defaultSpawn: { x: -1.2, y: 0.06, z: 3.2, yaw: Math.PI },
  bounds: { minX: -4.6, maxX: 4.6, minZ: -3.2, maxZ: 7 },
  cameraOffset: [0, 15.4, 12.6],
  cameraTargetOffset: [0, 0.35, -3.0],
  shadowFrustum: { left: -10, right: 10, top: 10, bottom: -10, far: 36 },
  contactShadowScale: 18,
  portraitPullback: 0.7,
};

export interface LakeSpot extends TapSpot {
  /** Where a tap walks the avatar to, as [x, z]. */
  stand: [number, number];
}

/** Every stand sits on one east-west path along the shore, so no walk between two of them is blocked. */
export const LAKE_PATH_Z = 1.2;
const stand = (x: number): [number, number] => [x, LAKE_PATH_Z];

/** Lake row: kayaks, waterfall and bridge. Shore row: coach, gear bench, paddles. Front: the picnic, east. */
export const LAKE_TARGETS: Record<LakeTarget, LakeSpot> = {
  // tall and deep enough to cover the highest step, at the back of the cliff
  waterfall: { at: [0, 0, -2.8], hit: [1.4, 2.9, 1.0], stand: stand(0) },
  kayak: { at: [-1.0, 0, -2.2], hit: [1.5, 0.5, 1.4], stand: stand(-1.0) },
  bridge: { at: [2.4, 0, -2.8], hit: [2.3, 1.1, 0.6], stand: stand(2.2) },
  coach: { at: [-2.8, 0, 0], hit: [0.8, 1.25, 0.45], stand: stand(-2.4) },
  jacket: { at: [-1.9, 0, 0], hit: [0.8, 0.95, 0.5], stand: stand(-1.9) },
  sunglasses: { at: [-1.0, 0, 0], hit: [0.8, 0.95, 0.5], stand: stand(-1.0) },
  sandwich: { at: [-0.1, 0, 0], hit: [0.8, 0.95, 0.5], stand: stand(-0.1) },
  paddle: { at: [1.0, 0, -0.1], hit: [0.8, 1.3, 0.4], stand: stand(1.0) },
  friend: { at: [1.9, 0, 2.3], hit: [0.8, 1.25, 0.45], stand: stand(1.6) },
  love: { at: [0.8, 0, 2.3], hit: [1.05, 1.3, 0.35], stand: stand(0.8) },
  want: { at: [-0.3, 0, 2.3], hit: [1.05, 1.3, 0.35], stand: stand(-0.3) },
};

/** The waterfall's rock steps, local to its target: each lower and nearer than the last. */
export const LAKE_FALL_TIERS = [
  { z: -1.0, top: 2.0, w: 1.8, d: 0.6 },
  { z: -0.6, top: 1.3, w: 2.0, d: 0.4 },
  { z: -0.3, top: 0.65, w: 2.2, d: 0.4 },
] as const;

/** North of this line is the lake. */
export const LAKE_SHORE_Z = -1.5;
/** The deck runs from the shore into the lake, west of the kayaks. Decoration over the water. */
export const LAKE_DECK = { at: [-2.1, -2.25] as [number, number], size: [0.9, 1.5] as [number, number] };
/** Where the rented kayak waits on the water, between the waterfall and the bridge: [x, z, yaw]. */
export const LAKE_RENTED_KAYAK = [0.8, -2.05, 1.3] as const;
/** The gear bench under the jacket, the sunglasses and the sandwich. */
export const LAKE_BENCH = { at: [-1.0, 0] as [number, number], size: [2.6, 0.5] as [number, number] };
/** The checked blanket and the basket, behind Max. */
export const LAKE_BLANKET = { at: [1.8, 3.5] as [number, number], size: [1.6, 1.2] as [number, number] };

/** [x, z, scale]. Trees past the side bounds and on the far bank. */
export const LAKE_TREES: readonly (readonly [number, number, number])[] = [
  ...[-5.8, 5.8].flatMap((x) => [-0.6, 1.4, 3.4, 5.4].map((z, i) => [x, z, 1 + (i % 3) * 0.12] as const)),
  ...[-5.4, -2.6, 2.8, 5.0].map((x, i) => [x, -5.6, 1.15 + (i % 2) * 0.1] as const),
];

/** [x, z, scale]. Rocks along the shore and at the foot of the cliff. */
export const LAKE_ROCKS: readonly (readonly [number, number, number])[] = [
  [-4.2, -1.85, 1.1],
  [-3.4, -2.0, 0.8],
  [4.0, -1.8, 1],
  [-1.4, -3.6, 1.3],
  [1.3, -3.7, 1.2],
];

/** [x, z, scale]. Bushes on the grass, out of the walks. */
export const LAKE_BUSHES: readonly (readonly [number, number, number])[] = [
  [-4.2, 1.0, 1],
  [4.2, 1.0, 1.1],
  [3.9, 5.6, 0.9],
  [-4.1, 5.8, 1],
];

const at = (id: LakeTarget, halfW: number, halfD: number): Aabb => lotBox(LAKE_TARGETS[id].at[0], LAKE_TARGETS[id].at[2], halfW, halfD);

export const LAKE_OBSTACLES: readonly Aabb[] = [
  { minX: -8, maxX: 8, minZ: -8, maxZ: LAKE_SHORE_Z }, // the lake
  lotBox(LAKE_BENCH.at[0], LAKE_BENCH.at[1], LAKE_BENCH.size[0] / 2, LAKE_BENCH.size[1] / 2),
  at('paddle', 0.4, 0.2),
  at('coach', 0.3, 0.22),
  at('friend', 0.3, 0.22),
  at('love', 0.4, 0.2),
  at('want', 0.4, 0.2),
  lotBox(LAKE_BLANKET.at[0], LAKE_BLANKET.at[1], LAKE_BLANKET.size[0] / 2, LAKE_BLANKET.size[1] / 2),
];

export const lakeBlocked = (x: number, z: number): boolean =>
  LAKE_OBSTACLES.some((o) => x > o.minX && x < o.maxX && z > o.minZ && z < o.maxZ);

/** Beside the spawn, west of it, back to town. No walk of the outing comes near. */
export const LAKE_EXIT = {
  position: [-2.8, 0.08, 3.9] as [number, number, number],
  radius: 0.42,
  proximityRadius: 0.42,
};

/**
 * In town: on the south promenade, east of the Post & Bank and the seaside bench, short of the street's end
 * (z 9.8), the river (x 9.45) and the sea (z 12.2). A kayak on a stand west of the door is the only collider;
 * the arch south of the door, out of the walks along the promenade, is decoration.
 */
export const LAKE_TOWN_BUILDING: [number, number] = [4.9, 11.55];
export const LAKE_TOWN_OBSTACLES: readonly Aabb[] = [lotBox(LAKE_TOWN_BUILDING[0], LAKE_TOWN_BUILDING[1], 0.5, 0.2)];

export const LAKE_TOWN_DOOR = {
  position: [6.2, 0.04, 11.4] as [number, number, number],
  radius: 0.5,
  proximityRadius: 0.7,
};

/** North-west of the door, out of its reach, on the way back up the street. */
export const LAKE_TOWN_RETURN: AvatarPose = { x: 5.85, y: 0.06, z: 10.4, yaw: 0 };
