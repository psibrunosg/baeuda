import type { CityServicesTarget } from '../domain/cityServicesVisit';
import type { TapSpot } from './familyHomeLayout';
import { lotBox, type Aabb, type AvatarPose } from './worldNavigation';

/** Slots follow the post office (already checked against the camera), with each hit box fitted to its object. */
export const CITY_SERVICES_TARGETS: Record<CityServicesTarget, TapSpot> = {
  attendant: { at: [-1.8, 0.02, -1.5], hit: [0.75, 1.25, 0.5] },
  phone: { at: [0.05, 0.62, -1.7], hit: [1.0, 0.5, 0.6] },
  lamp: { at: [1.75, 0.62, -1.6], hit: [0.75, 0.75, 0.55] },
  ticket: { at: [-2.2, 0.02, -0.1], hit: [0.75, 0.95, 0.6] },
  flat: { at: [-0.52, 0.3, -0.65], hit: [0.9, 0.62, 0.6] },
  house: { at: [0.52, 0.3, -0.65], hit: [0.9, 0.62, 0.6] },
  keys: { at: [2.2, 0.55, -0.45], hit: [0.75, 0.4, 0.6] },
  receipt: { at: [-0.9, 0.2, 0.35], hit: [0.74, 0.36, 0.6] },
  contract: { at: [0, 0.2, 0.35], hit: [0.74, 0.36, 0.6] },
  stamp: { at: [0.9, 0.2, 0.35], hit: [0.74, 0.46, 0.6] },
  // Speech cards: wide enough to read on a phone, floating over the table only during their step.
  rude: { at: [0, 0.95, -0.7], hit: [2.6, 0.52, 0.64] },
  polite: { at: [0, 0.95, 0.55], hit: [2.6, 0.52, 0.64] },
};

/** Waiting chairs by the door, two on each side of the way out: [x, z]. */
export const CITY_SERVICES_CHAIRS: readonly (readonly [number, number])[] = [-2.55, -1.85, 1.85, 2.55].map(
  (x) => [x, 1.55] as const,
);

export const CITY_SERVICES_OBSTACLES: readonly Aabb[] = [
  lotBox(0, -1.7, 2.4, 0.5), // attendant, counter, phone and lamp
  lotBox(0, -0.65, 1.1, 0.4), // table with the model homes
  lotBox(0, 0.35, 1.35, 0.4), // receipt, contract and stamp stands
  lotBox(-2.2, -0.1, 0.4, 0.35), // ticket machine
  lotBox(2.2, -0.45, 0.45, 0.4), // key table
  lotBox(-2.2, 1.55, 0.6, 0.3), // waiting chairs
  lotBox(2.2, 1.55, 0.6, 0.3),
];

/** Doormat inside the office. */
export const CITY_SERVICES_EXIT = {
  position: [0, 0.04, 2.8] as [number, number, number],
  radius: 0.5,
  proximityRadius: 0.55,
};

/** South promenade, between the station gatehouse and the tree at (18, 8.8). */
export const CITY_SERVICES_TOWN_BUILDING: [number, number] = [16.85, 8.8];
export const CITY_SERVICES_TOWN_OBSTACLES: readonly Aabb[] = [
  lotBox(CITY_SERVICES_TOWN_BUILDING[0], CITY_SERVICES_TOWN_BUILDING[1], 0.8, 0.7),
];

export const CITY_SERVICES_TOWN_DOOR = {
  position: [16.85, 0.04, 9.8] as [number, number, number],
  radius: 0.28,
  proximityRadius: 0.3,
};

/** South of the door, out of its reach. */
export const CITY_SERVICES_TOWN_RETURN: AvatarPose = { x: 16.85, y: 0.06, z: 10.9, yaw: 0 };
