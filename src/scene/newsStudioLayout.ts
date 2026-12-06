import type { NewsTarget } from '../domain/newsStudioVisit';
import { lotBox, type Aabb, type AvatarPose } from './worldNavigation';

/** Tap targets of the radio studio: base point and size of the invisible hit box. */
export const NEWS_TARGETS: Record<NewsTarget, { at: [number, number, number]; hit: [number, number, number] }> = {
  anchor: { at: [-1.6, 0.02, -1.5], hit: [0.75, 1.25, 0.5] },
  card_a: { at: [-0.45, 0.62, -1.75], hit: [0.8, 0.8, 0.2] },
  card_b: { at: [0.45, 0.62, -1.75], hit: [0.8, 0.8, 0.2] },
  // the three weather symbols stand still around the turning globe
  sun: { at: [-2.18, 0.9, -0.25], hit: [0.67, 0.5, 0.35] },
  cloud: { at: [-1.5, 0.9, -0.25], hit: [0.67, 0.5, 0.35] },
  rain: { at: [-0.82, 0.9, -0.25], hit: [0.67, 0.5, 0.35] },
  camera: { at: [2.05, 0, -0.55], hit: [0.75, 1.3, 0.6] },
  headphones: { at: [-0.85, 0.62, 0.45], hit: [0.74, 0.5, 0.55] },
  microphone: { at: [0, 0.62, 0.45], hit: [0.74, 0.72, 0.55] },
  onair: { at: [0.85, 0.62, 0.45], hit: [0.74, 0.36, 0.55] },
};

/** Table of the weather globe, under the three symbols. */
export const NEWS_GLOBE_AT: [number, number, number] = [-1.5, 0.52, -0.25];

/** Window showing the town's weather, on the back wall. */
export const NEWS_WINDOW = { at: [1.85, 1.34, -2.09] as [number, number, number], width: 1.4, height: 0.92 };

/** The lamp-box sign standing on top of the headline panel. */
export const NEWS_SIGN_AT: [number, number, number] = [0, 1.66, -1.8];

export const NEWS_OBSTACLES: readonly Aabb[] = [
  lotBox(0, -1.7, 3.4, 0.55), // headline panel, booth and the presenter's side
  lotBox(0, 0.45, 1.35, 0.36), // broadcast desk
  lotBox(-1.5, -0.25, 0.7, 0.3), // weather globe
  lotBox(2.05, -0.55, 0.42, 0.4), // camera tripod
  lotBox(2.3, 1.45, 0.35, 0.35), // plant
];

/** Decorative second jointed microphone, on the floor at the presenter's side; not a target. */
export const NEWS_SPARE_MIC_AT: [number, number, number] = [-1.07, 0, -1.4];

/** Doormat inside the studio. */
export const NEWS_EXIT = {
  position: [0, 0.04, 2.8] as [number, number, number],
  radius: 0.5,
  proximityRadius: 0.55,
};

/** Studio building in the town: north of the supermarket lane, east of the way along the lake's north shore to the camp. */
export const NEWS_TOWN_BUILDING: [number, number] = [9.9, -10.85];

export const NEWS_TOWN_OBSTACLES: readonly Aabb[] = [lotBox(NEWS_TOWN_BUILDING[0], NEWS_TOWN_BUILDING[1], 0.85, 0.5)];

export const NEWS_TOWN_DOOR = {
  // north of the pavement (z -10 to -8.6): walking the supermarket lane never enters the studio
  position: [9.7, 0.04, -10.25] as [number, number, number],
  radius: 0.22,
  proximityRadius: 0.22,
};

export const NEWS_TOWN_RETURN: AvatarPose = { x: 9.7, y: 0.06, z: -8.8, yaw: 0 };
