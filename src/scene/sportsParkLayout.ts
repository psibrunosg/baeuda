import type { SportsTarget } from '../domain/sportsParkVisit';
import type { TapSpot } from './familyHomeLayout';
import { lotBox, type Aabb, type AvatarPose, type WorldBounds } from './worldNavigation';

export interface SportsSpot extends TapSpot {
  /** Where a tap walks the avatar to, as [x, z]. */
  stand: [number, number];
}

/** For WORLD_MAP_REGISTRY.sports_park: the same frame as the campsite, the way in at the south. */
export const SPORTS_BOUNDS: WorldBounds = { minX: -4.6, maxX: 4.6, minZ: -3.2, maxZ: 7 };
export const SPORTS_SPAWN: AvatarPose = { x: 0, y: 0.06, z: 4.4, yaw: Math.PI };

/** A ring around the open court, so every straight walk between stands of the mission is free. */
export const SPORTS_TARGETS: Record<SportsTarget, SportsSpot> = {
  coach: { at: [-1.8, 0, 2.7], hit: [0.9, 1.35, 0.6], stand: [-0.7, 2.9] },
  cones: { at: [1.8, 0, 3.0], hit: [1.6, 0.5, 0.6], stand: [0.2, 3.0] },
  hurdle: { at: [-2.4, 0, 0.6], hit: [1.2, 0.8, 0.5], stand: [-1.1, 0.8] },
  // the goal and the ball on its spot in front of it
  goal: { at: [-2.0, 0, -2.2], hit: [2.0, 1.2, 1.2], stand: [-1.2, -0.8] },
  hoop: { at: [2.0, 0, -2.4], hit: [1.2, 2.3, 0.9], stand: [1.2, -0.8] },
  scoreboard: { at: [0, 0, -2.6], hit: [1.4, 1.95, 0.4], stand: [0, -0.9] },
  weights: { at: [2.6, 0, 0.7], hit: [1.0, 0.7, 0.7], stand: [1.3, 0.9] },
  bottle: { at: [2.8, 0, 1.75], hit: [0.7, 0.9, 0.6], stand: [1.5, 1.8] },
  stopwatch: { at: [-2.5, 0, 4.3], hit: [0.7, 0.9, 0.6], stand: [-1.3, 4.3] },
};

/** The painted court, [minX, maxX, minZ, maxZ]: the goal and the hoop stand on its north line. */
export const SPORTS_COURT = [-3.4, 3.4, -2.1, 3.6] as const;

const at = (id: SportsTarget, halfW: number, halfD: number, dz = 0): Aabb =>
  lotBox(SPORTS_TARGETS[id].at[0], SPORTS_TARGETS[id].at[2] + dz, halfW, halfD);

export const SPORTS_OBSTACLES: readonly Aabb[] = [
  at('coach', 0.35, 0.25),
  at('cones', 0.8, 0.2),
  at('hurdle', 0.6, 0.15),
  // the goal frame, behind the ball
  at('goal', 1.0, 0.4, -0.25),
  // the hoop's pole, behind the rim
  at('hoop', 0.3, 0.3, -0.2),
  at('scoreboard', 0.7, 0.2),
  at('weights', 0.5, 0.35),
  at('bottle', 0.25, 0.25),
  at('stopwatch', 0.25, 0.25),
];

/** South gate, back to town. The spawn stays out of its reach. */
export const SPORTS_EXIT = {
  position: [-1.6, 0.08, 5.6] as [number, number, number],
  radius: 0.42,
  proximityRadius: 0.42,
};

/** On the sand at the south end of the east-centre street, between it and the river; front on -z. */
export const SPORTS_TOWN_BUILDING: [number, number] = [8.85, 11.45];
export const SPORTS_TOWN_OBSTACLES: readonly Aabb[] = [lotBox(SPORTS_TOWN_BUILDING[0], SPORTS_TOWN_BUILDING[1], 0.45, 0.45)];

/** North of the gate, towards the street. */
export const SPORTS_TOWN_DOOR = {
  position: [8.85, 0.04, 10.6] as [number, number, number],
  radius: 0.26,
  proximityRadius: 0.26,
};

/** North of the door, out of its reach. */
export const SPORTS_TOWN_RETURN: AvatarPose = { x: 8.85, y: 0.06, z: 10.2, yaw: 0 };
