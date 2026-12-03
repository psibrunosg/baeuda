import type { HotelTarget } from '../domain/hotelStay';
import type { TapSpot } from './familyHomeLayout';
import { lotBox, type Aabb, type AvatarPose } from './worldNavigation';

export interface HotelSpot extends TapSpot {
  /** Where a tap walks the avatar to, as [x, z]; all in the open lane, so a straight walk never meets furniture. */
  stand: [number, number];
}

/** Interior bounds the scene must register (same as the clinic). */
export const HOTEL_BOUNDS = { minX: -5.6, maxX: 5.6, minZ: -3.2, maxZ: 4.2 };
/** Where the avatar enters, on the open floor and out of reach of the door mat. */
export const HOTEL_SPAWN = { x: 0, y: 0.06, z: 2.4, yaw: Math.PI };

/**
 * Lobby west of x = 0 (elevator, key panel over the bell counter, receptionist) and suite east of it
 * (phone shelf over the lamp, bed with the pillows, towel shelf over the suitcase).
 */
const LANE_Z = -0.5;
export const HOTEL_TARGETS: Record<HotelTarget, HotelSpot> = {
  elevator: { at: [-4.6, 0, -2.88], hit: [1.5, 1.95, 0.6], stand: [-4.6, LANE_Z] },
  key: { at: [-2.75, 1.1, -2.84], hit: [1.5, 0.85, 0.68], stand: [-2.75, LANE_Z] },
  bell: { at: [-2.75, 0.4, -1.8], hit: [1.5, 1.0, 0.8], stand: [-2.75, LANE_Z] },
  receptionist: { at: [-1.05, 0, -2.2], hit: [1.55, 1.8, 1.0], stand: [-1.05, LANE_Z] },
  phone: { at: [1.35, 1.1, -2.84], hit: [1.55, 0.85, 0.68], stand: [1.35, LANE_Z] },
  lamp: { at: [1.35, 0.4, -1.8], hit: [1.55, 1.0, 0.8], stand: [1.35, LANE_Z] },
  pillow: { at: [3.1, 0.45, -2.75], hit: [1.5, 0.8, 0.75], stand: [3.1, LANE_Z] },
  towel: { at: [4.7, 1.1, -2.84], hit: [1.55, 0.85, 0.68], stand: [4.7, LANE_Z] },
  suitcase: { at: [4.7, 0.4, -1.8], hit: [1.55, 1.0, 0.8], stand: [4.7, LANE_Z] },
};

/** The wall between lobby and suite: from the back wall to short of the lane. */
export const HOTEL_DIVIDER = { x: 0, minZ: -3.2, maxZ: -1.2, halfX: 0.08 };

export const HOTEL_OBSTACLES: readonly Aabb[] = [
  lotBox(-4.6, -3.0, 0.75, 0.2), // elevator
  lotBox(-2.05, -2.3, 1.65, 0.9), // counter and receptionist
  lotBox(HOTEL_DIVIDER.x, -2.2, 0.1, 1.0), // divider
  lotBox(1.35, -1.85, 0.5, 0.4), // nightstand
  lotBox(3.1, -2.25, 0.8, 0.95), // bed
  lotBox(4.7, -1.8, 0.55, 0.35), // luggage rack
  lotBox(-5.15, 3.4, 0.35, 0.35), // lobby armchair
  lotBox(5.15, 3.4, 0.35, 0.35), // suite plant
];

/** Doormat inside the hotel. */
export const HOTEL_EXIT = {
  position: [0, 0.04, 3.0] as [number, number, number],
  radius: 0.5,
  proximityRadius: 0.55,
};

/** South of the south avenue, between the school and West Street (x -7.6..-5.6); front on +z, facing the sea. */
export const HOTEL_TOWN_BUILDING: [number, number] = [-8.95, 9.0];
export const HOTEL_TOWN_OBSTACLES: readonly Aabb[] = [
  lotBox(HOTEL_TOWN_BUILDING[0], HOTEL_TOWN_BUILDING[1], 1.0, 0.9),
];

export const HOTEL_TOWN_DOOR = {
  position: [-8.95, 0.04, 10.55] as [number, number, number],
  radius: 0.26,
  proximityRadius: 0.26,
};

/** East of the door on the way to West Street, out of the door's reach. */
export const HOTEL_TOWN_RETURN: AvatarPose = { x: -8.15, y: 0.06, z: 10.55, yaw: 0 };
