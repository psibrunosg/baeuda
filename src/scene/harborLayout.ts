import type { HarborTarget } from '../domain/harborVisit';
import type { TapSpot } from './familyHomeLayout';
import { lotBox, type Aabb, type AvatarPose, type WorldMapConfig } from './worldNavigation';

/** Goes into WORLD_MAP_REGISTRY. */
export const HARBOR_MAP_CONFIG: Omit<WorldMapConfig, 'id'> & { id: 'harbor' } = {
  id: 'harbor',
  icon: '⚓',
  label: 'Baeuda Harbor & Marina',
  kind: 'exterior',
  defaultSpawn: { x: 0.2, y: 0.06, z: 3.7, yaw: Math.PI },
  bounds: { minX: -4.6, maxX: 4.6, minZ: -3.2, maxZ: 5.2 },
  cameraOffset: [0, 15.4, 12.6],
  cameraTargetOffset: [0, 0.35, -3.0],
  shadowFrustum: { left: -10, right: 10, top: 10, bottom: -10, far: 36 },
  contactShadowScale: 18,
  portraitPullback: 0.7,
};

export interface HarborSpot extends TapSpot {
  /** Where a tap walks the avatar to, as [x, z]. */
  stand: [number, number];
}

/** Every stand sits on one east-west path along the quay, so no walk between two of them is blocked. */
export const HARBOR_PATH_Z = 1.2;
const stand = (x: number): [number, number] => [x, HARBOR_PATH_Z];

/** The boats are at the back, on the water (west blue, east red); the quay row holds the rest; the compass is painted on the planks. */
export const HARBOR_TARGETS: Record<HarborTarget, HarborSpot> = {
  boatWest: { at: [-2.6, 0, -2.35], hit: [1.7, 1.1, 2.0], stand: stand(-2.6) },
  boatEast: { at: [2.6, 0, -2.35], hit: [1.7, 1.1, 2.0], stand: stand(2.6) },
  captain: { at: [-3.3, 0, 0.1], hit: [0.8, 1.25, 0.45], stand: stand(-2.7) },
  anchor: { at: [-1.8, 0, 0], hit: [0.9, 1.15, 0.6], stand: stand(-1.8) },
  board: { at: [-0.4, 0, -0.1], hit: [1.3, 1.5, 0.4], stand: stand(-0.4) },
  fish: { at: [1.1, 0, 0], hit: [1.6, 0.95, 0.9], stand: stand(1.1) },
  net: { at: [3.1, 0, -0.1], hit: [1.4, 1.3, 0.4], stand: stand(3.1) },
  compass: { at: [0.5, 0, 1.8], hit: [1.4, 0.3, 1.4], stand: stand(0.5) },
};

/** North of this line is the sea. */
export const HARBOR_SEA_Z = -1.35;
/** Where the red boat ends its sail (z). */
export const HARBOR_SAIL_TO_Z = -9;

/** Pilings along the quay edge, [x, z, scale]. */
export const HARBOR_PILINGS: readonly (readonly [number, number, number])[] = Array.from({ length: 13 }, (_, i) => [-4.8 + i * 0.8, HARBOR_SEA_Z - 0.02, 1 + (i % 3) * 0.1] as const);

/** The quay crane, west of the captain, at the water's edge. Its base is the only collider. */
export const HARBOR_CRANE = { at: [-4.1, -0.85] as [number, number], half: 0.35 };
/** The port shed, east of the map bounds (decoration, half in view). */
export const HARBOR_SHED = { at: [6.3, 1.0] as [number, number], size: [3.2, 2.4] as [number, number] };
/** [x, z, scale]. Buoys and crates on the quay, off every walk. */
export const HARBOR_BUOYS: readonly (readonly [number, number, number])[] = [
  [-4.0, 3.2, 1],
  [4.1, 2.8, 1.1],
  [3.7, 4.2, 0.9],
];

const at = (id: HarborTarget, halfW: number, halfD: number): Aabb => lotBox(HARBOR_TARGETS[id].at[0], HARBOR_TARGETS[id].at[2], halfW, halfD);

export const HARBOR_OBSTACLES: readonly Aabb[] = [
  { minX: -8, maxX: 8, minZ: -12, maxZ: HARBOR_SEA_Z }, // the sea
  at('captain', 0.3, 0.22),
  at('anchor', 0.4, 0.25),
  at('board', 0.65, 0.15),
  at('fish', 0.8, 0.4),
  at('net', 0.65, 0.15),
  lotBox(HARBOR_CRANE.at[0], HARBOR_CRANE.at[1], HARBOR_CRANE.half, HARBOR_CRANE.half),
];

export const harborBlocked = (x: number, z: number): boolean =>
  HARBOR_OBSTACLES.some((o) => x > o.minX && x < o.maxX && z > o.minZ && z < o.maxZ);

/** Beside the spawn, west of it, back to town. No walk of the visit comes near. */
export const HARBOR_EXIT = {
  position: [-3.4, 0.08, 4.0] as [number, number, number],
  radius: 0.42,
  proximityRadius: 0.42,
};

/**
 * In town: on the south promenade sand, east of the pier and the Post & Bank, west of the seaside bench and
 * the kayak park, short of the sea (z 12.2). A mooring post with a life buoy is the only collider.
 */
export const HARBOR_TOWN_BUILDING: [number, number] = [2.7, 11.7];
export const HARBOR_TOWN_OBSTACLES: readonly Aabb[] = [lotBox(HARBOR_TOWN_BUILDING[0], HARBOR_TOWN_BUILDING[1], 0.4, 0.2)];

/** North of the post, towards the street. */
export const HARBOR_TOWN_DOOR = {
  position: [2.7, 0.04, 11.1] as [number, number, number],
  radius: 0.3,
  proximityRadius: 0.3,
};

/** North of the door, out of its reach. */
export const HARBOR_TOWN_RETURN: AvatarPose = { x: 2.7, y: 0.06, z: 10.2, yaw: 0 };
