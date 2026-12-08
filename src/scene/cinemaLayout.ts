import type { CinemaTarget } from '../domain/cinemaVisit';
import type { TapSpot } from './familyHomeLayout';
import { lotBox, type Aabb, type AvatarPose } from './worldNavigation';

export interface CinemaSpot extends TapSpot {
  /** Open floor in front of it, as [x, z], walked by the layout tests; a tap itself does not move the avatar. */
  stand: [number, number];
}

/** Interior bounds the scene must register (same room as the restaurant). */
export const CINEMA_BOUNDS = { minX: -5.6, maxX: 5.6, minZ: -3.2, maxZ: 4.2 };
export const CINEMA_SPAWN = { x: 0, y: 0.06, z: 2.4, yaw: Math.PI };

/**
 * Foyer west of the partition (posters, box office, popcorn cart) and the auditorium east of it
 * (Sam at its door, three rows of seats, the screen on the back wall).
 */
const LANE_Z = -0.5;
export const CINEMA_PARTITION = { x: 0.15, minZ: -3.2, maxZ: -1.2, halfX: 0.08 };

/** Seat rows A (front) to C, numbered 1 to 8 from the west aisle; the visit seat is C5. */
export const SEAT_ROWS = ['A', 'B', 'C'] as const;
export const ROW_Z = [-2.55, -2.05, -1.55] as const;
export const SEAT_X0 = 2.0;
export const SEAT_PITCH = 0.46;
export const SEATS_PER_ROW = 8;
export const MY_SEAT = { row: 2, number: 5 } as const;
const MY_SEAT_X = SEAT_X0 + (MY_SEAT.number - 1) * SEAT_PITCH;

export const CINEMA_TARGETS: Record<CinemaTarget, CinemaSpot> = {
  posters: { at: [-4.6, 0, -2.75], hit: [1.5, 1.85, 0.6], stand: [-4.6, LANE_Z] },
  ticket: { at: [-2.75, 0, -2.35], hit: [1.5, 1.55, 0.9], stand: [-2.75, LANE_Z] },
  popcorn: { at: [-1.0, 0, -2.25], hit: [1.55, 1.5, 1.0], stand: [-1.0, LANE_Z] },
  usher: { at: [1.15, 0, -1.7], hit: [1.55, 1.8, 0.9], stand: [1.15, LANE_Z] },
  seat: { at: [MY_SEAT_X, 0, ROW_Z[MY_SEAT.row]], hit: [1.55, 1.1, 0.6], stand: [MY_SEAT_X, LANE_Z] },
  screen: { at: [3.8, 0.62, -3.0], hit: [3.1, 1.33, 0.36], stand: [3.8, LANE_Z] },
};

export const CINEMA_OBSTACLES: readonly Aabb[] = [
  lotBox(-4.6, -2.85, 0.7, 0.3), // poster stand
  lotBox(-2.75, -2.4, 0.65, 0.45), // box office
  lotBox(-1.0, -2.3, 0.5, 0.4), // popcorn cart
  lotBox(CINEMA_PARTITION.x, -2.2, 0.1, 1.0), // partition
  lotBox(1.15, -1.7, 0.3, 0.3), // Sam
  lotBox(3.6, -2.05, 1.85, 0.7), // the rows of seats
  lotBox(-5.15, 3.4, 0.35, 0.35), // potted plant
  lotBox(5.0, 1.5, 0.35, 0.35), // projector
];

/** Doormat inside. */
export const CINEMA_EXIT = {
  position: [0, 0.04, 3.0] as [number, number, number],
  radius: 0.5,
  proximityRadius: 0.55,
};

/**
 * The free strip between the east-centre street (x 8.4) and the west bank of the river (x 9.43),
 * short of the south avenue (z 5.3). Front on +z, like the rest of the row, so the camera sees it.
 */
export const CINEMA_TOWN_BUILDING: [number, number] = [8.92, 3.4];
export const CINEMA_TOWN_OBSTACLES: readonly Aabb[] = [lotBox(CINEMA_TOWN_BUILDING[0], CINEMA_TOWN_BUILDING[1], 0.45, 0.6)];

export const CINEMA_TOWN_DOOR = {
  position: [8.92, 0.04, 4.62] as [number, number, number],
  radius: 0.26,
  proximityRadius: 0.26,
};

/** South of the door, at the kerb of the south avenue, out of its reach. */
export const CINEMA_TOWN_RETURN: AvatarPose = { x: 8.92, y: 0.06, z: 5.2, yaw: 0 };
