import type { MuseumTarget } from '../domain/museumVisit';
import type { TapSpot } from './familyHomeLayout';
import { lotBox, type Aabb, type AvatarPose } from './worldNavigation';

export interface MuseumSpot extends TapSpot {
  /** A spot in the open lane in front of the exhibit, as [x, z]; only the layout test reads it, a tap does not walk. */
  stand: [number, number];
}

export const MUSEUM_BOUNDS = { minX: -5.6, maxX: 5.6, minZ: -3.2, maxZ: 4.2 };
export const MUSEUM_SPAWN = { x: 0, y: 0.06, z: 2.4, yaw: Math.PI };

/** West to east: audio guide, vase case, the dinosaur in the middle, then the two paintings on the north wall. */
const LANE_Z = -0.6;
export const MUSEUM_TARGETS: Record<MuseumTarget, MuseumSpot> = {
  guide: { at: [-3.9, 0, -1.8], hit: [1.45, 1.5, 0.8], stand: [-3.9, LANE_Z] },
  vase: { at: [-2.2, 0, -1.8], hit: [1.5, 1.6, 0.8], stand: [-2.2, LANE_Z] },
  fossil: { at: [0, 0, -1.8], hit: [2.4, 2.0, 0.9], stand: [0, LANE_Z] },
  sea: { at: [2.4, 0.75, -2.9], hit: [1.5, 1.1, 0.6], stand: [2.4, LANE_Z] },
  castle: { at: [4.2, 0.75, -2.9], hit: [1.5, 1.1, 0.6], stand: [3.7, LANE_Z] },
  curator: { at: [4.9, 0, 1.6], hit: [1.2, 1.5, 1.4], stand: [3.3, 1.6] },
};

export const MUSEUM_OBSTACLES: readonly Aabb[] = [
  lotBox(-3.9, -1.8, 0.35, 0.35), // audio guide stand
  lotBox(-2.2, -1.8, 0.45, 0.4), // vase case
  lotBox(0, -1.75, 1.2, 0.5), // dinosaur pedestal and its rope
  lotBox(3.1, -2.35, 1.85, 0.12), // rope in front of the paintings
  lotBox(4.9, 1.6, 0.45, 0.45), // curator
  lotBox(-5.0, 1.6, 0.4, 0.4), // ammonite case
  lotBox(-5.3, -2.9, 0.22, 0.22), // columns
  lotBox(5.35, -2.9, 0.22, 0.22),
  lotBox(-5.3, -0.4, 0.22, 0.22),
  lotBox(5.35, -0.4, 0.22, 0.22),
];

/** Doormat inside the museum. */
export const MUSEUM_EXIT = {
  position: [0, 0.04, 3.0] as [number, number, number],
  radius: 0.5,
  proximityRadius: 0.55,
};

/**
 * West end of the south row, beside the musician's house (x > -15.05), clear of the tree at (-17.5, 1.8)
 * and short of the south avenue (z 5.3). Front on +z.
 */
export const MUSEUM_TOWN_BUILDING: [number, number] = [-16.45, 3.4];
export const MUSEUM_TOWN_OBSTACLES: readonly Aabb[] = [
  lotBox(MUSEUM_TOWN_BUILDING[0], MUSEUM_TOWN_BUILDING[1], 1.25, 1.0),
];

/** In front of the facade, on the verge north of the south avenue. */
export const MUSEUM_TOWN_DOOR = {
  position: [-16.45, 0.04, 5.02] as [number, number, number],
  radius: 0.26,
  proximityRadius: 0.26,
};

/** East of the door on the same row (walking west reaches it), out of its reach. */
export const MUSEUM_TOWN_RETURN: AvatarPose = { x: -15.65, y: 0.06, z: 5.02, yaw: 0 };
