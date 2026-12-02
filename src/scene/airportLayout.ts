import type { AirportTarget } from '../domain/airportVisit';
import type { TapSpot } from './familyHomeLayout';
import { lotBox, type Aabb, type WorldMapConfig } from './worldNavigation';

export interface AirportSpot extends TapSpot {
  /**
   * Where a tap walks the avatar to, as [x, z]: a phone only shows a few metres around it.
   * All in the open strip in front of the counters, so a straight walk never meets furniture.
   */
  stand: [number, number];
}

/** The map as WORLD_MAP_REGISTRY.airport will hold it (the wiring adds `id: 'airport'`). */
export const AIRPORT_MAP_CONFIG: Omit<WorldMapConfig, 'id'> = {
  icon: '✈️',
  label: 'Baeuda International Airport',
  kind: 'exterior',
  defaultSpawn: { x: -8, y: 0.06, z: 0, yaw: Math.PI / 2 },
  bounds: { minX: -10, maxX: 10, minZ: -7, maxZ: 7 },
  cameraOffset: [0, 11.0, 9.0],
  cameraTargetOffset: [0, 0.35, -0.35],
  shadowFrustum: { left: -15, right: 15, top: 13, bottom: -13, far: 38 },
  contactShadowScale: 26,
  portraitPullback: 0.9,
};

/** West to east in the order of the visit, so each next target is near the last one. */
export const AIRPORT_TARGETS: Record<AirportTarget, AirportSpot> = {
  attendant: { at: [-7.3, 0.02, -1.3], hit: [0.8, 1.35, 0.5], stand: [-7.3, -0.4] },
  checkin: { at: [-5.7, 0, -1.9], hit: [1.5, 1.5, 0.8], stand: [-5.7, -0.4] },
  // the belt runs along x behind the scale
  scale: { at: [-3.6, 0, -1.8], hit: [1.9, 0.95, 0.9], stand: [-3.6, -0.4] },
  window: { at: [-1.8, 0, -1.7], hit: [0.8, 1.3, 0.6], stand: [-1.8, -0.4] },
  aisle: { at: [-0.5, 0, -1.7], hit: [0.8, 1.3, 0.6], stand: [-0.5, -0.4] },
  security: { at: [1.2, 0, -1.8], hit: [1.6, 1.7, 0.9], stand: [1.2, -0.4] },
  gate: { at: [3.4, 0, -1.8], hit: [1.6, 1.7, 0.6], stand: [3.4, -0.4] },
  chairs: { at: [2.4, 0, 1.8], hit: [2.6, 0.9, 0.7], stand: [2.4, 0.7] },
};

/** The glass wall: its base line, and the apron with the plane behind it. */
export const AIRPORT_WALL_Z = -3.5;

export const AIRPORT_OBSTACLES: readonly Aabb[] = [
  { minX: -10.5, maxX: 10.5, minZ: -7.5, maxZ: -3.4 }, // glass wall and the apron behind it
  lotBox(-7.3, -1.3, 0.35, 0.25), // attendant
  lotBox(-5.7, -1.9, 0.75, 0.35), // check-in desk
  lotBox(-3.6, -1.8, 0.95, 0.35), // scale and belt
  lotBox(-1.8, -1.7, 0.3, 0.2), // window seat panel
  lotBox(-0.5, -1.7, 0.3, 0.2), // aisle seat panel
  lotBox(1.2, -1.8, 0.7, 0.3), // security arch
  lotBox(3.4, -1.8, 0.7, 0.25), // gate desk
  lotBox(2.4, 1.8, 1.25, 0.3), // boarding chairs
];

/** West end of the hall, back to the station. The spawn (x -8) stays out of its reach. */
export const AIRPORT_EXIT = {
  position: [-9.4, 0.08, 0] as [number, number, number],
  radius: 0.42,
  proximityRadius: 0.42,
};
