import type { EcoBin, EcoTarget } from '../domain/ecoParkVisit';
import type { TapSpot } from './familyHomeLayout';
import { lotBox, type Aabb, type AvatarPose } from './worldNavigation';

export interface EcoSpot extends TapSpot {
  /** Where a tap walks the avatar to, as [x, z]. */
  stand: [number, number];
}

export const ECO_BINS: readonly EcoBin[] = ['paper', 'plastic', 'glass', 'organic'];
export const ECO_BIN_Z = -1.2;

/** The bin stands stay near the middle so all four bins remain on a phone screen. */
const bin = (x: number): EcoSpot => ({ at: [x, 0, ECO_BIN_Z], hit: [0.8, 1.1, 0.6], stand: [x * 0.4, 0.2] });

/** A ring around an open middle, so every straight walk between stands is free. */
export const ECO_TARGETS: Record<EcoTarget, EcoSpot> = {
  educator: { at: [-1.5, 0, 2.2], hit: [0.9, 1.35, 0.6], stand: [-0.5, 2.6] },
  paper: bin(-1.8),
  plastic: bin(-0.6),
  glass: bin(0.6),
  organic: bin(1.8),
  turbine: { at: [2.9, 0, 0.8], hit: [1.0, 2.7, 0.5], stand: [1.7, 1.3] },
  panel: { at: [-2.5, 0, 0.5], hit: [1.3, 1.1, 0.8], stand: [-1.1, 1.1] },
  garden: { at: [1.4, 0, 3.2], hit: [1.8, 0.6, 0.9], stand: [0.9, 2.1] },
  can: { at: [2.1, 0, 2.2], hit: [0.7, 0.7, 0.5], stand: [2.0, 1.35] },
  composter: { at: [-3.0, 0, 3.4], hit: [0.9, 1.0, 0.8], stand: [-2.4, 4.5] },
};

/** The piece of waste waiting to be sorted floats here, over the gap between the middle bins. */
export const ECO_WASTE_AT: [number, number, number] = [0, 1.7, ECO_BIN_Z];

/** [x, z, scale]. Kept to the sides and the back, so no tree hides a target. */
export const ECO_TREES: readonly (readonly [number, number, number])[] = [
  [-5.4, -3.8, 1.1], [-5.8, -1.4, 0.9], [-5.5, 1.6, 1.0], [-5.7, 4.8, 1.1], [-5.4, 6.8, 0.9],
  [5.4, -3.8, 1.0], [5.8, -1.2, 1.1], [5.5, 2.0, 0.9], [5.7, 4.6, 1.0], [5.3, 6.9, 1.1],
  [-3.4, -5.6, 1.2], [0.2, -6.0, 1.0], [3.6, -5.6, 1.15],
];

const at = (id: EcoTarget, halfW: number, halfD: number): Aabb => lotBox(ECO_TARGETS[id].at[0], ECO_TARGETS[id].at[2], halfW, halfD);

export const ECO_OBSTACLES: readonly Aabb[] = [
  at('educator', 0.35, 0.25),
  // one box for the whole row of bins: no gap to snag on
  { minX: -2.15, maxX: 2.15, minZ: ECO_BIN_Z - 0.3, maxZ: ECO_BIN_Z + 0.3 },
  at('turbine', 0.25, 0.25),
  at('panel', 0.65, 0.4),
  at('garden', 0.9, 0.45),
  at('can', 0.25, 0.2),
  at('composter', 0.45, 0.4),
];

export const ecoParkBlocked = (x: number, z: number): boolean =>
  ECO_OBSTACLES.some((o) => x > o.minX && x < o.maxX && z > o.minZ && z < o.maxZ);

/** South end of the boardwalk, back to town. The spawn stays out of its reach. */
export const ECO_EXIT = {
  position: [-1.7, 0.08, 6.5] as [number, number, number],
  radius: 0.42,
  proximityRadius: 0.42,
};

/** North-east of town, between the river head and the supermarket, off the lane. */
export const ECO_PARK_TOWN_DOOR = {
  position: [12.9, 0.04, -10.7] as [number, number, number],
  radius: 0.5,
  proximityRadius: 0.7,
};

/** South of the door, on the supermarket lane. */
export const ECO_PARK_TOWN_RETURN: AvatarPose = { x: 12.7, y: 0.06, z: -9.5, yaw: 0 };
