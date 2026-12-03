import type { CavernTarget } from '../domain/cavernEcho';
import type { TapSpot } from './familyHomeLayout';
import { lotBox, type Aabb } from './worldNavigation';

export interface CavernSpot extends TapSpot {
  /** A spot to look at it from, as [x, z]; only the layout test reads it, a tap does not walk. */
  stand: [number, number];
}

export const CAVERN_BOUNDS = { minX: -5.6, maxX: 5.6, minZ: -3.2, maxZ: 4.2 };
export const CAVERN_SPAWN = { x: 0, y: 0.06, z: 2.4, yaw: Math.PI };

/** The river runs east-west; the flat stone bridge crosses it at x 0. */
export const CAVERN_RIVER = { z: -1.0, halfWidth: 0.5, bridgeHalfWidth: 0.8, gapHalfWidth: 0.7 };

export const CAVERN_TARGETS: Record<CavernTarget, CavernSpot> = {
  geologist: { at: [4.7, 0, 1.7], hit: [1.2, 1.5, 1.4], stand: [2.9, 1.7] },
  lantern: { at: [-2.4, 0, 2.0], hit: [1.5, 1.2, 0.9], stand: [-1.0, 1.3] },
  // half under the east edge of the bridge, down in the water
  blue: { at: [1.2, -0.2, -0.9], hit: [1.6, 0.9, 0.8], stand: [1.2, 0.2] },
  purple: { at: [-3.9, 0, -0.1], hit: [1.5, 1.3, 0.6], stand: [-2.7, 0.15] },
  green: { at: [3.4, 0, 0.2], hit: [1.5, 1.1, 0.8], stand: [1.9, 0.25] },
  red: { at: [-2.8, 0, -2.9], hit: [1.5, 1.3, 0.5], stand: [-2.8, -2.2] },
  echo: { at: [2.9, 0.15, -3.0], hit: [2.2, 1.5, 0.4], stand: [2.9, -2.2] },
};

const bank = (minX: number, maxX: number): Aabb => ({
  minX,
  maxX,
  minZ: CAVERN_RIVER.z - CAVERN_RIVER.halfWidth,
  maxZ: CAVERN_RIVER.z + CAVERN_RIVER.halfWidth,
});

export const CAVERN_OBSTACLES: readonly Aabb[] = [
  { minX: -6.5, maxX: 6.5, minZ: -3.9, maxZ: -2.82 }, // back wall: closer, the stalactites hide the avatar
  // past the bounds on both sides, so the avatar cannot slip round the ends
  bank(-6.5, -CAVERN_RIVER.gapHalfWidth),
  bank(CAVERN_RIVER.gapHalfWidth, 6.5),
  lotBox(-3.9, 0.55, 0.5, 0.3), // rock hiding the purple crystal
  lotBox(-3.9, -0.1, 0.3, 0.2), // purple crystal
  lotBox(-2.4, 2.0, 0.3, 0.3), // lantern stump
  lotBox(3.4, 0.2, 0.55, 0.35), // old chest
  lotBox(4.7, 1.7, 0.45, 0.45), // geologist
  lotBox(-2.8, -3.0, 0.45, 0.15), // red crystal
  lotBox(-1.15, 3.55, 0.25, 0.25), // entrance arch
  lotBox(1.15, 3.55, 0.25, 0.25),
];

/** Mat at the mouth of the cave, to the south. */
export const CAVERN_EXIT = {
  position: [0, 0.04, 3.0] as [number, number, number],
  radius: 0.5,
  proximityRadius: 0.55,
};
