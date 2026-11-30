import type { PostBankTarget } from '../domain/postBankVisit';
import type { TapSpot } from './familyHomeLayout';
import { lotBox, type Aabb, type AvatarPose } from './worldNavigation';

/** Same slots as the pet shop (already checked against the camera), with each hit box fitted to its object. */
export const POST_BANK_TARGETS: Record<PostBankTarget, TapSpot> = {
  clerk: { at: [-1.75, 0.02, -1.5], hit: [0.75, 1.25, 0.5] },
  scale: { at: [0.05, 0.62, -1.7], hit: [1.1, 0.57, 0.6] },
  atm: { at: [1.75, 0.62, -1.6], hit: [0.75, 0.88, 0.55] },
  mailbox: { at: [-2.2, 0.02, -0.35], hit: [0.75, 0.72, 0.6] },
  package: { at: [0, 0.02, -0.65], hit: [0.9, 0.6, 0.66] },
  change: { at: [2.2, 0.55, -0.45], hit: [0.75, 0.35, 0.6] },
  letter: { at: [-0.9, 0.2, 0.35], hit: [0.74, 0.36, 0.6] },
  // low stand: any taller and it would cover the package behind it
  stamp: { at: [0, 0.2, 0.35], hit: [0.72, 0.34, 0.6] },
  coin: { at: [0.9, 0.2, 0.35], hit: [0.74, 0.46, 0.6] },
};

export const POST_BANK_OBSTACLES: readonly Aabb[] = [
  lotBox(0, -1.7, 2.4, 0.5), // clerk, counter, scale and ATM
  lotBox(0, -0.65, 0.55, 0.35), // package
  lotBox(-0.2, 0.35, 1.7, 0.4), // letter, stamp and coin stands
  lotBox(-2.2, -0.35, 0.45, 0.4), // mailbox
  lotBox(2.2, -0.45, 0.45, 0.4), // change table
  lotBox(-2.15, 1.5, 0.5, 0.4), // small, medium and large boxes
  lotBox(2.15, 1.5, 0.45, 0.4), // mail basket
];

/** Doormat inside the post office. */
export const POST_BANK_EXIT = {
  position: [0, 0.04, 2.8] as [number, number, number],
  radius: 0.5,
  proximityRadius: 0.55,
};

/** East of the facade: clear of its clickables and short of the parked car and bench (x 3.35). */
export const POST_BANK_TOWN_DOOR = {
  position: [2.05, 0.04, 9.5] as [number, number, number],
  radius: 0.34,
  proximityRadius: 0.35,
};

/** Promenade between the door and the beach. */
export const POST_BANK_TOWN_RETURN: AvatarPose = { x: 2.05, y: 0.06, z: 10.7, yaw: 0 };
