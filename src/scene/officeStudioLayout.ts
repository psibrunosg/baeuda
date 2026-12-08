import type { OfficeTarget } from '../domain/officeStudioVisit';
import { lotBox, type Aabb, type AvatarPose } from './worldNavigation';

/** Back wall of the loft (front face); wall pieces hang just in front of it. */
export const OFFICE_WALL_Z = -2.2;

/** Tap targets of the studio: base point and size of the invisible hit box. */
export const OFFICE_TARGETS: Record<OfficeTarget, { at: [number, number, number]; hit: [number, number, number] }> = {
  maya: { at: [-2.45, 0.02, -1.2], hit: [0.75, 1.25, 0.5] },
  // back wall, left to right: whiteboard on its feet, calendar, clock, projection screen
  whiteboard: { at: [-1.1, 0, -1.85], hit: [1.3, 1.7, 0.35] },
  calendar: { at: [0.1, 0.85, -2.17], hit: [0.7, 0.75, 0.2] },
  clock: { at: [0.85, 1.2, -2.17], hit: [0.55, 0.55, 0.2] },
  screen: { at: [2.15, 0.7, -2.17], hit: [1.4, 1.0, 0.2] },
  table: { at: [0.3, 0, 0.25], hit: [2.2, 0.9, 0.95] },
  // podcast corner, front right
  microphone: { at: [2.45, 0.62, 1.45], hit: [0.74, 0.72, 0.55] },
  // glass partition on the left, its sticky notes facing the room
  notes: { at: [-2.55, 0.55, 1.0], hit: [0.3, 0.95, 1.3] },
};

/** Chairs around the meeting table: x, z and the yaw that turns the backrest away from the table. */
export const OFFICE_CHAIRS: readonly [number, number, number][] = [
  [-0.35, -0.42, 0],
  [0.3, -0.42, 0],
  [0.95, -0.42, 0],
  [-0.35, 0.92, Math.PI],
  [0.3, 0.92, Math.PI],
  [0.95, 0.92, Math.PI],
];

/** Projector on the table, lens towards the screen. */
export const OFFICE_PROJECTOR_AT: [number, number, number] = [1.05, 0.74, 0.45];

/** Low desk of the podcast corner, top at the microphone's base. */
export const OFFICE_PODCAST_DESK = { at: [2.45, 0.62, 1.45] as [number, number, number], size: [0.9, 0.6] as [number, number] };

export const OFFICE_OBSTACLES: readonly Aabb[] = [
  lotBox(-1.1, -1.85, 0.7, 0.2), // whiteboard
  lotBox(0.3, 0.25, 1.3, 0.85), // meeting table and its chairs
  lotBox(2.45, 1.45, 0.45, 0.32), // podcast desk
  lotBox(-2.55, 1.0, 0.12, 0.8), // glass partition
  lotBox(-2.45, -1.2, 0.25, 0.2), // Maya
  lotBox(-2.85, 2.4, 0.25, 0.25), // plant
];

/** Doormat inside the studio. */
export const OFFICE_EXIT = {
  position: [0, 0.04, 2.8] as [number, number, number],
  radius: 0.5,
  proximityRadius: 0.55,
};

/**
 * Studio building in the town, on the strip of grass between the central square (x <= 0.03) and the dry oval
 * lake (left edge x ~ 1.1), north of the shops' sidewalk (shops obstacle z <= -2.4, x in [-1.5, 1.5]).
 */
export const OFFICE_TOWN_BUILDING: [number, number] = [0.55, -7.65];

export const OFFICE_TOWN_OBSTACLES: readonly Aabb[] = [lotBox(OFFICE_TOWN_BUILDING[0], OFFICE_TOWN_BUILDING[1], 0.45, 0.5)];

export const OFFICE_TOWN_DOOR = {
  position: [0.55, 0.04, -6.85] as [number, number, number],
  radius: 0.22,
  proximityRadius: 0.22,
};

/** South of the door, still north of the shops, out of the door's reach. */
export const OFFICE_TOWN_RETURN: AvatarPose = { x: 0.55, y: 0.06, z: -6.35, yaw: 0 };
