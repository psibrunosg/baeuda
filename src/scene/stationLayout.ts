import type { StationConcourseTarget, StationTarget } from '../domain/stationVisit';
import type { TapSpot } from './familyHomeLayout';
import { lotBox, type Aabb, type AvatarPose } from './worldNavigation';

export interface StationSpot extends TapSpot {
  /**
   * Where a tap walks the avatar to, as [x, z]: a phone only shows a few metres around it.
   * All in the open strip in front of the boards, so a straight walk never meets furniture.
   */
  stand: [number, number];
}

/** West to east in the order of the visit, so each next target is near the last one. */
export const STATION_TARGETS: Record<StationTarget, StationSpot> = {
  stationmaster: { at: [-7.3, 0.02, -1.3], hit: [0.8, 1.35, 0.5], stand: [-7.3, -0.4] },
  tickets: { at: [-5.9, 0, -1.9], hit: [1.3, 1.65, 0.7], stand: [-5.9, -0.7] },
  suitcase: { at: [-4.5, 0, 0.9], hit: [0.85, 0.7, 0.5], stand: [-4.5, -0.4] },
  departures: { at: [-2.7, 0, -1.8], hit: [1.7, 1.75, 0.45], stand: [-2.7, -0.7] },
  // hangs from the bracket of its post
  clock: { at: [-0.9, 1.3, -1.4], hit: [0.85, 0.9, 0.46], stand: [-0.9, -0.6] },
  arrivals: { at: [1.1, 0, -1.8], hit: [1.7, 1.75, 0.45], stand: [1.1, -0.7] },
  // number plates on the platform edge
  platform1: { at: [-4.4, 0.9, -3.3], hit: [0.85, 0.7, 0.2], stand: [-4.4, -1.15] },
  platform2: { at: [3.0, 0.9, -3.3], hit: [0.85, 0.7, 0.2], stand: [3.0, -1.15] },
  /** Where the train stops; see STATION_TRAIN_WAITING for before that. */
  train: { at: [5.7, 0, -4.4], hit: [3.6, 1.4, 0.95], stand: [5.4, -1.9] },
  bench: { at: [0, 0, 1.7], hit: [1.5, 0.8, 0.6], stand: [0, 0.8] },
};

/** Interactive concourse amenities & waiting traveler along the south arcade. */
export const STATION_CONCOURSE_TARGETS: Record<StationConcourseTarget, StationSpot> = {
  turnstile: { at: [-8.3, 0, 4.65], hit: [1.1, 1.15, 0.56], stand: [-8.3, 3.55] },
  kiosk: { at: [-6.75, 0, 4.65], hit: [0.86, 1.5, 0.56], stand: [-6.75, 3.55] },
  locker: { at: [-5.15, 0, 4.65], hit: [1.16, 1.56, 0.54], stand: [-5.15, 3.55] },
  trolley: { at: [-3.4, 0, 4.65], hit: [1.14, 1.26, 0.62], stand: [-3.4, 3.55] },
  traveler: { at: [-1.85, 0.02, 4.55], hit: [0.8, 1.35, 0.5], stand: [-1.85, 3.55] },
  map: { at: [-0.2, 0, 4.65], hit: [1.34, 1.64, 0.46], stand: [-0.2, 3.55] },
  vending: { at: [1.55, 0, 4.65], hit: [0.98, 1.64, 0.58], stand: [1.55, 3.55] },
  newsstand: { at: [3.35, 0, 4.65], hit: [1.22, 1.54, 0.58], stand: [3.35, 3.55] },
  cafe_cart: { at: [5.5, 0, 4.65], hit: [1.52, 1.74, 0.72], stand: [5.5, 3.55] },
};

/** East of platform two, until the visit calls the train in. */
export const STATION_TRAIN_WAITING: StationSpot = {
  at: [10.2, 0, -4.4],
  hit: STATION_TARGETS.train.hit,
  stand: [8.8, -1.9],
};

/** Foot of the post that carries the clock, behind and beside it. */
export const CLOCK_POST: [number, number] = [-1.6, -1.8];

export const STATION_OBSTACLES: readonly Aabb[] = [
  { minX: -10.5, maxX: 10.5, minZ: -7.5, maxZ: -3.6 }, // tracks and everything behind them
  lotBox(-7.3, -1.3, 0.35, 0.25), // stationmaster
  lotBox(-5.9, -1.9, 0.65, 0.35), // ticket booth
  lotBox(-4.5, 0.9, 0.4, 0.25), // suitcase
  lotBox(-2.7, -1.8, 0.8, 0.15), // departures board
  lotBox(CLOCK_POST[0], CLOCK_POST[1], 0.1, 0.1), // clock post
  lotBox(1.1, -1.8, 0.8, 0.15), // arrivals board
  lotBox(-4.4, -3.3, 0.1, 0.1), // platform one sign
  lotBox(3.0, -3.3, 0.1, 0.1), // platform two sign
  lotBox(0, 1.7, 0.75, 0.3), // bench
  // concourse amenities & waiting traveler (south of the east-west promenade)
  lotBox(-8.3, 4.65, 0.5, 0.24), // turnstile
  lotBox(-6.75, 4.65, 0.4, 0.24), // self-service ticket kiosk
  lotBox(-5.15, 4.65, 0.54, 0.24), // luggage lockers
  lotBox(-3.4, 4.65, 0.52, 0.26), // porter's luggage trolley
  lotBox(-1.85, 4.55, 0.35, 0.24), // Claire (waiting traveler)
  lotBox(-0.2, 4.65, 0.62, 0.2), // rail network map
  lotBox(1.55, 4.65, 0.45, 0.25), // vending machine
  lotBox(3.35, 4.65, 0.56, 0.25), // newsstand
  lotBox(5.65, 4.65, 0.95, 0.32), // café cart + barista beside it
  { minX: -10.5, maxX: 10.5, minZ: 5.95, maxZ: 7.5 }, // south concourse balustrade, lamps & planters
];

/** West end of the platform, back to town. The spawn (x -8) stays out of its reach. */
export const STATION_EXIT = {
  position: [-9.4, 0.08, 0] as [number, number, number],
  radius: 0.42,
  proximityRadius: 0.42,
};

/**
 * East end of the platform, to the Baeuda International Airport. Open ground on the walking row: the straight tap from
 * the spawn passes 0.6 m or more from the suitcase and the bench (a spot to the south-east cannot, they lie in the way).
 */
export const STATION_AIRPORT_DOOR = {
  position: [8.4, 0.04, -0.2] as [number, number, number],
  radius: 0.42,
  proximityRadius: 0.42,
};

/** Arrival from the airport: a metre west of the portal, out of its reach, facing west. */
export const STATION_AIRPORT_RETURN: AvatarPose = { x: 7.4, y: 0.06, z: -0.2, yaw: -Math.PI / 2 };

/**
 * South of Avenida Sul, east of the river: open ground on three sides. The ring sits at the south mouth of the
 * gatehouse's passage, so a straight walk from the avenue goes through the passage (or round it) and never stalls.
 */
export const STATION_TOWN_DOOR = {
  position: [14.6, 0.04, 10.1] as [number, number, number],
  radius: 0.3,
  proximityRadius: 0.3,
};

/** South of the door, out of its reach. */
export const STATION_TOWN_RETURN: AvatarPose = { x: 14.6, y: 0.06, z: 11.1, yaw: Math.PI };

/** The gatehouse: centre of its footprint, front on +z, with a 1 m passage down the middle. */
export const STATION_TOWN_BUILDING: [number, number] = [14.6, 8.75];
/** The two wings; the passage between them (x 14.1 to 15.1) is open. */
export const STATION_TOWN_OBSTACLES: readonly Aabb[] = [
  lotBox(STATION_TOWN_BUILDING[0] - 0.9, STATION_TOWN_BUILDING[1], 0.4, 0.95),
  lotBox(STATION_TOWN_BUILDING[0] + 0.9, STATION_TOWN_BUILDING[1], 0.4, 0.95),
];
