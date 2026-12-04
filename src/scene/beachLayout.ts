import type { LighthouseTarget } from '../domain/lighthouseVisit';
import type { TapSpot } from './familyHomeLayout';
import { lotBox, type Aabb, type AvatarPose } from './worldNavigation';

export interface BeachSpot extends TapSpot {
  /** Where a tap walks the avatar to, as [x, z]. */
  stand: [number, number];
}

/** Walkable ground: an oval island and two wooden walkways out over the water. */
export const ISLAND = { x: 0, z: 2, rx: 7.5, rz: 4.2 };
/** North pier, where the story happens. */
export const NORTH_PIER: Aabb = { minX: 0.5, maxX: 1.7, minZ: -4.6, maxZ: -1.4 };
/** South landing, with the way back to town. */
export const SOUTH_JETTY: Aabb = { minX: -0.8, maxX: 0.8, minZ: 5.6, maxZ: 8.0 };

/** The sailing boat: it starts far, comes with the light, and ends beside the pier. */
export const SAILBOAT_SPOTS: Record<'far' | 'near' | 'docked', BeachSpot> = {
  far: { at: [-1.4, -0.1, -8.0], hit: [1.6, 1.7, 0.9], stand: [0.2, -1.2] },
  near: { at: [-0.9, -0.1, -5.0], hit: [1.6, 1.7, 0.9], stand: [0.2, -1.2] },
  docked: { at: [-0.4, -0.1, -3.2], hit: [1.6, 1.7, 0.9], stand: [0.2, -1.2] },
};

export const BEACH_TARGETS: Record<Exclude<LighthouseTarget, 'boat'>, BeachSpot> = {
  keeper: { at: [-2.0, 0, 5.0], hit: [0.8, 1.35, 0.6], stand: [-1.2, 4.4] },
  island: { at: [-3.2, 0, 3.9], hit: [1.2, 1.15, 0.55], stand: [-2.6, 3.1] },
  sand: { at: [-5.4, 0, 1.2], hit: [1.2, 0.55, 0.9], stand: [-4.4, 1.5] },
  wave: { at: [-2.8, -0.1, -3.0], hit: [1.7, 0.7, 0.8], stand: [-0.6, -1.3] },
  lighthouse: { at: [3.7, 0, 0.1], hit: [1.5, 3.8, 1.5], stand: [2.3, 1.2] },
  rowboat: { at: [2.4, -0.1, -3.3], hit: [0.9, 0.6, 1.7], stand: [1.1, -2.2] },
  ring: { at: [1.9, 0, 5.0], hit: [0.7, 0.9, 0.35], stand: [1.5, 4.3] },
  shells: { at: [3.5, 0, 4.3], hit: [0.9, 0.35, 0.6], stand: [3.0, 3.6] },
  chair: { at: [5.6, 0, 2.4], hit: [1.4, 1.65, 1.0], stand: [4.5, 2.6] },
};

export const HUT_AT: [number, number, number] = [-6.1, 0, 3.3];
/** Coconut palms as [x, z, scale]; coastal rocks likewise. */
export const PALMS: readonly (readonly [number, number, number])[] = [
  [-6.8, 0.2, 1.0],
  [-5.0, 4.9, 0.9],
  [6.9, 3.9, 1.0],
  [6.6, 0.8, 0.85],
];
export const ROCKS: readonly (readonly [number, number, number])[] = [
  [-7.7, 1.6, 1.0],
  [-6.2, -0.8, 0.8],
  [-1.8, -2.4, 0.6],
  [4.0, -1.5, 1.1],
  [5.0, -0.9, 0.8],
  [5.2, 0.5, 0.7],
  [7.5, 3.2, 0.9],
  [3.4, 6.0, 0.7],
  [-3.0, 6.1, 0.8],
  [-7.3, 4.0, 0.7],
];

export const BEACH_OBSTACLES: readonly Aabb[] = [
  lotBox(-2.0, 5.0, 0.35, 0.25), // keeper
  lotBox(-3.2, 3.9, 0.6, 0.25), // map easel
  lotBox(-5.4, 1.2, 0.55, 0.4), // sand and bucket
  lotBox(HUT_AT[0], HUT_AT[2], 0.85, 0.7), // hut
  lotBox(3.7, 0.1, 0.8, 0.8), // lighthouse
  lotBox(1.9, 5.0, 0.3, 0.15), // life ring post
  lotBox(5.6, 2.4, 0.65, 0.45), // chair and umbrella
  ...PALMS.map(([x, z]) => lotBox(x, z, 0.2, 0.2)),
];

const within = (x: number, z: number, box: Aabb) => x >= box.minX && x <= box.maxX && z >= box.minZ && z <= box.maxZ;

/**
 * The sea and the furniture, as one blocker: `resolveObstacleCollision` slides along it,
 * and it cannot get stuck between boxes that touch.
 */
export function beachBlocked(x: number, z: number): boolean {
  const onIsland = ((x - ISLAND.x) / ISLAND.rx) ** 2 + ((z - ISLAND.z) / ISLAND.rz) ** 2 <= 1;
  if (!onIsland && !within(x, z, NORTH_PIER) && !within(x, z, SOUTH_JETTY)) return true;
  return BEACH_OBSTACLES.some((box) => within(x, z, box));
}

/** End of the south landing, back to town. The spawn (z 6.5) stays out of its reach. */
export const BEACH_EXIT = {
  position: [0, 0.04, 7.6] as [number, number, number],
  radius: 0.4,
  proximityRadius: 0.4,
};

/** On the town's south pier; raised so the ring shows above the planks (top at y 0.14). */
export const BEACH_TOWN_DOOR = {
  position: [0, 0.12, 14.3] as [number, number, number],
  radius: 0.48,
  proximityRadius: 0.5,
};

/** At the foot of the town pier, out of reach of the door, facing north into town. */
export const BEACH_TOWN_RETURN: AvatarPose = { x: 0, y: 0.06, z: 11.8, yaw: Math.PI };
