import type { DesertTarget } from '../domain/desertVisit';
import type { TapSpot } from './familyHomeLayout';
import { lotBox, type Aabb, type AvatarPose } from './worldNavigation';

export interface DesertSpot extends TapSpot {
  /** Where a tap walks the avatar to, as [x, z]. */
  stand: [number, number];
}

/** A ring around the open sand, so every straight walk between stands of the mission is free. */
export const DESERT_TARGETS: Record<DesertTarget, DesertSpot> = {
  guide: { at: [-1.6, 0, 4.4], hit: [0.9, 1.35, 0.6], stand: [-0.5, 4.1] },
  map: { at: [-2.3, 0, 2.8], hit: [0.9, 1.1, 0.7], stand: [-0.9, 2.8] },
  compass: { at: [-2.3, 0, 1.1], hit: [0.9, 1.0, 0.7], stand: [-0.9, 1.5] },
  ruins: { at: [-1.4, 0, -1.1], hit: [1.0, 1.3, 0.6], stand: [-0.6, 0.9] },
  palm: { at: [1.8, 0, -0.7], hit: [1.2, 1.9, 0.8], stand: [0.4, 0.3] },
  oasis: { at: [1.9, 0, 2.4], hit: [1.1, 0.7, 0.9], stand: [0.5, 2.4] },
};

/** The walkable sand ends at this dune line; the canyon arch and the tent stand behind it. */
export const DESERT_BACK_Z = -1.95;
export const DESERT_ARCH_AT: [number, number, number] = [0.2, 0, -2.45];
/** Low enough for the opening to show under the top bar from the way in. */
export const DESERT_ARCH_SCALE = 0.7;
export const DESERT_TENT_AT: [number, number, number] = [-3.0, 0, -2.9];
/** The turquoise lagoon beside the spring, on the east edge so a phone in portrait still frames its west half. */
export const DESERT_LAGOON_AT: [number, number, number] = [4.4, 0, 3.6];
/** Half axes [x, z] of the water. */
export const DESERT_LAGOON_RADII: [number, number] = [1.8, 1.5];

/** [x, z, scale]. Palms ring the east side of the lagoon and line the west edge; all past the bounds. */
export const DESERT_PALMS: readonly (readonly [number, number, number])[] = [
  ...[[4.9, 1.6], [6.7, 2.6], [5.2, 6.0], [6.9, 4.9], [7.6, 0.6], [5.4, -0.6]].map(([x, z], i) => [x!, z!, 1 + (i % 3) * 0.12] as const),
  ...[0.4, 3.6, 6.4].map((z, i) => [-5.6 - (i % 2) * 0.5, z, 0.95] as const),
];

/** [x, z, scale]. Cacti on the west dunes and behind the dune line. */
export const DESERT_CACTI: readonly (readonly [number, number, number])[] = [
  [-5.3, 1.9, 1], [-6.4, 5.1, 1.2], [-5.2, -0.9, 0.9], [-6.8, 2.6, 1.1], [-1.4, -3.3, 1], [3.6, -2.7, 0.9], [-4.6, -4.6, 1.2],
];

/** [x, z, scale]. Desert rocks, scattered past the bounds and behind the dune line. */
export const DESERT_ROCKS: readonly (readonly [number, number, number])[] = Array.from({ length: 22 }, (_, i) => {
  const side = i % 3;
  const t = (i * 2.37) % 9;
  const spot: [number, number] =
    side === 0 ? [-5.0 - (i % 4) * 0.6, -1.5 + t] : side === 1 ? [4.9 + (i % 4) * 0.7, -2.5 + t] : [-4 + t, -2.4 - (i % 3) * 0.9];
  return [spot[0], spot[1], 0.6 + (i % 5) * 0.18] as const;
}).filter(([x, z]) => !inLagoon(x, z, 2.3, 2.0));

/** Inside the ellipse of the lagoon, grown to the given half axes. */
export function inLagoon(x: number, z: number, rx: number, rz: number): boolean {
  return ((x - DESERT_LAGOON_AT[0]) / rx) ** 2 + ((z - DESERT_LAGOON_AT[2]) / rz) ** 2 < 1;
}

const at = (id: DesertTarget, halfW: number, halfD: number): Aabb =>
  lotBox(DESERT_TARGETS[id].at[0], DESERT_TARGETS[id].at[2], halfW, halfD);

export const DESERT_OBSTACLES: readonly Aabb[] = [
  { minX: -9, maxX: 9, minZ: -9, maxZ: DESERT_BACK_Z }, // dune line, arch, tent and ruins wall behind
  at('guide', 0.35, 0.25),
  at('map', 0.5, 0.35),
  at('compass', 0.5, 0.35),
  at('ruins', 0.5, 0.35),
  at('palm', 0.6, 0.4),
  at('oasis', 0.55, 0.45),
  lotBox(DESERT_LAGOON_AT[0], DESERT_LAGOON_AT[2], DESERT_LAGOON_RADII[0] + 0.05, DESERT_LAGOON_RADII[1] + 0.05), // the water
];

export const desertBlocked = (x: number, z: number): boolean =>
  DESERT_OBSTACLES.some((o) => x > o.minX && x < o.maxX && z > o.minZ && z < o.maxZ);

/** South end of the caravan trail, back to town. The spawn stays out of its reach. */
export const DESERT_EXIT = {
  position: [-1.7, 0.08, 5.28] as [number, number, number],
  radius: 0.42,
  proximityRadius: 0.42,
};

/** North row of the town, at the west corner, west of the orchard gate. */
export const DESERT_TOWN_DOOR = {
  position: [-17.0, 0.04, -11.3] as [number, number, number],
  radius: 0.5,
  proximityRadius: 0.7,
};

/** South of the door, out of its reach. */
export const DESERT_TOWN_RETURN: AvatarPose = { x: -17.0, y: 0.06, z: -10.2, yaw: 0 };
