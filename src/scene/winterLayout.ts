import type { WinterTarget } from '../domain/winterVillage';
import type { TapSpot } from './familyHomeLayout';
import { lotBox, type Aabb, type AvatarPose, type WorldMapConfig } from './worldNavigation';

/** Goes into WORLD_MAP_REGISTRY. */
export const WINTER_MAP_CONFIG: Omit<WorldMapConfig, 'id'> & { id: 'winter_village' } = {
  id: 'winter_village',
  icon: '❄️',
  label: 'Snowy Alpine Village',
  kind: 'exterior',
  defaultSpawn: { x: 0, y: 0.06, z: 6.5, yaw: Math.PI },
  bounds: { minX: -10, maxX: 10, minZ: -8, maxZ: 8 },
  cameraOffset: [0, 11.4, 9.4],
  cameraTargetOffset: [0, 0.35, -0.35],
  shadowFrustum: { left: -15, right: 15, top: 13, bottom: -13, far: 38 },
  contactShadowScale: 26,
  portraitPullback: 0.7,
};

export interface WinterSpot extends TapSpot {
  /** Where a tap walks the avatar to, as [x, z]. */
  stand: [number, number];
}

/** The frozen lake: centre [x, z] and size [w, d]. North-east of the village. */
export const WINTER_LAKE = { at: [5.8, -2.6] as [number, number], size: [5.2, 4.0] as [number, number] };

/**
 * Each next target is within about 3 m sideways of the previous stand, so a portrait phone shows it:
 * Greta and the snowman in the west, the gloves in the middle, the skates on the lake's west shore, the stall east.
 * The sled and the lake are only looked at.
 */
export const WINTER_TARGETS: Record<WinterTarget, WinterSpot> = {
  host: { at: [-1.8, 0, 3.6], hit: [0.8, 1.25, 0.45], stand: [-0.9, 2.5] },
  snowman: { at: [-2.0, 0, -0.9], hit: [1.1, 1.5, 1.1], stand: [-2.0, 0.5] },
  // a bench with a pair of gloves on it
  gloves: { at: [0.8, 0, -0.2], hit: [1.0, 0.9, 0.6], stand: [0.6, 1.0] },
  // a crate on the west shore of the lake, with the skates on it
  skates: { at: [2.5, 0, -1.3], hit: [0.8, 0.8, 0.6], stand: [2.6, 0.5] },
  cocoa: { at: [5.0, 0, 1.6], hit: [1.7, 1.8, 0.9], stand: [4.0, 2.9] },
  sled: { at: [2.2, 0, 3.1], hit: [1.3, 0.6, 0.8], stand: [2.2, 2.0] },
  lake: { at: [4.9, 0, WINTER_LAKE.at[1]], hit: [3.6, 0.3, 2.4], stand: [4.4, 0.2] },
};

/** [x, z, w, d] of what stands behind a target and cannot be walked through. */
export const WINTER_BENCH = { at: [0.8, -0.2] as [number, number], size: [1.5, 0.5] as [number, number] };
export const WINTER_STALL_SIZE: [number, number] = [1.6, 0.9];
/** The chalets: centre [x, z], size [w, d]. */
export const WINTER_CHALETS: readonly { at: [number, number]; size: [number, number] }[] = [
  { at: [-5.6, -4.6], size: [3.4, 2.6] },
  { at: [-7.6, 0.6], size: [2.8, 2.4] },
];
/** The cable-car station at the back, the pylon the cable runs to, and the height of both ends. */
export const WINTER_STATION = { at: [0.0, -6.3] as [number, number], size: [2.2, 1.6] as [number, number], roofY: 2.5 };
export const WINTER_PYLON = { at: [7.2, -6.4] as [number, number], topY: 3.6 };

/** [x, z, scale]. Snowy pines on the sides and behind; the trunks inside the bounds are obstacles. */
export const WINTER_PINES: readonly (readonly [number, number, number])[] = [
  [-9.2, 6.8, 1.1], [-9.4, 3.6, 1.2], [-9.4, -3.0, 1.0], [-9.4, -6.0, 1.2], [-7.4, -7.0, 1.0], [-3.4, -7.4, 0.9],
  [9.4, 6.5, 1.1], [9.4, 3.4, 1.25], [9.0, 0.8, 1.0], [9.5, -6.2, 1.2], [4.0, -7.2, 1.0], [2.6, -7.4, 0.9],
  [6.6, 7.3, 0.9], [-6.8, 7.2, 0.9],
  // outside the walkable bounds
  [-12.4, 4.8, 1.3], [-12.6, -2.0, 1.2], [12.4, 4.6, 1.3], [12.6, -1.6, 1.2],
];

/** [x, z, scale]. Mounds of snow on the ground, off the walks. */
export const WINTER_MOUNDS: readonly (readonly [number, number, number])[] = [
  [-8.2, 5.4, 1.1], [8.0, 5.6, 1.2], [8.6, 1.8, 0.9], [-3.8, -1.8, 1.0], [-2.4, -3.4, 0.8], [2.8, -4.8, 0.9],
];

const lot = (x: number, z: number, w: number, d: number): Aabb => lotBox(x, z, w / 2, d / 2);
const trunk = ([x, z, s]: readonly [number, number, number]) => lotBox(x, z, 0.28 * s, 0.28 * s);

export const WINTER_OBSTACLES: readonly Aabb[] = [
  lot(WINTER_LAKE.at[0], WINTER_LAKE.at[1], ...WINTER_LAKE.size),
  lotBox(WINTER_TARGETS.host.at[0], WINTER_TARGETS.host.at[2], 0.3, 0.22),
  lotBox(WINTER_TARGETS.snowman.at[0], WINTER_TARGETS.snowman.at[2], 0.42, 0.42),
  lot(...WINTER_BENCH.at, ...WINTER_BENCH.size),
  lotBox(WINTER_TARGETS.skates.at[0], WINTER_TARGETS.skates.at[2], 0.35, 0.25),
  lot(WINTER_TARGETS.cocoa.at[0], WINTER_TARGETS.cocoa.at[2] - 0.25, ...WINTER_STALL_SIZE),
  lotBox(WINTER_TARGETS.sled.at[0], WINTER_TARGETS.sled.at[2], 0.5, 0.3),
  ...WINTER_CHALETS.map(({ at, size }) => lot(...at, ...size)),
  lot(...WINTER_STATION.at, ...WINTER_STATION.size),
  lotBox(...WINTER_PYLON.at, 0.2, 0.2),
  ...WINTER_PINES.filter(([x, z]) => Math.abs(x) <= 10 && Math.abs(z) <= 8).map(trunk),
];

export const winterBlocked = (x: number, z: number): boolean =>
  WINTER_OBSTACLES.some((o) => x > o.minX && x < o.maxX && z > o.minZ && z < o.maxZ);

/** Beside the spawn, west of it, back up the trail to Misty Peak. No walk of the visit comes near. */
export const WINTER_EXIT = {
  position: [-1.9, 0.08, 6.9] as [number, number, number],
  radius: 0.42,
  proximityRadius: 0.42,
};

/**
 * On Misty Peak: the foot of the trail, east of the way back to town and the spawn, south of the cabin and the way to the
 * cave. The small gate just north of the door frames it; decoration only.
 */
export const WINTER_MOUNTAIN_DOOR = {
  position: [1.9, 0.08, 8.1] as [number, number, number],
  radius: 0.42,
  proximityRadius: 0.42,
};
/** North of the door, facing south, out of its reach. */
export const WINTER_MOUNTAIN_RETURN: AvatarPose = { x: 1.9, y: 0.06, z: 6.9, yaw: 0 };
/** The gate stands this far north of the door. */
export const WINTER_MOUNTAIN_GATE_DZ = -0.35;
